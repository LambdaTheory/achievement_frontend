import { api } from '../utils/api';

export interface Category {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryStats {
  categoryCode: string;
  categoryName: string;
  achievementCount: number;
  userAchievementCount: number;
}

export type CreateCategoryRequest = {
  code: string;
  name: string;
  description?: string;
  isActive?: boolean;
  order?: number;
} & Record<string, unknown>

export type UpdateCategoryRequest = {
  name?: string;
  description?: string;
  isActive?: boolean;
  order?: number;
} & Record<string, unknown>

export type BatchUpdateOrderRequest = {
  items: Array<{
    id: number;
    order: number;
  }>;
} & Record<string, unknown>

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type ListCategoriesParams = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
};

export const categoriesService = {
  /**
   * 获取启用的分类（公开接口）
   */
  async getActiveCategories(): Promise<Category[]> {
    return api.get<Category[]>('/categories/active');
  },

  /**
   * 分页获取分类列表
   */
  async listPaginated(params: ListCategoriesParams = {}): Promise<PaginatedResult<Category>> {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', String(params.page));
    if (params.limit) queryParams.append('limit', String(params.limit));
    if (params.search) queryParams.append('search', params.search);
    if (params.isActive !== undefined) queryParams.append('isActive', String(params.isActive));
    
    const query = queryParams.toString();
    return api.get<PaginatedResult<Category>>(`/categories${query ? `?${query}` : ''}`);
  },

  /**
   * 获取分类统计
   */
  async getStats(): Promise<CategoryStats[]> {
    return api.get<CategoryStats[]>('/categories/stats');
  },

  /**
   * 获取单个分类
   */
  async getById(id: number): Promise<Category> {
    return api.get<Category>(`/categories/${id}`);
  },

  /**
   * 创建分类
   */
  async create(data: CreateCategoryRequest): Promise<Category> {
    return api.post<Category>('/categories', data);
  },

  /**
   * 更新分类
   */
  async update(id: number, data: UpdateCategoryRequest): Promise<Category> {
    return api.put<Category>(`/categories/${id}`, data);
  },

  /**
   * 批量更新排序
   */
  async batchUpdateOrder(data: BatchUpdateOrderRequest): Promise<void> {
    return api.put<void>('/categories/batch/order', data);
  },

  /**
   * 删除分类
   */
  async delete(id: number): Promise<void> {
    return api.delete<void>(`/categories/${id}`);
  },
};