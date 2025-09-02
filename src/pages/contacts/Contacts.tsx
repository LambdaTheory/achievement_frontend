import { useEffect, useState } from "react";
import { userService } from "@/services/users";
import { Tooltip, Button, message } from "antd";
import { HeartFilled, SketchOutlined, SyncOutlined } from "@ant-design/icons";

type DirectoryUser = {
  id: string;
  name: string;
  nickname?: string;
  avatar?: string;
  level?: number;
  totalExp?: number;
  joinDate?: string;
  likeStats?: {
    userLikes: {
      today: number;
      total: number;
    };
    achievementLikes: {
      today: number;
      total: number;
    };
    totalLikes: {
      today: number;
      total: number;
    };
  };
};

export interface ContactsProps {
  onOpenProfile?: (userId: string) => void;
  currentUserRoles?: string[];
}

export default function Contacts({ onOpenProfile, currentUserRoles }: ContactsProps) {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [syncing, setSyncing] = useState(false);

  // 检查是否为管理员或超级管理员
  const isAdmin = (currentUserRoles || []).some(r => r === 'admin' || r === 'super_admin');

  useEffect(() => {
    const load = async () => {
      try {
        const list = await userService.getDirectory();
        setUsers(list);
      } catch (e) {
        setError("加载通讯录失败");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // 同步员工信息
  const handleSyncEmployees = async () => {
    if (!isAdmin) {
      message.error('权限不足，只有管理员可以执行此操作');
      return;
    }

    setSyncing(true);
    try {
      const result = await userService.syncEmployees();
      message.success(`同步成功！共处理 ${result.details.total} 个员工，新增 ${result.details.created} 个，更新 ${result.details.updated} 个，停用 ${result.details.deactivated} 个`);
      
      // 重新加载用户列表
      const list = await userService.getDirectory();
      setUsers(list);
    } catch (error: any) {
      console.error('同步员工信息失败:', error);
      message.error(error?.message || '同步员工信息失败，请稍后重试');
    } finally {
      setSyncing(false);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.nickname &&
        user.nickname.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner w-8 h-8"></div>
        <span className="ml-3 text-text-muted">加载通讯录...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-6 border border-brand-error/30">
        <div className="flex items-center gap-3">
          <div className="text-2xl">❌</div>
          <div>
            <h3 className="text-text-primary font-medium">加载失败</h3>
            <p className="text-text-muted text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-full mx-auto">
        {/* 标题区域 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">团队通讯录</h1>
          <p className="text-gray-600">查看和搜索团队成员信息</p>
        </div>

        {/* 内容区域 */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          {/* 搜索区域 */}
          <div className="p-6 border-b border-gray-200 bg-gray-50">
            <div className="flex flex-col sm:flex-row gap-4 w-full justify-between">
              {/* 同步按钮 - 只有管理员可见 */}
              {isAdmin && (
                <div className="flex items-center">
                  <Button
                    type="primary"
                    icon={<SyncOutlined spin={syncing} />}
                    onClick={handleSyncEmployees}
                    loading={syncing}
                    className="bg-blue-500 hover:bg-blue-600 border-blue-500 hover:border-blue-600"
                  >
                    {syncing ? '同步中...' : '同步员工信息'}
                  </Button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative ">
                  <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-text-muted">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="搜索成员姓名或昵称..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="lg:w-80 pl-12 pr-4 py-4 bg-white border border-gray-300 rounded-2xl text-text-primary placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all duration-300"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                    >
                      <svg
                        className="w-5 h-5"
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
                    </button>
                  )}
                </div>

                {/* View Mode Toggle */}
                <div className="flex bg-white rounded-2xl p-1 border border-gray-300">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`px-4 py-2 rounded-xl transition-all duration-200 ${
                      viewMode === "grid"
                        ? "bg-emerald-500 text-white shadow-lg"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`px-4 py-2 rounded-xl transition-all duration-200 ${
                      viewMode === "list"
                        ? "bg-emerald-500 text-white shadow-lg"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 10h16M4 14h16M4 18h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 用户列表区域 */}
          <div className="p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-text-primary flex items-center gap-3">
                <span className="text-2xl">👨‍👩‍👧‍👦</span>
                团队成员
                <span className="text-lg text-text-muted font-normal">
                  ({filteredUsers.length})
                </span>
              </h2>

              {searchTerm && (
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full border border-emerald-200">
                  <span className="text-sm text-emerald-700">搜索:</span>
                  <span className="text-sm font-medium text-emerald-800">
                    "{searchTerm}"
                  </span>
                </div>
              )}
            </div>

            {filteredUsers.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-4xl">{searchTerm ? "🔍" : "👥"}</span>
                </div>
                <h3 className="text-xl font-semibold text-text-primary mb-3">
                  {searchTerm ? "未找到匹配的成员" : "暂无成员"}
                </h3>
                <p className="text-text-muted max-w-md mx-auto">
                  {searchTerm
                    ? "请尝试调整搜索关键词，或者浏览所有成员"
                    : "团队中还没有成员，请联系管理员添加成员"}
                </p>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="mt-4 btn-primary"
                  >
                    查看所有成员
                  </button>
                )}
              </div>
            ) : (
              <div
                className={`${
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                    : "space-y-4"
                }`}
              >
                {filteredUsers.map((user, index) => (
                  <div
                    key={user.id}
                    onClick={() => onOpenProfile?.(user.id)}
                    className={`group relative cursor-pointer transition-all duration-300 ${
                      viewMode === "grid"
                        ? "card-base p-4 hover-lift"
                        : "flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-300 hover:border-emerald-300 hover:shadow-lg"
                    }`}
                    style={{
                      animationDelay: `${index * 50}ms`,
                    }}
                  >
                    {viewMode === "grid" ? (
                      <>
                        {/* Grid View */}
                        <div className="flex flex-col items-center text-center space-y-3">
                          <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full blur opacity-0 group-hover:opacity-30 transition-opacity duration-300"></div>
                            <div className="relative w-16 h-16 rounded-full overflow-hidden border-3 border-white shadow-lg group-hover:scale-110 transition-transform duration-300">
                              {user.avatar ? (
                                <img
                                  src={user.avatar}
                                  alt={user.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold text-xl">
                                  {user.name.slice(0, 1)}
                                </div>
                              )}
                            </div>
                            {/* 等级徽章 */}
                            {user.level !== undefined && (
                              <div className="absolute -top-2 -right-2 px-2 py-1 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                                <span className="text-[10px] font-bold text-white">Lv{user.level}</span>
                              </div>
                            )}
                          </div>

                          <div className="space-y-1">
                            <h3 className="font-semibold text-text-primary group-hover:text-emerald-600 transition-colors text-base">
                              {user.name}
                            </h3>
                            {user.nickname && (
                              <p className="text-text-muted text-xs font-medium">
                                @{user.nickname}
                              </p>
                            )}
                          </div>

                          {/* 点赞统计 */}
                          {user.likeStats && (
                            <div className="flex items-center justify-center gap-2 text-xs">
                              <Tooltip title="个人获得的点赞数">
                                <div className="flex items-center gap-1 text-blue-500 bg-blue-50 px-2 py-1 rounded-full">
                                  <HeartFilled className="text-xs" />
                                  <span className="font-medium">{user.likeStats.userLikes.total}</span>
                                  <span className="text-gray-500">个人</span>
                                </div>
                              </Tooltip>
                              <Tooltip title="成就获得的点赞数">
                                <div className="flex items-center gap-1 text-amber-500 bg-amber-50 px-2 py-1 rounded-full">
                                  <SketchOutlined className="text-xs" />
                                  <span className="font-medium">{user.likeStats.achievementLikes.total}</span>
                                  <span className="text-gray-500">成就</span>
                                </div>
                              </Tooltip>
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-xs text-text-muted group-hover:text-emerald-600 transition-colors">
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                            <span>查看详情</span>
                          </div>
                        </div>

                        {/* Hover Effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </>
                    ) : (
                      <>
                        {/* List View */}
                        <div className="relative">
                          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-emerald-200 group-hover:border-emerald-400 transition-colors">
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt={user.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold">
                                {user.name.slice(0, 1)}
                              </div>
                            )}
                          </div>
                          {/* 等级徽章 */}
                          {user.level !== undefined && (
                            <div className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full border-2 border-white shadow-md flex items-center justify-center">
                              <span className="text-[10px] font-bold text-white">Lv{user.level}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-text-primary group-hover:text-emerald-600 transition-colors text-base">
                            {user.name}
                          </h3>
                          {user.nickname && (
                            <p className="text-text-muted text-xs font-medium">
                              @{user.nickname}
                            </p>
                          )}
                          {/* 点赞统计 */}
                          {user.likeStats && (
                            <div className="flex items-center gap-2 mt-1 text-xs">
                              <Tooltip title="个人获得的点赞数">
                                <div className="flex items-center gap-1 text-blue-500 bg-blue-50 px-2 py-1 rounded-full">
                                  <HeartFilled className="text-xs" />
                                  <span className="font-medium">{user.likeStats.userLikes.total}个人</span>
                                </div>
                              </Tooltip>
                              <Tooltip title="成就获得的点赞数">
                                <div className="flex items-center gap-1 text-amber-500 bg-amber-50 px-2 py-1 rounded-full">
                                  <SketchOutlined className="text-xs" />
                                  <span className="font-medium">{user.likeStats.achievementLikes.total}成就</span>
                                </div>
                              </Tooltip>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-sm font-medium">查看详情</span>
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
