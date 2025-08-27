import { useState, useEffect } from 'react';
import { Button, Card, Typography, Space, Avatar, Tag, Alert } from 'antd';
import { LogoutOutlined } from '@ant-design/icons';
import AdminAssignmentModal from './AdminAssignmentModal';
import AchievementCreateModal from '../pages/achievements/components/AchievementCreateModal';
import { authService } from '../services/auth';
import { errorHandler, ApiError } from '../utils/api';
import { isTokenExpired, getTokenRemainingTime } from '../utils/jwt';

interface UserInfo {
  userId: string;
  name?: string;
  email?: string;
  level: string | number;
  avatarUrl?: string;
  roles?: string[];
  permissions?: string[];
}

interface LoginData {
  user: UserInfo;
  token: string;
  refreshToken: string;
  expiresIn: string;
}

// 从/auth/me接口返回的用户信息结构
interface CurrentUserInfo {
  id: string;
  userId: string;
  name: string;
  level: number;
  roles: string[];
  permissions: string[];
}

export default function FeishuLogin({ embedded = false }: { embedded?: boolean } = {}) {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: 'loading' | 'success' | 'error' } | null>(null);
  const [userInfo, setUserInfo] = useState<LoginData | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUserInfo | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showCreateAchievement, setShowCreateAchievement] = useState(false);

  useEffect(() => {
    checkUrlParams();
    // 检查是否有保存的登录状态
    checkSavedLoginState();
  }, []);

  // 自动刷新token
  const autoRefreshToken = async () => {
    const token = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    
    if (!token || !refreshToken) {
      return;
    }

    const remainingTime = getTokenRemainingTime(token);
    // 如果token在30分钟内过期，尝试刷新
    const thirtyMinutes = 30 * 60 * 1000;
    
    if (remainingTime > 0 && remainingTime < thirtyMinutes) {
      try {
        console.log('Token即将过期，正在自动刷新...');
        setStatus({ message: '正在刷新Token...', type: 'loading' });
        
        const refreshResult = await authService.refreshToken(refreshToken);
        
        // 更新本地存储
        localStorage.setItem('accessToken', refreshResult.token);
        localStorage.setItem('refreshToken', refreshResult.refreshToken);
        
        // 更新userInfo中的token信息
        if (userInfo) {
          setUserInfo({
            ...userInfo,
            token: refreshResult.token,
            refreshToken: refreshResult.refreshToken,
            expiresIn: refreshResult.expiresIn
          });
        }
        
        setStatus({ message: 'Token刷新成功！', type: 'success' });
        console.log('Token刷新成功');
        
        // 立即更新token状态
        setTimeout(() => updateTokenStatus(), 100);
        
      } catch (error) {
        console.error('Token刷新失败:', error);
        setStatus({ message: 'Token刷新失败，请重新登录', type: 'error' });
        // 刷新失败，清理登录状态
        setTimeout(() => clearLoginState(), 2000);
      }
    }
  };

  // 更新token状态
  const updateTokenStatus = () => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      const expired = isTokenExpired(token);
      // 如果token已过期，提示用户重新登录
      if (expired && userInfo) {
        setStatus({ message: 'Token已过期，请重新登录', type: 'error' });
      } else {
        // 尝试自动刷新token
        autoRefreshToken();
      }
    }
  };

  // 设置定时器来实时更新token状态
  useEffect(() => {
    updateTokenStatus(); // 立即更新一次
    
    const interval = setInterval(() => {
      updateTokenStatus();
    }, 60000); // 每分钟更新一次

    return () => clearInterval(interval);
  }, [userInfo]);

  // 检查保存的登录状态
  const checkSavedLoginState = async () => {
    const token = localStorage.getItem('accessToken');
    const savedUserInfo = localStorage.getItem('userInfo');

    if (token && savedUserInfo) {
      try {
        // 验证token是否仍然有效，并获取最新的用户信息
        await getCurrentUserInfo();
      } catch (error) {
        console.error('Token validation failed:', error);
        // Token无效，清理本地存储
        clearLoginState();
      }
    }
  };

  // 获取当前用户信息（包括角色）
  const getCurrentUserInfo = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw new Error('No access token found');
      }

      setStatus({ message: '正在获取用户信息...', type: 'loading' });

      const userData = await authService.getCurrentUser();
      
      // 转换UserInfo到CurrentUserInfo格式
      const currentUserData: CurrentUserInfo = {
        id: userData.id,
        userId: userData.userId ?? userData.id,
        name: userData.name,
        level: userData.level,
        roles: userData.roles,
        permissions: userData.permissions
      };
      
      setCurrentUser(currentUserData);
      setStatus({ message: '用户信息获取成功！', type: 'success' });
      
      // 如果没有userInfo（页面刷新的情况），从localStorage恢复基本信息
      if (!userInfo) {
        const savedUserInfo = localStorage.getItem('userInfo');
        if (savedUserInfo) {
          const parsedUserInfo = JSON.parse(savedUserInfo);
          // 构造一个基本的LoginData对象
          const basicLoginData: LoginData = {
            user: {
              ...parsedUserInfo,
              level: currentUserData.level,
              roles: currentUserData.roles,
              permissions: currentUserData.permissions
            },
            token: token,
            refreshToken: localStorage.getItem('refreshToken') || '',
            expiresIn: '从缓存恢复'
          };
          setUserInfo(basicLoginData);
        }
      }
    } catch (error) {
      console.error('Get current user error:', error);
      if (error instanceof ApiError) {
        setStatus({ message: `获取用户信息失败: ${errorHandler.getUserFriendlyMessage(error)}`, type: 'error' });
      } else {
        setStatus({ message: `获取用户信息失败: ${(error as Error).message}`, type: 'error' });
      }
      throw error;
    }
  };

  // 清理登录状态
  const clearLoginState = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userInfo');
    setUserInfo(null);
    setCurrentUser(null);
    setStatus(null);
  };

  const checkUrlParams = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const loginSuccess = urlParams.get('login_success');
    const userData = urlParams.get('user_data');
    const loginError = urlParams.get('login_error');
    const selected = urlParams.get('selected');

    if (loginSuccess === 'true' && userData) {
      try {
        const data = JSON.parse(decodeURIComponent(userData));
        setStatus({ message: '登录成功！', type: 'success' });
        setUserInfo(data);
        // 清理URL参数但保留 selected 用于回跳
        const base = new URL(window.location.href);
        base.search = '';
        if (selected) base.searchParams.set('selected', selected);
        window.history.replaceState({}, document.title, base.toString());
        // 获取完整的用户信息（包括角色）
        setTimeout(() => getCurrentUserInfo(), 500);
      } catch (error) {
        setStatus({ message: '解析登录数据失败', type: 'error' });
        console.error('Parse user data error:', error);
      }
    } else if (loginError) {
      setStatus({ message: `登录失败: ${decodeURIComponent(loginError)}`, type: 'error' });
      // 清理URL参数
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  const initiateLogin = async () => {
    try {
      setIsLoading(true);
      setStatus({ message: '正在获取授权URL...', type: 'loading' });

      const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');
      const redirectUri = `${apiBase}/feishu/oauth/callback`;
      const callbackUrl = window.location.href;
      
      console.log('发起登录请求:', { redirectUri, callbackUrl });
      const data = await authService.getFeishuAuthUrl(redirectUri, callbackUrl);
      console.log('获取授权URL响应:', data);

      console.log('检查authUrl存在性:', {
        'data': data,
        'data.authUrl': data.authUrl,
        'authUrl类型': typeof data.authUrl,
        'authUrl长度': data.authUrl?.length
      });

      if (data.authUrl) {
        // 清理URL中的空格和反引号
        const cleanUrl = data.authUrl.trim().replace(/^`|`$/g, '');
        console.log('原始URL:', data.authUrl);
        console.log('清理后URL:', cleanUrl);
        
        if (cleanUrl) {
          setStatus({ message: '正在跳转到飞书授权页面...', type: 'loading' });
          console.log('准备跳转到:', cleanUrl);
          window.location.href = cleanUrl;
        } else {
          throw new Error('清理后的授权URL为空');
        }
      } else {
        console.error('授权URL为空:', data);
        console.error('data结构:', JSON.stringify(data, null, 2));
        throw new Error('获取授权URL失败: 响应中没有授权URL');
      }
    } catch (error) {
      setIsLoading(false);
      console.error('登录错误详情:', error);
      
      let errorMessage = '登录失败';
      if (error instanceof Error) {
        errorMessage = `登录失败: ${error.message}`;
      } else if (typeof error === 'string') {
        errorMessage = `登录失败: ${error}`;
      }
      
      setStatus({ message: errorMessage, type: 'error' });
    }
  };

  // testApiCall 移除（避免未使用警告）

  // 处理登出
  const handleLogout = () => {
    if (confirm('确定要登出吗？')) {
      clearLoginState();
      setStatus({ message: '已成功登出', type: 'success' });
    }
  };

  // 检查是否为超级管理员
  const isSuperAdmin = () => {
    return currentUser?.roles?.includes('super_admin') || false;
  };

  // 检查是否有成就创建权限
  const canCreateAchievement = () => {
    return currentUser?.permissions?.includes('achievement:create') || false;
  };

  // 处理管理员分配成功
  const handleAdminAssignmentSuccess = () => {
    setStatus({ message: '管理员权限分配成功！', type: 'success' });
    // 可以在这里刷新当前用户信息或做其他处理
  };

  const handleAchievementCreated = (name: string) => {
    setStatus({ message: `成就「${name}」创建成功！`, type: 'success' });
  };

  const displayUserInfo = (data: LoginData) => {
    const { user, token, refreshToken } = data;

    // 保存token到localStorage
    localStorage.setItem('accessToken', token);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('userInfo', JSON.stringify(user));
    
    // 立即更新token状态
    updateTokenStatus();
  };

  useEffect(() => {
    if (userInfo) {
      displayUserInfo(userInfo);
      // 登录成功后跳转到主页
      setTimeout(() => {
        window.location.href = '/';
      }, 1000);
    }
  }, [userInfo]);

  
  // Embedded mode content for login page
  if (embedded) {
    return (
      <div style={{ width: '100%' }}>
        {status && (
      <Alert
            message={status.message}
            type={status.type === 'loading' ? 'info' : status.type}
            style={{ marginBottom: 16 }}
            showIcon
          />
        )}
        
        {!userInfo ? (
          <Button
            type="primary"
            size="large"
            onClick={initiateLogin}
            disabled={isLoading}
            style={{ 
              width: '100%',
              height: 48,
              fontSize: 16,
              fontWeight: 500
            }}
          >
            {isLoading ? (
              <span>正在跳转到飞书...</span>
            ) : (
              <span>🔐 使用飞书登录</span>
            )}
          </Button>
        ) : (
          <div style={{ 
            padding: 16, 
            background: '#f5f5f5', 
            borderRadius: 8,
            textAlign: 'center'
          }}>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <Avatar 
                size={64} 
                src={userInfo.user.avatarUrl}
                style={{ marginBottom: 8 }}
              >
                {userInfo.user.name?.[0]}
              </Avatar>
              <div>
                <Typography.Text strong>{userInfo.user.name}</Typography.Text>
                <div style={{ marginTop: 4 }}>
                  {currentUser?.roles?.map((role, index) => (
                    <Tag key={index} color="blue">
                      {role === 'super_admin' ? '超级管理员' : 
                       role === 'admin' ? '管理员' : role}
                    </Tag>
                  ))}
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {isSuperAdmin() && (
                  <Button
                    size="small"
                    onClick={() => setShowAdminModal(true)}
                  >
                    分配管理员
                  </Button>
                )}
                {canCreateAchievement() && (
                  <Button
                    size="small"
                    onClick={() => setShowCreateAchievement(true)}
                  >
                    新建成就
                  </Button>
                )}
                <Button 
                  size="small"
                  onClick={handleLogout}
                  icon={<LogoutOutlined />}
                >
                  登出
                </Button>
              </div>
            </Space>
          </div>
        )}
      </div>
    );
  }

  // Full page content (for debugging)
  const content = (
    <Card style={{ maxWidth: 500, width: '100%' }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div style={{ textAlign: 'center' }}>
          <Typography.Title level={3}>成就运营后台</Typography.Title>
          <Typography.Text type="secondary">使用飞书账号登录</Typography.Text>
        </div>

        <Button
          type="primary"
          size="large"
          onClick={initiateLogin}
          disabled={isLoading}
          style={{ width: '100%', height: 48 }}
        >
          {isLoading ? '正在跳转到飞书...' : '🔐 使用飞书登录'}
        </Button>

        {status && (
          <Alert
            message={status.message}
            type={status.type === 'loading' ? 'info' : status.type}
            showIcon
          />
        )}

        {userInfo && (
          <div style={{ 
            padding: 16, 
            background: '#f5f5f5', 
            borderRadius: 8,
            marginTop: 16
          }}>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div style={{ textAlign: 'center' }}>
                <Avatar 
                  size={64} 
                  src={userInfo.user.avatarUrl}
                  style={{ marginBottom: 8 }}
                >
                  {userInfo.user.name?.[0]}
                </Avatar>
                <Typography.Text strong>{userInfo.user.name}</Typography.Text>
              </div>
              
              <Button 
                onClick={handleLogout}
                icon={<LogoutOutlined />}
                style={{ width: '100%' }}
              >
                登出
              </Button>
            </Space>
          </div>
        )}
      </Space>
    </Card>
  );

  return (
    <>
      <div style={{ 
        minHeight: '100vh', 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}>
        {content}
      </div>
      
      {/* 管理员分配弹窗 */}
      <AdminAssignmentModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
        onSuccess={handleAdminAssignmentSuccess}
      />

      {/* 新建成就弹窗 */}
      <AchievementCreateModal
        isOpen={showCreateAchievement}
        onClose={() => setShowCreateAchievement(false)}
        onSuccess={handleAchievementCreated}
      />
    </>
  );
}