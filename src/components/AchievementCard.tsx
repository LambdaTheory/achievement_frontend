import { LockOutlined } from "@ant-design/icons";
import type { Achievement } from "../services/achievements";

interface AchievementCardProps {
  achievement: Achievement;
  owned: boolean;
  rarityBorder: string;
  showLikeCount?: boolean;
  likeCount?: number;
}

export default function AchievementCard({
  achievement,
  owned,
  rarityBorder,
  showLikeCount = false,
  likeCount = 0,
}: AchievementCardProps) {
  return (
    <div
      className={`relative w-full h-[112px] bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center transition-all duration-300 overflow-hidden ${
        owned ? rarityBorder : "border-2 border-gray-300"
      }`}
    >
      {/* 成就图标 */}
      <div className="relative z-10 w-24 h-24 flex items-center justify-center">
        {achievement.iconUrl ? (
          <img
            src={achievement.iconUrl}
            alt={achievement.name}
            className={`w-full h-full object-contain rounded-lg transition-all duration-300 ${
              owned ? "group-hover:scale-110" : "filter grayscale opacity-50"
            }`}
            style={{ maxWidth: '100%', maxHeight: '100%' }}
          />
        ) : (
          <div
            className={`text-3xl transition-all duration-300 group-hover:scale-110 ${
              owned ? "filter-none" : "filter grayscale opacity-50"
            }`}
          >
            🏆
          </div>
        )}
      </div>

      {/* 未拥有遮罩 */}
      {!owned && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center rounded-2xl z-20">
          <div className="w-10 h-10 bg-white/95 rounded-full flex items-center justify-center backdrop-blur-sm">
            <LockOutlined className="text-gray-700 text-lg" />
          </div>
        </div>
      )}

      {/* 点赞数显示 - 右上角 */}
      {showLikeCount && (
        <div className="absolute -top-2 -right-2 bg-pink-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold z-30">
          {likeCount}
        </div>
      )}
    </div>
  );
}