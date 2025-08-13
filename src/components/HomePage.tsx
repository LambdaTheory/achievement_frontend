import { useEffect, useMemo, useState } from 'react';
import { achievementService, type Achievement } from '@/services/achievements';
import { ApiError, errorHandler } from '@/utils/api';

type Group = { code: string; name: string; achievements: Achievement[] };

export default function HomePage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRecent, setShowRecent] = useState(false);
  const [recent, setRecent] = useState<Array<{ id: number; grantTime: string; likeCount: number; user: { userId: string; name: string; avatarUrl?: string | null }; achievement: { id: number; name: string; iconUrl?: string | null; rarity?: string | null } }>>([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        if (!showRecent) {
          const data = await achievementService.listGroupedByRarity();
          setGroups(data);
        } else {
          const data = await achievementService.listRecentGrants(10);
          setRecent(data);
        }
      } catch (e) {
        const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showRecent]);

  const hasData = useMemo(() => groups.some(g => (g.achievements?.length || 0) > 0), [groups]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner w-8 h-8"></div>
        <span className="ml-3 text-text-muted">加载主页...</span>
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

  if (!showRecent && !hasData) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">🏆</div>
        <h3 className="text-xl font-semibold text-text-primary mb-2">暂未配置任何成就</h3>
        <p className="text-text-muted">稍后再来看看吧～</p>
      </div>
    );
  }

  const CATEGORY_LABELS: Record<string, string> = {
    general: '通用',
    culture: '文化',
    contribution: '贡献',
  };



  return (
    <div className="space-y-8 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">成就概览</h1>
          <p className="text-text-muted">探索系统中的所有成就</p>
        </div>
        
        {/* View Toggle */}
        <div className="flex bg-surface-elevated rounded-xl p-1 border border-border-muted">
          <button
            onClick={() => setShowRecent(false)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              !showRecent 
                ? 'bg-brand-primary text-text-inverse shadow-lg' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            总成就
          </button>
          <button
            onClick={() => setShowRecent(true)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              showRecent 
                ? 'bg-brand-primary text-text-inverse shadow-lg' 
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            最近动态
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      {showRecent ? (
        recent.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">暂无最近记录</h3>
            <p className="text-text-muted">还没有新的成就获得记录</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recent.map((r) => (
              <div key={r.id} className="achievement-card hover-lift">
                <div className="flex items-start gap-4">
                  <div className="avatar-base w-12 h-12 flex-shrink-0">
                    {r.user.avatarUrl ? (
                      <img src={r.user.avatarUrl} alt={r.user.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-text-inverse font-bold">
                        {r.user.name.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-text-primary truncate">
                      <span className="text-text-secondary">{r.user.name}</span> 获得了
                    </h4>
                    <p className="text-brand-primary font-medium truncate">{r.achievement.name}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-text-muted">
                      <span className="flex items-center gap-1">
                        <span>💖</span>
                        <span>{r.likeCount}</span>
                      </span>
                      <span>{new Date(r.grantTime).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}

      {/* Achievement Groups */}
      {!showRecent && groups.map(group => (
        <section key={group.code} className="fade-in">
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-2xl font-bold text-text-primary">{group.name}稀有度</h2>
            <div className="badge-primary">{group.achievements.length} 个成就</div>
          </div>
          
          {group.achievements.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <div className="text-4xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold text-text-primary mb-2">该稀有度下暂无成就</h3>
              <p className="text-text-muted">管理员还没有配置此稀有度的成就</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {group.achievements.map((a) => (
                <div key={a.id} className="achievement-card hover-scale">
                  <div className="aspect-square mb-4 overflow-hidden rounded-xl">
                    {a.iconUrl ? (
                      <img 
                        src={a.iconUrl} 
                        alt={a.name} 
                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center">
                        <div className="text-4xl">🏆</div>
                      </div>
                    )}
                  </div>
                  <h3 className="font-semibold text-text-primary mb-2 truncate">{a.name}</h3>
                  <p className="text-text-muted text-sm mb-3 line-clamp-2">{a.description || '暂无描述'}</p>
                  <div className="flex flex-wrap gap-2">
                    {typeof a.validityDays === 'number' && (
                      <span className="badge-secondary text-xs">
                        {a.validityDays === 0 ? '永久有效' : `有效期 ${a.validityDays} 天`}
                      </span>
                    )}
                    {a.category && (
                      <span className="badge-secondary text-xs">
                        {CATEGORY_LABELS[a.category] || a.category}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}


