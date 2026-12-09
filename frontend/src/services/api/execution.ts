import { fetchApi } from './client';
import { 
  WorkOrderResponse, 
  TaskResponse, 
  FieldEvidenceResponse,
  VerificationResponse,
  ReplanEventResponse
} from '@/types/api';

export const executionApi = {
  getWorkOrders: async (skip = 0, limit = 50): Promise<WorkOrderResponse[]> => {
    return fetchApi<WorkOrderResponse[]>(`/execution/work-orders?skip=${skip}&limit=${limit}`);
  },

  getWorkOrder: async (id: string): Promise<WorkOrderResponse> => {
    return fetchApi<WorkOrderResponse>(`/execution/work-orders/${id}`);
  },

  getTasks: async (workOrderId: string): Promise<TaskResponse[]> => {
    return fetchApi<TaskResponse[]>(`/execution/work-orders/${workOrderId}/tasks`);
  },

  getFieldEvidence: async (workOrderId: string): Promise<FieldEvidenceResponse[]> => {
    return fetchApi<FieldEvidenceResponse[]>(`/execution/work-orders/${workOrderId}/evidence`);
  },

  getVerification: async (workOrderId: string): Promise<VerificationResponse> => {
    return fetchApi<VerificationResponse>(`/execution/work-orders/${workOrderId}/verification`);
  },
  
  getReplanEvents: async (workOrderId: string): Promise<ReplanEventResponse[]> => {
    return fetchApi<ReplanEventResponse[]>(`/execution/work-orders/${workOrderId}/replans`);
  },

  submitFieldEvidence: async (request: any): Promise<FieldEvidenceResponse> => {
    return fetchApi<FieldEvidenceResponse>('/execution/evidence', {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  uploadEvidenceFile: async (formData: FormData): Promise<FieldEvidenceResponse> => {
    const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const response = await fetch(`${BASE_URL}/execution/evidence/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Evidence upload failed');
    }
    return response.json();
  },

  deleteEvidence: async (evidenceId: string): Promise<void> => {
    await fetchApi(`/execution/evidence/${evidenceId}`, { method: 'DELETE' });
  },

  startTask: async (taskId: string): Promise<TaskResponse> => {
    return fetchApi<TaskResponse>(`/execution/tasks/${taskId}/start`, { method: 'POST' });
  },

  completeTask: async (taskId: string, notes?: string): Promise<TaskResponse> => {
    return fetchApi<TaskResponse>(`/execution/tasks/${taskId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ notes: notes || null }),
    });
  },

  delayTask: async (
    taskId: string,
    reason: string,
    hours: number
  ): Promise<{ task: TaskResponse; replan_event: ReplanEventResponse }> => {
    return fetchApi(`/execution/tasks/${taskId}/delay`, {
      method: 'POST',
      body: JSON.stringify({ reason, hours }),
    });
  },

  runVerification: async (workOrderId: string, verifiedBy = 'municipal_engineer'): Promise<VerificationResponse> => {
    return fetchApi<VerificationResponse>(`/execution/work-orders/${workOrderId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ verified_by: verifiedBy })
    });
  },

  reviewVerification: async (
    verificationId: string,
    decision: 'APPROVE' | 'REJECT',
    notes: string,
    reviewerId = 'municipal_engineer'
  ): Promise<VerificationResponse> => {
    return fetchApi<VerificationResponse>(`/execution/verifications/${verificationId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, notes, reviewer_id: reviewerId }),
    });
  },
};
