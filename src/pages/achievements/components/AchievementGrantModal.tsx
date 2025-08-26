import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { userService, type User } from '../../../services/users';
import { achievementService, type Achievement } from '../../../services/achievements';
import { notificationsService } from '../../../services/notifications';
import { feishuService, type FeishuChatItem } from '../../../services/feishu';
import { ApiError, errorHandler } from '../../../utils/api';

interface AchievementGrantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserPermissions: string[];
}

const REQUIRE_PERMISSION = 'achievement:grant';

export default function AchievementGrantModal({ isOpen, onClose, onSuccess, currentUserPermissions }: AchievementGrantModalProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [users, setUsers] = useState<User[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [chatPickerOpen, setChatPickerOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chats, setChats] = useState<FeishuChatItem[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string>('');
  const [grantedAchievementId, setGrantedAchievementId] = useState<number | null>(null);

  const hasPermission = useMemo(() => currentUserPermissions?.includes(REQUIRE_PERMISSION), [currentUserPermissions]);

  useEffect(() => {
    if (!isOpen) return;
    if (!hasPermission) return;
    void loadData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, hasPermission]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [allUsers, allAchievements] = await Promise.all([
        userService.getAllUsers(),
        achievementService.list()
      ]);
      setUsers(allUsers);
      setAchievements(allAchievements);
    } catch (err) {
      console.error('Load grant modal data error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = (userId: string) => {
    setSelectedUserIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
  };

  const grantToUsers = async (achievementId: number) => {
    try {
      if (selectedUserIds.length === 0) {
        setError('请先选择要授予的用户');
        return;
      }
      setSubmitting(true);
      setError(null);
      const res = await achievementService.grant(achievementId, selectedUserIds);
      const failed = res.results.filter(r => !r.success);
      if (failed.length > 0) {
        setError(`部分失败：${failed.map(f => `${f.userId}:${f.reason || '失败'}`).join(', ')}`);
      } else {
        // 发放成功 → 打开群组选择器
        setGrantedAchievementId(achievementId);
        setChatPickerOpen(true);
        // 预加载群列表
        try {
          setChatLoading(true);
          const chatRes = await feishuService.listChats({ page_size: 20, sort_type: 'ByCreateTimeAsc' });
          setChats(chatRes?.data?.items || []);
        } catch (e) {
          console.warn('加载群聊失败：', e);
          setChats([]);
        } finally {
          setChatLoading(false);
        }
      }
    } catch (err) {
      console.error('Grant achievement error:', err);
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
            <p className="text-sm text-text-muted mt-2">您缺少发放成就的权限</p>
            <div className="mt-4 text-right">
              <button onClick={onClose} className="btn-secondary">关闭</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-surface-overlay/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass-card max-w-5xl w-full mx-4 max-h-[85vh] overflow-hidden">
        <div className="p-6 border-b border-border-muted flex items-center justify-between">
          <h2 className="text-xl font-semibold text-text-primary">发放成就</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-2xl">×</button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
          <div>
            <h3 className="font-medium text-gray-700 mb-3">选择用户</h3>
            {loading ? (
              <div className="flex items-center py-8"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div><span className="ml-2 text-gray-600">加载中...</span></div>
            ) : (
              <div className="border border-gray-200 rounded">
                <div className="max-h-80 overflow-y-auto divide-y">
                  {users.map(u => (
                    <label key={u.id} className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50">
                      <div className="flex items-center gap-3">
                        {u.avatar && <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full" />}
                        <div>
                          <div className="text-gray-800 text-sm">{u.name}</div>
                          <div className="text-gray-500 text-xs">{u.id}</div>
                        </div>
                      </div>
                      <input type="checkbox" checked={selectedUserIds.includes(u.id)} onChange={() => toggleUser(u.id)} className="w-4 h-4" />
                    </label>
                  ))}
                </div>
                <div className="p-2 text-xs text-gray-600">已选择 {selectedUserIds.length} 人</div>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-medium text-gray-700 mb-3">选择成就并发放</h3>
            {loading ? (
              <div className="flex items-center py-8"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div><span className="ml-2 text-gray-600">加载中...</span></div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                {achievements.map(a => (
                  <div key={a.id} className="border border-gray-200 rounded p-3 hover:shadow-sm transition">
                    <div className="flex items-center gap-3">
                      {a.iconUrl && <img src={a.iconUrl} alt={a.name} className="w-10 h-10 rounded" />}
                      <div>
                        <div className="font-medium text-gray-800 text-sm">{a.name}</div>
                        {a.description && <div className="text-xs text-gray-500 mt-0.5">{a.description}</div>}
                      </div>
                    </div>
                    <Button disabled={submitting || selectedUserIds.length === 0} onClick={() => grantToUsers(a.id)} className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white text-sm py-1.5">
                      {submitting ? '发放中...' : '发放给已选用户'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && <div className="px-6 pb-4 text-sm text-red-600">{error}</div>}

        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
          <Button onClick={onClose} className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2">关闭</Button>
        </div>
      </div>

      {/* 群组选择弹窗 */}
      {chatPickerOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-base w-full max-w-2xl mx-4">
            <div className="p-5 border-b border-border-muted flex items-center justify-between">
              <h3 className="text-lg font-semibold text-text-primary">选择要通知的群组（可选）</h3>
              <button
                disabled={notifying}
                onClick={() => { if (notifying) return; setChatPickerOpen(false); onSuccess(); onClose(); }}
                className={`text-text-muted hover:text-text-primary text-2xl ${notifying ? 'opacity-50 cursor-not-allowed' : ''}`}
                aria-disabled={notifying}
              >×</button>
            </div>
            <div className="p-5 max-h-[60vh] overflow-y-auto">
              {chatLoading ? (
                <div className="flex items-center py-6"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div><span className="ml-2 text-gray-600">加载群列表...</span></div>
              ) : (
                <div className="divide-y border rounded-md overflow-hidden">
                  {(chats || []).map(c => (
                    <label key={c.chat_id} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50">
                      {c.avatar && <img src={c.avatar} alt={c.name} className="w-9 h-9 rounded" />}
                      <div className="flex-1">
                        <div className="text-sm text-gray-800 flex items-center gap-2">
                          <span>{c.name}</span>
                          {c.external && <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">外部</span>}
                        </div>
                        <div className="text-xs text-gray-500">{c.chat_id}</div>
                        {c.description && <div className="text-xs text-gray-400 mt-0.5 line-clamp-1">{c.description}</div>}
                      </div>
                      <input type="radio" name="chat" checked={selectedChatId === c.chat_id} onChange={() => setSelectedChatId(c.chat_id)} />
                    </label>
                  ))}
                  {(!chats || chats.length === 0) && <div className="p-3 text-sm text-gray-600">暂无可用群</div>}
                </div>
              )}
            </div>
            <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
              <Button
                disabled={notifying}
                onClick={() => { if (notifying) return; setChatPickerOpen(false); onSuccess(); onClose(); }}
                className={`bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 ${notifying ? 'opacity-70 cursor-not-allowed' : ''}`}
              >{notifying ? '请稍候...' : '跳过'}</Button>
              <Button
                disabled={!selectedChatId || notifying || !grantedAchievementId}
                onClick={async () => {
                  if (!selectedChatId || notifying) return;
                  try {
                    setNotifying(true);
                    const succUserIds = selectedUserIds;
                    const tpl = await notificationsService.getCurrentAchievementGrantTemplate();
                    if (succUserIds.length > 0 && grantedAchievementId) {
                      await notificationsService.sendAchievementGranted(grantedAchievementId, succUserIds, tpl?.id, selectedChatId);
                    }
                  } catch (e) {
                    console.warn('发送群通知失败：', e);
                  } finally {
                    setNotifying(false);
                    setChatPickerOpen(false);
                    onSuccess();
                    onClose();
                  }
                }}
                className={`bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 ${(!selectedChatId || notifying || !grantedAchievementId) ? 'opacity-70 cursor-not-allowed' : ''}`}
              >{notifying ? '发送中...' : '发送到所选群组'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}