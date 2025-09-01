import { useEffect, useMemo, useState } from "react";
import {
  Card,
  Badge,
  Tooltip,
  Empty,
  Spin,
  Button,
  Typography,
  List,
  Avatar,
  Space,
  Image,
} from "antd";
import {
  TrophyOutlined,
  StarOutlined,
  CalendarOutlined,
  LikeOutlined,
} from "@ant-design/icons";
import { achievementService, type Achievement } from "@/services/achievements";
import { authService, type UserInfo } from "@/services/auth";
import { ApiError, errorHandler } from "@/utils/api";
import { showError } from "@/utils/notification";
import AchievementDetailModal from "@/components/AchievementDetailModal";

const { Title, Text } = Typography;

type Group = { code: string; name: string; achievements: Achievement[] };

interface HomePageProps {
  onOpenProfile?: (userId: string) => void;
}

export default function HomePage({ onOpenProfile }: HomePageProps = {}) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [recent, setRecent] = useState<
    Array<{
      id: number;
      grantTime: string;
      likeCount: number;
      user: { userId: string; name: string; avatarUrl?: string | null };
      achievement: {
        id: number;
        name: string;
        iconUrl?: string | null;
        rarity?: string | null;
      };
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRecent, setShowRecent] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [selectedAchievement, setSelectedAchievement] =
    useState<Achievement | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [likeStatusMap, setLikeStatusMap] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        // 获取当前用户信息
        const user = await authService.getCurrentUser().catch(() => null);
        setCurrentUser(user);

        if (!showRecent) {
          const data = await achievementService.listGroupedByRarity();
          setGroups(data);
        } else {
          const data = await achievementService.listRecentGrants(10);
          setRecent(data);

          // 批量查询点赞状态（仅查询他人的成就）
          if (user) {
            const pairs = data
              .filter((r) => r.user.userId !== user.userId)
              .map((r) => ({
                userId: r.user.userId,
                achievementId: r.achievement.id,
              }));

            if (pairs.length > 0) {
              try {
                const likeStatuses = await achievementService.likeBatchStatus(
                  pairs
                );
                const statusMap: Record<string, boolean> = {};
                likeStatuses.forEach((status) => {
                  const key = `${status.userId}-${status.achievementId}`;
                  statusMap[key] = status.liked;
                });
                setLikeStatusMap(statusMap);
              } catch (error) {
                console.error("批量查询点赞状态失败:", error);
              }
            }
          }
        }
      } catch (e) {
        const msg =
          e instanceof ApiError
            ? errorHandler.getUserFriendlyMessage(e)
            : (e as Error).message;
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showRecent]);

  // 处理成就点击
  const handleAchievementClick = async (
    achievement: Achievement | { id: number }
  ) => {
    try {
      // 通过ID获取完整的成就信息，确保包含所有字段
      const fullAchievement = await achievementService.getById(achievement.id);
      setSelectedAchievement(fullAchievement);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error("获取成就详情失败:", error);
      showError("获取成就详情失败");
    }
  };

  // 关闭成就详情弹窗
  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedAchievement(null);
  };

  const hasData = useMemo(
    () => groups.some((g) => (g.achievements?.length || 0) > 0),
    [groups]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spin size="large" />
        <Text className="ml-3" type="secondary">
          加载主页...
        </Text>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <div className="flex items-center gap-3">
          <div className="text-2xl">❌</div>
          <div>
            <Title level={5} className="mb-1">
              加载失败
            </Title>
            <Text type="secondary">{error}</Text>
          </div>
        </div>
      </Card>
    );
  }

  if (!showRecent && !hasData) {
    return (
      <Card>
        <Empty
          image={<TrophyOutlined style={{ fontSize: 64, color: "#d9d9d9" }} />}
          description={
            <div>
              <Title level={4}>暂未配置任何成就</Title>
              <Text type="secondary">稍后再来看看吧～</Text>
            </div>
          }
        />
      </Card>
    );
  }

  // 根据稀有度获取颜色和标签
  const getRarityStyle = (rarity?: string | null) => {
    switch (rarity?.toLowerCase()) {
      case "legendary":
      case "传奇":
        return {
          color: "#fa8c16",
          label: "传奇",
          bgColor: "#fff7e6",
          borderColor: "#ffd591",
        };
      case "epic":
      case "史诗":
        return {
          color: "#722ed1",
          label: "史诗",
          bgColor: "#f9f0ff",
          borderColor: "#d3adf7",
        };
      case "rare":
      case "稀有":
        return {
          color: "#1890ff",
          label: "稀有",
          bgColor: "#e6f7ff",
          borderColor: "#91d5ff",
        };
      case "common":
      case "普通":
      default:
        return {
          color: "#52c41a",
          label: "普通",
          bgColor: "#f6ffed",
          borderColor: "#b7eb8f",
        };
    }
  };

  const CATEGORY_LABELS: Record<string, string> = {
    general: "通用",
    culture: "文化",
    contribution: "贡献",
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-full mx-auto">
        {/* 标题区域 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">成就主页</h1>
          <p className="text-gray-600">探索和查看所有成就，追踪最新动态</p>
        </div>

        {/* 内容区域 */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="p-8">
            <div className="space-y-8 fade-in">
              {/* Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                {/* View Toggle */}
                <div className="flex w-full justify-end">
                  <Button.Group>
                    <Button
                      type={!showRecent ? "primary" : "default"}
                      onClick={() => setShowRecent(false)}
                      icon={<TrophyOutlined />}
                    >
                      总成就
                    </Button>
                    <Button
                      type={showRecent ? "primary" : "default"}
                      onClick={() => setShowRecent(true)}
                      icon={<CalendarOutlined />}
                    >
                      最近动态
                    </Button>
                  </Button.Group>
                </div>
              </div>

              {/* Recent Activity */}
              {showRecent ? (
                recent.length === 0 ? (
                  <Card>
                    <Empty
                      image={
                        <CalendarOutlined
                          style={{ fontSize: 64, color: "#d9d9d9" }}
                        />
                      }
                      description={
                        <div>
                          <Title level={4}>暂无最近记录</Title>
                          <Text type="secondary">还没有新的成就获得记录</Text>
                        </div>
                      }
                    />
                  </Card>
                ) : (
                  <List
                    itemLayout="vertical"
                    size="small"
                    dataSource={recent}
                    renderItem={(r) => (
                      <List.Item key={r.id}>
                        <List.Item.Meta
                          avatar={
                            r.achievement.iconUrl ? (
                              <Image
                                width={60}
                                height={60}
                                className="object-contain"
                                src={r.achievement.iconUrl}
                              />
                            ) : (
                              <Avatar
                                size={48}
                                className="bg-gradient-to-br from-blue-100 to-purple-100 border-2 border-gray-200"
                                icon={
                                  <TrophyOutlined
                                    style={{
                                      fontSize: 24,
                                      color: "#faad14",
                                    }}
                                  />
                                }
                              />
                            )
                          }
                          title={
                            <div className="flex items-center gap-2">
                              <div
                                className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 rounded px-1 py-0.5 transition-colors"
                                onClick={() => onOpenProfile?.(r.user.userId)}
                              >
                                <Avatar
                                  size={24}
                                  src={r.user.avatarUrl}
                                  style={{
                                    backgroundColor: r.user.avatarUrl
                                      ? undefined
                                      : "#1890ff",
                                  }}
                                >
                                  {!r.user.avatarUrl && r.user.name.slice(0, 1)}
                                </Avatar>
                                <Text
                                  strong
                                  className="text-blue-600 hover:text-blue-800 transition-colors"
                                >
                                  {r.user.name}
                                </Text>
                              </div>
                              <Text type="secondary">获得了成就</Text>
                              <div
                                className="flex items-center gap-1 cursor-pointer"
                                onClick={() =>
                                  handleAchievementClick(
                                    r.achievement as Achievement
                                  )
                                }
                              >
                                <Badge
                                  count={
                                    getRarityStyle(r.achievement.rarity).label
                                  }
                                  style={{
                                    backgroundColor: getRarityStyle(
                                      r.achievement.rarity
                                    ).color,
                                    color: "white",
                                    fontSize: "12px",
                                    height: "20px",
                                    lineHeight: "20px",
                                    borderRadius: "10px",
                                    padding: "0 8px",
                                    fontWeight: "bold",
                                  }}
                                />
                                <Text
                                  className="font-medium cursor-pointer hover:underline transition-colors"
                                  style={{
                                    color: getRarityStyle(r.achievement.rarity)
                                      .color,
                                  }}
                                  onClick={() =>
                                    handleAchievementClick(r.achievement)
                                  }
                                >
                                  {r.achievement.name}
                                </Text>
                              </div>
                            </div>
                          }
                          description={
                            <div className="flex items-center gap-4 mt-1">
                              <div className="flex items-center gap-2">
                                {/* 点赞按钮：仅在查看他人成就且不是自己时显示 */}
                                {currentUser &&
                                currentUser.userId !== r.user.userId ? (
                                  <LikeButton
                                    targetUserId={r.user.userId}
                                    achievementId={r.achievement.id}
                                    initialCount={r.likeCount}
                                    initialLiked={
                                      likeStatusMap[
                                        `${r.user.userId}-${r.achievement.id}`
                                      ] || false
                                    }
                                  />
                                ) : (
                                  <Space size="small">
                                    <LikeOutlined
                                      style={{ color: "#ff4d4f" }}
                                    />
                                    <Text type="secondary">
                                      {r.likeCount} 个赞
                                    </Text>
                                  </Space>
                                )}
                              </div>
                              <Space size="small">
                                <CalendarOutlined
                                  style={{ color: "#1890ff" }}
                                />
                                <Text type="secondary">
                                  {new Date(r.grantTime).toLocaleDateString()}
                                </Text>
                              </Space>
                            </div>
                          }
                        />
                      </List.Item>
                    )}
                  />
                )
              ) : null}

              {/* Achievement Groups */}
              {!showRecent &&
                groups.map((group, index) => (
                  <section key={group.code} className="fade-in mb-8">
                    {index > 0 && (
                      <div className="relative mb-8">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="bg-white px-6 text-gray-500">
                            <StarOutlined className="mx-2" />
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <Badge
                          count={group.achievements.length}
                          style={{
                            backgroundColor:
                              group.name === "普通"
                                ? "#52c41a"
                                : group.name === "稀有"
                                ? "#1890ff"
                                : group.name === "史诗"
                                ? "#722ed1"
                                : group.name === "传说"
                                ? "#fa8c16"
                                : "#999",
                            color: "white",
                            fontWeight: "bold",
                            fontSize: "12px",
                          }}
                        >
                          <Title
                            level={2}
                            className="mb-0"
                            style={{
                              background:
                                group.name === "普通"
                                  ? "linear-gradient(135deg, #52c41a 0%, #73d13d 100%)"
                                  : group.name === "稀有"
                                  ? "linear-gradient(135deg, #1890ff 0%, #40a9ff 100%)"
                                  : group.name === "史诗"
                                  ? "linear-gradient(135deg, #722ed1 0%, #9254de 100%)"
                                  : group.name === "传说"
                                  ? "linear-gradient(135deg, #fa8c16 0%, #ffa940 100%)"
                                  : "linear-gradient(135deg, #666 0%, #999 100%)",
                              WebkitBackgroundClip: "text",
                              WebkitTextFillColor: "transparent",
                              backgroundClip: "text",
                              fontWeight: "bold",
                              textShadow: "0 2px 4px rgba(0,0,0,0.1)",
                            }}
                          >
                            {group.name}&nbsp;&nbsp;
                          </Title>
                        </Badge>
                      </div>
                    </div>

                    {group.achievements.length === 0 ? (
                      <Card>
                        <Empty
                          image={
                            <StarOutlined
                              style={{ fontSize: 64, color: "#d9d9d9" }}
                            />
                          }
                          description={
                            <div>
                              <Title level={4}>该稀有度下暂无成就</Title>
                              <Text type="secondary">
                                管理员还没有配置此稀有度的成就
                              </Text>
                            </div>
                          }
                        />
                      </Card>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                        {group.achievements.map((a) => (
                          <Card
                            key={a.id}
                            hoverable
                            size="small"
                            className={`transition-all duration-300 hover:shadow-lg hover:-translate-y-1 bg-white border-0 cursor-pointer ${
                              group.code === "legendary"
                                ? "border-l-4 border-l-orange-400 shadow-orange-100/50 hover:shadow-orange-200"
                                : group.code === "epic"
                                ? "border-l-4 border-l-purple-400 shadow-purple-100/50 hover:shadow-purple-200"
                                : group.code === "rare"
                                ? "border-l-4 border-l-blue-400 shadow-blue-100/50 hover:shadow-blue-200"
                                : "border-l-4 border-l-green-400 shadow-green-100/50 hover:shadow-green-200"
                            }`}
                            bodyStyle={{ padding: "16px", minHeight: "100px" }}
                            onClick={() => handleAchievementClick(a)}
                            cover={
                              <div
                                className="aspect-square overflow-hidden bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg shadow-inner relative"
                                style={{ height: "160px" }}
                              >
                                {a.category && (
                                  <div className="absolute top-2 right-2 z-10">
                                    <Tooltip
                                      title={`分类: ${
                                        CATEGORY_LABELS[a.category] ||
                                        a.category
                                      }`}
                                    >
                                      <Badge
                                        count={
                                          CATEGORY_LABELS[a.category] ||
                                          a.category
                                        }
                                        color="#108ee9"
                                        size="default"
                                        style={{ fontSize: "12px" }}
                                      />
                                    </Tooltip>
                                  </div>
                                )}
                                {a.iconUrl ? (
                                  <img
                                    src={a.iconUrl}
                                    alt={a.name}
                                    className="w-full h-full object-contain hover:scale-110 transition-transform duration-300 rounded-lg"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center rounded-lg relative">
                                    <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-lg"></div>
                                    <TrophyOutlined
                                      style={{
                                        fontSize: 40,
                                        color: "#faad14",
                                        filter:
                                          "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            }
                            actions={
                              typeof a.validityDays === "number"
                                ? [
                                    <Tooltip title="有效期" key="validity">
                                      <Text
                                        type="secondary"
                                        className="text-xs flex items-center gap-1 px-2 py-1"
                                      >
                                        <CalendarOutlined
                                          style={{ fontSize: "10px" }}
                                        />
                                        {a.validityDays === 0
                                          ? "永久"
                                          : `${a.validityDays}天`}
                                      </Text>
                                    </Tooltip>,
                                  ]
                                : []
                            }
                          >
                            <Card.Meta
                              title={
                                <Tooltip title={a.name}>
                                  <div className="text-xs font-medium truncate">
                                    {a.name}
                                  </div>
                                </Tooltip>
                              }
                              description={
                                <Tooltip title={a.description || "暂无描述"}>
                                  <div
                                    className="text-gray-600 text-xs line-clamp-2 min-h-[2.5rem]"
                                    style={{
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                    }}
                                  >
                                    {a.description || "暂无描述"}
                                  </div>
                                </Tooltip>
                              }
                            />
                          </Card>
                        ))}
                      </div>
                    )}
                  </section>
                ))}

              {/* 成就详情弹窗 */}
              <AchievementDetailModal
                achievement={selectedAchievement}
                isOpen={isDetailModalOpen}
                onClose={closeDetailModal}
                owned={false}
                userId={currentUser?.userId}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 点赞按钮组件
function LikeButton({
  targetUserId,
  achievementId,
  initialCount = 0,
  initialLiked = false,
  onLiked,
}: {
  targetUserId: string;
  achievementId: number;
  initialCount?: number;
  initialLiked?: boolean;
  onLiked?: (newCount: number) => void;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState<number | null>(
    initialCount ?? null
  );
  const [loading, setLoading] = useState(false);

  // 当initialLiked变化时更新状态
  useEffect(() => {
    setLiked(initialLiked);
  }, [initialLiked]);

  const onLike = async () => {
    if (liked || loading) return;
    setLoading(true);
    try {
      const res = await achievementService.likeColleagueAchievement(
        targetUserId,
        achievementId
      );
      setLiked(res.liked);
      setLikeCount(res.likeCount);
      if (onLiked) onLiked(res.likeCount);
    } catch (e: any) {
      showError(e?.message || "点赞失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={onLike}
      disabled={liked || loading}
      className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 transform hover:scale-105 ${
        liked
          ? "bg-gray-100 text-gray-500 cursor-not-allowed"
          : "bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600 shadow-md hover:shadow-lg"
      }`}
      title={liked ? "已点赞" : "为该成就点赞"}
    >
      <span className="flex items-center gap-1">
        <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
        <span>
          {liked ? `已赞${likeCount != null ? `(${likeCount})` : ""}` : "点赞"}
        </span>
      </span>
    </button>
  );
}
