import { useState, useEffect } from "react";
import { Button, Typography, Avatar, Tag, Alert } from "antd";
import { LogoutOutlined } from "@ant-design/icons";
import AdminAssignmentModal from "./AdminAssignmentModal";
import AchievementCreateModal from "../pages/achievements/components/AchievementCreateModal";
import { authService } from "../services/auth";
import { errorHandler, ApiError } from "../utils/api";
import { isTokenExpired, getTokenRemainingTime } from "../utils/jwt";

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

export default function FeishuLogin({
  embedded = false,
}: { embedded?: boolean } = {}) {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{
    message: string;
    type: "loading" | "success" | "error";
  } | null>(null);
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
    const token = localStorage.getItem("accessToken");
    const refreshToken = localStorage.getItem("refreshToken");

    if (!token || !refreshToken) {
      return;
    }

    const remainingTime = getTokenRemainingTime(token);
    // 如果token在30分钟内过期，尝试刷新
    const thirtyMinutes = 30 * 60 * 1000;

    if (remainingTime > 0 && remainingTime < thirtyMinutes) {
      try {
        console.log("Token即将过期，正在自动刷新...");
        setStatus({ message: "正在刷新Token...", type: "loading" });

        const refreshResult = await authService.refreshToken(refreshToken);

        // 更新本地存储
        localStorage.setItem("accessToken", refreshResult.token);
        localStorage.setItem("refreshToken", refreshResult.refreshToken);

        // 更新userInfo中的token信息
        if (userInfo) {
          setUserInfo({
            ...userInfo,
            token: refreshResult.token,
            refreshToken: refreshResult.refreshToken,
            expiresIn: refreshResult.expiresIn,
          });
        }

        setStatus({ message: "Token刷新成功！", type: "success" });
        console.log("Token刷新成功");

        // 立即更新token状态
        setTimeout(() => updateTokenStatus(), 100);
      } catch (error) {
        console.error("Token刷新失败:", error);
        setStatus({ message: "Token刷新失败，请重新登录", type: "error" });
        // 刷新失败，清理登录状态
        setTimeout(() => clearLoginState(), 2000);
      }
    }
  };

  // 更新token状态
  const updateTokenStatus = () => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      const expired = isTokenExpired(token);
      // 如果token已过期，提示用户重新登录
      if (expired && userInfo) {
        setStatus({ message: "Token已过期，请重新登录", type: "error" });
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
    const token = localStorage.getItem("accessToken");
    const savedUserInfo = localStorage.getItem("userInfo");

    if (token && savedUserInfo) {
      try {
        // 验证token是否仍然有效，并获取最新的用户信息
        await getCurrentUserInfo();
      } catch (error) {
        console.error("Token validation failed:", error);
        // Token无效，清理本地存储
        clearLoginState();
      }
    }
  };

  // 获取当前用户信息（包括角色）
  const getCurrentUserInfo = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        throw new Error("No access token found");
      }

      setStatus({ message: "正在获取用户信息...", type: "loading" });

      const userData = await authService.getCurrentUser();

      // 转换UserInfo到CurrentUserInfo格式
      const currentUserData: CurrentUserInfo = {
        id: userData.id,
        userId: userData.userId ?? userData.id,
        name: userData.name,
        level: userData.level,
        roles: userData.roles,
        permissions: userData.permissions,
      };

      setCurrentUser(currentUserData);
      setStatus({ message: "用户信息获取成功！", type: "success" });

      // 如果没有userInfo（页面刷新的情况），从localStorage恢复基本信息
      if (!userInfo) {
        const savedUserInfo = localStorage.getItem("userInfo");
        if (savedUserInfo) {
          const parsedUserInfo = JSON.parse(savedUserInfo);
          // 构造一个基本的LoginData对象
          const basicLoginData: LoginData = {
            user: {
              ...parsedUserInfo,
              level: currentUserData.level,
              roles: currentUserData.roles,
              permissions: currentUserData.permissions,
            },
            token: token,
            refreshToken: localStorage.getItem("refreshToken") || "",
            expiresIn: "从缓存恢复",
          };
          setUserInfo(basicLoginData);
        }
      }
    } catch (error) {
      console.error("Get current user error:", error);
      if (error instanceof ApiError) {
        setStatus({
          message: `获取用户信息失败: ${errorHandler.getUserFriendlyMessage(
            error
          )}`,
          type: "error",
        });
      } else {
        setStatus({
          message: `获取用户信息失败: ${(error as Error).message}`,
          type: "error",
        });
      }
      throw error;
    }
  };

  // 清理登录状态
  const clearLoginState = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userInfo");
    setUserInfo(null);
    setCurrentUser(null);
    setStatus(null);
  };

  const checkUrlParams = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const loginSuccess = urlParams.get("login_success");
    const userData = urlParams.get("user_data");
    const loginError = urlParams.get("login_error");
    const selected = urlParams.get("selected");

    if (loginSuccess === "true" && userData) {
      try {
        const data = JSON.parse(decodeURIComponent(userData));
        setStatus({ message: "登录成功！", type: "success" });
        setUserInfo(data);
        // 清理URL参数但保留 selected 用于回跳
        const base = new URL(window.location.href);
        base.search = "";
        if (selected) base.searchParams.set("selected", selected);
        window.history.replaceState({}, document.title, base.toString());
        // 获取完整的用户信息（包括角色）
        setTimeout(() => getCurrentUserInfo(), 500);
      } catch (error) {
        setStatus({ message: "解析登录数据失败", type: "error" });
        console.error("Parse user data error:", error);
      }
    } else if (loginError) {
      setStatus({
        message: `登录失败: ${decodeURIComponent(loginError)}`,
        type: "error",
      });
      // 清理URL参数
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  const initiateLogin = async () => {
    try {
      setIsLoading(true);
      setStatus({ message: "正在获取授权URL...", type: "loading" });

      const apiBase = (
        import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1"
      ).replace(/\/$/, "");
      const redirectUri = `${apiBase}/feishu/oauth/callback`;
      const callbackUrl = window.location.href;

      console.log("发起登录请求:", { redirectUri, callbackUrl });
      const data = await authService.getFeishuAuthUrl(redirectUri, callbackUrl);
      console.log("获取授权URL响应:", data);

      console.log("检查authUrl存在性:", {
        data: data,
        "data.authUrl": data.authUrl,
        authUrl类型: typeof data.authUrl,
        authUrl长度: data.authUrl?.length,
      });

      if (data.authUrl) {
        // 清理URL中的空格和反引号
        const cleanUrl = data.authUrl.trim().replace(/^`|`$/g, "");
        console.log("原始URL:", data.authUrl);
        console.log("清理后URL:", cleanUrl);

        if (cleanUrl) {
          setStatus({ message: "正在跳转到飞书授权页面...", type: "loading" });
          console.log("准备跳转到:", cleanUrl);
          window.location.href = cleanUrl;
        } else {
          throw new Error("清理后的授权URL为空");
        }
      } else {
        console.error("授权URL为空:", data);
        console.error("data结构:", JSON.stringify(data, null, 2));
        throw new Error("获取授权URL失败: 响应中没有授权URL");
      }
    } catch (error) {
      setIsLoading(false);
      console.error("登录错误详情:", error);

      let errorMessage = "登录失败";
      if (error instanceof Error) {
        errorMessage = `登录失败: ${error.message}`;
      } else if (typeof error === "string") {
        errorMessage = `登录失败: ${error}`;
      }

      setStatus({ message: errorMessage, type: "error" });
    }
  };

  // testApiCall 移除（避免未使用警告）

  // 处理登出
  const handleLogout = () => {
    if (confirm("确定要登出吗？")) {
      clearLoginState();
      setStatus({ message: "已成功登出", type: "success" });
    }
  };

  // 处理管理员分配成功
  const handleAdminAssignmentSuccess = () => {
    setStatus({ message: "管理员权限分配成功！", type: "success" });
    // 可以在这里刷新当前用户信息或做其他处理
  };

  const handleAchievementCreated = (name: string) => {
    setStatus({ message: `成就「${name}」创建成功！`, type: "success" });
  };

  const displayUserInfo = (data: LoginData) => {
    const { user, token, refreshToken } = data;

    // 保存token到localStorage
    localStorage.setItem("accessToken", token);
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("userInfo", JSON.stringify(user));

    // 立即更新token状态
    updateTokenStatus();
  };

  useEffect(() => {
    if (userInfo) {
      displayUserInfo(userInfo);
      // 登录成功后跳转到主页
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
    }
  }, [userInfo]);

  // Embedded mode content for login page
  if (embedded) {
    return (
      <div className="w-full">
        {status && (
          <div
            className={`mb-6 p-4 rounded-xl border ${
              status.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : status.type === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-blue-50 border-blue-200 text-blue-700"
            }`}
          >
            <div className="flex items-center gap-2">
              {status.type === "loading" && (
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              )}
              {status.type === "success" && (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
              {status.type === "error" && (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
              <span className="text-sm font-medium">{status.message}</span>
            </div>
          </div>
        )}

        {!userInfo ? (
          <div className="space-y-6">
            {/* 登录按钮 */}
            <button
              onClick={initiateLogin}
              disabled={isLoading}
              className="w-full h-14 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>正在跳转到飞书...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  <span>使用飞书登录</span>
                </div>
              )}
            </button>

            {/* 安全提示 */}
            <div className="text-center">
              <p className="text-sm text-slate-500">安全的企业级身份验证</p>
            </div>
          </div>
        ) : (
          <div className="bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl p-6 shadow-lg">
            <div className="text-center space-y-4">
              {/* 用户头像 */}
              <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 rounded-full border-2 border-blue-400 animate-pulse opacity-60"></div>
                <Avatar
                  size={64}
                  src={userInfo.user.avatarUrl}
                  className="relative z-10 border-2 border-white shadow-lg"
                >
                  {userInfo.user.name?.[0]}
                </Avatar>
              </div>

              {/* 用户信息 */}
              <div>
                <Typography.Text strong className="text-lg text-slate-800">
                  {userInfo.user.name}
                </Typography.Text>
                <div className="mt-2 flex flex-wrap gap-1 justify-center">
                  {currentUser?.roles?.map((role, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium"
                    >
                      {role === "super_admin"
                        ? "超级管理员"
                        : role === "admin"
                        ? "管理员"
                        : role}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full page content (for debugging)
  const content = (
    <div className="max-w-md w-full">
      <div className="glass-card p-8">
        <div className="space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            {/* Logo */}
            <div className="flex justify-center">
              <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-3xl flex items-center justify-center shadow-xl">
                <span className="text-3xl font-bold text-white">🏆</span>
              </div>
            </div>

            {/* Title */}
            <div>
              <h1 className="text-3xl font-bold gradient-text mb-2">
                成就运营后台
              </h1>
              <p className="text-text-muted text-lg">使用飞书账号安全登录</p>
            </div>
          </div>

          {/* Login Button */}
          <button
            onClick={initiateLogin}
            disabled={isLoading}
            className="btn-primary w-full h-14 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>正在跳转到飞书...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <span className="text-xl">🔐</span>
                <span>使用飞书登录</span>
              </div>
            )}
          </button>

          {/* Status Alert */}
          {status && (
            <Alert
              message={status.message}
              type={status.type === "loading" ? "info" : status.type}
              showIcon
              className="rounded-xl"
            />
          )}

          {/* User Info (after login) */}
          {userInfo && (
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-200">
              <div className="text-center space-y-4">
                {/* Avatar with animation */}
                <div className="relative w-20 h-20 mx-auto">
                  <div className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-pulse opacity-60"></div>
                  <div className="absolute inset-1 rounded-full border border-emerald-500 animate-ping opacity-40"></div>
                  <Avatar
                    size={80}
                    src={userInfo.user.avatarUrl}
                    className="relative z-10 border-2 border-white shadow-lg"
                  >
                    {userInfo.user.name?.[0]}
                  </Avatar>
                </div>

                {/* User Name */}
                <div>
                  <Typography.Text strong className="text-xl text-gray-800">
                    {userInfo.user.name}
                  </Typography.Text>
                  <div className="mt-2">
                    {currentUser?.roles?.map((role, index) => (
                      <Tag
                        key={index}
                        color="green"
                        className="rounded-full mx-1"
                      >
                        {role === "super_admin"
                          ? "超级管理员"
                          : role === "admin"
                          ? "管理员"
                          : role}
                      </Tag>
                    ))}
                  </div>
                </div>

                {/* Logout Button */}
                <Button
                  onClick={handleLogout}
                  icon={<LogoutOutlined />}
                  size="large"
                  className="w-full rounded-xl h-12"
                >
                  安全登出
                </Button>
              </div>
            </div>
          )}

          {/* Security Features */}
          <div className="text-center space-y-2">
            <div className="text-xs text-text-muted space-y-1">
              <div className="flex items-center justify-center gap-2">
                <span>🔒</span>
                <span>企业级安全认证</span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <span>⚡</span>
                <span>一键登录，快速访问</span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <span>🛡️</span>
                <span>数据传输加密保护</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-emerald-50 flex items-center justify-center p-6">
        {/* 背景装饰 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-gradient-to-br from-emerald-400/20 to-teal-400/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-pink-400/10 to-orange-400/10 rounded-full blur-3xl"></div>
        </div>

        {/* 主要内容 */}
        <div className="relative z-10">{content}</div>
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
