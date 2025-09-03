import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutlet, useSearchParams } from 'react-router-dom'
import { Typography, notification } from 'antd'
import { setGlobalNotificationApi } from '@/utils/notification'
import AchievementsList from './pages/achievements/AchievementsList'
import HomePage from './pages/home/HomePage'
import Contacts from './pages/contacts/Contacts'
import ProfilePage from '@/pages/profile/ProfilePage'
import AdminLayout, { type NavKey } from '@/components/layout/AdminLayout'
import AdminAssignmentModal from '@/components/AdminAssignmentModal'
import SelfReportReviewList from './pages/self-report-review/SelfReportReviewList'
import Dashboard from '@/pages/dashboard/Dashboard'
import LoginPanel from '@/components/LoginPanel'
import { authService, type UserInfo } from '@/services/auth'
import NotificationTemplatesPage from './pages/notification-templates/NotificationTemplatesPage'
import PermissionCenterPage from './pages/permission-center/PermissionCenterPage'
import OperationLogsPage from './pages/operation-logs/OperationLogsPage'

function App() {
  const [api, contextHolder] = notification.useNotification()
  const [selected, setSelected] = useState<NavKey>('my')
  const [profileUserId, setProfileUserId] = useState<string | null>(null)
  const [me, setMe] = useState<UserInfo | null>(null)
  const [checking, setChecking] = useState(true)
  const [showAssignAdmin, setShowAssignAdmin] = useState(false)
  const [refreshPendingCount, setRefreshPendingCount] = useState<(() => void) | null>(null)
  const outlet = useOutlet()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  // 设置全局通知 API
  useEffect(() => {
    setGlobalNotificationApi(api)
  }, [api])

  useEffect(() => {
    const load = async () => {
      try {
        const user = await authService.getCurrentUser()
        setMe(user)
      } catch {
        setMe(null)
      } finally {
        setChecking(false)
      }
    }
    load()
  }, [])

  // 处理URL参数初始化
  useEffect(() => {
    if (!me) return // 等待用户信息加载完成
    
    const userId = searchParams.get('userId')
    const page = searchParams.get('page')
    
    if (userId) {
      if (userId === me.userId) {
        setSelected('my')
      } else {
        setProfileUserId(userId)
        setSelected('profile')
      }
    } else if (page) {
      setSelected(page as NavKey)
    }
  }, [me, searchParams])

  // 无

  // 权限检查
  const isAdmin = (me?.roles || []).some(r => r === 'admin' || r === 'super_admin')
  const isSuperAdmin = (me?.roles || []).some(r => r === 'super_admin')

  const content = useMemo(() => {
    if (selected === 'home') return <HomePage onOpenProfile={(uid) => {
      if (me?.userId === uid) {
        setSelected('my')
        setSearchParams({})
      } else {
        setProfileUserId(uid)
        setSelected('profile')
        setSearchParams({ userId: uid })
      }
    }} />
    if (selected === 'my') return <Dashboard />
    if (selected === 'achievements') {
      if (!isAdmin) {
        // 没有管理员权限，重定向到主页
        setSelected('home')
        setSearchParams({ page: 'home' })
        return null
      }
      return <AchievementsList />
    }
    if (selected === 'users') return (
      <Contacts 
        onOpenProfile={(uid) => {
          if (me?.userId === uid) {
            setSelected('my')
            setSearchParams({})
          } else {
            setProfileUserId(uid)
            setSelected('profile')
            setSearchParams({ userId: uid })
          }
        }}
        currentUserRoles={me?.roles || []}
      />
    )
    if (selected === 'profile' && profileUserId) return (
      <ProfilePage
        userId={profileUserId}
        onBackToContacts={() => {
          setSelected('users')
          setSearchParams({ page: 'users' })
        }}
      />
    )
    if (selected === 'selfReviews') return <SelfReportReviewList onReviewComplete={refreshPendingCount} />
    if (selected === 'notificationTemplates') return <NotificationTemplatesPage />
    if (selected === 'permissionCenter') return <PermissionCenterPage />
    if (selected === 'auditLogs') return <OperationLogsPage onOpenProfile={(uid) => {
      if (me?.userId === uid) {
        setSelected('my')
        setSearchParams({})
      } else {
        setProfileUserId(uid)
        setSelected('profile')
        setSearchParams({ userId: uid })
      }
    }} />
    return null
  }, [selected, profileUserId, me, refreshPendingCount, isAdmin, isSuperAdmin])

  if (checking) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f5f5f5'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ 
            width: 40, 
            height: 40, 
            border: '3px solid #f0f0f0',
            borderTopColor: '#1890ff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <Typography.Text type="secondary">加载中...</Typography.Text>
        </div>
      </div>
    )
  }

  if (!me) {
    return <LoginPanel />
  }

  const handleNavigate = (key: NavKey) => {
    // 切换主模块时清除子路由（如 /self-report/edit），确保侧边栏点击生效
    navigate('/')
    setSelected(key)
    
    // 更新URL参数
    if (key !== 'profile') {
      setProfileUserId(null)
      setSearchParams({ page: key })
    }
    
    // 进入员工自述审核页面时刷新待审核数字
    if (key === 'selfReviews' && refreshPendingCount) {
      refreshPendingCount()
    }
  }

  return (
    <>
      {contextHolder}
      <AdminLayout
        selected={selected}
        onNavigate={handleNavigate}
        userName={me.name}
        userRoles={me.roles}
        onRefreshPendingCount={setRefreshPendingCount}
      >
        {outlet ?? content}
        <AdminAssignmentModal
          isOpen={showAssignAdmin}
          onClose={() => setShowAssignAdmin(false)}
          onSuccess={() => setShowAssignAdmin(false)}
        />
      </AdminLayout>
    </>
  )
}

export default App
