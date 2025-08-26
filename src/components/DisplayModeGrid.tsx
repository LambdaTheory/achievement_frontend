import AchievementCard from "./AchievementCard";
import LikeRibbon from "./LikeRibbon";
import { Badge, Tooltip } from "antd";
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
  onAchievementClick: (achievement: Achievement, owned: boolean) => void;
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
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-8">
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
            onClick={() => onAchievementClick(achievement, owned)}
            title={`点击查看 ${achievement.name} 的详细信息`}
          >
            {/* 主成就卡片容器 */}
            <div className="relative w-24 h-24">
              {/* 使用Badge.Ribbon包装成就卡片 */}
              {owned &&
              propUserId &&
              currentUser &&
              currentUser.userId !== propUserId ? (
                <Badge.Ribbon
                  text={
                    <LikeRibbon
                      targetUserId={propUserId}
                      achievementId={achievement.id}
                      initialCount={likeCountMap[achievement.id] ?? 0}
                      initialLiked={likeStatusMap[achievement.id] ?? false}
                      onLiked={(newCount, liked) => {
                        onLiked(achievement.id, newCount, liked);
                      }}
                    />
                  }
                  color={likeStatusMap[achievement.id] ? "gold" : "magenta"}
                >
                  <AchievementCard
                    achievement={achievement}
                    owned={owned}
                    rarityBorder={rarityBorder}
                  />
                </Badge.Ribbon>
              ) : (
                <AchievementCard
                  achievement={achievement}
                  owned={owned}
                  rarityBorder={rarityBorder}
                  showLikeCount={owned && (likeCountMap[achievement.id] ?? 0) > 0}
                  likeCount={likeCountMap[achievement.id] ?? 0}
                />
              )}
            </div>

            {/* 成就信息卡片 - 紧凑设计 */}
            <div className="mt-1 text-center max-w-[8rem] relative">
              <div className="relative z-10 p-2.5">
                {/* 成就名称 */}
                <div
                  className={`text-xs font-bold mb-1.5 transition-colors duration-300 ${
                    owned ? "text-gray-800" : "text-gray-500"
                  }`}
                  title={achievement.name}
                >
                  <div className="truncate">{achievement.name}</div>
                </div>

                {/* 成就描述 - 更紧凑 */}
                {achievement.description && (
                  <div className="text-xs text-gray-600 leading-snug line-clamp-1 hover:text-gray-800 transition-colors duration-300">
                    <Tooltip
                      title={`${achievement.description}`}
                    >
                      {achievement.description}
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