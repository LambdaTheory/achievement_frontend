import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import 'antd/dist/reset.css'
import App from './App.tsx'
import SelfReportEditor from './pages/self-report/SelfReportEditor'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

// 使用嵌套路由：让编辑页在 App 布局（含侧边栏）内渲染
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { path: 'self-report/edit', element: <SelfReportEditor /> },
    ]
  }
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider locale={zhCN} theme={{ token: { colorPrimary: '#10b981' } }}>
      <RouterProvider router={router} />
    </ConfigProvider>
  </StrictMode>,
)
