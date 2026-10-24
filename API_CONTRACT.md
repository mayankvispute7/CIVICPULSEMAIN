# CIVIC PULSE — API CONTRACT

Version: 1.0
Status: ACTIVE

This document is the communication contract between backend and frontend.

The frontend MUST NOT invent backend fields.

The backend MUST NOT silently change response structures.

---

# 1. GENERAL API RULES

Base URL:

Configured through environment variable.

Example:

NEXT_PUBLIC_API_URL=http://localhost:8000

Production URL must also come from environment configuration.

---

# 2. RESPONSE FORMAT

Successful responses should use:

{
  "success": true,
  "data": {},
  "meta": {}
}

Errors should use:

{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": {}
  }
}

---

# 3. IDENTIFIERS

All resources use stable IDs.

Examples:

complaint_id
cluster_id
case_id
site_id
evidence_id
intervention_id
work_order_id
task_id
verification_id
outcome_id

Frontend must store and use IDs.

Do not use names as identifiers.

---

# 4. HEALTH

GET /health

Response:

{
  "success": true,
  "data": {
    "status": "ok",
    "version": "1.0"
  }
}

---

# 5. COMPLAINT INGESTION

POST /api/v1/complaints/ingest

Input:

multipart/form-data

Fields:

file

Optional:

source
report_date

Response:

{
  "success": true,
  "data": {
    "ingestion_id": "ING-001",
    "complaint_count": 148,
    "status": "completed"
  }
}

---

# 6. EXTRACTED COMPLAINTS

GET /api/v1/complaints

Optional filters:

status
date_from
date_to
incident_type
site_id
cluster_id

Response:

{
  "success": true,
  "data": {
    "items": [],
    "total": 148
  }
}

Complaint object:

{
  "complaint_id": "CMP-001",
  "title": "Waterlogging near FC Road",
  "description": "...",
  "incident_type": "WATERLOGGING",
  "severity": 4,
  "reported_at": "...",
  "latitude": 18.5204,
  "longitude": 73.8567,
  "site_id": "SITE-001",
  "cluster_id": "FC-007",
  "data_truth": "SYNTHETIC"
}

---

# 7. CLUSTERS

GET /api/v1/clusters

Response:

{
  "success": true,
  "data": {
    "items": [],
    "total": 18
  }
}

Cluster object:

{
  "cluster_id": "FC-007",
  "title": "Recurring Waterlogging",
  "complaint_count": 18,
  "incident_count": 4,
  "confidence": 0.86,
  "incident_type": "WATERLOGGING",
  "site_id": "SITE-001",
  "status": "OPEN"
}

---

# 8. CLUSTER DETAILS

GET /api/v1/clusters/{cluster_id}

Must return:

- cluster summary
- complaints
- incidents
- site
- fingerprint
- history
- evidence
- failure chain
- intervention options
- decision readiness
- execution state
- outcome state

---

# 9. FAILURE FINGERPRINT

GET /api/v1/cases/{case_id}/fingerprint

Example:

{
  "case_id": "CASE-007",
  "failure_type": "RECURRING_WATERLOGGING",
  "confidence": 0.86,
  "hypotheses": [
    {
      "hypothesis_id": "HYP-001",
      "title": "Drainage capacity/connectivity constraint",
      "confidence": 0.86,
      "evidence_ids": [
        "EV-001",
        "EV-004"
      ]
    }
  ],
  "factors": [
    "terrain_accumulation",
    "rainfall",
    "drainage_constraint"
  ]
}

---

# 10. FAILURE CHAIN

GET /api/v1/cases/{case_id}/failure-chain

Response:

{
  "nodes": [],
  "edges": []
}

Node:

{
  "node_id": "NODE-001",
  "type": "RAINFALL",
  "label": "Heavy rainfall",
  "confidence": 0.92,
  "evidence_ids": [
    "EV-001"
  ]
}

---

# 11. HISTORY

GET /api/v1/sites/{site_id}/history

Response:

{
  "site_id": "SITE-001",
  "timeline": [
    {
      "date": "...",
      "type": "COMPLAINT",
      "reference_id": "CMP-001",
      "title": "Waterlogging reported"
    },
    {
      "date": "...",
      "type": "INTERVENTION",
      "reference_id": "INT-001",
      "title": "Drain cleaning"
    }
  ]
}

---

# 12. SITE CONTEXT

GET /api/v1/sites/{site_id}/context

Response should include:

- site
- nearby complaints
- roads
- drainage
- terrain
- buildings
- critical facilities
- rainfall
- land cover
- satellite observations

Use progressive levels:

site
local
catchment
corridor
neighborhood

---

# 13. EVIDENCE

GET /api/v1/cases/{case_id}/evidence

Evidence object:

{
  "evidence_id": "EV-001",
  "type": "RAINFALL",
  "title": "High rainfall event",
  "source": "OPEN_METEO",
  "observation_time": "...",
  "confidence": 0.91,
  "data_truth": "REAL_DATA",
  "supports": [
    "HYP-001"
  ]
}

---

# 14. INTERVENTION OPTIONS

GET /api/v1/cases/{case_id}/interventions

Response:

{
  "items": [
    {
      "intervention_id": "INT-001",
      "title": "Drain cleaning and desilting",
      "estimated_cost": 85000,
      "estimated_duration_days": 3,
      "workers_required": 6,
      "equipment": [
        "vacuum tanker"
      ],
      "complaints_addressed": 14,
      "expected_risk_reduction": 0.42,
      "recurrence_outlook": "MEDIUM",
      "budget_fit": 0.94,
      "deadline_fit": 0.90,
      "overall_score": 0.82,
      "estimate_status": "MODEL_ESTIMATION"
    }
  ]
}

---

# 15. COUNTERFACTUAL

GET /api/v1/cases/{case_id}/counterfactual

Response:

{
  "do_nothing": {},
  "interventions": []
}

Each scenario must include:

- expected recurrence
- exposure
- estimated cost
- duration
- benefit
- assumptions
- uncertainty

---

# 16. DECISION READINESS

GET /api/v1/cases/{case_id}/decision-readiness

Response:

{
  "ready": true,
  "confidence": 0.84,
  "missing_evidence": [],
  "warnings": [],
  "assumptions": []
}

---

# 17. RESOLUTION PLAN

POST /api/v1/interventions/{intervention_id}/plan

Response:

{
  "plan_id": "PLAN-001",
  "intervention_id": "INT-001",
  "tasks": []
}

Task:

{
  "task_id": "TASK-001",
  "title": "Inspect drain section",
  "sequence": 1,
  "duration_hours": 2,
  "workers_required": 2,
  "equipment": [],
  "dependencies": [],
  "status": "PENDING"
}

---

# 18. WORK ORDER

POST /api/v1/work-orders

Human approval must be represented.

Input:

{
  "intervention_id": "INT-001",
  "plan_id": "PLAN-001",
  "approved_by": "OFFICER-001"
}

---

# 19. WORK ORDER DETAILS

GET /api/v1/work-orders/{work_order_id}

Must return:

- intervention
- plan
- tasks
- workers
- equipment
- materials
- timeline
- deadline
- current status
- approval state

---

# 20. TASK UPDATE

PATCH /api/v1/tasks/{task_id}

Input:

{
  "status": "COMPLETED",
  "actual_duration_hours": 3,
  "notes": "Drain cleared."
}

Backend must detect meaningful deviation from plan.

---

# 21. REPLANNING

POST /api/v1/work-orders/{work_order_id}/replan

Input:

{
  "reason": "EQUIPMENT_DELAY",
  "actual_delay_hours": 2
}

Response:

{
  "replan_id": "REPLAN-001",
  "deadline_risk": "HIGH",
  "recommended_actions": [],
  "requires_human_approval": true
}

---

# 22. FIELD EVIDENCE

POST /api/v1/work-orders/{work_order_id}/evidence

Input:

multipart/form-data

Fields:

photo
latitude
longitude
captured_at
task_id

Backend performs evidence integrity checks.

---

# 23. VERIFICATION

POST /api/v1/work-orders/{work_order_id}/verify

Response:

{
  "verification_id": "VER-001",
  "status": "REVIEW_REQUIRED",
  "location_consistency": "HIGH",
  "timestamp_consistency": "HIGH",
  "duplicate_similarity": "LOW",
  "visual_change": "MEDIUM",
  "overall_consistency": "MEDIUM",
  "manual_review_required": true
}

---

# 24. OUTCOME

GET /api/v1/cases/{case_id}/outcome

Response:

{
  "case_id": "CASE-007",
  "predicted": {
    "recurrence_probability": 0.18
  },
  "observed": {
    "recurrence": false
  },
  "comparison": "MATCHED"
}

---

# 25. LEARNING

POST /api/v1/cases/{case_id}/learn

Response:

{
  "status": "updated",
  "memory_id": "MEM-007"
}

---

# 26. INFRASTRUCTURE MEMORY

GET /api/v1/sites/{site_id}/memory

Return:

- previous cases
- previous interventions
- previous outcomes
- recurrence history
- learned effectiveness
- similar cases

---

# 27. DASHBOARD SUMMARY

GET /api/v1/overview

Example:

{
  "complaints_processed": 1248,
  "failure_clusters": 186,
  "recurring_failures": 42,
  "high_impact_clusters": 17,
  "unresolved_recurring": 9,
  "completed_interventions": 31,
  "recurrence_after_intervention": 12
}

---

# 28. MAP DATA

GET /api/v1/map/clusters

Return GeoJSON-compatible data.

Frontend should never calculate spatial clustering itself.

Backend owns geographic truth.

---

# 29. API CHANGE POLICY

Any API change requires:

1. update API_CONTRACT.md
2. update backend Pydantic schema
3. update frontend TypeScript type
4. update mock data
5. update tests
6. verify integration

Never silently change a field.

---

# 30. MOCK DATA RULE

Frontend mock data MUST follow exactly the same structure as backend responses.

Mocks are temporary development substitutes.

They must NOT become a second incompatible data model.

---

# 31. FRONTEND API RULE

Frontend calls backend ONLY through a service/API layer.

Do NOT scatter fetch calls throughout components.

Recommended:

frontend/lib/api/
frontend/types/

All API response types must be defined centrally.

---

# 32. BACKEND CONTRACT RULE

Every endpoint must have:

- Pydantic request schema
- Pydantic response schema
- example response
- validation
- test
- documented endpoint

---

# 33. CONTRACT INTEGRITY

Before integration, compare:

API_CONTRACT.md
↔ backend schemas
↔ actual responses
↔ frontend TypeScript types
↔ frontend service functions
↔ mock data

All six must agree.