import { useState } from "react";
import { HeartOutlined, HeartFilled, LoadingOutlined } from "@ant-design/icons";
import { Modal } from "antd";
import { achievementService } from "../services/achievements";
import { showError } from "../utils/notification";

interface LikeRibbonProps {
  targetUserId: string;
  achievementId: number;
  initialCount?: number;
  initialLiked?: boolean;
  onLiked?: (newCount: number, liked: boolean) => void;
}

interface LikerInfo {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  likeDate: string;
}

export default function LikeRibbon({
  targetUserId,
  achievementId,
  initialCount = 0,
  initialLiked = false,
  onLiked,
}: LikeRibbonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const [showLikers, setShowLikers] = useState(false);
  const [likers, setLikers] = useState<LikerInfo[]>([]);
  const [loadingLikers, setLoadingLikers] = useState(false);

  const handleLike = async (e: React.MouseEvent) => {
    // 阻止事件冒泡，防止触发父级的点击事件（查看成就详情）
    e.stopPropagation();
    e.preventDefault();

    if (loading) return;

    // 如果已点赞，显示点赞详情弹窗
    if (liked) {
      if (likeCount === 0) return;
      
      setLoadingLikers(true);
      try {
        const likersData = await achievementService.getAchievementLikers(targetUserId, achievementId);
        setLikers(Array.isArray(likersData) ? likersData : []);
        setShowLikers(true);
      } catch (error) {
        console.error('获取点赞用户列表失败:', error);
        showError('获取点赞详情失败');
        setLikers([]);
      } finally {
        setLoadingLikers(false);
      }
      return;
    }

    // 如果未点赞，进行点赞操作
    setLoading(true);
    try {
      const res = await achievementService.likeColleagueAchievement(
        targetUserId,
        achievementId
      );
      setLiked(res.liked);
      setLikeCount(res.likeCount);
      if (onLiked) onLiked(res.likeCount, res.liked);
    } catch (e: any) {
      showError(e?.message || "点赞失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={(e) => handleLike(e)}
        disabled={loading || loadingLikers}
        className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium transition-all duration-200 rounded-full ${
          liked
            ? "bg-gradient-to-r from-pink-500 to-red-500 text-white cursor-pointer hover:from-pink-600 hover:to-red-600 hover:shadow-md"
            : "bg-gray-500/80 text-white hover:bg-gray-400/90 active:scale-95 cursor-pointer hover:shadow-md"
        }`}
        title={liked ? (likeCount > 0 ? "查看点赞详情" : "已点赞") : "点赞"}
      >
        {loading || loadingLikers ? (
          <LoadingOutlined className="text-white animate-spin" />
        ) : liked ? (
          <HeartFilled className="text-white" />
        ) : (
          <HeartOutlined className="text-white hover:scale-110 transition-transform animate-pulse" />
        )}
        <span className={liked ? "font-semibold" : ""}>{likeCount}</span>
      </button>

      {/* 点赞详情弹窗 */}
      <Modal
        title={null}
        open={showLikers}
        closeIcon={false}
        onCancel={(e) => {
          e?.stopPropagation();
          e?.preventDefault();
          setShowLikers(false);
        }}
        footer={null}
        width={384}
        destroyOnClose
        centered
        styles={{
          mask: { backgroundColor: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)' },
          content: { 
            borderRadius: '16px', 
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            padding: 0
          },
          body: { padding: 0 },
        }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white p-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">点赞用户列表</h3>
          <button
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setShowLikers(false);
            }}
            className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors duration-200"
          >
            <span className="text-lg">×</span>
          </button>
        </div>
        
        {/* Content */}
        <div className="p-4 max-h-[50vh] overflow-y-auto">
        {likers.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            暂无点赞记录
          </div>
        ) : (
          <div className="space-y-3">
            {likers.map((liker, index) => (
              <div key={`${liker.userId}-${index}`} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                  {liker.avatarUrl ? (
                    <img src={liker.avatarUrl} alt={liker.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-white text-sm font-bold">
                      {liker.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm leading-relaxed text-left">
                    <span className="font-bold text-blue-600">{liker.name}</span>
                    <span className="font-semibold text-gray-500 text-xs mx-1">在{new Date(liker.likeDate).toLocaleDateString('zh-CN', {
                      month: 'numeric',
                      day: 'numeric'
                    })}</span>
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
         )}
        </div>
      </Modal>
    </>
  );
}
