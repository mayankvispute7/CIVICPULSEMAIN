import { API_BASE_URL, fetchApi } from './client';
import { ComplaintListResponse, ComplaintResponse, ImportSummary } from '@/types/api';

export const complaintsApi = {
  uploadCsv: async (file: File): Promise<ImportSummary> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('data_truth', 'SYNTHETIC_DATA');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch(`${API_BASE_URL}/ingest/csv`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.message || `Upload failed (${response.status})`);
      }

      return response.json();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error(
          `CSV upload timed out after 60s contacting ${API_BASE_URL}. Confirm the FastAPI backend is online.`
        );
      }
      throw error instanceof Error
        ? error
        : new Error(`Failed to upload CSV to ${API_BASE_URL}`);
    } finally {
      clearTimeout(timeoutId);
    }
  },

  getComplaints: async (page = 1, pageSize = 50): Promise<ComplaintListResponse> => {
    return fetchApi<ComplaintListResponse>(`/complaints?page=${page}&page_size=${pageSize}`);
  },

  getComplaint: async (id: string): Promise<ComplaintResponse> => {
    return fetchApi<ComplaintResponse>(`/complaints/${id}`);
  },
};
