/**
 * 用户管理相关 API 服务
 */
import { api } from '../utils/api';

export interface User {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  roles: string[];
  permissions?: string[];
  createdAt?: string;
  updatedAt?: string;
  nickname?: string;
  level?: number;
  levelName?: string;
  totalExp?: number;
  status?: string;
  joinDate?: string;
}

export type AssignRoleRequest = {
  userId: string;
  roleType?: string; // 后端期望的字段
  role?: string;     // 兼容旧字段，内部会映射为 roleType
} & Record<string, unknown>;

// 后端 /users 返回的原始结构
type BackendUser = {
  userId: string;
  name: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  status: string;
  joinDate: string;
  level: number;
  levelName: string;
  totalExp: number;
  roles: string[];
};

/**
 * 用户服务
 */
export const userService = {
  /**
   * 获取所有用户
   */
  async getAllUsers(): Promise<User[]> {
    const raw = await api.get<BackendUser[]>('/users');
    // 将后端结构映射为前端通用结构
    return raw.map((u) => ({
      id: u.userId,
      name: u.name,
      avatar: u.avatarUrl || undefined,
      roles: u.roles || [],
    }));
  },

  /**
   * 获取通讯录（在职员工基础信息）
   */
  async getDirectory(): Promise<Array<{ 
    id: string; 
    name: string; 
    nickname?: string; 
    avatar?: string;
    level?: number;
    totalExp?: number;
    joinDate?: string;
    likeStats?: {
      userLikes: { today: number; total: number };
      achievementLikes: { today: number; total: number };
      totalLikes: { today: number; total: number };
    };
  }>> {
    const raw = await api.get<Array<{ 
      userId: string; 
      name: string; 
      nickname?: string | null; 
      avatarUrl?: string | null;
      level?: number;
      totalExp?: number;
      joinDate?: string;
      likeStats?: {
        userLikes: { today: number; total: number };
        achievementLikes: { today: number; total: number };
        totalLikes: { today: number; total: number };
      };
    }>>('/users/directory');
    return raw.map(u => ({
      id: u.userId,
      name: u.name,
      nickname: u.nickname || undefined,
      avatar: u.avatarUrl || undefined,
      level: u.level,
      totalExp: u.totalExp,
      joinDate: u.joinDate,
      likeStats: u.likeStats,
    }));
  },

  /**
   * 根据ID获取用户
   */
  async getUserById(id: string): Promise<User> {
    const raw = await api.get<{
      userId: string;
      name: string;
      nickname?: string | null;
      avatarUrl?: string | null;
      status: string;
      joinDate: string;
      level: number;
      levelName: string;
      totalExp: number;
      roles: string[];
    }>(`/users/${id}`);
    return {
      id: raw.userId,
      name: raw.name,
      nickname: raw.nickname || undefined,
      avatar: raw.avatarUrl || undefined,
      status: raw.status,
      joinDate: raw.joinDate,
      level: raw.level,
      levelName: raw.levelName,
      totalExp: raw.totalExp,
      roles: raw.roles || [],
    };
  },

  /**
   * 同步飞书用户
   */
  async syncFeishuUsers(): Promise<{ message: string; count: number }> {
    return api.post<{ message: string; count: number }>('/users/sync/feishu');
  },

  /**
   * 从飞书同步最新员工信息到数据库
   */
  async syncEmployees(): Promise<{ message: string; details: { total: number; created: number; updated: number; deactivated: number; errors: string[] } }> {
    return api.post<{ message: string; details: { total: number; created: number; updated: number; deactivated: number; errors: string[] } }>('/users/sync/employees');
  },

  /**
   * 分配角色给用户
   */
  async assignRole(data: AssignRoleRequest): Promise<{ message: string }> {
    const payload: Record<string, unknown> = {
      userId: data.userId,
      roleType: data.roleType ?? data.role, // 兼容：优先使用 roleType
    };
    return api.post<{ message: string }>('/permissions/assign-role', payload);
  },

  /**
   * 获取用户权限
   */
  async getUserPermissions(userId: string): Promise<string[]> {
    return api.get<string[]>(`/permissions/user/${encodeURIComponent(userId)}/permissions`);
  },

  /**
   * 今天是否已对该用户点赞
   */
  async getLikeStatusToday(targetUserId: string): Promise<{ liked: boolean; likeDate: string }> {
    return api.get<{ liked: boolean; likeDate: string }>(`/users/${encodeURIComponent(targetUserId)}/like/status`);
  },

  /**
   * 为同事点赞（每日一次，幂等）
   */
  async likeColleague(targetUserId: string): Promise<{ liked: true; likeDate: string }> {
    return api.post<{ liked: true; likeDate: string }>(`/users/${encodeURIComponent(targetUserId)}/like`);
  },

  /**
   * 取消当天对同事的点赞（幂等）
   */
  async unlikeColleagueToday(targetUserId: string): Promise<{ liked: false; likeDate: string }> {
    return api.delete<{ liked: false; likeDate: string }>(`/users/${encodeURIComponent(targetUserId)}/like`);
  },

  /**
   * 查询总收到的点赞数
   */
  async getTotalLikesReceived(userId: string): Promise<{ totalLikesReceived: number }> {
    return api.get<{ totalLikesReceived: number }>(`/users/${encodeURIComponent(userId)}/likes/total`);
  },

  /**
   * 获取用户收到的点赞详情列表
   */
  async getLikesReceivedDetails(userId: string, limit = 50): Promise<{ likes: Array<{
    id: number;
    likerId: string;
    likerName: string;
    likerAvatar?: string | null;
    likeDate: string;
    createdAt: string;
  }> }> {
    return api.get<{ likes: Array<{
      id: number;
      likerId: string;
      likerName: string;
      likerAvatar?: string | null;
      likeDate: string;
      createdAt: string;
    }> }>(`/users/${encodeURIComponent(userId)}/likes/details?limit=${limit}`);
  },
};