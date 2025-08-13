import { useEffect, useMemo, useState } from 'react';
import { userService, type User } from '@/services/users';
import UserAchievementShowcase from './UserAchievementShowcase';

export function ProfileModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const u = await userService.getUserById(userId);
        setUser(u);
      } catch (e: any) {
        setError(e?.message || '加载用户失败');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  const avatarUrl = useMemo(() => user?.avatar, [user]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-surface-overlay/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card w-[900px] max-w-[95vw] max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-muted">
          <div className="text-lg font-semibold text-text-primary">员工主页</div>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>

        {loading ? (
          <div className="p-6 flex items-center justify-center"><div className="loading-spinner w-8 h-8"></div><span className="ml-3 text-text-muted">加载中...</span></div>
        ) : error ? (
          <div className="p-6">
            <div className="glass-card p-4 border border-brand-error/30">
              <div className="flex items-center gap-3">
                <div className="text-2xl">❌</div>
                <div>
                  <h3 className="text-text-primary font-medium">加载失败</h3>
                  <p className="text-text-muted text-sm">{error}</p>
                </div>
              </div>
            </div>
          </div>
        ) : !user ? (
          <div className="p-6 text-text-muted">未找到用户</div>
        ) : (
          <div className="p-6 space-y-6">
            {/* 头部名片 */}
            <section className="glass-card p-6 flex items-center gap-6">
              <div className="avatar-base w-20 h-20 flex items-center justify-center overflow-hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="头像" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-text-muted">头像</span>
                )}
              </div>
              <div className="flex-1">
                <div className="text-xl font-semibold text-text-primary">{user.name}</div>
                {user.nickname && (
                  <div className="mt-1 text-sm text-text-muted">{user.nickname}</div>
                )}
                <div className="mt-2 text-sm text-text-secondary">等级：{user.level ?? '-'}（{user.levelName || 'Lv'}）</div>
                <div className="text-sm text-text-secondary">总经验：{user.totalExp ?? '-'}</div>
              </div>
            </section>

            {/* 成就展示 */}
            <section>
              <UserAchievementShowcase userId={user.id} />
            </section>
          </div>
        )}
      </div>
    </div>
  );
}


