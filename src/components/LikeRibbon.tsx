import { useState } from "react";
import { achievementService } from "../services/achievements";
import { showError } from "../utils/notification";

interface LikeRibbonProps {
  targetUserId: string;
  achievementId: number;
  initialCount?: number;
  initialLiked?: boolean;
  onLiked?: (newCount: number, liked: boolean) => void;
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

  const handleLike = async (e: React.MouseEvent) => {
    // 阻止事件冒泡，防止触发父级的点击事件（查看成就详情）
    e.stopPropagation();
    e.preventDefault();
    
    if (liked || loading) return;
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
    <button
      onClick={(e) => handleLike(e)}
      disabled={liked || loading}
      className={`inline-flex items-center gap-1  py-1 text-xs font-medium transition-all duration-200 ${
        liked
          ? "text-white cursor-not-allowed opacity-75"
          : "text-white hover:bg-white/20 active:scale-95"
      }`}
      title={liked ? "已点赞" : "点赞"}
    >
      {loading ? (
        <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin"></div>
      ) : (
        <span>{liked ? "💖" : "🤍"}</span>
      )}
      <span>{likeCount}</span>
    </button>
  );
}