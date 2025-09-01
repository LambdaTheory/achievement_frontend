import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Modal,
  Table,
  Card,
  Button,
  Alert,
  Space,
  Avatar,
  Tag,
  Radio,
  Spin,
  Tabs,
  Input,
} from "antd";
import { showError, showSuccess } from "../../../utils/notification";
import {
  UserOutlined,
  TrophyOutlined,
  SendOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { userService, type User } from "../../../services/users";
import {
  achievementService,
  type Achievement,
} from "../../../services/achievements";
import { notificationsService } from "../../../services/notifications";
import { feishuService, type FeishuChatItem } from "../../../services/feishu";
import { ApiError, errorHandler } from "../../../utils/api";

interface AchievementGrantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserPermissions: string[];
}

const REQUIRE_PERMISSION = "achievement:grant";

export default function AchievementGrantModal({
  isOpen,
  onClose,
  onSuccess,
  currentUserPermissions,
}: AchievementGrantModalProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notifying, setNotifying] = useState(false);

  const [users, setUsers] = useState<User[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [chatPickerOpen, setChatPickerOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chats, setChats] = useState<FeishuChatItem[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string>("");
  const [grantedAchievementId, setGrantedAchievementId] = useState<
    number | null
  >(null);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [pendingAchievementId, setPendingAchievementId] = useState<
    number | null
  >(null);
  const [pendingAchievementName, setPendingAchievementName] =
    useState<string>("");
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [userSearchKeyword, setUserSearchKeyword] = useState<string>("");

  const hasPermission = useMemo(
    () => currentUserPermissions?.includes(REQUIRE_PERMISSION),
    [currentUserPermissions]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (!hasPermission) return;
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, hasPermission]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [allUsers, allAchievements] = await Promise.all([
        userService.getAllUsers(),
        achievementService.list(),
      ]);
      setUsers(allUsers);
      setAchievements(allAchievements);
    } catch (err) {
      console.error("Load grant modal data error:", err);
      if (err instanceof ApiError)
        showError(errorHandler.getUserFriendlyMessage(err));
      else showError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const showConfirmModal = (achievementId: number, achievementName: string) => {
    if (selectedUserIds.length === 0) {
      showError("请先选择要授予的用户");
      return;
    }
    setPendingAchievementId(achievementId);
    setPendingAchievementName(achievementName);
    setConfirmModalOpen(true);
  };

  const grantToUsers = async () => {
    if (!pendingAchievementId) return;

    try {
      setSubmitting(true);
      setConfirmModalOpen(false);
      const res = await achievementService.grant(
        pendingAchievementId,
        selectedUserIds
      );
      const failed = res.results.filter((r) => !r.success);
      if (failed.length > 0) {
        showError(
          `部分失败：${failed
            .map((f) => `${f.userId}:${f.reason || "失败"}`)
            .join(", ")}`
        );
      } else {
        // 发放成功 → 显示成功通知并打开群组选择器
        showSuccess(`成就「${pendingAchievementName}」发放成功！`);
        setGrantedAchievementId(pendingAchievementId);
        setChatPickerOpen(true);
        // 预加载群列表
        try {
          setChatLoading(true);
          const chatRes = await feishuService.listChats({
            page_size: 20,
            sort_type: "ByCreateTimeAsc",
          });
          setChats(chatRes?.data?.items || []);
        } catch (e) {
          console.warn("加载群聊失败：", e);
          setChats([]);
        } finally {
          setChatLoading(false);
        }
      }
    } catch (err) {
      console.error("Grant achievement error:", err);
      if (err instanceof ApiError)
        showError(errorHandler.getUserFriendlyMessage(err));
      else showError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  if (!hasPermission) {
    return (
      <Modal
        title="权限不足"
        open={isOpen}
        onCancel={onClose}
        footer={[
          <Button key="close" onClick={onClose}>
            关闭
          </Button>,
        ]}
        width={400}
      >
        <Alert message="您缺少发放成就的权限" type="warning" showIcon />
      </Modal>
    );
  }

  const userColumns = [
    {
      title: "用户",
      dataIndex: "name",
      key: "name",
      render: (text: string, record: User) => (
        <Space>
          <Avatar src={record.avatar} icon={<UserOutlined />} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontWeight: 500,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {text}
            </div>
            <div
              style={{
                fontSize: "12px",
                color: "#666",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {record.id}
            </div>
          </div>
        </Space>
      ),
    },
  ];

  // 稀有度颜色映射
  const getRarityColor = (rarity: string) => {
    const colorMap: Record<string, string> = {
      common: "#52c41a",
      epic: "#722ed1",
      rare: "#1890ff",
      legendary: "#fa8c16",
    };
    return colorMap[rarity?.toLowerCase()] || "#1890ff";
  };

  // 稀有度中文映射
  const getRarityText = (rarity: string) => {
    const textMap: Record<string, string> = {
      common: "普通",
      epic: "史诗",
      rare: "稀有",
      legendary: "传说",
    };
    return textMap[rarity?.toLowerCase()] || rarity;
  };

  // 过滤用户（包含搜索过滤）
  const filteredUsers = useMemo(() => {
    if (!userSearchKeyword.trim()) return users;
    const keyword = userSearchKeyword.toLowerCase();
    return users.filter((user) => {
      return (
        user.name.toLowerCase().includes(keyword) ||
        user.id.toLowerCase().includes(keyword)
      );
    });
  }, [users, userSearchKeyword]);

  // 按稀有度分组成就（包含搜索过滤）
  const groupedAchievements = useMemo(() => {
    // 首先根据搜索关键词过滤成就
    const filteredAchievements = achievements.filter((achievement) => {
      if (!searchKeyword.trim()) return true;
      const keyword = searchKeyword.toLowerCase();
      return (
        achievement.name.toLowerCase().includes(keyword) ||
        achievement.description?.toLowerCase().includes(keyword)
      );
    });

    const groups: Record<string, Achievement[]> = {
      all: filteredAchievements,
      common: [],
      rare: [],
      epic: [],
      legendary: [],
    };

    filteredAchievements.forEach((achievement) => {
      const rarity = achievement.rarity?.toLowerCase() || "common";
      if (groups[rarity]) {
        groups[rarity].push(achievement);
      } else {
        groups.common.push(achievement);
      }
    });

    return groups;
  }, [achievements, searchKeyword]);

  // 缓存搜索框变更函数，避免重渲染
  const handleUserSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setUserSearchKeyword(e.target.value);
  }, []);

  // 缓存用户选择变更函数，避免重渲染
  const handleUserSelectionChange = useCallback((selectedKeys: React.Key[]) => {
    setSelectedUserIds(selectedKeys as string[]);
  }, []);

  // 缓存用户卡片标题，避免重渲染
  const userCardTitle = useMemo(() => {
    return (
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
        <span>{`选择用户 (已选择 ${selectedUserIds.length} 人)`}</span>
        <Input
          placeholder="搜索用户名称或ID"
          prefix={<SearchOutlined />}
          value={userSearchKeyword}
          onChange={handleUserSearchChange}
          allowClear
          style={{
            width: "200px",
            fontFamily: "inherit",
            lineHeight: "normal",
          }}
          size="small"
        />
      </div>
    );
  }, [selectedUserIds.length, userSearchKeyword, handleUserSearchChange]);

  // 缓存rowSelection配置，避免重渲染
  const userRowSelection = useMemo(() => ({
    selectedRowKeys: selectedUserIds,
    onChange: handleUserSelectionChange,
    preserveSelectedRowKeys: true,
  }), [selectedUserIds, handleUserSelectionChange]);

  const handleAchievementSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchKeyword(e.target.value);
  }, []);

  // Tab配置
  const tabItems = [
    {
      key: "all",
      label: `全部 (${groupedAchievements.all.length})`,
      children: null,
    },
    {
      key: "legendary",
      label: `传说 (${groupedAchievements.legendary.length})`,
      children: null,
    },
    {
      key: "epic",
      label: `史诗 (${groupedAchievements.epic.length})`,
      children: null,
    },
    {
      key: "rare",
      label: `稀有 (${groupedAchievements.rare.length})`,
      children: null,
    },
    {
      key: "common",
      label: `普通 (${groupedAchievements.common.length})`,
      children: null,
    },
  ];

  return (
    <Modal
      title={
        <Space>
          <TrophyOutlined />
          发放成就
        </Space>
      }
      open={isOpen}
      onCancel={onClose}
      footer={[
        <Button key="close" onClick={onClose}>
          关闭
        </Button>,
      ]}
      width={1350}
      styles={{
        body: { padding: "24px" },
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "620px 620px",
          gap: "24px",
          height: "600px",
        }}
      >
        <div>
          <Card
            title={userCardTitle}
            size="small"
            styles={{
               body: { padding: 0, height: "536px", overflow: "hidden" },
             }}
        >
          {loading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
              }}
            >
              <Spin size="large" />
            </div>
          ) : (
            <Table
              columns={userColumns}
              dataSource={filteredUsers}
              rowKey="id"
              pagination={false}
              scroll={{ y: 512 }}
              size="small"
              rowSelection={userRowSelection}
            />
          )}
        </Card>
        </div>

        <Card
          title={
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>选择成就并发放</span>
              <Input
                placeholder="搜索成就名称或描述"
                prefix={<SearchOutlined />}
                value={searchKeyword}
                onChange={handleAchievementSearchChange}
                allowClear
                style={{
                  width: 240,
                  flexShrink: 0,
                  fontFamily: "inherit",
                  lineHeight: "normal",
                }}
                size="small"
              />
            </div>
          }
          size="small"
          styles={{ body: { padding: 0, height: "536px", overflow: "hidden" } }}
        >
          {loading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
              }}
            >
              <Spin size="large" />
            </div>
          ) : (
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={tabItems.map((tab) => ({
                ...tab,
                children: (
                  <div
                    style={{
                      height: "440px",
                      overflowY: "auto",
                      paddingRight: "8px",
                      paddingLeft: "16px",
                      paddingTop: "16px",
                      paddingBottom: "16px",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(280px, 1fr))",
                        gap: "16px",
                      }}
                    >
                      {groupedAchievements[tab.key]?.map((achievement) => (
                        <Card
                          key={achievement.id}
                          size="small"
                          hoverable
                          style={{
                            borderRadius: "12px",
                            border: "1px solid #f0f0f0",
                            transition: "all 0.3s ease",
                            cursor: "default",
                          }}
                          styles={{
                            body: { padding: "16px" },
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = "#1890ff";
                            e.currentTarget.style.boxShadow =
                              "0 4px 12px rgba(24, 144, 255, 0.15)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = "#f0f0f0";
                            e.currentTarget.style.boxShadow = "none";
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              height: "100%",
                            }}
                          >
                            {/* 成就图标和标题 */}
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                marginBottom: "12px",
                              }}
                            >
                              <Avatar
                                src={achievement.iconUrl}
                                icon={<TrophyOutlined />}
                                size={48}
                                shape="square"
                                style={{
                                  borderRadius: "8px",
                                  border: "2px solid #f0f0f0",
                                }}
                              />
                              <div style={{ marginLeft: "12px", flex: 1 }}>
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: "16px",
                                    color: "#262626",
                                    marginBottom: "4px",
                                    lineHeight: "1.2",
                                  }}
                                >
                                  {achievement.name}
                                </div>
                                {achievement.rarity && (
                                  <Tag
                                    color={getRarityColor(achievement.rarity)}
                                    style={{
                                      margin: 0,
                                      borderRadius: "6px",
                                      fontSize: "12px",
                                      fontWeight: 500,
                                    }}
                                  >
                                    {getRarityText(achievement.rarity)}
                                  </Tag>
                                )}
                              </div>
                            </div>

                            {/* 成就描述 */}
                            {achievement.description && (
                              <div
                                style={{
                                  fontSize: "14px",
                                  color: "#8c8c8c",
                                  lineHeight: "1.4",
                                  marginBottom: "16px",
                                  flex: 1,
                                  display: "-webkit-box",
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: "vertical",
                                  overflow: "hidden",
                                  whiteSpace: "pre-wrap",
                                }}
                              >
                                {achievement.description}
                              </div>
                            )}

                            {/* 发放按钮 */}
                            <Button
                              type="primary"
                              block
                              disabled={
                                submitting || selectedUserIds.length === 0
                              }
                              onClick={() =>
                                showConfirmModal(
                                  achievement.id,
                                  achievement.name
                                )
                              }
                              loading={submitting}
                              style={{
                                borderRadius: "8px",
                                height: "36px",
                                fontWeight: 500,
                                background:
                                  selectedUserIds.length === 0
                                    ? undefined
                                    : "linear-gradient(135deg, #1890ff 0%, #096dd9 100%)",
                                border: "none",
                              }}
                              icon={<TrophyOutlined />}
                            >
                              {selectedUserIds.length === 0
                                ? "请先选择用户"
                                : `发放给 ${selectedUserIds.length} 人`}
                            </Button>
                          </div>
                        </Card>
                      )) || []}
                    </div>

                    {(!groupedAchievements[tab.key] ||
                      groupedAchievements[tab.key].length === 0) && (
                      <div
                        style={{
                          textAlign: "center",
                          color: "#8c8c8c",
                          padding: "60px 20px",
                          fontSize: "16px",
                        }}
                      >
                        <TrophyOutlined
                          style={{
                            fontSize: "48px",
                            color: "#d9d9d9",
                            marginBottom: "16px",
                          }}
                        />
                        <div>该分类下暂无成就</div>
                      </div>
                    )}
                  </div>
                ),
              }))}
              style={{ height: "100%" }}
              tabBarStyle={{
                margin: 0,
                paddingLeft: "16px",
                paddingRight: "16px",
                borderBottom: "1px solid #f0f0f0",
              }}
            />
          )}
        </Card>
      </div>

      {/* 群组选择弹窗 */}
      <Modal
        title={
          <Space>
            <SendOutlined />
            选择通知群组
          </Space>
        }
        open={chatPickerOpen}
        onCancel={() => {
          if (notifying) return;
          setChatPickerOpen(false);
          onSuccess();
          // 不关闭主弹窗，重置选择状态
          setSelectedUserIds([]);
          setPendingAchievementId(null);
          setPendingAchievementName("");
        }}
        footer={[
          <Button
            key="skip"
            disabled={notifying}
            onClick={() => {
              if (notifying) return;
              setChatPickerOpen(false);
              onSuccess();
              // 不关闭主弹窗，重置选择状态
              setSelectedUserIds([]);
              setPendingAchievementId(null);
              setPendingAchievementName("");
            }}
          >
            {notifying ? "请稍候..." : "跳过"}
          </Button>,
          <Button
            key="send"
            type="primary"
            disabled={!selectedChatId || notifying || !grantedAchievementId}
            loading={notifying}
            onClick={async () => {
              if (!selectedChatId || notifying) return;
              try {
                setNotifying(true);
                const succUserIds = selectedUserIds;
                const tpl =
                  await notificationsService.getCurrentAchievementGrantTemplate();
                if (succUserIds.length > 0 && grantedAchievementId) {
                  await notificationsService.sendAchievementGranted(
                    grantedAchievementId,
                    succUserIds,
                    tpl?.id,
                    selectedChatId
                  );
                  showSuccess("群组通知发送成功");
                }
              } catch (e) {
                console.warn("发送群通知失败：", e);
                showError("群组通知发送失败");
              } finally {
                setNotifying(false);
                setChatPickerOpen(false);
                onSuccess();
                // 不关闭主弹窗，重置选择状态
                setSelectedUserIds([]);
                setPendingAchievementId(null);
                setPendingAchievementName("");
              }
            }}
          >
            发送到所选群组
          </Button>,
        ]}
        width={600}
      >
        {chatLoading ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              height: "300px",
            }}
          >
            <Spin size="large" />
          </div>
        ) : (
          <Radio.Group
            value={selectedChatId}
            onChange={(e) => setSelectedChatId(e.target.value)}
            style={{ width: "100%" }}
          >
            <div style={{ maxHeight: "400px", overflowY: "auto" }}>
              {(chats || []).map((c) => (
                <Card
                  key={c.chat_id}
                  size="small"
                  style={{ marginBottom: 8, cursor: "pointer" }}
                  onClick={() => setSelectedChatId(c.chat_id)}
                  styles={{
                    body: {
                      padding: "12px",
                      backgroundColor:
                        selectedChatId === c.chat_id ? "#f6ffed" : undefined,
                    },
                  }}
                >
                  <Radio value={c.chat_id} style={{ width: "100%" }}>
                    <Space>
                      <Avatar src={c.avatar} size="small" />
                      <div>
                        <div style={{ fontWeight: 500 }}>
                          {c.name}
                          {c.external && (
                            <Tag color="orange" style={{ marginLeft: 8 }}>
                              外部
                            </Tag>
                          )}
                        </div>
                        <div style={{ fontSize: "12px", color: "#666" }}>
                          {c.chat_id}
                        </div>
                        {c.description && (
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#999",
                              marginTop: 2,
                            }}
                          >
                            {c.description}
                          </div>
                        )}
                      </div>
                    </Space>
                  </Radio>
                </Card>
              ))}
              {(!chats || chats.length === 0) && (
                <div
                  style={{
                    textAlign: "center",
                    color: "#666",
                    padding: "40px 0",
                  }}
                >
                  暂无可用群组
                </div>
              )}
            </div>
          </Radio.Group>
        )}
      </Modal>

      {/* 二次确认弹窗 */}
      <Modal
        title={
          <Space>
            <TrophyOutlined />
            确认发放成就
          </Space>
        }
        open={confirmModalOpen}
        onCancel={() => {
          setConfirmModalOpen(false);
          setPendingAchievementId(null);
          setPendingAchievementName("");
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setConfirmModalOpen(false);
              setPendingAchievementId(null);
              setPendingAchievementName("");
            }}
          >
            取消
          </Button>,
          <Button
            key="confirm"
            type="primary"
            danger
            loading={submitting}
            onClick={grantToUsers}
          >
            确认发放
          </Button>,
        ]}
        width={500}
      >
        <div style={{ padding: "20px 0" }}>
          <Alert
            message="请确认发放操作"
            description={
              <div style={{ marginTop: "12px" }}>
                <p style={{ margin: "8px 0", fontSize: "14px" }}>
                  <strong>成就名称：</strong>
                  {pendingAchievementName}
                </p>
                <div style={{ margin: "8px 0", fontSize: "14px" }}>
                  <p style={{ margin: "8px 0", fontWeight: "bold" }}>
                    发放对象：{selectedUserIds.length} 位用户
                  </p>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginTop: "12px",
                      maxHeight: "120px",
                      overflowY: "auto",
                      padding: "8px",
                      backgroundColor: "#fafafa",
                      borderRadius: "6px",
                      border: "1px solid #f0f0f0",
                    }}
                  >
                    {selectedUserIds.map((userId) => {
                      const user = users.find((u) => u.id === userId);
                      return (
                        <div
                          key={userId}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "4px 8px",
                            backgroundColor: "white",
                            borderRadius: "4px",
                            border: "1px solid #e8e8e8",
                            fontSize: "12px",
                          }}
                        >
                          <Avatar
                            src={user?.avatar}
                            icon={<UserOutlined />}
                            size={20}
                          />
                          <span>{user?.name || userId}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            }
            type="warning"
            showIcon
            style={{ marginBottom: "16px" }}
          />
        </div>
      </Modal>
    </Modal>
  );
}
