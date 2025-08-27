import { useEffect, useMemo, useState } from "react";
import { Modal, Tabs, Table, Button, Alert, Space, Avatar, Spin } from "antd";
import {
  UserOutlined,
  TrophyOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import { userService, type User } from "../../../services/users";
import {
  achievementService,
  type Achievement,
  type UserAchievement,
} from "../../../services/achievements";
import { ApiError, errorHandler } from "../../../utils/api";

interface AchievementRevokeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserPermissions: string[];
}

const REQUIRE_PERMISSION = "achievement:revoke";

type TabKey = "byUser" | "byAchievement";

export default function AchievementRevokeModal({
  isOpen,
  onClose,
  onSuccess,
  currentUserPermissions,
}: AchievementRevokeModalProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("byUser");

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // byUser
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>(
    []
  );

  // byAchievement
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [selectedAchievementId, setSelectedAchievementId] = useState<
    number | null
  >(null);
  const [holders, setHolders] = useState<
    Array<{ userId: string; name: string; avatarUrl?: string | null }>
  >([]);
  const [selectedHolderIds, setSelectedHolderIds] = useState<string[]>([]);

  const hasPermission = useMemo(
    () => currentUserPermissions?.includes(REQUIRE_PERMISSION),
    [currentUserPermissions]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (!hasPermission) return;
    setActiveTab("byUser");
    void Promise.all([loadUsers(), loadAllAchievements()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, hasPermission]);

  useEffect(() => {
    if (!selectedUserId) {
      setUserAchievements([]);
      return;
    }
    void loadUserAchievements(selectedUserId);
  }, [selectedUserId]);

  useEffect(() => {
    if (!selectedAchievementId || selectedAchievementId <= 0) {
      setHolders([]);
      setSelectedHolderIds([]);
      return;
    }
    void loadHolders(selectedAchievementId);
  }, [selectedAchievementId]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const allUsers = await userService.getAllUsers();
      setUsers(allUsers);
    } catch (err) {
      console.error("Load users error:", err);
      if (err instanceof ApiError)
        setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAllAchievements = async () => {
    try {
      const list = await achievementService.list();
      setAllAchievements(list);
    } catch (err) {
      console.warn("Load achievements failed:", err);
    }
  };

  const loadUserAchievements = async (userId: string) => {
    try {
      setLoading(true);
      setError(null);
      const list = await achievementService.getUserAchievements(userId);
      setUserAchievements(list.filter((ua) => ua.status === "active"));
    } catch (err) {
      console.error("Load user achievements error:", err);
      if (err instanceof ApiError)
        setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadHolders = async (achievementId: number) => {
    try {
      setLoading(true);
      setError(null);
      const list = await achievementService.getUsersWithAchievement(
        achievementId
      );
      setHolders(list);
    } catch (err) {
      console.error("Load holders error:", err);
      if (err instanceof ApiError)
        setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const revokeAchievement = async (achievement: Achievement) => {
    if (!selectedUserId) {
      setError("请先选择用户");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const resp = await achievementService.revoke(achievement.id, [
        selectedUserId,
      ]);
      const failed = resp.results.filter((r) => !r.success);
      if (failed.length > 0) {
        setError(
          `收回失败：${failed
            .map((f) => `${f.userId}:${f.reason || "失败"}`)
            .join(", ")}`
        );
      } else {
        await loadUserAchievements(selectedUserId);
        onSuccess();
      }
    } catch (err) {
      console.error("Revoke achievement error:", err);
      if (err instanceof ApiError)
        setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const batchRevokeByAchievement = async () => {
    if (!selectedAchievementId) {
      setError("请先选择成就");
      return;
    }
    if (selectedHolderIds.length === 0) {
      setError("请至少选择一个用户");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const resp = await achievementService.revoke(
        selectedAchievementId,
        selectedHolderIds
      );
      const failed = resp.results.filter((r) => !r.success);
      if (failed.length > 0) {
        setError(
          `部分失败：${failed
            .map((f) => `${f.userId}:${f.reason || "失败"}`)
            .join(", ")}`
        );
      } else {
        // 刷新持有者
        await loadHolders(selectedAchievementId);
        setSelectedHolderIds([]);
        onSuccess();
      }
    } catch (err) {
      console.error("Batch revoke error:", err);
      if (err instanceof ApiError)
        setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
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
        <Alert message="您缺少收回成就的权限" type="warning" showIcon />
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
          <div>
            <div style={{ fontWeight: 500 }}>{text}</div>
            <div style={{ fontSize: "12px", color: "#666" }}>{record.id}</div>
          </div>
        </Space>
      ),
    },
  ];

  const achievementColumns = [
    {
      title: "成就",
      dataIndex: "name",
      key: "name",
      render: (text: string, record: Achievement) => (
        <Space>
          <Avatar
            src={record.iconUrl}
            icon={<TrophyOutlined />}
            shape="square"
          />
          <div>
            <div style={{ fontWeight: 500 }}>{text}</div>
            {record.description && (
              <div style={{ fontSize: "12px", color: "#666" }}>
                {record.description}
              </div>
            )}
          </div>
        </Space>
      ),
    },
  ];

  const userAchievementColumns = [
    {
      title: "成就",
      dataIndex: ["achievement", "name"],
      key: "achievement",
      render: (_: any, record: UserAchievement) => (
        <Space>
          <Avatar
            src={record.achievement.iconUrl}
            icon={<TrophyOutlined />}
            shape="square"
          />
          <div>
            <div style={{ fontWeight: 500 }}>{record.achievement.name}</div>
            <div style={{ fontSize: "12px", color: "#666" }}>
              获得时间: {new Date(record.grantTime).toLocaleDateString()}
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: "操作",
      key: "action",
      width: 80,
      render: (_: any, record: UserAchievement) => (
        <Button
          type="primary"
          danger
          size="small"
          disabled={submitting}
          onClick={() => revokeAchievement(record.achievement)}
          loading={submitting}
        >
          收回
        </Button>
      ),
    },
  ];

  const holderColumns = [
    {
      title: "用户",
      dataIndex: "name",
      key: "name",
      render: (text: string, record: any) => (
        <Space>
          <Avatar src={record.avatarUrl} icon={<UserOutlined />} />
          <div>
            <div style={{ fontWeight: 500 }}>{text}</div>
            <div style={{ fontSize: "12px", color: "#666" }}>
              {record.userId}
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: "操作",
      key: "action",
      width: 80,
      render: (_: any) => (
        <Button
          type="primary"
          danger
          size="small"
          disabled={submitting}
          onClick={() => {
            const achievement = allAchievements.find(
              (a) => a.id === selectedAchievementId
            );
            if (achievement) {
              revokeAchievement(achievement);
            }
          }}
          loading={submitting}
        >
          收回
        </Button>
      ),
    },
  ];

  const tabItems = [
    {
      key: "byUser",
      label: "按用户收回",
      children: (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "24px",
            height: "500px",
          }}
        >
          <div>
            <h4 style={{ marginBottom: 16, fontWeight: 500 }}>选择用户</h4>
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
                dataSource={users}
                rowKey="id"
                pagination={false}
                scroll={{ y: 450 }}
                size="small"
                onRow={(record) => ({
                  onClick: () => setSelectedUserId(record.id),
                  style: {
                    cursor: "pointer",
                    backgroundColor:
                      selectedUserId === record.id ? "#e6f7ff" : undefined,
                  },
                })}
              />
            )}
          </div>

          <div>
            <h4 style={{ marginBottom: 16, fontWeight: 500 }}>
              用户成就{" "}
              {selectedUserId &&
                userAchievements.length > 0 &&
                `(${userAchievements.length}个)`}
            </h4>
            {selectedUserId ? (
              loading ? (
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
              ) : userAchievements.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    color: "#666",
                    padding: "40px 0",
                  }}
                >
                  该用户暂无成就
                </div>
              ) : (
                <Table
                  columns={userAchievementColumns}
                  dataSource={userAchievements}
                  rowKey="id"
                  pagination={false}
                  scroll={{ y: 450 }}
                  size="small"
                />
              )
            ) : (
              <div
                style={{
                  textAlign: "center",
                  color: "#666",
                  padding: "40px 0",
                }}
              >
                请先选择用户
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "byAchievement",
      label: "按成就收回",
      children: (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "24px",
            height: "500px",
          }}
        >
          <div>
            <h4 style={{ marginBottom: 16, fontWeight: 500 }}>选择成就</h4>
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
                columns={achievementColumns}
                dataSource={allAchievements}
                rowKey="id"
                pagination={false}
                scroll={{ y: 450 }}
                size="small"
                onRow={(record) => ({
                  onClick: () => setSelectedAchievementId(record.id),
                  style: {
                    cursor: "pointer",
                    backgroundColor:
                      selectedAchievementId === record.id
                        ? "#e6f7ff"
                        : undefined,
                  },
                })}
              />
            )}
          </div>

          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h4 style={{ margin: 0, fontWeight: 500 }}>
                成就持有者{" "}
                {selectedAchievementId &&
                  holders.length > 0 &&
                  `(${holders.length}人)`}
              </h4>
              {selectedAchievementId && holders.length > 0 && (
                <Space>
                  <Button
                    size="small"
                    onClick={() =>
                      setSelectedHolderIds(holders.map((h) => h.userId))
                    }
                  >
                    全选
                  </Button>
                  <Button size="small" onClick={() => setSelectedHolderIds([])}>
                    清空
                  </Button>
                  {selectedHolderIds.length > 0 && (
                    <Button
                      type="primary"
                      danger
                      size="small"
                      disabled={submitting}
                      onClick={batchRevokeByAchievement}
                      loading={submitting}
                    >
                      批量收回 ({selectedHolderIds.length})
                    </Button>
                  )}
                </Space>
              )}
            </div>
            {selectedAchievementId ? (
              loading ? (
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
              ) : holders.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    color: "#666",
                    padding: "40px 0",
                  }}
                >
                  该成就暂无持有者
                </div>
              ) : (
                <Table
                  columns={holderColumns}
                  dataSource={holders}
                  rowKey="userId"
                  pagination={false}
                  scroll={{ y: 400 }}
                  size="small"
                  rowSelection={{
                    selectedRowKeys: selectedHolderIds,
                    onChange: (selectedKeys) =>
                      setSelectedHolderIds(selectedKeys as string[]),
                    preserveSelectedRowKeys: true,
                  }}
                />
              )
            ) : (
              <div
                style={{
                  textAlign: "center",
                  color: "#666",
                  padding: "40px 0",
                }}
              >
                请先选择成就
              </div>
            )}
          </div>
        </div>
      ),
    },
  ];

  return (
    <Modal
      title={
        <Space>
          <DeleteOutlined />
          收回成就
        </Space>
      }
      open={isOpen}
      onCancel={onClose}
      footer={[
        <Button key="close" onClick={onClose}>
          关闭
        </Button>,
      ]}
      width={1200}
      styles={{
        body: { padding: "24px" },
      }}
    >
      {error && (
        <Alert
          message={error}
          type="error"
          showIcon
          style={{ marginBottom: 24 }}
          closable
          onClose={() => setError(null)}
        />
      )}

      <Tabs
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key as TabKey)}
        items={tabItems}
        size="large"
      />
    </Modal>
  );
}
