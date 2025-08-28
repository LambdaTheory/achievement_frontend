import { api, ApiError } from '../utils/api';

export interface UploadImageResponse {
  filename: string;
  url: string;
}

export class UploadService {
  /**
   * 上传图片文件
   * @param file 图片文件
   * @returns 上传结果，包含文件名和访问URL
   */
  static async uploadImage(file: File): Promise<UploadImageResponse> {
    const formData = new FormData();
    formData.append('image', file);

    const result = await api.post<{filename: string}>('/uploads/', formData);
    
    // 构建完整的图片访问URL
    const imageUrl = this.getImageUrl(result.filename);
    
    return {
      filename: result.filename,
      url: imageUrl,
    };
  }

  /**
   * 获取图片访问URL
   * @param filename 图片文件名
   * @returns 完整的图片访问URL
   */
  static getImageUrl(filename: string): string {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';
    return `${baseUrl}/uploads/${filename}`;
  }
}

export const uploadService = UploadService;