/**
 * 认证相关 API 服务
 */
import { api } from '../utils/api';

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    roles: string[];
    permissions: string[];
  };
}

export interface UserInfo {
  id: string;
  userId: string;
  name: string;
  level: number;
  email?: string;
  avatar?: string;
  avatarUrl?: string | null;
  totalExp?: number;
  roles: string[];
  permissions: string[];
}

/**
 * 认证服务
 */
export const authService = {
  /**
   * 飞书登录
   */
  async feishuLogin(code: string): Promise<LoginResponse> {
    return api.post<LoginResponse>('/auth/feishu/callback', { code });
  },

  /**
   * 获取当前用户信息
   */
  async getCurrentUser(): Promise<UserInfo> {
    return api.get<UserInfo>('/auth/me');
  },

  /**
   * 获取飞书授权URL
   */
  async getFeishuAuthUrl(redirectUri: string, callbackUrl: string): Promise<{ authUrl: string }> {
    return api.get<{ authUrl: string }>(`/feishu/auth/url?redirect_uri=${encodeURIComponent(redirectUri)}&callback_url=${encodeURIComponent(callbackUrl)}`);
  },

  /**
   * 刷新 token
   */
  async refreshToken(refreshToken: string): Promise<{ token: string; refreshToken: string; expiresIn: string }> {
    return api.post<{ token: string; refreshToken: string; expiresIn: string }>('/auth/refresh', { refreshToken });
  },

  /**
   * 登出
   */
  async logout(): Promise<void> {
    return api.post<void>('/auth/logout');
  },

  /**
   * 测试 API 连接
   */
  async testConnection(): Promise<{ message: string; timestamp: string }> {
    return api.get<{ message: string; timestamp: string }>('/test');
  },
};