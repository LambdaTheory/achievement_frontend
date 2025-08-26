import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { userService, type User } from '../../../services/users';
import { achievementService, type Achievement, type UserAchievement } from '../../../services/achievements';
import { ApiError, errorHandler } from '../../../utils/api';

interface AchievementRevokeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserPermissions: string[];
}

const REQUIRE_PERMISSION = 'achievement:revoke';

type TabKey = 'byUser' | 'byAchievement';

export default function AchievementRevokeModal({ isOpen, onClose, onSuccess, currentUserPermissions }: AchievementRevokeModalProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('byUser');

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // byUser
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);

  // byAchievement
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [selectedAchievementId, setSelectedAchievementId] = useState<number | null>(null);
  const [holders, setHolders] = useState<Array<{ userId: string; name: string; avatarUrl?: string | null }>>([]);
  const [selectedHolderIds, setSelectedHolderIds] = useState<string[]>([]);

  const hasPermission = useMemo(() => currentUserPermissions?.includes(REQUIRE_PERMISSION), [currentUserPermissions]);

  useEffect(() => {
    if (!isOpen) return;
    if (!hasPermission) return;
    setActiveTab('byUser');
    void Promise.all([loadUsers(), loadAllAchievements()]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, hasPermission]);

  useEffect(() => {
    if (!selectedUserId) {
      setUserAchievements([]);
      return;
    }
    void loadUserAchievements(selectedUserId);
  }, [selectedUserId]);

  useEffect(() => {
    if (!selectedAchievementId || selectedAchievementId <= 0) {
      setHolders([]);
      setSelectedHolderIds([]);
      return;
    }
    void loadHolders(selectedAchievementId);
  }, [selectedAchievementId]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const allUsers = await userService.getAllUsers();
      setUsers(allUsers);
    } catch (err) {
      console.error('Load users error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAllAchievements = async () => {
    try {
      const list = await achievementService.list();
      setAllAchievements(list);
    } catch (err) {
      console.warn('Load achievements failed:', err);
    }
  };

  const loadUserAchievements = async (userId: string) => {
    try {
      setLoading(true);
      setError(null);
      const list = await achievementService.getUserAchievements(userId);
      setUserAchievements(list.filter(ua => ua.status === 'active'));
    } catch (err) {
      console.error('Load user achievements error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadHolders = async (achievementId: number) => {
    try {
      setLoading(true);
      setError(null);
      const list = await achievementService.getUsersWithAchievement(achievementId);
      setHolders(list);
    } catch (err) {
      console.error('Load holders error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const revokeAchievement = async (achievement: Achievement) => {
    if (!selectedUserId) {
      setError('请先选择用户');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const resp = await achievementService.revoke(achievement.id, [selectedUserId]);
      const failed = resp.results.filter(r => !r.success);
      if (failed.length > 0) {
        setError(`收回失败：${failed.map(f => `${f.userId}:${f.reason || '失败'}`).join(', ')}`);
      } else {
        await loadUserAchievements(selectedUserId);
        onSuccess();
      }
    } catch (err) {
      console.error('Revoke achievement error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleHolder = (userId: string) => {
    setSelectedHolderIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
  };

  const batchRevokeByAchievement = async () => {
    if (!selectedAchievementId) {
      setError('请先选择成就');
      return;
    }
    if (selectedHolderIds.length === 0) {
      setError('请至少选择一个用户');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const resp = await achievementService.revoke(selectedAchievementId, selectedHolderIds);
      const failed = resp.results.filter(r => !r.success);
      if (failed.length > 0) {
        setError(`部分失败：${failed.map(f => `${f.userId}:${f.reason || '失败'}`).join(', ')}`);
      } else {
        // 刷新持有者
        await loadHolders(selectedAchievementId);
        setSelectedHolderIds([]);
        onSuccess();
      }
    } catch (err) {
      console.error('Batch revoke error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  if (!hasPermission) {
    return (
      <div className="fixed inset-0 bg-surface-overlay/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="glass-card max-w-3xl w-full mx-4">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-text-primary">权限不足</h2>
            <p className="text-sm text-text-muted mt-2">您缺少收回成就的权限</p>
            <div className="mt-4 text-right">
              <Button onClick={onClose} className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2">关闭</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-surface-overlay/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass-card max-w-6xl w-full mx-4 max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-border-muted flex items-center justify-between">
          <h2 className="text-xl font-semibold text-text-primary">收回成就</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-2xl">×</button>
        </div>

        <div className="px-6 pt-4">
          <div className="flex gap-4 border-b border-gray-200">
            <button className={`py-2 px-3 ${activeTab==='byUser' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`} onClick={() => setActiveTab('byUser')}>按用户</button>
            <button className={`py-2 px-3 ${activeTab==='byAchievement' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-600'}`} onClick={() => setActiveTab('byAchievement')}>按成就</button>
          </div>
        </div>

        {activeTab === 'byUser' ? (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
            <div>
              <h3 className="font-medium text-gray-700 mb-3">选择用户</h3>
              {loading ? (
                <div className="flex items-center py-8"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div><span className="ml-2 text-gray-600">加载中...</span></div>
              ) : (
                <div className="border border-gray-200 rounded">
                  <div className="max-h-80 overflow-y-auto divide-y">
                    {users.map(u => (
                      <label key={u.id} className={`flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 ${selectedUserId===u.id ? 'bg-gray-50' : ''}`}>
                        <div className="flex items-center gap-3">
                          {u.avatar && <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full" />}
                          <div>
                            <div className="text-gray-800 text-sm">{u.name}</div>
                            <div className="text-gray-500 text-xs">{u.id}</div>
                          </div>
                        </div>
                        <input type="radio" name="targetUser" checked={selectedUserId===u.id} onChange={() => setSelectedUserId(u.id)} className="w-4 h-4" />
                      </label>
                    ))}
                  </div>
                  <div className="p-2 text-xs text-gray-600">已选择 {selectedUserId ? 1 : 0} 人</div>
                </div>
              )}
            </div>

            <div>
              <h3 className="font-medium text-gray-700 mb-3">该用户可收回的成就</h3>
              {selectedUserId === '' ? (
                <div className="text-sm text-gray-500">请先选择用户</div>
              ) : loading ? (
                <div className="flex items-center py-8"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div><span className="ml-2 text-gray-600">加载中...</span></div>
              ) : userAchievements.length === 0 ? (
                <div className="text-sm text-gray-500">该用户当前没有可收回的成就</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                  {userAchievements.map(ua => (
                    <div key={ua.id} className="border border-gray-200 rounded p-3 hover:shadow-sm transition">
                      <div className="flex items-center gap-3">
                        {ua.achievement.iconUrl && <img src={ua.achievement.iconUrl} alt={ua.achievement.name} className="w-10 h-10 rounded" />}
                        <div>
                          <div className="font-medium text-gray-800 text-sm">{ua.achievement.name}</div>
                          {ua.achievement.description && <div className="text-xs text-gray-500 mt-0.5">{ua.achievement.description}</div>}
                        </div>
                      </div>
                      <Button disabled={submitting} onClick={() => revokeAchievement(ua.achievement)} className="mt-3 w-full bg-red-600 hover:bg-red-700 text-white text-sm py-1.5">
                        {submitting ? '收回中...' : '收回该成就'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
            <div>
              <h3 className="font-medium text-gray-700 mb-3">选择成就</h3>
              <div className="border border-gray-200 rounded max-h-96 overflow-y-auto divide-y">
                {allAchievements.map(a => (
                  <label key={a.id} className={`flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 ${selectedAchievementId===a.id ? 'bg-gray-50' : ''}`}>
                    <div className="flex items-center gap-3">
                      {a.iconUrl && <img src={a.iconUrl} alt={a.name} className="w-8 h-8 rounded" />}
                      <div>
                        <div className="font-medium text-gray-800 text-sm">{a.name}</div>
                        {a.description && <div className="text-xs text-gray-500 mt-0.5">{a.description}</div>}
                      </div>
                    </div>
                    <input type="radio" name="targetAchievement" checked={selectedAchievementId===a.id} onChange={() => setSelectedAchievementId(a.id)} className="w-4 h-4" />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-700">拥有该成就的用户</h3>
                <Button disabled={submitting || !selectedAchievementId || selectedHolderIds.length===0} onClick={batchRevokeByAchievement} className="bg-red-600 hover:bg-red-700 text-white text-sm px-3 py-2">
                  {submitting ? '批量收回中...' : `批量收回（${selectedHolderIds.length} 人）`}
                </Button>
              </div>
              {!selectedAchievementId ? (
                <div className="text-sm text-gray-500">请先选择成就</div>
              ) : loading ? (
                <div className="flex items-center py-8"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div><span className="ml-2 text-gray-600">加载中...</span></div>
              ) : holders.length === 0 ? (
                <div className="text-sm text-gray-500">当前没有用户持有该成就</div>
              ) : (
                <div className="border border-gray-200 rounded">
                  <div className="max-h-96 overflow-y-auto divide-y">
                    {holders.map(h => (
                      <label key={h.userId} className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50">
                        <div className="flex items-center gap-3">
                          {h.avatarUrl && <img src={h.avatarUrl} alt={h.name} className="w-8 h-8 rounded-full" />}
                          <div>
                            <div className="text-gray-800 text-sm">{h.name}</div>
                            <div className="text-gray-500 text-xs">{h.userId}</div>
                          </div>
                        </div>
                        <input type="checkbox" checked={selectedHolderIds.includes(h.userId)} onChange={() => toggleHolder(h.userId)} className="w-4 h-4" />
                      </label>
                    ))}
                  </div>
                  <div className="p-2 text-xs text-gray-600">已选择 {selectedHolderIds.length} 人</div>
                </div>
              )}
            </div>
          </div>
        )}

        {error && <div className="px-6 pb-4 text-sm text-red-600">{error}</div>}

        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
          <Button onClick={onClose} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2">关闭</Button>
        </div>
      </div>
    </div>
  );
}