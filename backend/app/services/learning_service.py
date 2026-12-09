"""
Learning Service.

Handles:
- Extracting insights from Prediction vs Reality comparisons
- Updating system confidence in hypotheses/interventions
- Generating and updating Infrastructure Memory for sites
"""

import logging
from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models.domain import (
    LearningRecord, InfrastructureMemory, Site, FailureCase,
    WorkOrder, OutcomeObservation, PredictionRealityComparison,
    Complaint, InterventionOption
)
from app.models.enums import DataTruth, PredictionComparison, OutcomeStatus

logger = logging.getLogger(__name__)


class LearningService:
    """Service for long-term learning and infrastructure memory."""

    def __init__(self, db: Session):
        self.db = db

    def generate_learning(self, comparison_id: str) -> Optional[LearningRecord]:
        """Generate a learning record from a prediction comparison."""
        comp = self.db.query(PredictionRealityComparison).filter(
            PredictionRealityComparison.comparison_id == comparison_id
        ).first()

        if not comp:
            return None
            
        case = self.db.query(FailureCase).filter(FailureCase.case_id == comp.case_id).first()
        if not case:
            return None

        # Find the intervention
        pred = self.db.query(InterventionOption).join(
            WorkOrder, WorkOrder.intervention_id == InterventionOption.intervention_id
        ).join(
            OutcomeObservation, OutcomeObservation.work_order_id == WorkOrder.work_order_id
        ).filter(
            OutcomeObservation.outcome_id == comp.outcome_id
        ).first()
        
        intervention_type = pred.intervention_type if pred else None
        
        # Determine learning type and logic
        title = ""
        desc = ""
        effectiveness = None
        recommendations = []
        
        if comp.comparison_result == PredictionComparison.MATCHED.value:
            if comp.predicted_metric == "recurrence_probability" and comp.predicted_value < 0.5:
                # Intervention worked as predicted
                title = "Intervention Success Validated"
                desc = f"The {intervention_type or 'intervention'} successfully prevented recurrence as predicted."
                effectiveness = 0.9
                recommendations.append(f"Increase confidence for {intervention_type} in similar terrain/drainage contexts.")
            else:
                title = "Prediction Model Validated"
                desc = "The model correctly predicted the outcome metric."
        else:
            if comp.predicted_metric == "recurrence_probability" and comp.predicted_value < 0.5:
                # Expected success, but failed
                title = "Intervention Underperformance"
                desc = f"The {intervention_type or 'intervention'} failed to prevent recurrence despite positive prediction."
                effectiveness = 0.2
                recommendations.append(f"Review capacity assumptions for {intervention_type}.")
                recommendations.append("Consider upgrading to a higher-tier intervention for this site.")
            
        learning = LearningRecord(
            case_id=comp.case_id,
            site_id=case.site_id,
            comparison_id=comparison_id,
            learning_type="intervention_effectiveness",
            title=title or "Outcome Analysis",
            description=desc,
            intervention_type=intervention_type,
            effectiveness_rating=effectiveness,
            recommendations=recommendations,
            data_truth=DataTruth.MODEL_ESTIMATION.value,
        )
        self.db.add(learning)
        
        # Update site memory
        if case.site_id:
            self.update_site_memory(case.site_id)
            
        self.db.commit()
        return learning

    def update_site_memory(self, site_id: str) -> InfrastructureMemory:
        """Create or update the comprehensive long-term memory for a site."""
        site = self.db.query(Site).filter(Site.site_id == site_id).first()
        if not site:
            raise ValueError(f"Site {site_id} not found")
            
        memory = self.db.query(InfrastructureMemory).filter(
            InfrastructureMemory.site_id == site_id
        ).first()
        
        if not memory:
            memory = InfrastructureMemory(
                site_id=site_id,
                title=f"Infrastructure Memory: {site.site_label}",
                total_complaints=0,
                total_cases=0,
                total_interventions=0,
                total_recurrences=0,
            )
            self.db.add(memory)
            
        # Aggregate stats
        complaints = self.db.query(Complaint).filter(Complaint.site_id == site_id).all()
        cases = self.db.query(FailureCase).filter(FailureCase.site_id == site_id).all()
        
        memory.total_complaints = len(complaints)
        memory.total_cases = len(cases)
        
        if complaints:
            latest = max(c.reported_at for c in complaints if c.reported_at)
            memory.last_incident_at = latest
            
        # Analyze interventions and outcomes
        successful = []
        failed = []
        timeline = []
        
        for case in cases:
            timeline.append({
                "date": case.created_at.isoformat(),
                "type": "CASE_CREATED",
                "title": case.title,
                "case_id": case.case_id
            })
            
            # Find work orders
            wos = self.db.query(WorkOrder).filter(WorkOrder.case_id == case.case_id).all()
            for wo in wos:
                memory.total_interventions += 1
                if wo.actual_end:
                    memory.last_intervention_at = max(
                        memory.last_intervention_at or wo.actual_end, 
                        wo.actual_end
                    )
                    
                timeline.append({
                    "date": (wo.actual_start or wo.created_at).isoformat(),
                    "type": "WORK_ORDER",
                    "title": wo.title,
                    "status": wo.status
                })
                
            # Find outcomes
            outcomes = self.db.query(OutcomeObservation).filter(OutcomeObservation.case_id == case.case_id).all()
            for out in outcomes:
                if out.status == OutcomeStatus.RECURRENCE.value:
                    memory.total_recurrences += 1
                    
                # Try to link to a work order
                wo = next((w for w in wos if w.work_order_id == out.work_order_id), None)
                if wo:
                    intervention = self.db.query(InterventionOption).filter(
                        InterventionOption.intervention_id == wo.intervention_id
                    ).first()
                    
                    inv_type = intervention.intervention_type if intervention else "Unknown"
                    
                    if out.status == OutcomeStatus.IMPROVED.value:
                        successful.append({
                            "type": inv_type,
                            "date": out.observed_at.isoformat(),
                            "case_id": case.case_id
                        })
                    elif out.status == OutcomeStatus.RECURRENCE.value:
                        failed.append({
                            "type": inv_type,
                            "date": out.observed_at.isoformat(),
                            "case_id": case.case_id
                        })
                        
        memory.successful_interventions = successful
        memory.failed_interventions = failed
        
        # Extract patterns
        patterns = []
        if len(failed) >= 2 and all(f["type"] == failed[0]["type"] for f in failed):
            patterns.append(f"Repeated failure of '{failed[0]['type']}' intervention at this location.")
            
        if memory.total_recurrences > 0:
            patterns.append(f"Site exhibits chronic recurrence ({memory.total_recurrences} observed).")
            
        memory.learned_patterns = patterns
        
        # Sort timeline
        memory.timeline = sorted(timeline, key=lambda x: x["date"], reverse=True)
        
        # Generate summary
        summary = (
            f"Site with {memory.total_complaints} total complaints and {memory.total_cases} investigated cases. "
            f"History of {memory.total_interventions} interventions. "
        )
        if memory.total_recurrences > 0:
            summary += f"High recurrence risk verified by {memory.total_recurrences} field observations."
        elif successful:
            summary += "Recent interventions show successful stabilization."
            
        memory.summary = summary
        memory.updated_at = datetime.utcnow()
        
        self.db.commit()
        return memory

    def get_memory(self, site_id: str) -> Optional[InfrastructureMemory]:
        return self.db.query(InfrastructureMemory).filter(
            InfrastructureMemory.site_id == site_id
        ).first()

    def get_learnings(self, case_id: str) -> list[LearningRecord]:
        from app.services.failure_analysis_service import FailureAnalysisService
        case = FailureAnalysisService(self.db).get_case(case_id)
        resolved_id = case.case_id if case else case_id
        return self.db.query(LearningRecord).filter(
            LearningRecord.case_id == resolved_id
        ).order_by(LearningRecord.created_at.desc()).all()

    def save_verified_memory(
        self,
        case_id: str,
        reviewer: str = "municipal_engineer",
        notes: Optional[str] = None,
    ) -> dict:
        """Persist case knowledge into InfrastructureMemory, gating VERIFIED status on field verification."""
        from app.services.failure_analysis_service import FailureAnalysisService
        from app.models.domain import Verification, HistoricalIncident

        case = FailureAnalysisService(self.db).get_case(case_id)
        if not case:
            raise ValueError("Case not found")
        if not case.site_id:
            raise ValueError("Case has no associated site")

        wos = self.db.query(WorkOrder).filter(WorkOrder.case_id == case.case_id).all()
        wo_ids = [w.work_order_id for w in wos]
        verified_record = None
        if wo_ids:
            verified_record = (
                self.db.query(Verification)
                .filter(
                    Verification.work_order_id.in_(wo_ids),
                    Verification.status == "VERIFIED",
                )
                .order_by(Verification.verified_at.desc())
                .first()
            )

        memory = self.update_site_memory(case.site_id)

        # Incorporate approved lessons and historical recurrence intervals
        approved_lessons = (
            self.db.query(LearningRecord)
            .filter(
                LearningRecord.case_id == case.case_id,
                LearningRecord.learning_type == "verified_lesson",
            )
            .all()
        )
        patterns = list(memory.learned_patterns or [])
        for lesson in approved_lessons:
            tag = f"[VERIFIED LESSON] {lesson.title}"
            if tag not in patterns:
                patterns.append(tag)
        if notes:
            note_tag = f"[REVIEWER NOTE · {reviewer}] {notes}"
            if note_tag not in patterns:
                patterns.append(note_tag)

        hist = (
            self.db.query(HistoricalIncident)
            .filter(HistoricalIncident.case_id == case.case_id)
            .all()
        )
        intervals = [h.recurrence_after_days for h in hist if h.recurrence_after_days is not None]
        if intervals:
            memory.recurrence_intervals = intervals

        memory.learned_patterns = patterns
        verification_status = "VERIFIED" if verified_record else "PROVISIONAL"
        if verified_record and not (memory.summary or "").startswith("[VERIFIED]"):
            memory.summary = f"[VERIFIED] {memory.summary}"

        memory.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(memory)

        return {
            "memory": memory,
            "verification_status": verification_status,
            "verified": bool(verified_record),
            "verified_by": verified_record.verified_by if verified_record else None,
        }

    def create_lesson(
        self,
        case_id: str,
        title: str,
        description: str,
        intervention_type: Optional[str] = None,
        recommendations: Optional[list[str]] = None,
        evidence_ids: Optional[list[str]] = None,
        data_truth: str = DataTruth.MODEL_ESTIMATION.value,
        learning_type: str = "proposed_lesson",
    ) -> Optional[LearningRecord]:
        """Create a candidate or investigator-authored lesson record."""
        from app.services.failure_analysis_service import FailureAnalysisService
        case = FailureAnalysisService(self.db).get_case(case_id)
        if not case:
            return None

        record = LearningRecord(
            case_id=case.case_id,
            site_id=case.site_id,
            learning_type=learning_type,
            title=title,
            description=description,
            intervention_type=intervention_type,
            recommendations=recommendations or [],
            evidence_ids=evidence_ids or [],
            data_truth=data_truth,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def review_lesson(
        self,
        learning_id: str,
        action: str,
        title: Optional[str] = None,
        description: Optional[str] = None,
        recommendations: Optional[list[str]] = None,
    ) -> Optional[LearningRecord]:
        """Approve, reject, or edit a lesson learned and sync approved lessons to InfrastructureMemory."""
        record = (
            self.db.query(LearningRecord)
            .filter(LearningRecord.learning_id == learning_id)
            .first()
        )
        if not record:
            return None

        if title is not None:
            record.title = title
        if description is not None:
            record.description = description
        if recommendations is not None:
            record.recommendations = recommendations

        act = action.upper()
        if act == "APPROVE":
            record.learning_type = "verified_lesson"
            record.data_truth = DataTruth.EVIDENCE.value
            record.updated_confidence = 0.9
        elif act == "REJECT":
            record.learning_type = "rejected_lesson"
        elif act == "EDIT":
            if record.learning_type == "rejected_lesson":
                record.learning_type = "proposed_lesson"

        self.db.commit()
        if record.site_id and act == "APPROVE":
            self.update_site_memory(record.site_id)
        self.db.refresh(record)
        return record

    def search_memories(self, query: Optional[str] = None) -> list[dict]:
        """Search institutional memory records across sites and cases."""
        memories = self.db.query(InfrastructureMemory).order_by(
            InfrastructureMemory.updated_at.desc()
        ).all()
        q = (query or "").strip().lower()
        results = []
        for mem in memories:
            site = self.db.query(Site).filter(Site.site_id == mem.site_id).first()
            cases = self.db.query(FailureCase).filter(FailureCase.site_id == mem.site_id).all()
            haystack = " ".join(
                [
                    mem.title or "",
                    mem.summary or "",
                    site.site_label if site else "",
                    site.ward or "" if site else "",
                    " ".join(mem.learned_patterns or []),
                    " ".join(c.title for c in cases),
                ]
            ).lower()
            if q and q not in haystack:
                continue
            results.append({
                "memory_id": mem.memory_id,
                "site_id": mem.site_id,
                "site_label": site.site_label if site else mem.title,
                "ward": site.ward if site else None,
                "title": mem.title,
                "summary": mem.summary,
                "total_complaints": mem.total_complaints,
                "total_cases": mem.total_cases,
                "total_interventions": mem.total_interventions,
                "total_recurrences": mem.total_recurrences,
                "learned_patterns": mem.learned_patterns or [],
                "verified": bool(mem.summary and "[VERIFIED]" in mem.summary),
                "case_ids": [c.case_id for c in cases],
                "updated_at": mem.updated_at.isoformat() if mem.updated_at else None,
            })
        return results
