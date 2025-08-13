import { useEffect, useMemo, useState } from "react";
import { userService, type User } from "@/services/users";
import { ArrowLeftOutlined } from '@ant-design/icons';
import { ApiError, errorHandler } from "@/utils/api";
import UserAchievementShowcase from "./UserAchievementShowcase";
import MarkdownView from "@/components/MarkdownView";
import { api } from "@/utils/api";
import { authService, type UserInfo } from "@/services/auth";

export default function ProfilePage({ userId, onBackToContacts }: { userId: string; onBackToContacts?: () => void }) {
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
      {/* Profile Header */}
      <div className="profile-header text-white">
        <div className="relative z-10 flex items-center gap-6">
          <div className="avatar-base w-24 h-24 border-white/30">
            {avatarUrl ? (
              <img src={avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-2xl">
                {user.name.slice(0, 1)}
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-2">{user.name}</h1>
            {user.nickname && (
              <p className="text-lg text-white/80 mb-2">@{user.nickname}</p>
            )}
            {typeof totalLikesReceived === "number" && (
              <div className="flex items-center gap-2 text-white/90">
                <span className="text-2xl">💖</span>
                <span className="text-lg font-medium">累计收到 {totalLikesReceived} 个赞</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Self Description */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-text-primary">个人简介</h3>
            <div className="badge-primary">简介</div>
          </div>
          {latestSelfDesc ? (
            <div className="prose prose-sm max-w-none text-text-secondary">
              <MarkdownView markdown={latestSelfDesc} />
            </div>
          ) : (
            <p className="text-text-muted italic">暂无已批准的自述</p>
          )}
          <div className="mt-6">
            {me?.userId !== user.id && (
            <button
              className={`btn-primary ${likedToday ? 'opacity-50 cursor-not-allowed' : ''}`}
              disabled={likeLoading || likedToday === true}
              onClick={async () => {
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
                  alert(msg);
                } finally {
                  setLikeLoading(false);
                }
              }}
            >
              <span className="flex items-center gap-2">
                <span>💖</span>
                <span>
                  {likedToday
                    ? "今天已点赞"
                    : likeLoading
                    ? "点赞中..."
                    : "为 TA 点赞"}
                </span>
              </span>
            </button>
            )}
          </div>
        </div>

        {/* Level Progress */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-text-primary">等级进度</h3>
            <div className="badge-primary">等级 {user?.level ?? "-"}</div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-lg font-medium text-text-primary">
                当前等级
              </span>
              <span className="text-sm text-text-muted">{nextLevelText}</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${progress.visiblePercent}%` }}
              />
            </div>
            <div className="flex justify-between text-sm text-text-muted">
              <span>经验值: {typeof totalExp === 'number' ? totalExp : 0}</span>
              <span>{isFinite(levelRange.max) ? levelRange.max + 1 : '∞'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements Section */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold gradient-text mb-1">成就展示</h3>
            <p className="text-text-muted">查看 {user.name} 的成就</p>
          </div>
          <div className="badge-primary">成就</div>
        </div>
        <UserAchievementShowcase userId={user.id} />
      </div>
    </div>
  );
}
