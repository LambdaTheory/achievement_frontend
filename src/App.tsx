import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutlet } from 'react-router-dom'
import { Typography } from 'antd'
import AchievementsList from './components/AchievementsList'
import HomePage from './components/HomePage'
import Contacts from './components/Contacts'
import ProfilePage from '@/components/ProfilePage'
import AdminLayout, { type NavKey } from '@/components/layout/AdminLayout'
import AdminAssignmentModal from '@/components/AdminAssignmentModal'
import SelfReportReviewList from './components/SelfReportReviewList'
import Dashboard from '@/components/Dashboard'
import LoginPanel from '@/components/LoginPanel'
import { authService, type UserInfo } from '@/services/auth'
import NotificationTemplatesPage from './components/NotificationTemplatesPage'
import PermissionCenterPage from './components/PermissionCenterPage'
import OperationLogsPage from './components/OperationLogsPage'

function App() {
  const [selected, setSelected] = useState<NavKey>('home')
  const [profileUserId, setProfileUserId] = useState<string | null>(null)
  const [me, setMe] = useState<UserInfo | null>(null)
  const [checking, setChecking] = useState(true)
  const [showAssignAdmin, setShowAssignAdmin] = useState(false)
  const outlet = useOutlet()
  const navigate = useNavigate()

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

  // 无

  const content = useMemo(() => {
    if (selected === 'home') return <HomePage />
    if (selected === 'my') return <Dashboard />
    if (selected === 'achievements') return <AchievementsList />
    if (selected === 'users') return (
      <Contacts onOpenProfile={(uid) => {
        if (me?.userId === uid) {
          setSelected('my')
        } else {
          setProfileUserId(uid)
          setSelected('profile')
        }
      }} />
    )
    if (selected === 'profile' && profileUserId) return (
      <ProfilePage
        userId={profileUserId}
        onBackToContacts={() => {
          setSelected('users')
        }}
      />
    )
    if (selected === 'selfReviews') return <SelfReportReviewList />
    if (selected === 'notificationTemplates') return <NotificationTemplatesPage />
    if (selected === 'permissionCenter') return <PermissionCenterPage />
    if (selected === 'auditLogs') return <OperationLogsPage />
    return null
  }, [selected, profileUserId, me])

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
  }

  return (
    <AdminLayout
      selected={selected}
      onNavigate={handleNavigate}
      userName={me.name}
      userRoles={me.roles}
    >
      {outlet ?? content}
      <AdminAssignmentModal
        isOpen={showAssignAdmin}
        onClose={() => setShowAssignAdmin(false)}
        onSuccess={() => setShowAssignAdmin(false)}
      />
    </AdminLayout>
  )
}

export default App
