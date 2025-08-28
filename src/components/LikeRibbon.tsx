import { useState } from "react";
import { HeartOutlined, HeartFilled, LoadingOutlined } from "@ant-design/icons";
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
      className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium transition-all duration-200 rounded-full ${
        liked
          ? "bg-gradient-to-r from-pink-500 to-red-500 text-white cursor-default"
          : "bg-gray-500/80 text-white hover:bg-gray-400/90 active:scale-95 cursor-pointer hover:shadow-md"
      }`}
      title={liked ? "已点赞" : "点赞"}
    >
      {loading ? (
        <LoadingOutlined className="text-white animate-spin" />
      ) : liked ? (
        <HeartFilled className="text-white" />
      ) : (
        <HeartOutlined className="text-white hover:scale-110 transition-transform animate-pulse" />
      )}
      <span className={liked ? "font-semibold" : ""}>{likeCount}</span>
    </button>
  );
}
