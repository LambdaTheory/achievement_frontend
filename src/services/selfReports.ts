import { api } from '@/utils/api';

export const selfReportService = {
  async listPending(params: { limit?: number; offset?: number } = {}): Promise<{ items: any[]; pagination: { total: number; limit: number; offset: number } }> {
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
    const offset = Math.max(params.offset ?? 0, 0);
    return api.get(`/self-reports/pending/reviews?limit=${limit}&offset=${offset}`);
  },

  async review(id: number, data: { approve: boolean; reason?: string }): Promise<any> {
    return api.post(`/self-reports/descriptions/${id}/review`, data as Record<string, unknown>);
  },

  async getLatestApproved(userId: string): Promise<{ id: number; userId: string; content: string; status: string; approveTime?: string } | null> {
    return api.get(`/self-reports/user/${encodeURIComponent(userId)}/latest/approved`);
  },

  async withdraw(id: number): Promise<any> {
    return api.post(`/self-reports/descriptions/${id}/withdraw`, {});
  },

  async sendRejectNotification(id: number, rejectReason: string): Promise<any> {
    return api.post(`/self-reports/descriptions/${id}/send-reject-notification`, { rejectReason });
  },

  async listAll(params: { limit?: number; offset?: number; status?: string } = {}): Promise<{ items: any[]; pagination: { total: number; limit: number; offset: number } }> {
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 100);
    const offset = Math.max(params.offset ?? 0, 0);
    const statusParam = params.status ? `&status=${encodeURIComponent(params.status)}` : '';
    return api.get(`/self-reports?limit=${limit}&offset=${offset}${statusParam}`);
  }
};


