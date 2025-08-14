import { api } from '../utils/api';

export interface FeishuChatItem {
  chat_id: string;
  name: string;
  avatar?: string;
  description?: string;
  owner_id?: string;
  external?: boolean;
}

export interface FeishuChatListResponse {
  code: number;
  data: { has_more: boolean; items: FeishuChatItem[]; page_token: string };
  msg: string;
}

export const feishuService = {
  async listChats(params?: { page_size?: number; page_token?: string; sort_type?: string }): Promise<FeishuChatListResponse> {
    const qs: string[] = [];
    if (params?.page_size) qs.push(`page_size=${encodeURIComponent(String(params.page_size))}`);
    if (params?.page_token) qs.push(`page_token=${encodeURIComponent(String(params.page_token))}`);
    if (params?.sort_type) qs.push(`sort_type=${encodeURIComponent(String(params.sort_type))}`);
    const q = qs.length ? `?${qs.join('&')}` : '';
    return api.get<FeishuChatListResponse>(`/feishu/chats${q}`);
  }
};




