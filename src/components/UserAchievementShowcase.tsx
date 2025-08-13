import { useEffect, useMemo, useState } from 'react';
import { achievementService, type Achievement, type RarityOption, type UserAchievement } from '../services/achievements';
import { authService, type UserInfo } from '../services/auth';
import { Card } from 'antd';
import { LockOutlined } from '@ant-design/icons';

type ShowcaseItem = {
  achievement: Achievement;
  owned: boolean;
};

export default function UserAchievementShowcase({ userId: propUserId }: { userId?: string } = {}) {
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [userOwned, setUserOwned] = useState<UserAchievement[]>([]);
  const [userDisplayed, setUserDisplayed] = useState<UserAchievement[]>([]);
  const [showDisplayedOnly, setShowDisplayedOnly] = useState(false);
  const [editing, setEditing] = useState(false);  
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [likeCountMap, setLikeCountMap] = useState<Record<number, number>>({});

  useEffect(() => {
    const bootstrap = async () => {
      try {
        setLoading(true);
        setError(null);
        const [me, rarityList] = await Promise.all([
          authService.getCurrentUser().catch(() => null),
          achievementService.listRarities(),
        ]);
        setCurrentUser(me);
        setRarities(rarityList);
        const targetUserId = propUserId || me?.userId;
        if (!targetUserId) throw new Error('缺少用户');
        const [all, owned, displayed] = await Promise.all([
          achievementService.listAll(),
          achievementService.getUserAchievements(targetUserId),
          achievementService.getUserDisplayed(targetUserId),
        ]);
        setAllAchievements(all);
        setUserOwned(owned);
        setUserDisplayed(displayed);
        const map: Record<number, number> = {};
        owned.filter(u => u.status === 'active').forEach(u => { map[u.achievementId] = u.likeCount || 0; });
        setLikeCountMap(map);
      } catch (e: any) {
        setError(e?.message || '加载失败');
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [propUserId]);

  // 查看他人主页时，默认只展示“展示中的成就”并隐藏切换
  useEffect(() => {
    if (propUserId) {
      setShowDisplayedOnly(true);
    }
  }, [propUserId]);

  const rarityOrderMap = useMemo(() => {
    const byOrder = [...rarities].sort((a, b) => b.exp - a.exp); // exp 高的稀有度视为更高
    const map: Record<string, number> = {};
    byOrder.forEach((r, idx) => { map[r.code] = byOrder.length - idx; });
    return map;
  }, [rarities]);

  const ownedIds = useMemo(() => new Set(userOwned.filter(u => u.status === 'active').map(u => u.achievementId)), [userOwned]);

  const showcaseAll: ShowcaseItem[] = useMemo(() => {
    const items = allAchievements.map(a => ({ achievement: a, owned: ownedIds.has(a.id) }));
    // 排序：将未获得的按稀有度从高到低排列；为简洁，整体顺序为：已获得（保持原顺序） + 未获得（按稀有度高→低）
    const ownedList = items.filter(i => i.owned);
    const notOwnedList = items.filter(i => !i.owned).sort((a, b) => {
      const ra = rarityOrderMap[a.achievement.rarity || ''] || 0;
      const rb = rarityOrderMap[b.achievement.rarity || ''] || 0;
      if (rb !== ra) return rb - ra;
      return (a.achievement.id || 0) - (b.achievement.id || 0);
    });
    return [...ownedList, ...notOwnedList];
  }, [allAchievements, ownedIds, rarityOrderMap]);

  const showcaseOwnedOnly: ShowcaseItem[] = useMemo(() => {
    // 仅已获得的成就（不包含未获得）
    return showcaseAll.filter(i => i.owned);
  }, [showcaseAll]);

  const showcaseDisplayed: ShowcaseItem[] = useMemo(() => {
    // 按服务端排序（display_order），全部为 owned
    const items: ShowcaseItem[] = userDisplayed.map(ua => ({ achievement: ua.achievement, owned: true }));
    return items;
  }, [userDisplayed]);

  const showcase: ShowcaseItem[] = useMemo(() => {
    if (!showDisplayedOnly) return showcaseAll;
    // 开关开启：若未配置展示，则回退到“仅展示已获得的成就”（不给别人看未获得）
    if (showcaseDisplayed.length === 0) return showcaseOwnedOnly;
    return showcaseDisplayed;
  }, [showDisplayedOnly, showcaseAll, showcaseDisplayed, showcaseOwnedOnly]);

  useEffect(() => {
    const map: Record<number, number> = {};
    userOwned.filter(u => u.status === 'active').forEach(u => { map[u.achievementId] = u.likeCount || 0; });
    setLikeCountMap(map);
  }, [userOwned]);

  const toggleSelected = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const startEdit = () => {
    setEditing(true);
    // 初始选中为已配置展示的 ID
    const initial = userDisplayed.map(u => u.achievementId);
    setSelectedIds(initial);
  };

  const cancelEdit = () => {
    setEditing(false);
    setSelectedIds([]);
  };

  const saveEdit = async () => {
    if (!currentUser) return;
    try {
      // 顺序即为展示顺序，使用当前 selectedIds 的顺序
      await achievementService.setUserDisplayed(currentUser.userId, selectedIds);
      // 保存成功后刷新展示列表
      const refreshed = await achievementService.getUserDisplayed(currentUser.userId);
      setUserDisplayed(refreshed);
      setEditing(false);
    } catch (e: any) {
      alert(e?.message || '保存失败');
    }
  };

  if (loading) return <div className="glass-card p-6"><div className="flex items-center justify-center"><div className="loading-spinner w-8 h-8"></div><span className="ml-3 text-text-muted">加载成就展示...</span></div></div>;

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

  if (!currentUser && !propUserId) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-xl font-semibold text-text-primary">
          {propUserId ? '成就展示' : '我的成就展示'}
        </h3>
        <div className="flex items-center gap-3">
          {!!currentUser && !propUserId && (
            <button
              className={`group relative inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 font-medium transition-all duration-200 focus:outline-none ${
                editing
                  ? 'bg-surface-elevated text-text-secondary border border-border-muted hover:border-brand-primary/40 hover:text-text-primary focus:ring-2 focus:ring-brand-primary/40 focus:ring-offset-2'
                  : 'text-text-inverse shadow-lg hover:shadow-xl active:scale-[0.99] focus:ring-2 focus:ring-brand-primary/50 focus:ring-offset-2'
              }`}
              onClick={() => (editing ? cancelEdit() : startEdit())}
              title={editing ? '结束编辑' : '编辑展示'}
              aria-pressed={editing}
              style={!editing ? { background: 'linear-gradient(90deg, var(--color-brand-primary), var(--color-brand-secondary))' } : undefined}
            >
              <span className="text-base">{editing ? '✖' : '✎'}</span>
              <span>{editing ? '结束编辑' : '编辑展示'}</span>
              {!editing && (
                <span className="pointer-events-none absolute inset-0 rounded-2xl bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </button>
          )}
          {!propUserId && (
            <div className="flex bg-surface-elevated rounded-xl p-1 border border-border-muted">
              <button
                onClick={() => setShowDisplayedOnly(false)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  !showDisplayedOnly
                    ? 'bg-brand-primary text-text-inverse shadow-lg'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                全部成就
              </button>
              <button
                onClick={() => setShowDisplayedOnly(true)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  showDisplayedOnly
                    ? 'bg-brand-primary text-text-inverse shadow-lg'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                展示中的
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      {editing ? (
        <div className="space-y-6">
          <div className="glass-card p-4 border border-brand-primary/30">
            <p className="text-sm text-brand-primary">选择要展示的成就（再次点击可取消选择）。保存后将按选择顺序展示。</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {showcaseOwnedOnly.map(({ achievement, owned }) => (
              <button
                key={achievement.id}
                onClick={() => toggleSelected(achievement.id)}
                className={`group flex flex-col items-center p-4 rounded-2xl transition-all duration-300 ${
                  selectedIds.includes(achievement.id)
                    ? 'glass-card border-2 border-brand-primary/50 shadow-lg transform scale-105'
                    : 'card-base border-2 border-border-muted hover:border-brand-primary/50 hover:shadow-md'
                }`}
              >
                <div className={`w-20 h-20 rounded-2xl overflow-hidden ${owned ? '' : 'border-2 border-border-muted'}`}>
                  {achievement.iconUrl ? (
                    <img 
                      src={achievement.iconUrl} 
                      alt={achievement.name} 
                      className={`w-full h-full object-cover transition-all duration-300 ${
                        owned ? 'group-hover:scale-110' : 'filter grayscale'
                      }`} 
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center text-sm font-medium ${
                      owned ? 'text-text-primary bg-surface-card' : 'text-text-muted bg-surface-elevated'
                    }`}>
                      无图标
                    </div>
                  )}
                </div>
                <div className="mt-3 text-center">
                  <div className="text-sm font-medium text-text-primary truncate max-w-[6rem]" title={achievement.name}>
                    {achievement.name}
                  </div>
                  {selectedIds.includes(achievement.id) && (
                    <div className="mt-1 text-xs text-brand-primary font-medium">已选择</div>
                  )}
                </div>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={cancelEdit}
              className="btn-secondary"
            >
              取消
            </button>
            <button
              onClick={saveEdit}
              className="btn-primary"
            >
              保存
            </button>
          </div>
        </div>
      ) : showcase.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🏆</div>
          <p className="text-text-muted text-lg">暂无成就</p>
          <p className="text-text-secondary text-sm mt-2">继续努力，解锁更多成就！</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {showcase.map(({ achievement, owned }) => (
            <div key={achievement.id} className="flex flex-col items-center">
              <div className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 transition-all duration-300 hover:shadow-lg hover:scale-105 ${
                owned ? 'border-transparent bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10' : 'border-border-muted bg-surface-elevated'
              }`}>
                {achievement.iconUrl ? (
                  <img
                    src={achievement.iconUrl}
                    alt={achievement.name}
                    className={`w-full h-full object-cover transition-all duration-300 ${
                      owned ? 'hover:scale-110' : 'filter grayscale'
                    }`}
                  />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center text-sm font-medium ${
                    owned ? 'text-text-primary bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10' : 'text-text-muted bg-surface-elevated'
                  }`}>
                    无图标
                  </div>
                )}
                {!owned && (
                  <div className="absolute inset-0 bg-surface-overlay/80 flex items-center justify-center backdrop-blur-sm" aria-hidden>
                    <LockOutlined className="text-text-primary text-xl" />
                  </div>
                )}
                {owned && (
                  <div className="absolute top-1 right-1 w-5 h-5 bg-brand-primary rounded-full flex items-center justify-center">
                    <span className="text-xs text-text-inverse font-bold">✓</span>
                  </div>
                )}
              </div>
              <div className="mt-3 text-center">
                <div className="text-sm font-medium text-text-primary truncate max-w-[6rem]" title={achievement.name}>
                  {achievement.name}
                </div>
                {owned && (
                  <div className="text-xs text-text-muted mt-1 flex items-center justify-center gap-1">
                    <span>💖</span>
                    <span>{likeCountMap[achievement.id] ?? 0}</span>
                  </div>
                )}
              </div>
              {/* 点赞按钮：仅在查看同事页面且该同事拥有该成就时显示；且不能给自己点赞*/}
              {propUserId && owned && currentUser && currentUser.userId !== propUserId && (
                <LikeButton
                  targetUserId={propUserId}
                  achievementId={achievement.id}
                  initialCount={likeCountMap[achievement.id] ?? 0}
                  onLiked={(newCount) => setLikeCountMap(prev => ({ ...prev, [achievement.id]: newCount }))}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


function LikeButton({ targetUserId, achievementId, initialCount = 0, onLiked }: { targetUserId: string; achievementId: number; initialCount?: number; onLiked?: (newCount: number) => void }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState<number | null>(initialCount ?? null);
  const [loading, setLoading] = useState(false);

  // 初始加载：查询是否已点赞，若已点赞则禁用按钮
  useEffect(() => {
    (async () => {
      try {
        const status = await achievementService.likeStatus(targetUserId, achievementId);
        if (status?.liked) setLiked(true);
      } catch {
        // ignore
      }
    })();
  }, [targetUserId, achievementId]);

  const onLike = async () => {
    if (liked || loading) return;
    setLoading(true);
    try {
      const res = await achievementService.likeColleagueAchievement(targetUserId, achievementId);
      setLiked(res.liked);
      setLikeCount(res.likeCount);
      if (onLiked) onLiked(res.likeCount);
    } catch (e: any) {
      alert(e?.message || '点赞失败');
    } finally {
      setLoading(false);
    }
  };

  return (
              <button
                onClick={onLike}
                disabled={liked || loading}
                className={`mt-2 px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 transform hover:scale-105 ${
                  liked 
                    ? 'bg-surface-elevated text-text-muted cursor-not-allowed' 
                    : 'bg-gradient-to-r from-brand-primary to-brand-secondary text-text-inverse hover:from-brand-primary/90 hover:to-brand-secondary/90 shadow-md hover:shadow-lg'
                }`}
                title={liked ? '已点赞' : '为该成就点赞'}
              >
                <span className="flex items-center gap-1">
                  <span>{liked ? '💖' : '🤍'}</span>
                  <span>{liked ? `已赞${likeCount != null ? `(${likeCount})` : ''}` : '点赞'}</span>
                </span>
              </button>
  );
}


