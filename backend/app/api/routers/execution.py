"""Router for execution and verification endpoints."""
from datetime import datetime
from pathlib import Path
import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Body, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.services.execution_service import ExecutionService
from app.services.verification_service import VerificationService
from app.schemas.api_schemas import (
    WorkOrderResponse, TaskResponse, TaskUpdateRequest,
    ExecutionEventResponse, ReplanEventResponse, ApprovalRequest,
    FieldEvidenceRequest, FieldEvidenceResponse, VerificationResponse,
    ResolutionPlanResponse, TaskDelayResponse
)

router = APIRouter(prefix="/execution", tags=["execution"])

@router.post("/plans/{plan_id}/approve", response_model=ResolutionPlanResponse)
def approve_plan(plan_id: str, req: ApprovalRequest, db: Session = Depends(get_db)):
    """Human approval for a resolution plan."""
    service = ExecutionService(db)
    if req.decision.upper() == "APPROVED":
        plan = service.approve_plan(plan_id, req.approved_by)
    else:
        plan = service.reject_plan(plan_id, req.approved_by)
        
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan

@router.post("/plans/{plan_id}/work-order", response_model=WorkOrderResponse)
def create_work_order(plan_id: str, db: Session = Depends(get_db)):
    """Dispatch an approved plan into a work order."""
    service = ExecutionService(db)
    wo = service.create_work_order(plan_id)
    if not wo:
        raise HTTPException(status_code=400, detail="Plan not found or not approved")
    return wo

@router.get("/work-orders", response_model=list[WorkOrderResponse])
def list_work_orders(db: Session = Depends(get_db)):
    """Get all work orders."""
    from app.models.domain import WorkOrder
    return db.query(WorkOrder).order_by(WorkOrder.created_at.desc()).all()

@router.get("/work-orders/{work_order_id}", response_model=WorkOrderResponse)
def get_work_order(work_order_id: str, db: Session = Depends(get_db)):
    """Get work order details."""
    service = ExecutionService(db)
    wo = service.get_work_order(work_order_id)
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")
    return wo

@router.get("/work-orders/{work_order_id}/tasks", response_model=list[TaskResponse])
def get_tasks(work_order_id: str, db: Session = Depends(get_db)):
    """Get all tasks for a work order."""
    service = ExecutionService(db)
    return service.get_tasks(work_order_id)

@router.post("/tasks/{task_id}/start", response_model=TaskResponse)
def start_task(task_id: str, db: Session = Depends(get_db)):
    """Start execution of a task."""
    service = ExecutionService(db)
    task = service.start_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: str, notes: str = Body(None, embed=True), db: Session = Depends(get_db)):
    """Mark a task as complete."""
    service = ExecutionService(db)
    task = service.complete_task(task_id, notes)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.post("/tasks/{task_id}/delay", response_model=TaskDelayResponse)
def delay_task(
    task_id: str, 
    reason: str = Body(..., embed=True),
    hours: float = Body(0, embed=True),
    db: Session = Depends(get_db)
):
    """Report a delay/blockage on a task. Triggers dynamic replanning."""
    service = ExecutionService(db)
    result = service.delay_task(task_id, reason, hours)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return {
        "task": result["task"],
        "replan_event": result["replan"]
    }

@router.get("/work-orders/{work_order_id}/events", response_model=list[ExecutionEventResponse])
def get_execution_events(work_order_id: str, db: Session = Depends(get_db)):
    """Get the execution audit trail."""
    service = ExecutionService(db)
    return service.get_execution_events(work_order_id)

@router.get("/work-orders/{work_order_id}/replans", response_model=list[ReplanEventResponse])
def get_replan_events(work_order_id: str, db: Session = Depends(get_db)):
    """Get dynamic replanning events."""
    service = ExecutionService(db)
    return service.get_replan_events(work_order_id)

# ─────────────────────────────────────────────────────────────
# Verification
# ─────────────────────────────────────────────────────────────

@router.post("/evidence", response_model=FieldEvidenceResponse)
def submit_evidence(req: FieldEvidenceRequest, db: Session = Depends(get_db)):
    """Submit field evidence (photos/GPS) for a task/work order."""
    service = VerificationService(db)
    evidence = service.submit_field_evidence(
        work_order_id=req.work_order_id,
        latitude=req.latitude,
        longitude=req.longitude,
        captured_at=req.captured_at,
        task_id=req.task_id,
        image_url=req.image_url,
        metadata_info=req.metadata_info,
    )
    if not evidence:
        raise HTTPException(status_code=400, detail="Work order not found")
    return evidence

@router.get("/work-orders/{work_order_id}/evidence", response_model=list[FieldEvidenceResponse])
def get_evidence(work_order_id: str, db: Session = Depends(get_db)):
    """Get all field evidence for a work order."""
    service = VerificationService(db)
    return service.get_evidence(work_order_id)

@router.post("/evidence/upload", response_model=FieldEvidenceResponse)
async def upload_evidence_file(
    work_order_id: str = Form(...),
    file: UploadFile = File(...),
    task_id: Optional[str] = Form(None),
    evidence_type: str = Form("POST_EXECUTION_IMAGE"),
    captured_at: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    gps_provided: bool = Form(False),
    notes: str = Form(""),
    source: str = Form("Device Upload"),
    comparison_phase: str = Form("AFTER"),
    client_metadata: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    """Persist an uploaded field evidence image and record deterministic quality/heuristic metadata."""
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty")

    upload_dir = Path(__file__).resolve().parents[3] / "uploads" / "evidence"
    upload_dir.mkdir(parents=True, exist_ok=True)
    orig_name = Path(file.filename or "evidence.jpg").name
    safe_name = "".join(ch if ch.isalnum() or ch in "._-" else "_" for ch in orig_name)
    stored_name = f"{uuid.uuid4().hex[:12]}_{safe_name}"
    dest_path = upload_dir / stored_name
    dest_path.write_bytes(contents)

    parsed_client_meta = {}
    if client_metadata:
        try:
            parsed_client_meta = json.loads(client_metadata)
        except Exception:
            parsed_client_meta = {}

    width = parsed_client_meta.get("width")
    height = parsed_client_meta.get("height")
    exif_present = parsed_client_meta.get("exif_present", False)
    software = parsed_client_meta.get("software")

    # Attempt basic PIL inspection if Pillow is installed (never fails upload if absent)
    try:
        from PIL import Image
        import io as _io
        with Image.open(_io.BytesIO(contents)) as im:
            width, height = im.size
            exif = im.getexif()
            if exif and len(exif) > 0:
                exif_present = True
                sw = exif.get(305)  # Software tag
                if sw:
                    software = str(sw)
    except Exception:
        pass

    # Deterministic heuristic scoring (explicitly NOT definitive AI authenticity proof)
    size_kb = round(len(contents) / 1024, 1)
    quality_status = "PASS" if (not width or (width >= 320 and height >= 240)) and size_kb >= 8 else "LOW_RESOLUTION"
    ai_heuristic_prob = 0.12
    if not exif_present:
        ai_heuristic_prob += 0.22
    if software and any(t in str(software).lower() for t in ("photoshop", "midjourney", "dall-e", "stable diffusion")):
        ai_heuristic_prob += 0.45
    ai_heuristic_prob = round(min(0.95, ai_heuristic_prob), 2)

    parsed_dt = datetime.utcnow()
    if captured_at:
        try:
            parsed_dt = datetime.fromisoformat(captured_at.replace("Z", "+00:00"))
        except Exception:
            parsed_dt = datetime.utcnow()

    metadata_info = {
        "filename": orig_name,
        "mime_type": file.content_type or "image/jpeg",
        "size_bytes": len(contents),
        "size_kb": size_kb,
        "width": width,
        "height": height,
        "exif_present": exif_present,
        "software": software,
        "gps_provided": bool(gps_provided and latitude is not None and longitude is not None),
        "source": source,
        "comparison_phase": comparison_phase,
        "notes": notes,
        "evidence_type": evidence_type,
        "quality_check": quality_status,
        "ai_heuristic_probability": ai_heuristic_prob,
        "ai_heuristic_note": "Probabilistic heuristic indicator only; cannot prove AI generation or authenticity. Human review required.",
    }

    service = VerificationService(db)
    evidence = service.submit_field_evidence(
        work_order_id=work_order_id,
        latitude=float(latitude) if (gps_provided and latitude is not None) else 0.0,
        longitude=float(longitude) if (gps_provided and longitude is not None) else 0.0,
        captured_at=parsed_dt,
        task_id=task_id or None,
        image_url=f"/uploads/evidence/{stored_name}",
        file_path=str(dest_path),
        metadata_info=metadata_info,
    )
    if not evidence:
        raise HTTPException(status_code=400, detail="Work order not found")
    return evidence


@router.delete("/evidence/{evidence_id}")
def delete_evidence(evidence_id: str, db: Session = Depends(get_db)):
    """Remove an uploaded field evidence record (supports remove/replace)."""
    from app.models.domain import FieldEvidence
    ev = db.query(FieldEvidence).filter(FieldEvidence.evidence_id == evidence_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Field evidence not found")
    db.delete(ev)
    db.commit()
    return {"status": "deleted", "evidence_id": evidence_id}


@router.post("/work-orders/{work_order_id}/verify", response_model=VerificationResponse)
def verify_work_order(
    work_order_id: str, 
    verified_by: str = Body(..., embed=True),
    db: Session = Depends(get_db)
):
    """Run automated integrity verification on completed work."""
    service = VerificationService(db)
    verification = service.verify_work_order(work_order_id, verified_by)
    if not verification:
        raise HTTPException(status_code=404, detail="Work order not found")
    return verification


@router.post("/verifications/{verification_id}/review", response_model=VerificationResponse)
def review_verification(
    verification_id: str,
    decision: str = Body(..., embed=True),
    reviewer_id: str = Body("municipal_engineer", embed=True),
    notes: str = Body("", embed=True),
    db: Session = Depends(get_db),
):
    """Human review decision (APPROVE or REJECT) on field evidence verification."""
    service = VerificationService(db)
    verification = service.manual_verify(verification_id, decision, reviewer_id, notes)
    if not verification:
        raise HTTPException(status_code=404, detail="Verification not found")
    return verification
