import { fetchApi } from './client';
import {
  OutcomeRequest,
  OutcomeResponse,
  PredictionRealityResponse,
  LearningRecordResponse,
  InfrastructureMemoryResponse,
} from '@/types/api';

export interface MemorySearchItem {
  memory_id: string;
  site_id: string;
  title: string;
  summary?: string;
  location_label?: string;
  verified: boolean;
  verification_status: string;
  source_provenance?: string;
  total_complaints?: number;
  total_cases?: number;
  total_interventions?: number;
  total_recurrences?: number;
  successful_interventions?: Array<Record<string, unknown>>;
  failed_interventions?: Array<Record<string, unknown>>;
  learned_patterns?: string[];
  updated_at?: string;
}

export const outcomesApi = {
  getOutcomesForCase: async (caseId: string): Promise<OutcomeResponse[]> => {
    return fetchApi<OutcomeResponse[]>(`/outcomes/cases/${caseId}`);
  },

  getComparisons: async (caseId: string): Promise<PredictionRealityResponse[]> => {
    return fetchApi<PredictionRealityResponse[]>(`/outcomes/cases/${caseId}/comparisons`);
  },

  getLearnings: async (caseId: string): Promise<LearningRecordResponse[]> => {
    return fetchApi<LearningRecordResponse[]>(`/outcomes/cases/${caseId}/learnings`);
  },

  getMemory: async (siteId: string): Promise<InfrastructureMemoryResponse> => {
    return fetchApi<InfrastructureMemoryResponse>(`/outcomes/sites/${siteId}/memory`);
  },

  logOutcome: async (request: OutcomeRequest): Promise<OutcomeResponse> => {
    return fetchApi<OutcomeResponse>('/outcomes', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  saveCaseToMemory: async (
    caseId: string,
    payload?: { reviewer?: string; notes?: string }
  ): Promise<{
    memory: InfrastructureMemoryResponse;
    verification_status: string;
    verified: boolean;
    verified_by?: string;
  }> => {
    return fetchApi(`/outcomes/cases/${caseId}/memory/save`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  searchMemories: async (q?: string): Promise<{ results: MemorySearchItem[] }> => {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return fetchApi<{ results: MemorySearchItem[] }>(`/outcomes/memory/search${qs}`);
  },

  createLearning: async (
    caseId: string,
    payload: {
      title: string;
      description: string;
      intervention_type?: string;
      recommendations?: string[];
      evidence_ids?: string[];
      data_truth?: string;
      learning_type?: string;
    }
  ): Promise<LearningRecordResponse> => {
    return fetchApi<LearningRecordResponse>(`/outcomes/cases/${caseId}/learnings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  reviewLearning: async (
    learningId: string,
    payload: {
      action: 'APPROVE' | 'REJECT' | 'EDIT';
      title?: string;
      description?: string;
      recommendations?: string[];
    }
  ): Promise<LearningRecordResponse> => {
    return fetchApi<LearningRecordResponse>(`/outcomes/learnings/${learningId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
