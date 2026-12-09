"""Isolated regression tests for the complete Civic Pulse case workflow."""

from datetime import datetime
import io
import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api.dependencies import get_db
from app.db.database import Base
from app.main import app
from app.models.domain import Complaint, FailureCluster, Site
from app.services.failure_analysis_service import FailureAnalysisService


@pytest.fixture()
def isolated_client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    db = TestingSessionLocal()

    site = Site(
        site_id="site-aundh-test",
        site_label="Aundh-Baner - Baner market area",
        latitude=18.5582,
        longitude=73.7849,
        ward="Aundh-Baner",
        data_truth="SYNTHETIC_DATA",
    )
    db.add(site)

    cluster = FailureCluster(
        cluster_id="cluster-aundh-test",
        title="Traffic Disruption Cluster - Aundh-Baner",
        complaint_count=4,
        incident_count=2,
        confidence=0.594,
        status="CONFIRMED",
        site_id=site.site_id,
        centroid_lat=18.5578,
        centroid_lon=73.7852,
        spatial_radius_m=1270.0,
        time_range_start=datetime(2026, 6, 1, 10, 0, 0),
        time_range_end=datetime(2026, 8, 1, 10, 0, 0),
        categories=["WATERLOGGING", "DRAINAGE", "TRAFFIC_DISRUPTION"],
        severity_distribution={"HIGH": 2, "MEDIUM": 2},
        data_truth="MODEL_ESTIMATION",
    )
    db.add(cluster)

    for i in range(4):
        db.add(
            Complaint(
                complaint_id=f"comp-{i}",
                title="Waterlogging on Baner road",
                description="Heavy waterlogging and blocked storm drain",
                incident_type="WATERLOGGING",
                category="WATERLOGGING",
                reported_at=datetime(2026, 7, 1 + i, 9, 0, 0),
                latitude=18.5578 + i * 0.0001,
                longitude=73.7852,
                ward="Aundh-Baner",
                severity="HIGH" if i < 2 else "MEDIUM",
                status="CLUSTERED",
                site_id=site.site_id,
                cluster_id=cluster.cluster_id,
                data_truth="REAL_DATA",
            )
        )
    db.commit()

    case = FailureAnalysisService(db).create_case_from_cluster(cluster.cluster_id)
    assert case is not None
    assert case.title == "Waterlogging — Aundh-Baner"
    cluster_id = cluster.cluster_id
    case_id = case.case_id
    db.close()

    with TestClient(app) as client:
        yield client, cluster_id, case_id

    app.dependency_overrides.clear()
    engine.dispose()
    try:
        os.remove(db_path)
    except OSError:
        pass


def test_full_connected_case_workflow(isolated_client):
    client, cluster_id, case_id = isolated_client

    # 1. Complete case retrieval resolves via cluster_id too
    r_complete = client.get(f"/api/v1/cases/{cluster_id}/complete")
    assert r_complete.status_code == 200
    complete = r_complete.json()
    assert complete["case"]["title"] == "Waterlogging — Aundh-Baner"
    assert len(complete["interventions"]) == 8

    # 2. resolve_case works on constraints, analyze, simulate
    r_const = client.post(
        f"/api/v1/cases/{cluster_id}/constraints",
        json={"budget_limit": 900000, "available_workers": 10},
    )
    assert r_const.status_code == 200

    r_analyze = client.post(f"/api/v1/cases/{cluster_id}/analyze")
    assert r_analyze.status_code == 200
    assert len(r_analyze.json()["ranked_interventions"]) == 8

    upgrade_opt = next(
        i for i in complete["interventions"] if i["title"] == "Drain Capacity Upgrade"
    )
    r_sim = client.post(
        f"/api/v1/cases/{cluster_id}/simulate",
        json={
            "intervention_id": upgrade_opt["intervention_id"],
            "budget": int(upgrade_opt["estimated_cost"] + 100000),
            "deadline_days": 20,
            "workers": 10,
        },
    )
    assert r_sim.status_code == 200
    assert r_sim.json()["feasibility"] == "FEASIBLE", f"Sim failed: {r_sim.json()}"

    # 3. Accepting option persists decision, approved plan, and visible work order + tasks
    r_plan = client.post(
        f"/api/v1/cases/{cluster_id}/plan/{upgrade_opt['intervention_id']}",
        json={"rationale": "Approved for monsoon preparedness"},
    )
    assert r_plan.status_code == 200
    assert r_plan.json()["approval_state"] == "APPROVED"

    r_complete_after_plan = client.get(f"/api/v1/cases/{cluster_id}/complete")
    assert r_complete_after_plan.status_code == 200
    after_plan = r_complete_after_plan.json()
    assert after_plan["work_order"] is not None
    assert after_plan["decision"]["selected_intervention_id"] == upgrade_opt["intervention_id"]
    tasks = after_plan["tasks"]
    assert len(tasks) > 0
    wo_id = after_plan["work_order"]["work_order_id"]

    # 4. Task start, delay (replan), and complete persist
    r_start = client.post(f"/api/v1/execution/tasks/{tasks[0]['task_id']}/start")
    assert r_start.status_code == 200
    assert r_start.json()["status"] == "IN_PROGRESS"

    r_delay = client.post(
        f"/api/v1/execution/tasks/{tasks[0]['task_id']}/delay",
        json={"reason": "Heavy rain", "hours": 12},
    )
    assert r_delay.status_code == 200
    assert r_delay.json()["replan_event"]["reason"] == "Heavy rain"

    for t in tasks:
        r_done = client.post(f"/api/v1/execution/tasks/{t['task_id']}/complete", json={"notes": "Completed"})
        assert r_done.status_code == 200

    # 5. Multipart image evidence upload + verification + human review
    fake_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 10240
    r_upload = client.post(
        "/api/v1/execution/evidence/upload",
        data={
            "work_order_id": wo_id,
            "task_id": tasks[0]["task_id"],
            "evidence_type": "POST_EXECUTION_IMAGE",
            "notes": "Outlet cleared and flow verified",
            "source": "Device Upload",
            "comparison_phase": "AFTER",
            "gps_provided": "false",
        },
        files={"file": ("aundh_baner_drain_after.png", io.BytesIO(fake_png), "image/png")},
    )
    assert r_upload.status_code == 200
    ev_data = r_upload.json()
    assert ev_data["visual_change"] == "SUBMITTED_FOR_REVIEW"
    assert ev_data["image_url"].startswith("/uploads/evidence/")

    r_verify = client.post(
        f"/api/v1/execution/work-orders/{wo_id}/verify",
        json={"verified_by": "municipal_engineer"},
    )
    assert r_verify.status_code == 200
    ver_id = r_verify.json()["verification_id"]
    assert r_verify.json()["status"] == "VERIFIED"

    r_review = client.post(
        f"/api/v1/execution/verifications/{ver_id}/review",
        json={"decision": "APPROVE", "reviewer_id": "chief_engineer", "notes": "Field photo matches outlet"},
    )
    assert r_review.status_code == 200
    assert r_review.json()["status"] == "VERIFIED"

    # 6. Outcome logging resolves cluster_id -> case_id (previously 404!)
    r_outcome = client.post(
        "/api/v1/outcomes",
        json={
            "case_id": cluster_id,
            "work_order_id": wo_id,
            "observed_at": datetime.utcnow().isoformat(),
            "status": "IMPROVED",
            "trigger_event": "Monsoon 2026 - Phase 1",
            "trigger_event_details": {"simulated": True, "rainfall_mm_per_hr": 45},
            "observed_conditions": {"before_complaints": 4, "after_complaints": 0},
            "complaints_during_event": 0,
            "notes": "Simulated trigger observation passed",
        },
    )
    assert r_outcome.status_code == 200
    assert r_outcome.json()["case_id"] == case_id

    # 7. Lesson creation, human approval, and verified Infrastructure Memory save + search
    r_lesson = client.post(
        f"/api/v1/outcomes/cases/{cluster_id}/learnings",
        json={
            "title": "Upstream inlet sizing governs Aundh-Baner ponding",
            "description": "Capacity upgrade resolved simulated peak burst where cleaning alone recurred in 90 days.",
            "intervention_type": "capacity_increase",
            "recommendations": ["Prioritize capacity upgrade over repeat desilting"],
            "evidence_ids": [ev_data["evidence_id"]],
        },
    )
    assert r_lesson.status_code == 200
    learning_id = r_lesson.json()["learning_id"]

    r_approve_lesson = client.patch(
        f"/api/v1/outcomes/learnings/{learning_id}",
        json={"action": "APPROVE"},
    )
    assert r_approve_lesson.status_code == 200
    assert r_approve_lesson.json()["learning_type"] == "verified_lesson"
    assert r_approve_lesson.json()["data_truth"] == "EVIDENCE"

    r_mem_save = client.post(
        f"/api/v1/outcomes/cases/{cluster_id}/memory/save",
        json={"reviewer": "chief_engineer", "notes": "Verified post-monsoon simulation"},
    )
    assert r_mem_save.status_code == 200
    assert r_mem_save.json()["verified"] is True
    assert r_mem_save.json()["verification_status"] == "VERIFIED"

    r_mem_search = client.get("/api/v1/outcomes/memory/search", params={"q": "Aundh-Baner"})
    assert r_mem_search.status_code == 200
    assert len(r_mem_search.json()["results"]) >= 1
    assert r_mem_search.json()["results"][0]["verified"] is True
