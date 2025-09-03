import { api } from '../utils/api';

export interface RecentUser {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  grantTime: string;
}

export interface Achievement {
  id: number;
  name: string;
  iconUrl?: string | null;
  imageKey?: string | null;
  description?: string | null;
  rarity?: string | null;
  validityDays?: number | null;
  category?: string | null;
  condition?: string | null;
  grantType: string;
  recentUsers?: RecentUser[];
}

export type CreateAchievementRequest = {
  name: string;
  grantType: string;
  iconUrl?: string | null;
  imageKey: string;
  description?: string | null;
  rarity?: string | null;
  validityDays?: number | null;
  category?: string | null;
  condition?: string | null;
} & Record<string, unknown>;

export interface RarityOption {
  code: string;
  name: string;
  exp: number;
  order: number;
  color?: string | null;
}

export interface CategoryOption {
  code: string;
  name: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationInfo;
}

export type ListAchievementParams = {
  page?: number;
  limit?: number;
  search?: string;
  rarity?: string;
  category?: string;
};

export type UpdateAchievementRequest = Partial<CreateAchievementRequest> & Record<string, unknown>;

export interface UserAchievement {
  id: number;
  userId: string;
  achievementId: number;
  status: string;
  grantTime: string;
  likeCount: number;
  achievement: Achievement;
}

export const achievementService = {
  async create(data: CreateAchievementRequest): Promise<Achievement> {
    return api.post<Achievement>('/achievements', data as Record<string, unknown>);
  },

  async list(): Promise<Achievement[]> {
    // 兼容旧用法：默认取第一页
    const res = await api.get<PaginatedResult<Achievement>>('/achievements?page=1&limit=50');
    return res.items;
  },

  // 拉取全部成就（分页聚合）
  async listAll(): Promise<Achievement[]> {
    const all: Achievement[] = [];
    let page = 1;
    const limit = 100;
    // 循环分页直至取完
    // 注意：后端限制 limit ≤ 100
    // 防止慢查询：每次只取必要字段（后端已限制返回）
    // 若总数非常大，可考虑服务端提供“全部”接口
    // 这里以当前规模简化实现
    for (;;) {
      const res = await api.get<PaginatedResult<Achievement>>(`/achievements?page=${page}&limit=${limit}`);
      all.push(...res.items);
      if (page >= res.pagination.totalPages) break;
      page += 1;
    }
    return all;
  },

  async listPaginated(params: ListAchievementParams = {}): Promise<PaginatedResult<Achievement>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const query = new URLSearchParams();
    query.set('page', String(page));
    query.set('limit', String(limit));
    if (params.search) query.set('search', params.search);
    if (params.rarity) query.set('rarity', params.rarity);
    if (params.category) query.set('category', params.category);

    return api.get<PaginatedResult<Achievement>>(`/achievements?${query.toString()}`);
  },

  async getById(id: number): Promise<Achievement> {
    return api.get<Achievement>(`/achievements/${id}`);
  },

  async listRarities(): Promise<RarityOption[]> {
    return api.get<RarityOption[]>('/achievements/rarities');
  },

  async listCategories(): Promise<CategoryOption[]> {
    return api.get<CategoryOption[]>('/achievements/categories');
  },

  async update(id: number, data: UpdateAchievementRequest): Promise<Achievement> {
    return api.put<Achievement>(`/achievements/${id}`, data as Record<string, unknown>);
  },

  async grant(achievementId: number, userIds: string[], templateId?: number, groupId?: string): Promise<{ results: Array<{ userId: string; success: boolean; reason?: string }>; summary: { total: number; success: number; failed: number } }> {
    return api.post('/achievements/grant', { achievementId, userIds, templateId, groupId } as Record<string, unknown>);
  },

  async revoke(achievementId: number, userIds: string[], templateId?: number): Promise<{ results: Array<{ userId: string; success: boolean; reason?: string }>; summary: { total: number; success: number; failed: number } }> {
    return api.post('/achievements/revoke', { achievementId, userIds, templateId } as Record<string, unknown>);
  },

  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    return api.get<UserAchievement[]>(`/achievements/user/${userId}`);
  },

  async getUserDisplayed(userId: string): Promise<UserAchievement[]> {
    return api.get<UserAchievement[]>(`/achievements/user/${userId}/display`);
  },

  async setUserDisplayed(userId: string, achievementIds: number[]): Promise<void> {
    await api.put(`/achievements/user/${userId}/display`, { achievementIds } as Record<string, unknown>);
  },

  async getUsersWithAchievement(achievementId: number): Promise<Array<{ userId: string; name: string; avatarUrl?: string | null }>> {
    return api.get<Array<{ userId: string; name: string; avatarUrl?: string | null }>>(`/achievements/${achievementId}/users`);
  },
  
  // 按稀有度分组读取全部成就（主页使用）
  async listGroupedByRarity(): Promise<Array<{ code: string; name: string; achievements: Achievement[] }>> {
    return api.get<Array<{ code: string; name: string; achievements: Achievement[] }>>('/achievements/grouped/by-rarity');
  },

  // 最近授予的成就记录（默认10条，可自定义 limit≤50）
  async listRecentGrants(limit = 10): Promise<Array<{ id: number; grantTime: string; likeCount: number; user: { userId: string; name: string; avatarUrl?: string | null }; achievement: { id: number; name: string; iconUrl?: string | null; rarity?: string | null } }>> {
    return api.get(`/achievements/recent?limit=${Math.min(Math.max(limit, 1), 50)}`);
  },
  
  // 为同事的某个成就点赞（幂等）
  async likeColleagueAchievement(userId: string, achievementId: number): Promise<{ id: number; likeCount: number; liked: boolean }> {
    return api.post<{ id: number; likeCount: number; liked: boolean }>(`/achievements/user/${userId}/${achievementId}/like`);
  },
  
  // 取消点赞（幂等）
  async unlikeColleagueAchievement(userId: string, achievementId: number): Promise<{ id: number; likeCount: number; liked: boolean }> {
    return api.delete<{ id: number; likeCount: number; liked: boolean }>(`/achievements/user/${userId}/${achievementId}/like`);
  },

  // 查询是否已点赞（与点赞权限一致）
  async likeStatus(userId: string, achievementId: number): Promise<{ liked: boolean }> {
    return api.get<{ liked: boolean }>(`/achievements/user/${userId}/${achievementId}/like/status`);
  },

  // 批量查询点赞状态
  async likeBatchStatus(pairs: Array<{ userId: string; achievementId: number }>): Promise<Array<{ userId: string; achievementId: number; liked: boolean }>> {
    const response = await api.post<{ results: Array<{ userId: string; achievementId: number; liked: boolean }> }>('/achievements/like/status/batch', { pairs });
    return response.results;
  },
  async remove(id: number): Promise<null> {
    return api.delete<null>(`/achievements/${id}`);
  },

  // 批量更新成就分类
  async batchUpdateCategory(achievementIds: number[], category: string): Promise<{ updatedCount: number; achievements: Array<{ id: number; name: string; oldCategory?: string | null; newCategory: string }> }> {
    return api.put<{ updatedCount: number; achievements: Array<{ id: number; name: string; oldCategory?: string | null; newCategory: string }> }>('/achievements/batch/category', { achievementIds, category } as Record<string, unknown>);
  },

  // 获取成就点赞用户列表
  async getAchievementLikers(userId: string, achievementId: number): Promise<Array<{ userId: string; name: string; avatarUrl?: string | null; likeDate: string }>> {
    const response = await api.get<{ likers: Array<{ id: number; likerId: string; likerName: string; likerAvatar?: string | null; likeDate: string; createdAt: Date }> }>(`/achievements/user/${userId}/${achievementId}/likers`);
    return response.likers.map(liker => ({
      userId: liker.likerId,
      name: liker.likerName,
      avatarUrl: liker.likerAvatar,
      likeDate: liker.likeDate
    }));
  }
};