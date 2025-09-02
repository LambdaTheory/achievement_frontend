import { useEffect, useState } from "react";
import { Card, Badge, Tooltip, Empty, Spin, Typography, Avatar } from "antd";
import { TrophyOutlined, CalendarOutlined } from "@ant-design/icons";
import { achievementService, type Achievement } from "@/services/achievements";
import { categoriesService, type Category } from "@/services/categories";
import { ApiError, errorHandler } from "@/utils/api";
import AchievementDetailModal from "@/components/AchievementDetailModal";
import { authService, type UserInfo } from "@/services/auth";

const { Title, Text } = Typography;

type Group = { code: string; name: string; achievements: Achievement[] };

interface AchievementGridProps {
  className?: string;
}

export default function AchievementGrid({ className }: AchievementGridProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [selectedAchievement, setSelectedAchievement] =
    useState<Achievement | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [categoryLabels, setCategoryLabels] = useState<Record<string, string>>(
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

        // 获取分类数据并构建映射表
        const categories = await categoriesService.getActiveCategories();
        const labels: Record<string, string> = {};
        categories.forEach((category: Category) => {
          labels[category.code] = category.name;
          labels[category.name] = category.name; // 支持直接用中文名称查找
        });
        setCategoryLabels(labels);

        // 获取成就数据
        const data = await achievementService.listGroupedByRarity();
        setGroups(data);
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
  }, []);

  // 处理成就点击
  const handleAchievementClick = async (achievement: Achievement) => {
    try {
      // 通过ID获取完整的成就信息，确保包含所有字段
      const fullAchievement = await achievementService.getById(achievement.id);
      setSelectedAchievement(fullAchievement);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error("获取成就详情失败:", error);
    }
  };

  // 关闭成就详情弹窗
  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedAchievement(null);
  };

  // 获取分类显示名称的辅助函数
  const getCategoryLabel = (category: string | null | undefined): string => {
    if (!category) return "未分类";
    return categoryLabels[category] || category;
  };

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center h-64 ${className || ""}`}
      >
        <Spin size="large" />
        <Text className="ml-3" type="secondary">
          加载成就...
        </Text>
      </div>
    );
  }

  if (error) {
    return (
      <Card className={`border-red-200 ${className || ""}`}>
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

  const hasData = groups.some((g) => (g.achievements?.length || 0) > 0);

  if (!hasData) {
    return (
      <Card className={className}>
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

  // 将所有成就按稀有度从高到低排列
  const allAchievements = groups.reduce((acc, group) => {
    return acc.concat(group.achievements);
  }, [] as Achievement[]);

  // 定义稀有度优先级
  const rarityOrder = {
    传说: 4,
    legendary: 4,
    史诗: 3,
    epic: 3,
    稀有: 2,
    rare: 2,
    普通: 1,
    common: 1,
  };

  // 按稀有度排序
  const sortedAchievements = allAchievements.sort((a, b) => {
    const aRarity = a.rarity || "普通";
    const bRarity = b.rarity || "普通";
    const aOrder =
      rarityOrder[aRarity.toLowerCase() as keyof typeof rarityOrder] || 1;
    const bOrder =
      rarityOrder[bRarity.toLowerCase() as keyof typeof rarityOrder] || 1;
    return bOrder - aOrder; // 从高到低排序
  });

  return (
    <div className={`${className || ""} py-4`}>
      {sortedAchievements.length === 0 ? (
        <Card>
          <Empty
            image={
              <TrophyOutlined style={{ fontSize: 64, color: "#d9d9d9" }} />
            }
            description={
              <div>
                <Title level={4}>暂未配置任何成就</Title>
                <Text type="secondary">稍后再来看看吧～</Text>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {sortedAchievements.map((a) => {
            // 根据稀有度确定边框颜色
            const getRarityBorderClass = (rarity?: string | null) => {
              switch (rarity?.toLowerCase()) {
                case "legendary":
                case "传说":
                  return "border-l-4 border-l-orange-400 shadow-orange-100/50 hover:shadow-orange-200";
                case "epic":
                case "史诗":
                  return "border-l-4 border-l-purple-400 shadow-purple-100/50 hover:shadow-purple-200";
                case "rare":
                case "稀有":
                  return "border-l-4 border-l-blue-400 shadow-blue-100/50 hover:shadow-blue-200";
                case "common":
                case "普通":
                default:
                  return "border-l-4 border-l-green-400 shadow-green-100/50 hover:shadow-green-200";
              }
            };

            return (
              <Card
                key={a.id}
                hoverable
                size="small"
                className={`transition-all duration-300 hover:shadow-lg hover:-translate-y-1 bg-white border-0 cursor-pointer ${getRarityBorderClass(
                  a.rarity
                )}`}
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
                          title={`分类: ${getCategoryLabel(a.category)}`}
                        >
                          <Badge
                            count={getCategoryLabel(a.category)}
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
                            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
                          }}
                        />
                      </div>
                    )}
                  </div>
                }
                actions={[]}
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
                    <div className="space-y-2">
                      <Tooltip title={a.description || "暂无描述"}>
                        <div
                          className="text-gray-600 text-xs line-clamp-2"
                          style={{
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                            minHeight: "2.4em", // 确保至少两行的高度
                            lineHeight: "1.2em",
                          }}
                        >
                          {a.description || "暂无描述"}
                        </div>
                      </Tooltip>
                      <div className="flex items-center justify-between">
                        {/* 左侧：最近获得的用户 */}
                        <div className="flex items-center gap-1 flex-1">
                          {a.recentUsers && a.recentUsers.length > 0 ? (
                            <>
                              <Text type="secondary" className="text-xs">
                                最近获得:
                              </Text>
                              <Avatar.Group size={24} maxCount={3}>
                                {a.recentUsers.map((user) => (
                                  <Tooltip
                                    key={user.userId}
                                    title={`${user.name} - ${new Date(
                                      user.grantTime
                                    ).toLocaleDateString()}`}
                                  >
                                    <Avatar
                                      size={24}
                                      src={user.avatarUrl}
                                      style={{
                                        backgroundColor: user.avatarUrl
                                          ? undefined
                                          : "#1890ff",
                                        fontSize: "12px",
                                      }}
                                    >
                                      {!user.avatarUrl && user.name.slice(0, 1)}
                                    </Avatar>
                                  </Tooltip>
                                ))}
                              </Avatar.Group>
                            </>
                          ) : (
                            <Text type="secondary" className="text-xs">
                              暂无获得者
                            </Text>
                          )}
                        </div>
                        {/* 右侧：有效期 */}
                        {typeof a.validityDays === "number" && (
                          <div className="flex items-center gap-1">
                            <Tooltip title="有效期">
                              <Text
                                type="secondary"
                                className="text-xs flex items-center gap-1"
                              >
                                <CalendarOutlined
                                  style={{ fontSize: "10px" }}
                                />
                                {a.validityDays === 0
                                  ? "永久"
                                  : `${a.validityDays}天`}
                              </Text>
                            </Tooltip>
                          </div>
                        )}
                      </div>
                    </div>
                  }
                />
              </Card>
            );
          })}
        </div>
      )}

      {/* 成就详情弹窗 */}
      <AchievementDetailModal
        achievement={selectedAchievement}
        isOpen={isDetailModalOpen}
        onClose={closeDetailModal}
        owned={false}
        userId={currentUser?.userId}
      />
    </div>
  );
}
