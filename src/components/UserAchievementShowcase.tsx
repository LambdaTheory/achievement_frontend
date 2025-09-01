import { useEffect, useMemo, useState } from "react";
import {
  achievementService,
  type Achievement,
  type RarityOption,
  type UserAchievement,
} from "../services/achievements";
import { authService, type UserInfo } from "../services/auth";
import { showError } from "../utils/notification";
import AchievementDetailModal from "./AchievementDetailModal";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";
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
  onlyShowOwned = false,
}: { userId?: string; onlyShowOwned?: boolean } = {}) {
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

        // 如果是查看他人主页且当前用户已登录，批量加载点赞状态
        if (propUserId && me?.userId && me.userId !== propUserId) {
          try {
            const pairs = owned
              .filter((u) => u.status === "active")
              .map((u) => ({ userId: propUserId, achievementId: u.achievementId }));
            
            if (pairs.length > 0) {
              const likeStatuses = await achievementService.likeBatchStatus(pairs);
              likeStatuses.forEach((status) => {
                statusMap[status.achievementId] = status.liked;
              });
            }
          } catch (error) {
            console.error('批量查询点赞状态失败:', error);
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
    // "全部成就"tab应该显示所有已获得的成就，不受用户展示排序影响
    return showcaseAll.filter((i) => i.owned);
  }, [showcaseAll]);

  const showcaseDisplayed: ShowcaseItem[] = useMemo(() => {
    // 按服务端排序（display_order），全部为 owned
    // 为确保数据完整性，从 allAchievements 中获取完整的成就信息
    const items: ShowcaseItem[] = userDisplayed.map((ua) => {
      // 从 allAchievements 中找到对应的完整成就信息
      const fullAchievement = allAchievements.find(a => a.id === ua.achievementId);
      return {
        achievement: fullAchievement || ua.achievement, // 优先使用完整信息，回退到原始数据
        owned: true,
      };
    });
    return items;
  }, [userDisplayed, allAchievements]);

  const showcase: ShowcaseItem[] = useMemo(() => {
    // 如果设置了onlyShowOwned（个人页面模式）
    if (onlyShowOwned) {
      if (showDisplayedOnly) {
        // "精选展示"tab：显示用户设置的展示排序
        if (showcaseDisplayed.length === 0) return showcaseOwnedOnly;
        return showcaseDisplayed;
      } else {
        // "全部成就"tab：显示所有已获得的成就
        return showcaseOwnedOnly;
      }
    }
    
    if (!showDisplayedOnly) {
      return showcaseAll;
    }
    // 开关开启：若未配置展示，则回退到"仅展示已获得的成就"（不给别人看未获得）
    if (showcaseDisplayed.length === 0) return showcaseOwnedOnly;
    return showcaseDisplayed;
  }, [showDisplayedOnly, showcaseAll, showcaseDisplayed, showcaseOwnedOnly, onlyShowOwned]);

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

  const handleAchievementClick = (achievement: Achievement) => {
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
      showError(e?.message || "保存失败");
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
        <EmptyState isViewingOthers={!!propUserId && propUserId !== currentUser?.userId} />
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
        userId={propUserId || currentUser?.userId}
      />
    </div>
  );
}
