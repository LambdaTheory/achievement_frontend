/**
 * API 请求封装
 */

import { showError } from './notification';

// API 响应接口
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
  timestamp: string;
}

// 请求配置接口
export interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: BodyInit | Record<string, unknown> | null;
  timeout?: number;
  // Query string parameters for GET-like requests
  params?: Record<string, unknown>;
}

// API 错误类
export class ApiError extends Error {
  public code?: string;
  public statusCode: number;
  public response?: unknown;

  constructor(message: string, statusCode: number, code?: string, response?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.response = response;
  }
}

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

// 默认请求头
const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
};

/**
 * 获取认证 token
 */
function getAuthToken(): string | null {
  return localStorage.getItem('accessToken');
}

/**
 * 设置认证 token
 */
export function setAuthToken(token: string): void {
  localStorage.setItem('accessToken', token);
}

/**
 * 清除认证 token
 */
export function clearAuthToken(): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('userInfo');
}

/**
 * 构建完整的 URL
 */
function buildUrl(endpoint: string): string {
  // 如果 endpoint 已经是完整 URL，直接返回
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  
  // 确保 endpoint 以 / 开头
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  
  return `${API_BASE_URL}${normalizedEndpoint}`;
}

/**
 * 序列化查询参数
 */
function buildQuery(params?: Record<string, unknown>): string {
  if (!params) return '';
  const usp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach(v => usp.append(key, String(v)));
    } else if (value instanceof Date) {
      usp.set(key, value.toISOString());
    } else {
      usp.set(key, String(value));
    }
  });
  const qs = usp.toString();
  return qs ? `?${qs}` : '';
}

/**
 * 构建请求头
 */
function buildHeaders(customHeaders?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...DEFAULT_HEADERS, ...customHeaders };
  
  // 添加认证头
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  
  return headers;
}

/**
 * 后端响应格式类型定义
 */
interface BackendResponse<T = unknown> {
  message?: string;
  error?: string;
  code?: string;
  data?: T;
  success?: boolean;
}

/**
 * 处理响应
 */
async function handleResponse<T>(response: Response): Promise<T> {
  let responseData: BackendResponse<T>;
  
  try {
    responseData = await response.json() as BackendResponse<T>;
  } catch (error) {
    throw new ApiError(
      '响应解析失败',
      response.status,
      'PARSE_ERROR'
    );
  }
  
  // 如果 HTTP 状态码不成功，抛出错误
  if (!response.ok) {
    throw new ApiError(
      responseData.message || responseData.error || '请求失败',
      response.status,
      responseData.code || responseData.error,
      responseData
    );
  }
  
  // 兼容不同的响应格式
  // 格式1: { success: true, data: T, message?: string }
  if (responseData.success !== undefined) {
    if (!responseData.success) {
      throw new ApiError(
        responseData.message || responseData.error || '请求失败',
        response.status,
        responseData.code,
        responseData
      );
    }
    return responseData.data as T;
  }
  
  // 格式2: { message: string, data: T } (后端当前使用的格式)
  if (responseData.data !== undefined) {
    return responseData.data as T;
  }
  
  // 格式3: 直接返回数据
  return responseData as T;
}

/**
 * 基础请求方法
 */
async function request<T>(
  endpoint: string,
  config: RequestConfig = {}
): Promise<T> {
  const {
    method = 'GET',
    headers: customHeaders,
    body,
    timeout = 10000,
    params,
  } = config;
  
  let url = buildUrl(endpoint);
  if (params && method === 'GET') {
    const qs = buildQuery(params);
    if (qs) {
      url += (url.includes('?') ? '&' : '') + qs.slice(1);
    }
  }
  const headers = buildHeaders(customHeaders);
  
  // 构建请求配置
  const requestConfig: RequestInit = {
    method,
    headers,
  };
  
  // 添加请求体（GET 请求不需要 body）
  if (body && method !== 'GET') {
    if (body instanceof FormData) {
      // FormData 时删除 Content-Type，让浏览器自动设置 multipart/form-data
      delete headers['Content-Type'];
      requestConfig.body = body;
    } else if (headers['Content-Type'] === 'application/json') {
      requestConfig.body = JSON.stringify(body);
    } else {
      requestConfig.body = body as BodyInit;
    }
  }
  
  // 创建 AbortController 用于超时控制
  const controller = new AbortController();
  requestConfig.signal = controller.signal;
  
  // 设置超时
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);
  
  try {
    const response = await fetch(url, requestConfig);
    clearTimeout(timeoutId);
    return await handleResponse<T>(response);
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error instanceof ApiError) {
      throw error;
    }
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new ApiError('请求超时', 408, 'TIMEOUT');
      }
      throw new ApiError(error.message, 0, 'NETWORK_ERROR');
    }
    
    throw new ApiError('未知错误', 0, 'UNKNOWN_ERROR');
  }
}

/**
 * API 请求方法
 */
export const api = {
  /**
   * GET 请求
   */
  get<T>(endpoint: string, config?: Omit<RequestConfig, 'method' | 'body'>): Promise<T> {
    return request<T>(endpoint, { ...config, method: 'GET' });
  },

  /**
   * POST 请求
   */
  post<T>(endpoint: string, data?: BodyInit | Record<string, unknown> | null, config?: Omit<RequestConfig, 'method'>): Promise<T> {
    return request<T>(endpoint, { ...config, method: 'POST', body: data });
  },

  /**
   * PUT 请求
   */
  put<T>(endpoint: string, data?: BodyInit | Record<string, unknown> | null, config?: Omit<RequestConfig, 'method'>): Promise<T> {
    return request<T>(endpoint, { ...config, method: 'PUT', body: data });
  },

  /**
   * DELETE 请求
   */
  delete<T>(endpoint: string, config?: Omit<RequestConfig, 'method' | 'body'>): Promise<T> {
    return request<T>(endpoint, { ...config, method: 'DELETE' });
  },

  /**
   * PATCH 请求
   */
  patch<T>(endpoint: string, data?: BodyInit | Record<string, unknown> | null, config?: Omit<RequestConfig, 'method'>): Promise<T> {
    return request<T>(endpoint, { ...config, method: 'PATCH', body: data });
  },
};

/**
 * 错误处理工具
 */
export const errorHandler = {
  /**
   * 检查是否为认证错误
   */
  isAuthError(error: ApiError): boolean {
    return error.statusCode === 401 || error.code === 'E2000' || error.code === 'E2001' || error.code === 'E2002';
  },

  /**
   * 检查是否为权限错误
   */
  isPermissionError(error: ApiError): boolean {
    return error.statusCode === 403 || error.code === 'E3000' || error.code === 'E3001';
  },

  /**
   * 检查是否为网络错误
   */
  isNetworkError(error: ApiError): boolean {
    return error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT';
  },

  /**
   * 获取用户友好的错误消息
   */
  getUserFriendlyMessage(error: ApiError): string {
    if (this.isNetworkError(error)) {
      return '网络连接失败，请检查网络设置';
    }
    
    if (this.isAuthError(error)) {
      return '登录已过期，请重新登录';
    }
    
    if (this.isPermissionError(error)) {
      return '权限不足，无法执行此操作';
    }
    
    return error.message || '操作失败，请稍后重试';
  },

  /**
   * 处理全局错误
   */
  handleGlobalError(error: ApiError): void {
    console.error('API Error:', error);
    
    // 认证错误，清除 token 并跳转到登录页
    if (this.isAuthError(error)) {
      clearAuthToken();
      // 这里可以添加跳转到登录页的逻辑
      // window.location.href = '/login';
    }
    
    // 显示错误提示
    const message = this.getUserFriendlyMessage(error);
    showError(message);
  },
};

export default api;