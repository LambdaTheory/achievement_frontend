import { useEffect, useMemo, useState } from "react";
import { userService, type User } from "@/services/users";
import { ArrowLeftOutlined } from '@ant-design/icons';
import { ApiError, errorHandler } from "@/utils/api";
import { showError } from "@/utils/notification";
import UserAchievementShowcase from "@/components/UserAchievementShowcase";
import { api } from "@/utils/api";
import { authService, type UserInfo } from "@/services/auth";
import { Tooltip } from 'antd';

export default function ProfilePage({ userId, onBackToContacts, onUserClick }: { userId: string; onBackToContacts?: () => void; onUserClick?: (userId: string) => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [totalExp, setTotalExp] = useState<number | undefined>(undefined);
  const [likeLoading, setLikeLoading] = useState(false);
  const [likedToday, setLikedToday] = useState<boolean | null>(null);
  const [totalLikesReceived, setTotalLikesReceived] = useState<number | null>(null);
  const [latestSelfDesc, setLatestSelfDesc] = useState<string | null>(null);
  const [me, setMe] = useState<UserInfo | null>(null);
  const [showLikeDetails, setShowLikeDetails] = useState(false);
  const [likeDetails, setLikeDetails] = useState<Array<{
    id: number;
    likerId: string;
    likerName: string;
    likerAvatar?: string | null;
    likeDate: string;
    createdAt: string;
  }> | null>(null);
  const [likeDetailsLoading, setLikeDetailsLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        // 当前登录用户，用于判断是否本人
        try {
          const current = await authService.getCurrentUser();
          setMe(current);
        } catch {
          setMe(null);
        }
        const u = await userService.getUserById(userId);
        setUser(u);
        setAvatarUrl(u.avatar);
        setTotalExp(u.totalExp);
        
        const status = await userService.getLikeStatusToday(userId);
        setLikedToday(!!status.liked);
        
        try {
          const total = await userService.getTotalLikesReceived(userId);
          setTotalLikesReceived(total.totalLikesReceived ?? 0);
        } catch {
          setTotalLikesReceived(null);
        }

        try {
          const latest = await api.get<{
            id: number;
            userId: string;
            content: string;
            status: string;
            approveTime?: string;
          } | null>(
            `/self-reports/user/${encodeURIComponent(userId)}/latest/approved`
          );
          setLatestSelfDesc(latest?.content ?? null);
        } catch {
          setLatestSelfDesc(null);
        }
      } catch (e) {
        const msg =
          e instanceof ApiError
            ? errorHandler.getUserFriendlyMessage(e)
            : (e as Error).message;
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  const levelRange = useMemo(() => {
    const level = user?.level ?? 0;
    if (level <= 0) return { min: 0, max: 4 };
    if (level === 1) return { min: 5, max: 29 };
    if (level === 2) return { min: 30, max: 69 };
    return { min: 70, max: Infinity };
  }, [user?.level]);

  const progress = useMemo(() => {
    if (typeof totalExp !== "number") return { percent: 0, visiblePercent: 0, current: 0, span: 0 };
    const max = levelRange.max;
    if (!isFinite(max)) return { percent: 100, visiblePercent: 100, current: totalExp, span: 0 };
    const nextThreshold = max + 1;
    const pct = Math.round((Math.min(totalExp, nextThreshold) / nextThreshold) * 100);
    return { percent: pct, visiblePercent: pct, current: totalExp, span: nextThreshold };
  }, [totalExp, levelRange]);

  const nextLevelText = useMemo(() => {
    if (typeof totalExp !== "number") return "经验：—";
    if (!isFinite(levelRange.max)) return "已满级";
    const nextMin = levelRange.max + 1;
    const remaining = Math.max(0, nextMin - totalExp);
    return `距离下一级还差 ${remaining} 经验`;
  }, [totalExp, levelRange]);

  const handleShowLikeDetails = async () => {
    if (!user) return;
    
    if (showLikeDetails) {
      setShowLikeDetails(false);
      return;
    }

    try {
      setLikeDetailsLoading(true);
      const response = await userService.getLikesReceivedDetails(user.id, 50);
      setLikeDetails(response.likes);
      setShowLikeDetails(true);
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? errorHandler.getUserFriendlyMessage(e)
          : (e as Error).message;
      showError(msg);
    } finally {
      setLikeDetailsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner w-8 h-8"></div>
        <span className="ml-3 text-text-muted">加载员工主页...</span>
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

  if (!user) return null;

  return (
    <div className="space-y-8 fade-in">
      <div className="flex items-center">
        <button
          aria-label="返回通讯录"
          className="group inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-200 bg-white/70 text-emerald-800 text-sm shadow-sm hover:bg-white hover:shadow transition"
          onClick={() => (onBackToContacts ? onBackToContacts() : history.back())}
        >
          <ArrowLeftOutlined className="text-emerald-600 transition-transform group-hover:-translate-x-0.5" />
          <span>返回通讯录</span>
        </button>
      </div>


      {/* Main Content Grid - Left: Profile, Right: Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Side - Personal Information */}
        <div className="lg:col-span-1">
          {/* Profile Card */}
          <div className="bg-white rounded-xl p-8 text-center shadow-sm border border-gray-200">
            {/* Avatar */}
            <div className="relative w-24 h-24 mx-auto mb-4">
              {/* Pulsing border animation - different for inactive users */}
              {user.status === 'inactive' ? (
                <>
                  <div className="absolute inset-1 rounded-full border border-gray-300 opacity-40"></div>
                  <div className="absolute inset-0.5 rounded-full border border-gray-400 opacity-60"></div>
                </>
              ) : (
                <>
                  <div className="absolute inset-1 rounded-full border border-green-400 animate-ping opacity-60"></div>
                  <div className="absolute inset-0.5 rounded-full border border-green-500 animate-pulse opacity-80"></div>
                </>
              )}
              
              {/* Avatar content */}
              <div className={`avatar-base w-full h-full border-brand-primary/30 relative z-10 ${user.status === 'inactive' ? 'grayscale opacity-75' : ''}`}>
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full backdrop-blur-sm flex items-center justify-center text-text-primary font-bold text-2xl ${
                    user.status === 'inactive' 
                      ? 'bg-gradient-to-br from-gray-300/20 to-gray-400/20' 
                      : 'bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20'
                  }`}>
                    {user.name.slice(0, 1)}
                  </div>
                )}
              </div>
            </div>

            {/* Name and Level */}
            <div className="flex flex-col items-center gap-1 mb-2">
              <div className="flex items-baseline justify-center gap-2">
                <h2 className="text-xl font-bold text-text-primary">
                  {user.name}
                </h2>
                <span className="text-sm text-gray-500 font-medium">
                  Lv. {user.level ?? '-'}
                </span>
              </div>
              {user.status === 'inactive' && (
                <div className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full border">
                  <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                  <span>已离职</span>
                </div>
              )}
            </div>
            <p className="text-text-muted text-sm mb-4">
              {latestSelfDesc ? (
                <Tooltip title={latestSelfDesc.replace(/[#*`]/g, '')} placement="bottom">
                  <span className="line-clamp-2 cursor-help">
                    {latestSelfDesc.replace(/[#*`]/g, '').substring(0, 50)}...
                  </span>
                </Tooltip>
              ) : (
                '海纳百川，有容乃大'
              )}
            </p>

            {/* Stats Section */}
            <div className="space-y-4 mb-6">
              {/* Experience */}
              <div className="text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-text-muted">经验值</span>
                  <span className="text-xs text-text-primary">{typeof totalExp === 'number' ? totalExp : 0}</span>
                </div>
                <div className="progress-bar h-1">
                  <div 
                    className="progress-fill h-1"
                    style={{ width: `${progress.visiblePercent}%` }}
                  />
                </div>
                <div className="text-xs text-text-muted mt-1">{nextLevelText}</div>
              </div>

              {/* Likes */}
              {typeof totalLikesReceived === 'number' && (
                <div className="bg-gradient-to-r from-pink-50 to-red-50 rounded-lg p-3 border border-pink-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-pink-400 to-red-400 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm">♥</span>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-700">获赞数</div>
                        <div className="text-xs text-gray-500">累计收到</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <button
                        onClick={handleShowLikeDetails}
                        disabled={likeDetailsLoading}
                        className="text-xl font-bold text-pink-600 underline decoration-2 underline-offset-2 hover:text-pink-700 transition-colors cursor-pointer disabled:opacity-50"
                        title="点击查看点赞详情"
                      >
                        {likeDetailsLoading ? '...' : totalLikesReceived}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Like Details Modal */}
              {showLikeDetails && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
                  <div 
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
                    onClick={() => setShowLikeDetails(false)}
                  />
                  <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[70vh] overflow-hidden z-[10001]">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white p-4 flex items-center justify-between">
                      <h3 className="text-lg font-semibold">点赞用户列表</h3>
                      <button
                        onClick={() => setShowLikeDetails(false)}
                        className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors duration-200"
                      >
                        <span className="text-lg">×</span>
                      </button>
                    </div>
                    
                    {/* Likers List */}
                    <div className="p-4 overflow-y-auto max-h-[50vh]">
                      {likeDetails && likeDetails.length > 0 ? (
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                          {likeDetails.map((like) => (
                            <div key={like.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                                {like.likerAvatar ? (
                                  <img src={like.likerAvatar} alt={like.likerName} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-white text-sm font-bold">
                                    {like.likerName.slice(0, 1)}
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm leading-relaxed text-left">
                                  <button
                                    onClick={() => {
                                      // 关闭点赞详情弹窗
                                      setShowLikeDetails(false);
                                      
                                      if (onUserClick) {
                                        onUserClick(like.likerId);
                                      } else {
                                        // 默认行为：刷新页面并跳转到用户页面
                                        const currentUrl = new URL(window.location.href);
                                        currentUrl.searchParams.set('userId', like.likerId);
                                        window.location.href = currentUrl.toString();
                                      }
                                    }}
                                    className="font-bold text-blue-600 hover:text-blue-800 hover:underline transition-colors cursor-pointer bg-transparent border-none p-0 m-0"
                                    title={`查看${like.likerName}的主页`}
                                  >
                                    {like.likerName}
                                  </button>
                                  <span className="font-semibold text-gray-500 text-xs mx-1">在{like.likeDate}</span>
                                  <span className="font-semibold text-pink-500 text-xs">给TA点赞了一次</span>
                                  <span className="text-pink-400 font-normal">~</span>
                                </div>
                              </div>
                              <div className="text-pink-500 text-lg">
                                ♥
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          暂无点赞记录
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Button */}
            {me?.userId !== user.id && (
              <button
                className={`btn-primary w-full text-sm py-2 ${
                  likedToday || user.status === 'inactive' ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                disabled={likeLoading || likedToday === true || user.status === 'inactive'}
                onClick={async () => {
                  if (user.status === 'inactive') return;
                  try {
                    setLikeLoading(true);
                    await userService.likeColleague(user.id);
                    setLikedToday(true);
                    setTotalLikesReceived((prev) =>
                      typeof prev === "number" ? prev + 1 : 1
                    );
                  } catch (e) {
                    const msg =
                      e instanceof ApiError
                        ? errorHandler.getUserFriendlyMessage(e)
                        : (e as Error).message;
                    showError(msg);
                  } finally {
                    setLikeLoading(false);
                  }
                }}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                  </svg>
                  <span>
                    {user.status === 'inactive'
                      ? "员工已离职"
                      : likedToday
                      ? "今天已点赞"
                      : likeLoading
                      ? "点赞中..."
                      : "为 TA 点赞"}
                  </span>
                </span>
              </button>
            )}

            {/* Additional Info */}
            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="text-xs text-text-muted space-y-1">
                <div className="flex items-center justify-center gap-1">
                  <span>📍</span>
                  <span>成就系统用户</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <span>⏰</span>
                  <span>活跃用户</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Achievements */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 h-full">
            <UserAchievementShowcase userId={user.id} onlyShowOwned={true} />
          </div>
        </div>
      </div>
    </div>
  );
}
