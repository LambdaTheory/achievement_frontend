# Frontend

Vite + React + TypeScript 前端。

## 开发

1. 安装依赖：

```bash
pnpm i # 或 npm i / yarn
```

2. 启动：

```bash
pnpm dev
```

默认端口 `5173`。

### 配置后端 API 地址

在前端项目根目录创建 `.env.local`（或 `.env`）：

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

说明：
- 如果后端通过 Docker 启动并暴露端口 3000，上述地址即可直接调用。
- 若后端部署到其他域名/端口，请把 `VITE_API_BASE_URL` 指向对应地址。

## 新版首页（B 端风格）

- 引入后台布局（顶部栏 + 侧边导航）：`src/components/layout/AdminLayout.tsx`
- 工作台 Dashboard：`src/components/Dashboard.tsx`
  - 欢迎区、我的角色/权限/等级
  - 最近成就卡片（取分页前 6 条）
- 左侧导航：总览、成就管理、用户（通讯录）、权限、员工自述审核（仅管理员/超级管理员可见）。
  - 员工自述审核：进入后展示待审核列表，支持“通过/驳回”，操作后自动刷新列表。
- 未登录展示 `src/components/LoginPanel.tsx`（内部使用飞书登录组件）。

## 设计说明

- Tailwind 基础样式，按钮组件位于 `src/components/ui/button.tsx`
- 已集成 Ant Design：在 `src/main.tsx` 通过 `ConfigProvider` 设置中文 locale，样式采用 `antd/dist/reset.css`。
- 已全量迁移到 antd 组件：
  - 布局：`src/components/layout/AdminLayout.tsx` 使用 antd `Layout/Menu`。
  - 登录面板：`src/components/LoginPanel.tsx` 使用 `Card/Typography`。
  - 主页：`src/components/HomePage.tsx` 使用 `Card/Segmented/List/Empty`。
  - 工作台：`src/components/Dashboard.tsx` 使用 `Card/Avatar/Progress/Button`。
  - 成就管理：`src/components/AchievementsList.tsx` 使用 `Table/Input/Select/Popconfirm`。
  - 通讯录、个人主页、成就展示等页面均已替换为 antd 组件。
- `App.tsx` 负责读取当前用户并在后台布局中渲染模块
- 保留原有 `AchievementsList`、`UserAchievementShowcase`，集成到后台布局
- 新增 `Contacts.tsx` 展示通讯录（进入“用户”菜单自动加载 `/api/v1/users/directory`）
  - 支持点击联系人打开“员工主页”弹窗，展示该员工的基础信息与其“展示中的成就”（与总览页的成就展示组件复用）。
  - 组件：`src/components/ProfileModal.tsx`（弹窗）+ `src/components/UserAchievementShowcase.tsx`（支持传入 `userId` 查看他人，未传为“我的”并支持编辑展示）。

## 运行截图

开发环境访问后可见后台风格界面（顶部栏、侧边栏、工作台与成就列表）。
