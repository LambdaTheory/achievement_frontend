import { notification } from 'antd';
import type { NotificationArgsProps } from 'antd';

/**
 * 全局通知 API 实例
 * 需要在应用根组件中初始化
 */
let globalNotificationApi: any = null;

/**
 * 设置全局通知 API
 * 应该在应用启动时调用，传入 notification.useNotification() 返回的 api
 */
export const setGlobalNotificationApi = (api: any) => {
  globalNotificationApi = api;
};

/**
 * 获取通知 API，如果没有设置则回退到静态方法
 */
const getNotificationApi = () => {
  return globalNotificationApi || notification;
};

/**
 * 统一的通知工具类
 * 使用 antd 的 Notification 组件来替换原有的 alert() 和 message 调用
 */
export class NotificationService {
  private static instance: NotificationService;
  
  private constructor() {
    // 配置全局通知样式
    notification.config({
      placement: 'topRight',
      duration: 3,
      maxCount: 3,
    });
  }
  
  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }
  
  /**
   * 成功通知
   */
  success(message: string, description?: string, options?: Partial<NotificationArgsProps>) {
    const api = getNotificationApi();
    api.success({
      message,
      description,
      duration: 4.5, // 明确设置自动关闭时间
      ...options,
    });
  }
  
  /**
   * 错误通知
   */
  error(message: string, description?: string, options?: Partial<NotificationArgsProps>) {
    const api = getNotificationApi();
    api.error({
      message,
      description,
      duration: 6, // 错误信息显示时间稍长
      ...options,
    });
  }
  
  /**
   * 警告通知
   */
  warning(message: string, description?: string, options?: Partial<NotificationArgsProps>) {
    const api = getNotificationApi();
    api.warning({
      message,
      description,
      duration: 4.5, // 明确设置自动关闭时间
      ...options,
    });
  }
  
  /**
   * 信息通知
   */
  info(message: string, description?: string, options?: Partial<NotificationArgsProps>) {
    const api = getNotificationApi();
    api.info({
      message,
      description,
      duration: 4.5, // 明确设置自动关闭时间
      ...options,
    });
  }
  
  /**
   * 替换原有的 alert() 调用
   * 根据内容类型自动选择合适的通知类型
   */
  alert(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') {
    switch (type) {
      case 'success':
        this.success(message);
        break;
      case 'error':
        this.error(message);
        break;
      case 'warning':
        this.warning(message);
        break;
      default:
        this.info(message);
        break;
    }
  }
  
  /**
   * 关闭所有通知
   */
  destroy() {
    const api = getNotificationApi();
    if (api.destroy) {
      api.destroy();
    } else {
      notification.destroy();
    }
  }
  
  /**
   * 关闭指定key的通知
   */
  close(key: string) {
    notification.destroy(key);
  }
}

// 导出单例实例
export const notify = NotificationService.getInstance();

// 导出便捷方法
export const showSuccess = (message: string, description?: string) => notify.success(message, description);
export const showError = (message: string, description?: string) => notify.error(message, description);
export const showWarning = (message: string, description?: string) => notify.warning(message, description);
export const showInfo = (message: string, description?: string) => notify.info(message, description);

// 替换原有的 alert 函数
export const showAlert = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
  notify.alert(message, type);
};