import { api } from '../utils/api';

export interface NotificationTemplateItem {
  id: number;
  type: string;
  templateId: string;
  templateVersionName: string;
  variableMapping?: string | null;
}

export const notificationsService = {
  async getCurrentAchievementGrantTemplate(): Promise<NotificationTemplateItem | null> {
    return api.get<NotificationTemplateItem | null>('/notifications/templates/current?type=achievement_granted');
  },

  async listTemplates(type?: string): Promise<NotificationTemplateItem[]> {
    const q = type ? `?type=${encodeURIComponent(type)}` : '';
    return api.get<NotificationTemplateItem[]>(`/notifications/templates${q}`);
  },

  async createTemplate(payload: { type: string; templateId: string; templateVersionName?: string; variableMapping?: string | Record<string, unknown> | null }): Promise<NotificationTemplateItem> {
    return api.post<NotificationTemplateItem>('/notifications/templates', payload as any);
  },

  async updateTemplate(id: number, payload: { type?: string; templateId?: string; templateVersionName?: string; variableMapping?: string | Record<string, unknown> | null }): Promise<NotificationTemplateItem> {
    return api.put<NotificationTemplateItem>(`/notifications/templates/${encodeURIComponent(String(id))}`, payload as any);
  },

  async deleteTemplate(id: number): Promise<{ id: number }> {
    return api.delete<{ id: number }>(`/notifications/templates/${encodeURIComponent(String(id))}`);
  },

  async sendAchievementGranted(achievementId: number, userIds: string[], templateDbId?: number, chatId?: string): Promise<{ results: Array<{ userId: string; success: boolean; reason?: string; uuid?: string }>; summary: { total: number; success: number; failed: number } }> {
    const payload: Record<string, unknown> = { achievementId, userIds };
    if (typeof templateDbId === 'number') payload.templateDbId = templateDbId;
    if (chatId && chatId.trim()) payload.chatId = chatId.trim();
    return api.post('/notifications/achievements/granted/send', payload);
  }
};


