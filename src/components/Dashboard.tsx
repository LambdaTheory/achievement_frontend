import { useEffect, useMemo, useState } from 'react';
import { authService, type UserInfo } from '@/services/auth';
import { userService } from '@/services/users';
import { ApiError, errorHandler, api } from '@/utils/api';
import UserAchievementShowcase from '@/components/UserAchievementShowcase';
import { Link } from 'react-router-dom';
import MarkdownView from '@/components/MarkdownView';

export default function Dashboard() {
  const [me, setMe] = useState<UserInfo | null>(null);
  const [_, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [totalExp, setTotalExp] = useState<number | undefined>(undefined);
  const [totalLikesReceived, setTotalLikesReceived] = useState<number | null>(null);
  const [latestSelfDesc, setLatestSelfDesc] = useState<string | null>(null);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        setLoading(true);
        setError(null);
        const user = await authService.getCurrentUser().catch(() => null);
        setMe(user);
        
        if (user?.avatarUrl || user?.avatar) setAvatarUrl((user?.avatarUrl as string) || user?.avatar);
        if (typeof user?.totalExp === 'number') setTotalExp(user.totalExp);
        else {
          try {
            const saved = localStorage.getItem('userInfo');
            if (saved) {
              const parsed = JSON.parse(saved);
              setAvatarUrl(prev => prev || parsed?.avatarUrl || parsed?.avatar);
              if (typeof parsed?.totalExp === 'number') setTotalExp(parsed.totalExp);
            }
          } catch {
            /* ignore */
          }
        }
        
        const refreshTotalLikes = async () => {
          try {
            if (user?.userId) {
              const total = await userService.getTotalLikesReceived(user.userId);
              setTotalLikesReceived(total.totalLikesReceived ?? 0);
            } else {
              setTotalLikesReceived(null);
            }
          } catch {
            setTotalLikesReceived(null);
          }
        };
        await refreshTotalLikes();

        const refreshLatestSelfDesc = async () => {
          try {
            if (user?.userId) {
              const latest = await api.get<{ id: number; userId: string; content: string; status: string; approveTime?: string } | null>(`/self-reports/user/${encodeURIComponent(user.userId)}/latest/approved`);
              setLatestSelfDesc(latest?.content ?? null);
            } else {
              setLatestSelfDesc(null);
            }
          } catch {
            setLatestSelfDesc(null);
          }
        };
        await refreshLatestSelfDesc();
        
        const timer = window.setInterval(refreshTotalLikes, 15000);
        return () => window.clearInterval(timer);
      } catch (e) {
        const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    const cleanup = bootstrap();
    return () => {
      Promise.resolve(cleanup).catch(() => void 0);
    };
  }, []);

  const levelRange = useMemo(() => {
    const level = me?.level ?? 0;
    if (level <= 0) return { min: 0, max: 4 };
    if (level === 1) return { min: 5, max: 29 };
    if (level === 2) return { min: 30, max: 69 };
    return { min: 70, max: Infinity };
  }, [me?.level]);

  const progress = useMemo(() => {
    if (typeof totalExp !== 'number') return { percent: 0, visiblePercent: 0, current: 0, span: 0 };
    const max = levelRange.max;
    if (!isFinite(max)) return { percent: 100, visiblePercent: 100, current: totalExp, span: 0 };
    const nextThreshold = max + 1;
    const pct = Math.round((Math.min(totalExp, nextThreshold) / nextThreshold) * 100);
    return { percent: pct, visiblePercent: pct, current: totalExp, span: nextThreshold };
  }, [totalExp, levelRange]);

  const nextLevelText = useMemo(() => {
    if (typeof totalExp !== 'number') return '经验：—';
    if (!isFinite(levelRange.max)) return '已满级';
    const nextMin = levelRange.max + 1;
    const remaining = Math.max(0, nextMin - totalExp);
    return `距离下一级还差 ${remaining} 经验`;
  }, [totalExp, levelRange]);

  return (
    <div className="space-y-8 fade-in">
      {/* Welcome Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold gradient-text mb-2">
          欢迎回来{me ? `，${me?.name}` : ''}
        </h1>
        <p className="text-text-muted">让我们一起探索成就的世界</p>
      </div>

      {error && (
        <div className="glass-card p-6 border border-brand-error/30">
          <div className="flex items-center gap-3">
            <div className="text-2xl">❌</div>
            <div>
              <h3 className="text-text-primary font-medium">加载失败</h3>
              <p className="text-text-muted text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Profile Header */}
      <div className="profile-header text-white">
        <div className="relative z-10 flex items-center gap-6">
          <div className="avatar-base w-24 h-24 border-white/30">
            {avatarUrl ? (
              <img src={avatarUrl} alt={me?.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-2xl">
                {me?.name?.slice(0, 1)}
              </div>
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-3xl font-bold mb-2">{me?.name || '未登录'}</h2>
            {typeof totalLikesReceived === 'number' && (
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
            <p className="text-text-muted italic">
              可在此填写个人简介、擅长、兴趣等信息。
            </p>
          )}
          <div className="mt-6">
            <Link to="/self-report/edit">
              <button className="btn-primary">
                编辑自述
              </button>
            </Link>
          </div>
        </div>

        {/* Level Progress */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-text-primary">等级进度</h3>
            <div className="badge-primary">等级 {me?.level ?? '-'}</div>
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
            <h3 className="text-2xl font-bold gradient-text mb-1">我的成就</h3>
            <p className="text-text-muted">继续努力，解锁更多成就！</p>
          </div>
        </div>
        <UserAchievementShowcase />
      </div>
    </div>
  );
}


