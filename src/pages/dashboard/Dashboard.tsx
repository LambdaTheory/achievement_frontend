import { useEffect, useMemo, useState } from 'react';
import { authService, type UserInfo } from '@/services/auth';
import { userService } from '@/services/users';
import { ApiError, errorHandler, api } from '@/utils/api';
import UserAchievementShowcase from '@/components/UserAchievementShowcase';
import AchievementGrid from '@/components/AchievementGrid';
import { Link } from 'react-router-dom';
import { showError } from '@/utils/notification';
import { Tooltip, Modal, Button } from 'antd';
import { TrophyOutlined } from '@ant-design/icons';


export default function Dashboard() {
  const [me, setMe] = useState<UserInfo | null>(null);
  const [_, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [totalExp, setTotalExp] = useState<number | undefined>(undefined);
  const [totalLikesReceived, setTotalLikesReceived] = useState<number | null>(null);
  const [latestSelfDesc, setLatestSelfDesc] = useState<string | null>(null);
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
  const [showAchievementModal, setShowAchievementModal] = useState(false);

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

  const handleShowLikeDetails = async () => {
    if (!me?.userId) return;
    
    if (showLikeDetails) {
      setShowLikeDetails(false);
      return;
    }

    try {
      setLikeDetailsLoading(true);
      const response = await userService.getLikesReceivedDetails(me.userId, 50);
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

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-full mx-auto">
        {/* 标题区域 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">个人仪表板</h1>
          <p className="text-gray-600">查看您的个人信息、成就和统计数据</p>
        </div>

        {/* 内容区域 */}
        <div className="bg-white rounded-xl shadow-lg  overflow-hidden">
          <div className="p-4">
            {/* Welcome Header */}
            {/* <div className="text-center mb-8">
              <h2 className="text-4xl font-bold gradient-text mb-2">
                欢迎回来{me ? `，${me?.name}` : ''}
              </h2>
              <p className="text-text-muted">让我们一起探索成就的世界</p>
            </div> */}

            {error && (
              <div className="glass-card p-6  mb-8">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">❌</div>
                  <div>
                    <h3 className="text-text-primary font-medium">加载失败</h3>
                    <p className="text-text-muted text-sm">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Main Content Grid - Left: Profile, Right: Achievements */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Left Side - Personal Information */}
              <div className="lg:col-span-1 ">
                {/* Profile Card - Inspired by reference design */}
                <div className="bg-white rounded-xl p-8 text-center shadow-sm border border-brand-primary/10">
                  {/* Avatar */}
                  <div className="relative w-24 h-24 mx-auto mb-4">
                    {/* Pulsing border animation */}
                    <div className="absolute inset-1 rounded-full border border-green-400 animate-ping opacity-60"></div>
                    <div className="absolute inset-0.5 rounded-full border border-green-500 animate-pulse opacity-80"></div>
                    
                    {/* Avatar content */}
                    <div className="avatar-base w-full h-full border-brand-primary/30 relative z-10">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt={me?.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 backdrop-blur-sm flex items-center justify-center text-text-primary font-bold text-2xl">
                          {me?.name?.slice(0, 1)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Name and Level */}
                  <div className="flex items-baseline justify-center gap-2 mb-2 ">
                    <h2 className="text-xl font-bold text-text-primary">
                      {me?.name || '未登录'}
                    </h2>
                    <span className="text-sm text-gray-500 font-medium">
                      Lv. {me?.level ?? '-'}
                    </span>
                  </div>
                  <p className="text-text-muted text-sm mb-4">
                    {latestSelfDesc ? (
                      <Tooltip title={latestSelfDesc.replace(/[#*`]/g, '')} placement="bottom" color='magenta'>
                        <span className="line-clamp-2 cursor-help ">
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
                              className="text-xl font-bold text-pink-600 hover:text-pink-700 underline transition-colors cursor-pointer disabled:opacity-50"
                              title="点击查看点赞详情"
                            >
                              {likeDetailsLoading ? '...' : totalLikesReceived}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <Link to="/self-report/edit" className="block">
                      <button className="btn-primary w-full text-sm py-2">
                        编辑个人资料
                      </button>
                    </Link>
                    <Button
                      type="default"
                      icon={<TrophyOutlined />}
                      onClick={() => setShowAchievementModal(true)}
                      className="w-full text-sm py-2 h-auto"
                      style={{ height: 'auto', padding: '8px 16px' }}
                    >
                      可获得成就
                    </Button>
                  </div>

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
                <div className="bg-white rounded-xl   h-full">
                  <UserAchievementShowcase onlyShowOwned={true} />
                </div>
              </div>
            </div>
          </div>
        </div>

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
                                
                                // 跳转到用户页面
                                const currentUrl = new URL(window.location.href);
                                currentUrl.searchParams.set('userId', like.likerId);
                                window.location.href = currentUrl.toString();
                              }}
                              className="font-bold text-blue-600 hover:text-blue-800 hover:underline transition-colors cursor-pointer bg-transparent border-none p-0 m-0"
                              title={`查看${like.likerName}的主页`}
                            >
                              {like.likerName}
                            </button>
                            <span className="font-semibold text-gray-500 text-xs mx-1">在{like.likeDate}</span>
                            <span className="font-semibold text-pink-500 text-xs">给你点赞了一次</span>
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

      {/* 可获得成就弹窗 */}
      <Modal
        title="可获得成就"
        open={showAchievementModal}
        onCancel={() => setShowAchievementModal(false)}
        footer={null}
        width={1200}
        className="achievement-modal"
      >
        <AchievementGrid />
      </Modal>
    </div>
  );
}


