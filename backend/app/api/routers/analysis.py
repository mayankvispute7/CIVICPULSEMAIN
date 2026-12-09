"""Router for failure case analysis and interventions."""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.services.failure_analysis_service import FailureAnalysisService
from app.services.intervention_engine import InterventionEngine
from app.schemas.api_schemas import (
    FailureCaseResponse, FailureCaseListResponse, EvidenceResponse,
    HypothesisResponse, HistoryResponse, InterventionResponse,
    ConstraintRequest, ConstraintResponse, DecisionAnalysisResponse,
    PredictionResponse, ResolutionPlanResponse, ApprovalRequest,
    CostOfInactionResponse, CounterfactualResponse, SiteContextResponse,
    CaseCompleteResponse, SimulationRequest, SimulationResponse, SimulationRunResponse
)
from app.models.domain import (
    FailureCase, FailureCluster, Site, Complaint, Evidence, FailureHypothesis,
    HistoricalIncident, Prediction, ReferenceCaseLibrary, InterventionConstraint,
    InterventionOption, DecisionAnalysis, ResolutionPlan, WorkOrder, WorkOrderTask,
    FieldEvidence, Verification, OutcomeObservation, InfrastructureMemory,
    ExecutionEvent, ReplanEvent, PredictionRealityComparison, LearningRecord
)
from app.services.geospatial_service import GeospatialService

router = APIRouter(prefix="/cases", tags=["analysis"])


def resolve_case(case_id: str, db: Session) -> str:
    """Resolve either a case_id or cluster_id into a valid FailureCase.case_id."""
    case = FailureAnalysisService(db).get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case.case_id

@router.post("/from-cluster/{cluster_id}", response_model=FailureCaseResponse)
def create_case_from_cluster(cluster_id: str, db: Session = Depends(get_db)):
    """Create a failure case from a cluster."""
    service = FailureAnalysisService(db)
    case = service.create_case_from_cluster(cluster_id)
    if not case:
        raise HTTPException(status_code=404, detail="Cluster not found or error creating case")
    return case

@router.post("/generate-all", response_model=list[FailureCaseResponse])
def generate_all_cases(db: Session = Depends(get_db)):
    """Auto-generate cases for all confirmed clusters."""
    service = FailureAnalysisService(db)
    return service.create_cases_from_all_clusters()

@router.get("", response_model=FailureCaseListResponse)
def list_cases(db: Session = Depends(get_db)):
    """List all failure cases."""
    service = FailureAnalysisService(db)
    cases = service.get_cases()
    return {"cases": cases, "total": len(cases)}

@router.get("/{case_id}", response_model=FailureCaseResponse)
def get_case(case_id: str, db: Session = Depends(get_db)):
    """Get a specific failure case."""
    service = FailureAnalysisService(db)
    case = service.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case

@router.get("/{case_id}/evidence", response_model=list[EvidenceResponse])
def get_case_evidence(case_id: str, db: Session = Depends(get_db)):
    """Get evidence for a case."""
    service = FailureAnalysisService(db)
    return service.get_case_evidence(case_id)

@router.get("/{case_id}/hypotheses", response_model=list[HypothesisResponse])
def get_case_hypotheses(case_id: str, db: Session = Depends(get_db)):
    """Get root-cause hypotheses for a case."""
    service = FailureAnalysisService(db)
    return service.get_case_hypotheses(case_id)

@router.get("/{case_id}/history", response_model=HistoryResponse)
def get_case_history(case_id: str, db: Session = Depends(get_db)):
    """Get historical incidents and recurrence intervals."""
    service = FailureAnalysisService(db)
    return service.get_case_history(case_id)

@router.get("/{case_id}/site-context", response_model=SiteContextResponse)
def get_case_site_context(case_id: str, level: str = "LOCAL", db: Session = Depends(get_db)):
    """Get spatial context for a case's site."""
    case = FailureAnalysisService(db).get_case(case_id)
    if not case or not case.site_id:
        raise HTTPException(status_code=404, detail="Case or Site not found")
        
    geo_service = GeospatialService(db)
    return geo_service.get_site_context(case.site_id, level)

# ─────────────────────────────────────────────────────────────
# Interventions & Decisions
# ─────────────────────────────────────────────────────────────

@router.post("/{case_id}/interventions/generate", response_model=list[InterventionResponse])
def generate_interventions(case_id: str, db: Session = Depends(get_db)):
    """Generate intervention options for a case."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.generate_interventions(case_id)

@router.get("/{case_id}/interventions", response_model=list[InterventionResponse])
def get_interventions(case_id: str, db: Session = Depends(get_db)):
    """Get existing intervention options."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.get_interventions(case_id)

@router.post("/{case_id}/constraints", response_model=ConstraintResponse)
def apply_constraints(case_id: str, constraints: ConstraintRequest, db: Session = Depends(get_db)):
    """Apply operational constraints to a case."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.apply_constraints(case_id, constraints.model_dump(exclude_unset=True))

@router.post("/{case_id}/analyze", response_model=DecisionAnalysisResponse)
def run_decision_analysis(case_id: str, db: Session = Depends(get_db)):
    """Score and rank interventions based on constraints."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.score_interventions(case_id)

@router.get("/{case_id}/cost-of-inaction", response_model=CostOfInactionResponse)
def get_cost_of_inaction(case_id: str, db: Session = Depends(get_db)):
    """Get the estimated cost of doing nothing."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.compute_cost_of_inaction(case_id)

@router.get("/{case_id}/counterfactual", response_model=CounterfactualResponse)
def get_counterfactual(case_id: str, db: Session = Depends(get_db)):
    """Get counterfactual scenario analysis."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.compute_counterfactual(case_id)

@router.post("/{case_id}/decision", response_model=DecisionAnalysisResponse)
def persist_copilot_decision(
    case_id: str,
    payload: dict = Body(...),
    db: Session = Depends(get_db),
):
    """Persist a Decision Copilot accept or reject decision."""
    resolved_id = resolve_case(case_id, db)
    intervention_id = payload.get("intervention_id")
    decision = payload.get("decision", "ACCEPTED")
    rationale = payload.get("rationale")
    rejected_reasons = payload.get("rejected_reasons") or []
    if not intervention_id:
        raise HTTPException(status_code=400, detail="intervention_id is required")
    service = InterventionEngine(db)
    return service.record_decision(
        case_id=resolved_id,
        intervention_id=intervention_id,
        decision=decision,
        rationale=rationale,
        rejected_reasons=rejected_reasons,
    )


@router.post("/{case_id}/plan/{intervention_id}", response_model=ResolutionPlanResponse)
def create_resolution_plan(
    case_id: str,
    intervention_id: str,
    payload: Optional[dict] = Body(default=None),
    db: Session = Depends(get_db),
):
    """Accept an intervention, persist decision, and generate an approved resolution plan + active work order."""
    resolved_id = resolve_case(case_id, db)
    service = InterventionEngine(db)

    # Ensure baseline/intervention predictions exist
    service.create_predictions(resolved_id)

    rationale = (payload or {}).get("rationale")
    approved_by = (payload or {}).get("approved_by", "municipal_engineer")
    plan = service.create_resolution_plan(
        resolved_id,
        intervention_id,
        approved_by=approved_by,
        decision_rationale=rationale,
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Case or intervention not found")
    return plan

@router.get("/{case_id}/plan", response_model=ResolutionPlanResponse)
def get_resolution_plan(case_id: str, db: Session = Depends(get_db)):
    """Get the active resolution plan for a case."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    plan = service.get_resolution_plan(case_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan

@router.post("/{case_id}/simulate", response_model=SimulationResponse)
def simulate_intervention(case_id: str, request: SimulationRequest, db: Session = Depends(get_db)):
    """Run a deterministic simulation of an intervention."""
    fa_service = FailureAnalysisService(db)
    case = fa_service.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    service = InterventionEngine(db)
    return service.run_simulation(case.case_id, request)

@router.get("/{case_id}/simulation/runs", response_model=list[SimulationRunResponse])
def get_simulation_runs(case_id: str, db: Session = Depends(get_db)):
    """Get history of simulation runs for a case."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.get_simulation_runs(case_id)

@router.post("/{case_id}/simulation/constraints", response_model=DecisionAnalysisResponse)
def update_simulation_constraints(case_id: str, request: SimulationRequest, db: Session = Depends(get_db)):
    """Update constraints and rerun ranking."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    constraints = {}
    if request.budget is not None: constraints["budget_limit"] = request.budget
    if request.deadline_days is not None: 
        from datetime import datetime, timedelta
        constraints["deadline"] = datetime.utcnow() + timedelta(days=request.deadline_days)
    if request.workers is not None: constraints["available_workers"] = request.workers
    if request.excavators is not None: constraints["available_equipment"] = ["excavator"] * request.excavators
    service.apply_constraints(case_id, constraints)
    return service.score_interventions(case_id)

@router.get("/{case_id}/predictions", response_model=list[PredictionResponse])
def get_predictions(case_id: str, db: Session = Depends(get_db)):
    """Get model predictions for the case."""
    case_id = resolve_case(case_id, db)
    service = InterventionEngine(db)
    return service.get_predictions(case_id)

@router.get("/{case_id}/prediction")
def get_baseline_prediction(case_id: str, db: Session = Depends(get_db)):
    """Get the 5-year do-nothing baseline prediction."""
    fa_service = FailureAnalysisService(db)
    case = fa_service.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    service = InterventionEngine(db)
    prediction = service.generate_baseline_prediction(case.case_id)
    if not prediction:
        raise HTTPException(status_code=404, detail="Case prediction not found")
    return prediction

@router.get("/{case_id}/complete", response_model=CaseCompleteResponse)
def get_case_complete(case_id: str, db: Session = Depends(get_db)):
    """Get the completely connected case lifecycle data."""
    fa_service = FailureAnalysisService(db)
    case = fa_service.get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    actual_case_id = case.case_id
        
    cluster = db.query(FailureCluster).filter(FailureCluster.cluster_id == case.cluster_id).first()
    site = db.query(Site).filter(Site.site_id == case.site_id).first() if case.site_id else None
    
    complaints = db.query(Complaint).filter(Complaint.cluster_id == case.cluster_id).all()
    evidence = db.query(Evidence).filter(Evidence.case_id == actual_case_id).all()
    hypotheses = db.query(FailureHypothesis).filter(FailureHypothesis.case_id == actual_case_id).all()
    
    # Use service to get properly formatted history response
    history = fa_service.get_case_history(actual_case_id)
    
    predictions = db.query(Prediction).filter(Prediction.case_id == actual_case_id).all()
    
    intervention_service = InterventionEngine(db)
    baseline_prediction = intervention_service.generate_baseline_prediction(actual_case_id)
    
    # Demo hack for approach_research: Just grab some from library if we can, or empty
    approach_research = db.query(ReferenceCaseLibrary).filter(ReferenceCaseLibrary.problem_type == case.failure_type).all()
    
    constraints = db.query(InterventionConstraint).filter(InterventionConstraint.case_id == actual_case_id).first()
    interventions = db.query(InterventionOption).filter(InterventionOption.case_id == actual_case_id).all()
    
    if not interventions:
        from datetime import datetime, timedelta
        intervention_service.generate_interventions(actual_case_id)
        intervention_service.apply_constraints(actual_case_id, {
            "budget_limit": 800000,
            "deadline": datetime.utcnow() + timedelta(days=30),
            "available_workers": 10
        })
        interventions = db.query(InterventionOption).filter(InterventionOption.case_id == actual_case_id).all()
        constraints = db.query(InterventionConstraint).filter(InterventionConstraint.case_id == actual_case_id).first()
    
    # Get simulations and feedback - can mock or pull from decision analyses
    decision = db.query(DecisionAnalysis).filter(DecisionAnalysis.case_id == actual_case_id).order_by(DecisionAnalysis.created_at.desc()).first()
    
    # We might not have a formal table for officer_feedback in the schema, using mock or empty for now
    officer_feedback = [] 
    simulation_runs = []
    
    roadmap = (
        db.query(ResolutionPlan)
        .filter(ResolutionPlan.case_id == actual_case_id)
        .order_by(ResolutionPlan.created_at.desc())
        .first()
    )
    work_order = (
        db.query(WorkOrder)
        .filter(WorkOrder.case_id == actual_case_id)
        .order_by(WorkOrder.created_at.desc())
        .first()
    )

    tasks = []
    replan_events = []
    execution_events = []
    field_evidence = []
    verification = None

    if work_order:
        tasks = (
            db.query(WorkOrderTask)
            .filter(WorkOrderTask.work_order_id == work_order.work_order_id)
            .order_by(WorkOrderTask.sequence)
            .all()
        )
        replan_events = (
            db.query(ReplanEvent)
            .filter(ReplanEvent.work_order_id == work_order.work_order_id)
            .order_by(ReplanEvent.created_at.desc())
            .all()
        )
        execution_events = (
            db.query(ExecutionEvent)
            .filter(ExecutionEvent.work_order_id == work_order.work_order_id)
            .order_by(ExecutionEvent.timestamp.desc())
            .all()
        )
        field_evidence = (
            db.query(FieldEvidence)
            .filter(FieldEvidence.work_order_id == work_order.work_order_id)
            .order_by(FieldEvidence.captured_at.desc())
            .all()
        )
        verification = (
            db.query(Verification)
            .filter(Verification.work_order_id == work_order.work_order_id)
            .order_by(Verification.created_at.desc())
            .first()
        )

    outcomes = (
        db.query(OutcomeObservation)
        .filter(OutcomeObservation.case_id == actual_case_id)
        .order_by(OutcomeObservation.observed_at.desc())
        .all()
    )
    outcome = outcomes[0] if outcomes else None
    comparisons = (
        db.query(PredictionRealityComparison)
        .filter(PredictionRealityComparison.case_id == actual_case_id)
        .order_by(PredictionRealityComparison.comparison_date.desc())
        .all()
    )
    learnings = (
        db.query(LearningRecord)
        .filter(LearningRecord.case_id == actual_case_id)
        .order_by(LearningRecord.created_at.desc())
        .all()
    )
    memory = (
        db.query(InfrastructureMemory)
        .filter(InfrastructureMemory.site_id == case.site_id)
        .first()
        if case.site_id
        else None
    )

    return {
        "case": case,
        "cluster": cluster,
        "site": site,
        "complaints": complaints,
        "evidence": evidence,
        "failure_hypothesis": hypotheses,
        "history": history,
        "prediction": baseline_prediction,
        "predictions": predictions,
        "approach_research": approach_research,
        "constraints": constraints,
        "interventions": interventions,
        "simulation_runs": simulation_runs,
        "officer_feedback": officer_feedback,
        "decision": decision,
        "roadmap": roadmap,
        "work_order": work_order,
        "tasks": tasks,
        "replan_events": replan_events,
        "execution_events": execution_events,
        "field_evidence": field_evidence,
        "verification": verification,
        "outcome": outcome,
        "outcomes": outcomes,
        "comparisons": comparisons,
        "learnings": learnings,
        "memory": memory,
    }


@router.post("/{case_id}/reset-demo")
def reset_demo(case_id: str, db: Session = Depends(get_db)):
    """Reset workflow execution/verification/outcome records for this case back to INVESTIGATING."""
    resolved_id = resolve_case(case_id, db)
    case = db.query(FailureCase).filter(FailureCase.case_id == resolved_id).first()

    wos = db.query(WorkOrder).filter(WorkOrder.case_id == resolved_id).all()
    wo_ids = [w.work_order_id for w in wos]

    db.query(LearningRecord).filter(LearningRecord.case_id == resolved_id).delete(synchronize_session=False)
    db.query(PredictionRealityComparison).filter(PredictionRealityComparison.case_id == resolved_id).delete(synchronize_session=False)
    db.query(OutcomeObservation).filter(OutcomeObservation.case_id == resolved_id).delete(synchronize_session=False)

    if wo_ids:
        db.query(Verification).filter(Verification.work_order_id.in_(wo_ids)).delete(synchronize_session=False)
        db.query(FieldEvidence).filter(FieldEvidence.work_order_id.in_(wo_ids)).delete(synchronize_session=False)
        db.query(ReplanEvent).filter(ReplanEvent.work_order_id.in_(wo_ids)).delete(synchronize_session=False)
        db.query(ExecutionEvent).filter(ExecutionEvent.work_order_id.in_(wo_ids)).delete(synchronize_session=False)
        db.query(WorkOrderTask).filter(WorkOrderTask.work_order_id.in_(wo_ids)).delete(synchronize_session=False)
        db.query(WorkOrder).filter(WorkOrder.work_order_id.in_(wo_ids)).delete(synchronize_session=False)

    db.query(ResolutionPlan).filter(ResolutionPlan.case_id == resolved_id).delete(synchronize_session=False)
    db.query(DecisionAnalysis).filter(DecisionAnalysis.case_id == resolved_id).delete(synchronize_session=False)
    db.query(InterventionOption).filter(InterventionOption.case_id == resolved_id).update({"selected": False})
    if case:
        case.status = "INVESTIGATING"
        if case.site_id:
            db.query(InfrastructureMemory).filter(InfrastructureMemory.site_id == case.site_id).delete(synchronize_session=False)
    db.commit()
    return {"status": "success", "message": "Case workflow state reset to INVESTIGATING"}

