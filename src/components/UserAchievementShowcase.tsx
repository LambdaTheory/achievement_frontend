import { useEffect, useMemo, useState } from "react";
import {
  achievementService,
  type Achievement,
  type RarityOption,
  type UserAchievement,
} from "../services/achievements";
import { authService, type UserInfo } from "../services/auth";
import { Badge, Tooltip } from "antd";
import { LockOutlined } from "@ant-design/icons";
import AchievementDetailModal from "./AchievementDetailModal";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";
import AchievementCard from "./AchievementCard";
import LikeRibbon from "./LikeRibbon";
import EditModeInstructions from "./EditModeInstructions";
import HeaderSection from "./HeaderSection";
import EmptyState from "./EmptyState";
import EditModeGrid from "./EditModeGrid";
import DisplayModeGrid from "./DisplayModeGrid";

type ShowcaseItem = {
  achievement: Achievement;
  owned: boolean;
};

export default function UserAchievementShowcase({
  userId: propUserId,
}: { userId?: string } = {}) {
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [userOwned, setUserOwned] = useState<UserAchievement[]>([]);
  const [userDisplayed, setUserDisplayed] = useState<UserAchievement[]>([]);
  const [showDisplayedOnly, setShowDisplayedOnly] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [likeCountMap, setLikeCountMap] = useState<Record<number, number>>({});
  const [likeStatusMap, setLikeStatusMap] = useState<Record<number, boolean>>(
    {}
  );
  const [selectedAchievement, setSelectedAchievement] =
    useState<Achievement | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        setLoading(true);
        setError(null);
        const [me, rarityList] = await Promise.all([
          authService.getCurrentUser().catch(() => null),
          achievementService.listRarities(),
        ]);
        setCurrentUser(me);
        setRarities(rarityList);
        const targetUserId = propUserId || me?.userId;
        if (!targetUserId) throw new Error("缺少用户");
        const [all, owned, displayed] = await Promise.all([
          achievementService.listAll(),
          achievementService.getUserAchievements(targetUserId),
          achievementService.getUserDisplayed(targetUserId),
        ]);
        setAllAchievements(all);
        setUserOwned(owned);
        setUserDisplayed(displayed);
        const map: Record<number, number> = {};
        const statusMap: Record<number, boolean> = {};
        owned
          .filter((u) => u.status === "active")
          .forEach((u) => {
            map[u.achievementId] = u.likeCount || 0;
          });
        setLikeCountMap(map);

        // 如果是查看他人主页且当前用户已登录，加载点赞状态
        if (propUserId && me?.userId && me.userId !== propUserId) {
          try {
            const likeStatusPromises = owned
              .filter((u) => u.status === "active")
              .map(async (u) => {
                try {
                  const status = await achievementService.likeStatus(
                    propUserId,
                    u.achievementId
                  );
                  return {
                    achievementId: u.achievementId,
                    liked: status?.liked || false,
                  };
                } catch {
                  return { achievementId: u.achievementId, liked: false };
                }
              });
            const likeStatuses = await Promise.all(likeStatusPromises);
            likeStatuses.forEach(({ achievementId, liked }) => {
              statusMap[achievementId] = liked;
            });
          } catch {
            // ignore errors
          }
        }
        setLikeStatusMap(statusMap);
      } catch (e: any) {
        setError(e?.message || "加载失败");
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [propUserId]);

  // 查看他人主页时，默认只展示“展示中的成就”并隐藏切换
  useEffect(() => {
    if (propUserId) {
      setShowDisplayedOnly(true);
    }
  }, [propUserId]);

  const rarityOrderMap = useMemo(() => {
    const byOrder = [...rarities].sort((a, b) => b.exp - a.exp); // exp 高的稀有度视为更高
    const map: Record<string, number> = {};
    byOrder.forEach((r, idx) => {
      map[r.code] = byOrder.length - idx;
    });
    return map;
  }, [rarities]);

  const ownedIds = useMemo(
    () =>
      new Set(
        userOwned
          .filter((u) => u.status === "active")
          .map((u) => u.achievementId)
      ),
    [userOwned]
  );

  const showcaseAll: ShowcaseItem[] = useMemo(() => {
    const items = allAchievements.map((a) => ({
      achievement: a,
      owned: ownedIds.has(a.id),
    }));
    // 排序：将未获得的按稀有度从高到低排列；为简洁，整体顺序为：已获得（保持原顺序） + 未获得（按稀有度高→低）
    const ownedList = items.filter((i) => i.owned);
    const notOwnedList = items
      .filter((i) => !i.owned)
      .sort((a, b) => {
        const ra = rarityOrderMap[a.achievement.rarity || ""] || 0;
        const rb = rarityOrderMap[b.achievement.rarity || ""] || 0;
        if (rb !== ra) return rb - ra;
        return (a.achievement.id || 0) - (b.achievement.id || 0);
      });
    return [...ownedList, ...notOwnedList];
  }, [allAchievements, ownedIds, rarityOrderMap]);

  const showcaseOwnedOnly: ShowcaseItem[] = useMemo(() => {
    // 仅已获得的成就（不包含未获得）
    return showcaseAll.filter((i) => i.owned);
  }, [showcaseAll]);

  const showcaseDisplayed: ShowcaseItem[] = useMemo(() => {
    // 按服务端排序（display_order），全部为 owned
    const items: ShowcaseItem[] = userDisplayed.map((ua) => ({
      achievement: ua.achievement,
      owned: true,
    }));
    return items;
  }, [userDisplayed]);

  const showcase: ShowcaseItem[] = useMemo(() => {
    if (!showDisplayedOnly) return showcaseAll;
    // 开关开启：若未配置展示，则回退到“仅展示已获得的成就”（不给别人看未获得）
    if (showcaseDisplayed.length === 0) return showcaseOwnedOnly;
    return showcaseDisplayed;
  }, [showDisplayedOnly, showcaseAll, showcaseDisplayed, showcaseOwnedOnly]);

  useEffect(() => {
    const map: Record<number, number> = {};
    userOwned
      .filter((u) => u.status === "active")
      .forEach((u) => {
        map[u.achievementId] = u.likeCount || 0;
      });
    setLikeCountMap(map);
  }, [userOwned]);

  const toggleSelected = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const startEdit = () => {
    setEditing(true);
    // 初始选中为已配置展示的 ID
    const initial = userDisplayed.map((u) => u.achievementId);
    setSelectedIds(initial);
  };

  const cancelEdit = () => {
    setEditing(false);
    setSelectedIds([]);
  };

  const handleAchievementClick = (achievement: Achievement, owned: boolean) => {
    if (!editing) {
      setSelectedAchievement(achievement);
      setIsModalOpen(true);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedAchievement(null);
  };

  const saveEdit = async () => {
    if (!currentUser) return;
    try {
      // 顺序即为展示顺序，使用当前 selectedIds 的顺序
      await achievementService.setUserDisplayed(
        currentUser.userId,
        selectedIds
      );
      // 保存成功后刷新展示列表
      const refreshed = await achievementService.getUserDisplayed(
        currentUser.userId
      );
      setUserDisplayed(refreshed);
      setEditing(false);
    } catch (e: any) {
      alert(e?.message || "保存失败");
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        error={error}
        onRetry={() => window.location.reload()}
        onDismiss={() => setError(null)}
      />
    );
  }

  if (!currentUser && !propUserId) {
    return null;
  }

  return (
    <div className="space-y-8">
      <HeaderSection
        propUserId={propUserId}
        currentUser={currentUser}
        editing={editing}
        showDisplayedOnly={showDisplayedOnly}
        onEditToggle={() => (editing ? cancelEdit() : startEdit())}
        onCancelEdit={cancelEdit}
        onShowDisplayedOnlyChange={setShowDisplayedOnly}
      />

      {/* Enhanced Content */}
      {editing ? (
        <div className="space-y-8">
          <EditModeInstructions selectedCount={selectedIds.length} />
          <EditModeGrid
            showcaseOwnedOnly={showcaseOwnedOnly}
            selectedIds={selectedIds}
            onToggleSelected={toggleSelected}
            onCancel={cancelEdit}
            onSave={saveEdit}
          />
        </div>
      ) : showcase.length === 0 ? (
        <EmptyState />
      ) : (
        <DisplayModeGrid
          showcaseItems={showcase}
          currentUser={currentUser}
          propUserId={propUserId}
          likeCountMap={likeCountMap}
          likeStatusMap={likeStatusMap}
          onAchievementClick={handleAchievementClick}
          onLiked={(achievementId, newCount, liked) => {
            setLikeCountMap((prev) => ({
              ...prev,
              [achievementId]: newCount,
            }));
            setLikeStatusMap((prev) => ({
              ...prev,
              [achievementId]: liked,
            }));
          }}
        />
      )}

      {/* Achievement Detail Modal */}
      <AchievementDetailModal
        achievement={selectedAchievement}
        isOpen={isModalOpen}
        onClose={closeModal}
        owned={
          selectedAchievement
            ? showcase.find(
                (item) => item.achievement.id === selectedAchievement.id
              )?.owned || false
            : false
        }
        likeCount={
          selectedAchievement ? likeCountMap[selectedAchievement.id] || 0 : 0
        }
      />
    </div>
  );
}
