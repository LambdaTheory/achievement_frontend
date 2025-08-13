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

### 近期改动

- 修复：进入“编辑自述”子路由后，侧边栏点击无响应的问题。现在切换左侧菜单会先回到根路径并更新所选模块（见 `src/App.tsx` 中 `handleNavigate`）。
- 优化：在“编辑自述”右侧预览区域顶部增加“返回上一页”按钮，便于快速返回（见 `src/components/SelfReportEditor.tsx`）。
- 新增：在员工主页（`ProfilePage`）左上角加入“返回通讯录”按钮；当从通讯录打开他人主页时，可快速切回通讯录（见 `src/App.tsx` 传入 `onBackToContacts` 回调与 `src/components/ProfilePage.tsx`）。
- 优化：发放成就后“选择群组”弹窗交互与样式（`src/components/AchievementGrantModal.tsx`）：
  - 防重复发送：新增发送中状态 `notifying`，在发送期间禁用“关闭/跳过/发送”按钮，避免多次点击导致重复通知。
  - 正确通知目标：记录本次发放的成就 ID（`grantedAchievementId`），发送群通知时不再使用占位/错误的成就 ID。
  - 细节样式：更合理的卡片宽度、圆角与阴影、群列表信息展示细化（外部群标记、描述行、头像尺寸）。
  - 遮罩/毛玻璃：取消毛玻璃，使用纯净半透明遮罩（`bg-black/50`）与实体卡片（`card-base`），观感更清晰。

### 主题与配色（统一规范）

- 品牌主色：`#10b981`（Tailwind `emerald-500`），辅色：`#14b8a6`
- 中性色：
  - 背景 `--background: 255 255 255`（白）
  - 表面 `--surface: 248 250 252`，提升 `--surface-elevated: 241 245 249`
  - 卡片 `--surface-card: 255 255 255`
- 文本：`--text-primary: 15 23 42`、`--text-secondary: 71 85 105`、`--text-muted: 148 163 184`
- 语义色：成功 `--brand-success: 34 197 94`、警告 `--brand-warning: 251 146 60`、错误 `--brand-error: 239 68 68`

实现方式：

- 所有颜色以 CSS 变量（RGB 三元组）定义在 `src/index.css` 的 `:root` 和 `[data-theme="dark"]` 下。
- Tailwind 的颜色映射已改为 `rgb(var(--...))`（见 `tailwind.config.js`），避免将 RGB 变量误用为 HSL 造成偏色。
- Ant Design 主题主色在 `src/main.tsx` 通过 `ConfigProvider` 设为 `#10b981`。

使用约定：

- 页面背景统一使用 `bg-background`，内容容器使用 `bg-surface`/`bg-surface-card`。
- 强调/按钮梯度使用 `from-emerald-500 to-teal-500` 或 `.btn-primary`/`.gradient-text` 组件类。
- 禁止直接写死高饱和度黄色背景；如需提示色，使用语义类或变量（如 `--brand-warning`）。
- 新增 `Contacts.tsx` 展示通讯录（进入“用户”菜单自动加载 `/api/v1/users/directory`）
  - 支持点击联系人打开“员工主页”弹窗，展示该员工的基础信息与其“展示中的成就”（与总览页的成就展示组件复用）。
  - 组件：`src/components/ProfileModal.tsx`（弹窗）+ `src/components/UserAchievementShowcase.tsx`（支持传入 `userId` 查看他人，未传为“我的”并支持编辑展示）。

## 运行截图

开发环境访问后可见后台风格界面（顶部栏、侧边栏、工作台与成就列表）。
