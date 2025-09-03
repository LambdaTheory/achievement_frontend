import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Button, Badge } from 'antd';
import { DashboardOutlined, TeamOutlined, TrophyOutlined, LogoutOutlined, SolutionOutlined, UserOutlined, NotificationOutlined, CrownOutlined, FileTextOutlined } from '@ant-design/icons';
import { selfReportService } from '@/services/selfReports';

import versionInfo from '../../../version.json';


export type NavKey = 'home' | 'achievements' | 'users' | 'profile' | 'my' | 'selfReviews' | 'notificationTemplates' | 'assignAdmin' | 'permissionCenter' | 'auditLogs';

export interface NavItem {
  key: NavKey;
  label: string;
  icon?: ReactNode;
  hidden?: boolean;
}

export interface AdminLayoutProps {
  userName?: string;
  userRoles?: string[];
  selected: NavKey;
  onNavigate: (key: NavKey) => void;
  onLogout?: () => void;
  children: ReactNode;
  onRefreshPendingCount?: (refreshFn: () => void) => void;
}

export function AdminLayout({ userName, userRoles, selected, onNavigate, onLogout, children, onRefreshPendingCount }: AdminLayoutProps) {
  const isAdmin = (userRoles || []).some(r => r === 'admin' || r === 'super_admin');
  const isSuperAdmin = (userRoles || []).some(r => r === 'super_admin');
  const [pendingReviewCount, setPendingReviewCount] = useState(0);

  // 获取待审核自述数量
  const fetchPendingCount = async () => {
    if (!isAdmin) return;
    try {
      const res = await selfReportService.listPending({ limit: 1, offset: 0 });
      setPendingReviewCount(res.pagination.total);
    } catch (error) {
      console.error('Failed to fetch pending review count:', error);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchPendingCount();
    }
  }, [isAdmin]);

  // 暴露刷新函数给外部
  useEffect(() => {
    if (onRefreshPendingCount) {
      onRefreshPendingCount(fetchPendingCount);
    }
  }, [onRefreshPendingCount]);
  
  const nav: NavItem[] = [
    { key: 'home', label: '主页', icon: <DashboardOutlined /> },
    { key: 'my', label: '我的', icon: <UserOutlined /> },
    { key: 'users', label: '通讯录', icon: <TeamOutlined /> },
    { key: 'achievements', label: '成就管理', icon: <TrophyOutlined />, hidden: !isAdmin },
    { key: 'selfReviews', label: '员工自述审核', icon: <SolutionOutlined />, hidden: !isAdmin },
    { key: 'notificationTemplates', label: '通知模板', icon: <NotificationOutlined />, hidden: !isAdmin },
    { key: 'permissionCenter', label: '权限中心', icon: <CrownOutlined />, hidden: !isSuperAdmin },
    { key: 'auditLogs', label: '操作日志', icon: <FileTextOutlined />, hidden: !isSuperAdmin },
  ];

  return (
    <div className="h-screen bg-background flex">
      {/* Sidebar */}
      <div className="w-64 bg-surface-elevated border-r border-border flex flex-col h-screen min-h-0">
        
        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {nav.filter(n => !n.hidden).map((item) => (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={`nav-item w-full flex items-center gap-3 ${
                selected === item.key ? 'active' : ''
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.key === 'selfReviews' && pendingReviewCount > 0 && (
                <Badge 
                  count={pendingReviewCount} 
                  size="small"
                  style={{ backgroundColor: '#f5222d' }}
                />
              )}
            </button>
          ))}
        </nav>
        {/* User Info at bottom */}
        <div className="p-4 border-t border-border mt-auto">
          {userName ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium text-text-primary text-sm truncate max-w-[7rem]">
                      {userName}
                    </span>
                    <span className="text-xs text-gray-400">
                      v{versionInfo.version}
                    </span>
                  </div>
                  {(userRoles || []).filter(r => r !== 'user').map(r => (
                    <span key={r} className="badge-primary text-[10px] whitespace-nowrap">
                      {r}
                    </span>
                  ))}
                </div>
                {onLogout && (
                  <Button
                    icon={<LogoutOutlined />}
                    onClick={onLogout}
                    className="btn-ghost"
                    size="small"
                  />
                )}
              </div>
            </div>
          ) : (
            <span className="text-text-muted">未登录</span>
          )}
        </div>
      </div>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Content */}
        <main className="flex-1 p-6 bg-surface overflow-auto overscroll-contain">
          {children}
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;


