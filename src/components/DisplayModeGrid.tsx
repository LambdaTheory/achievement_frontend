import AchievementCard from "./AchievementCard";
import LikeRibbon from "./LikeRibbon";
import { Tooltip } from "antd";
import type { Achievement } from "../services/achievements";

type ShowcaseItem = {
  achievement: Achievement;
  owned: boolean;
};

interface DisplayModeGridProps {
  showcaseItems: ShowcaseItem[];
  currentUser: any;
  propUserId?: string;
  likeCountMap: Record<number, number>;
  likeStatusMap: Record<number, boolean>;
  onAchievementClick: (achievement: Achievement) => void;
  onLiked: (achievementId: number, newCount: number, liked: boolean) => void;
}

export default function DisplayModeGrid({
  showcaseItems,
  currentUser,
  propUserId,
  likeCountMap,
  likeStatusMap,
  onAchievementClick,
  onLiked,
}: DisplayModeGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 md:gap-8">
      {showcaseItems.map(({ achievement, owned }, index) => {
        const rarityBorders = {
          legendary: "border-4 border-purple-500",
          epic: "border-4 border-indigo-500",
          rare: "border-4 border-blue-500",
          common: "border-2 border-gray-400",
        };
        const rarityBorder =
          rarityBorders[achievement.rarity as keyof typeof rarityBorders] ||
          rarityBorders.common;

        return (
          <div
            key={achievement.id}
            className="group relative flex flex-col items-center transform transition-all duration-300 hover:scale-105 cursor-pointer animate-fade-in"
            style={{ animationDelay: `${index * 80}ms` }}
            onClick={() => onAchievementClick(achievement)}
            title={`点击查看 ${achievement.name} 的详细信息`}
          >
            {/* 主成就卡片容器 */}
            <div className="relative w-28 h-28 flex items-center justify-center">
              {/* 成就卡片 */}
              <AchievementCard
                achievement={achievement}
                owned={owned}
                rarityBorder={rarityBorder}
                showLikeCount={owned && (likeCountMap[achievement.id] ?? 0) > 0}
                likeCount={likeCountMap[achievement.id] ?? 0}
              />

              {/* 点赞按钮 - 独立的绝对定位元素，避免事件冒泡 */}
              {owned &&
                propUserId &&
                currentUser &&
                currentUser.userId !== propUserId && (
                  <div
                    className="absolute -top-2 -right-2 z-50"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                    }}
                  >
                    <div className="bg-gradient-to-r from-pink-500 to-red-500 rounded-full px-2 py-1 shadow-lg">
                      <LikeRibbon
                        targetUserId={propUserId}
                        achievementId={achievement.id}
                        initialCount={likeCountMap[achievement.id] ?? 0}
                        initialLiked={likeStatusMap[achievement.id] ?? false}
                        onLiked={(newCount, liked) => {
                          onLiked(achievement.id, newCount, liked);
                        }}
                      />
                    </div>
                  </div>
                )}
            </div>

            {/* 成就信息卡片 - 紧凑设计 */}
            <div className="mt-2 text-center w-full max-w-[8rem] relative">
              <div className="relative z-10 p-2">
                {/* 成就名称 */}
                <div
                  className={`text-xs sm:text-sm font-bold mb-1 transition-colors duration-300 ${
                    owned ? "text-gray-800" : "text-gray-500"
                  }`}
                  title={achievement.name}
                >
                  <div className="truncate leading-tight">
                    {achievement.name}
                  </div>
                </div>

                {/* 成就描述 - 更紧凑 */}
                {achievement.description && (
                  <div className="text-xs text-gray-600 leading-snug line-clamp-1 hover:text-gray-800 transition-colors duration-300">
                    <Tooltip
                      title={`${achievement.description}`}
                      placement="bottom"
                    >
                      <div className="truncate">{achievement.description}</div>
                    </Tooltip>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
