import { useEffect, useMemo, useState } from "react";
import {
  achievementService,
  type Achievement,
  type PaginatedResult,
  type RarityOption,
} from "../../services/achievements";
import { categoriesService, type Category } from "../../services/categories";
import { ApiError, errorHandler } from "../../utils/api";
import { showSuccess, showError } from "../../utils/notification";
import AchievementGrantModal from "./components/AchievementGrantModal";
import AchievementRevokeModal from "./components/AchievementRevokeModal";
import { authService, type UserInfo } from "../../services/auth";
import AchievementEditModal from "./components/AchievementEditModal";
import AchievementCreateModal from "./components/AchievementCreateModal";
import CategoryManagementDrawer from "./components/CategoryManagementDrawer";
import {
  Table,
  Button,
  Input,
  Select,
  Space,
  Tooltip,
  Popconfirm,
  Image,
  Modal,
  Form,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  PlusOutlined,
  GiftOutlined,
  DeleteOutlined,
  EditOutlined,
  SearchOutlined,
  UndoOutlined,
  SettingOutlined,
  EditTwoTone,
} from "@ant-design/icons";

// 分类标签将从API动态获取

const GRANT_TYPE_LABELS: Record<string, string> = {
  manual: "手动",
  auto: "自动",
  system: "系统",
};

export default function AchievementsList() {
  const [items, setItems] = useState<Achievement[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [rarity, setRarity] = useState("");
  const [category, setCategory] = useState("");
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [grantOpen, setGrantOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [isBatchEditModalOpen, setIsBatchEditModalOpen] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [batchEditLoading, setBatchEditLoading] = useState(false);

  const rarityNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    rarities.forEach((r) => {
      map[r.code] = r.name;
    });
    return map;
  }, [rarities]);

  const canGrant = useMemo(
    () => currentUser?.permissions?.includes("achievement:grant") ?? false,
    [currentUser]
  );
  const canRevoke = useMemo(
    () => currentUser?.permissions?.includes("achievement:revoke") ?? false,
    [currentUser]
  );
  const canCreate = useMemo(
    () => currentUser?.permissions?.includes("achievement:create") ?? false,
    [currentUser]
  );

  const fetchRarities = async () => {
    try {
      const rs = await achievementService.listRarities();
      setRarities(rs);
    } catch (err) {
      console.warn("Load rarities failed:", err);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await categoriesService.getActiveCategories();
      setCategories(data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const me = await authService.getCurrentUser();
      setCurrentUser(me);
    } catch (e) {
      console.warn("Failed to load current user");
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res: PaginatedResult<Achievement> =
        await achievementService.listPaginated({
          page,
          limit,
          search: search || undefined,
          rarity: rarity || undefined,
          category: category || undefined,
        });
      setItems(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      console.error("Load achievements error:", err);
      if (err instanceof ApiError)
        setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (id: number) => {
    try {
      await achievementService.remove(id);
      await fetchData();
      showSuccess("成就删除成功");
    } catch (err) {
      if (err instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(err));
      } else {
        showError((err as Error).message);
      }
    }
  };

  useEffect(() => {
    fetchRarities();
    loadCategories();
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    fetchData();
  }, [page, limit]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchData();
  };

  // 批量编辑分类处理函数
  const handleBatchEdit = async (values: { category: string }) => {
    if (selectedRowKeys.length === 0) {
      message.warning("请先选择要编辑的成就");
      return;
    }

    const achievementIds = selectedRowKeys.map((key) => Number(key));
    console.log("[前端] 开始批量编辑分类", {
      selectedRowKeys,
      achievementIds,
      targetCategory: values.category,
      timestamp: new Date().toISOString(),
    });

    setBatchEditLoading(true);
    try {
      console.log("[前端] 调用API进行批量更新...");
      const result = await achievementService.batchUpdateCategory(
        achievementIds,
        values.category
      );

      console.log("[前端] 批量更新成功", result);
      message.success(`成功更新 ${result.updatedCount} 个成就的分类`);
      setIsBatchEditModalOpen(false);
      setSelectedRowKeys([]);
      fetchData(); // 重新获取数据
    } catch (error) {
      console.error("[前端] 批量更新分类失败:", {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        response: (error as any)?.response?.data,
        status: (error as any)?.response?.status,
        achievementIds,
        targetCategory: values.category,
      });

      // 显示更详细的错误信息
      const errorMessage =
        (error as any)?.response?.data?.error ||
        (error instanceof Error ? error.message : "批量更新分类失败");
      message.error(`批量更新分类失败: ${errorMessage}`);
    } finally {
      setBatchEditLoading(false);
    }
  };

  // 行选择配置
  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
    getCheckboxProps: () => ({
      disabled: !(
        currentUser?.permissions?.includes("achievement:write") ?? false
      ), // 没有写权限时禁用选择
    }),
  };

  const columns: ColumnsType<Achievement> = [
    {
      title: "成就名称",
      dataIndex: "name",
      key: "name",
      width: 200,
      render: (text: string) => (
        <span className="font-semibold text-gray-800 text-base">{text}</span>
      ),
    },
    {
      title: "图标",
      dataIndex: "iconUrl",
      key: "iconUrl",
      width: 80,
      align: "center" as const,
      render: (url?: string | null, record?: Achievement) => (
        <div className="flex justify-center">
          {url ? (
            <Image
              src={url}
              alt={record?.name}
              className="w-20 h-20 rounded-lg object-cover shadow-sm border border-gray-100"
            />
          ) : (
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
              <GiftOutlined className="text-gray-400 text-lg" />
            </div>
          )}
        </div>
      ),
    },
    {
      title: "稀有度",
      dataIndex: "rarity",
      key: "rarity",
      width: 100,
      align: "center" as const,
      render: (v?: string | null) => {
        if (!v) return <span className="text-gray-400">-</span>;
        const rarityColors: Record<string, string> = {
          common: "bg-gray-100 text-gray-700 border-gray-200",
          uncommon: "bg-green-100 text-green-700 border-green-200",
          rare: "bg-blue-100 text-blue-700 border-blue-200",
          epic: "bg-purple-100 text-purple-700 border-purple-200",
          legendary: "bg-yellow-100 text-yellow-700 border-yellow-200",
        };
        const colorClass =
          rarityColors[v] || "bg-gray-100 text-gray-700 border-gray-200";
        return (
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium border ${colorClass}`}
          >
            {rarityNameMap[v] || v}
          </span>
        );
      },
    },
    {
      title: "分类",
      dataIndex: "category",
      key: "category",
      width: 100,
      align: "center" as const,
      render: (v?: string | null) => {
        if (!v) return <span className="text-gray-400">-</span>;
        const categoryColors: Record<string, string> = {
          general: "bg-blue-50 text-blue-600 border-blue-200",
          culture: "bg-purple-50 text-purple-600 border-purple-200",
          contribution: "bg-orange-50 text-orange-600 border-orange-200",
        };
        const colorClass =
          categoryColors[v] || "bg-gray-50 text-gray-600 border-gray-200";
        return (
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium border ${colorClass}`}
          >
            {categories.find((cat) => cat.code === v)?.name || v}
          </span>
        );
      },
    },
    {
      title: "有效期",
      dataIndex: "validityDays",
      key: "validityDays",
      width: 100,
      align: "center" as const,
      render: (v?: number | null) => {
        if (typeof v !== "number")
          return <span className="text-gray-400">-</span>;
        if (v === 0) {
          return (
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-50 text-green-600 border border-green-200">
              永久
            </span>
          );
        }
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-600 border border-blue-200">
            {v} 天
          </span>
        );
      },
    },
    {
      title: "发放方式",
      dataIndex: "grantType",
      key: "grantType",
      width: 120,
      align: "center" as const,
      render: (v?: string | null) => {
        if (!v) return <span className="text-gray-400">-</span>;
        const grantTypeColors: Record<string, string> = {
          manual: "bg-orange-50 text-orange-600 border-orange-200",
          auto: "bg-green-50 text-green-600 border-green-200",
          system: "bg-purple-50 text-purple-600 border-purple-200",
        };
        const colorClass =
          grantTypeColors[v] || "bg-gray-50 text-gray-600 border-gray-200";
        return (
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium border ${colorClass}`}
          >
            {GRANT_TYPE_LABELS[v] || v}
          </span>
        );
      },
    },
    {
      title: "描述",
      dataIndex: "description",
      key: "description",
      width: 120,
      render: (text?: string | null) => {
        if (!text) {
          return <span className="text-gray-400 text-sm">暂无描述</span>;
        }
        const truncatedText =
          text.length > 20 ? text.substring(0, 20) + "..." : text;
        return (
          <Tooltip title={text} placement="topLeft">
            <span className="text-gray-600 text-sm cursor-help">
              {truncatedText}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: "操作",
      key: "action",
      fixed: "right",
      width: 180,
      render: (_: unknown, item: Achievement) => (
        <Space size="small">
          {(currentUser?.permissions?.includes("achievement:write") ??
            false) && (
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                setEditing(item);
                setEditOpen(true);
              }}
              style={{ borderRadius: "6px" }}
            >
              编辑
            </Button>
          )}
          {(currentUser?.permissions?.includes("achievement:delete") ??
            false) && (
            <Popconfirm
              title="确认删除成就"
              description={`确认删除成就「${item.name}」？此操作不可恢复`}
              onConfirm={() => onDelete(item.id)}
              okText="删除"
              cancelText="取消"
              okType="danger"
            >
              <Button
                danger
                size="small"
                icon={<DeleteOutlined />}
                style={{ borderRadius: "6px" }}
              >
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8">
      <div className="max-w-full mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">全部成就</h1>
            <p className="text-gray-600">管理和查看所有成就信息</p>
          </div>
          <Space size="middle">
            <Button
              icon={<SettingOutlined />}
              onClick={() => setCategoryDrawerOpen(true)}
              size="large"
              style={{ borderRadius: "8px" }}
            >
              分类管理
            </Button>
            {canCreate && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setCreateOpen(true)}
                size="large"
                style={{ borderRadius: "8px" }}
              >
                新建成就
              </Button>
            )}
            {canGrant && (
              <Button
                type="primary"
                icon={<GiftOutlined />}
                onClick={() => setGrantOpen(true)}
                size="large"
                style={{
                  borderRadius: "8px",
                  backgroundColor: "#52c41a",
                  borderColor: "#52c41a",
                }}
              >
                发放成就
              </Button>
            )}
            {canRevoke && (
              <Button
                danger
                icon={<UndoOutlined />}
                onClick={() => setRevokeOpen(true)}
                size="large"
                style={{ borderRadius: "8px" }}
              >
                收回成就
              </Button>
            )}
            {(currentUser?.permissions?.includes("achievement:write") ??
              false) && (
              <Button
                icon={<EditTwoTone />}
                onClick={() => setIsBatchEditModalOpen(true)}
                disabled={selectedRowKeys.length === 0}
                size="large"
                style={{ borderRadius: "8px" }}
              >
                批量编辑分类 ({selectedRowKeys.length})
              </Button>
            )}
          </Space>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <form
            onSubmit={onSearch}
            className="grid grid-cols-1 md:grid-cols-4 gap-4"
          >
            <Input
              placeholder="搜索名称/描述/条件"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
              size="middle"
              prefix={<SearchOutlined style={{ color: "#bfbfbf" }} />}
              style={{ borderRadius: "6px" }}
            />
            <Select
              value={rarity || undefined}
              onChange={(v) => setRarity(v || "")}
              placeholder="全部稀有度"
              options={[
                { value: "", label: "全部稀有度" },
                ...rarities.map((r) => ({ value: r.code, label: r.name })),
              ]}
              size="middle"
              style={{ borderRadius: "6px" }}
            />
            <Select
              value={category || undefined}
              onChange={(v) => setCategory(v || "")}
              placeholder="全部分类"
              options={[
                { value: "", label: "全部分类" },
                ...categories.map((cat) => ({
                  value: cat.code,
                  label: cat.name,
                })),
              ]}
              size="middle"
              style={{ borderRadius: "6px" }}
            />
            <div className="flex gap-2 items-center">
              <Button
                type="primary"
                htmlType="submit"
                icon={<SearchOutlined />}
                style={{ borderRadius: "6px" }}
              >
                查询
              </Button>
              <Select
                value={String(limit)}
                onChange={(v) => {
                  setLimit(Number(v));
                  setPage(1);
                }}
                options={[10, 20, 50, 100].map((n) => ({
                  value: String(n),
                  label: `${n}/页`,
                }))}
                style={{ width: 120, borderRadius: "6px" }}
                size="middle"
              />
            </div>
          </form>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm">
            <div className="flex items-center">
              <DeleteOutlined className="mr-2 text-red-500" />
              {error}
            </div>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16">
            <div className="flex flex-col items-center justify-center">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <span className="text-gray-600 font-medium">加载中...</span>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16">
            <div className="text-center">
              <GiftOutlined className="text-6xl text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg font-medium">暂无成就</p>
              <p className="text-gray-400 text-sm mt-2">
                还没有创建任何成就，点击上方按钮开始创建
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <Table
              rowKey="id"
              columns={columns}
              dataSource={items}
              rowSelection={
                currentUser?.permissions?.includes("achievement:write") ?? false
                  ? rowSelection
                  : undefined
              }
              size="middle"
              bordered={false}
              pagination={{
                current: page,
                pageSize: limit,
                total,
                showTotal: (t) => `第 ${page} / ${totalPages} 页 · 共 ${t} 条`,
                showSizeChanger: false,
                showQuickJumper: true,
                onChange: (p, ps) => {
                  setLimit(ps);
                  setPage(p);
                },
                style: { marginTop: "16px" },
              }}
              style={{
                borderRadius: "8px",
                overflow: "hidden",
              }}
            />
          </div>
        )}
      </div>

      {grantOpen && (
        <AchievementGrantModal
          isOpen={grantOpen}
          onClose={() => setGrantOpen(false)}
          onSuccess={() => {
            setGrantOpen(false);
            fetchData();
          }}
          currentUserPermissions={currentUser?.permissions || []}
        />
      )}
      {createOpen && (
        <AchievementCreateModal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          onSuccess={() => {
            setCreateOpen(false);
            fetchData();
          }}
        />
      )}
      {revokeOpen && (
        <AchievementRevokeModal
          isOpen={revokeOpen}
          onClose={() => setRevokeOpen(false)}
          onSuccess={() => {
            /* 刷新不强制 */
          }}
          currentUserPermissions={currentUser?.permissions || []}
        />
      )}
      {editOpen && editing && (
        <AchievementEditModal
          isOpen={editOpen}
          onClose={() => {
            setEditOpen(false);
            setEditing(null);
          }}
          achievement={editing}
          onUpdated={() => {
            setEditOpen(false);
            setEditing(null);
            fetchData();
          }}
        />
      )}
      <CategoryManagementDrawer
        open={categoryDrawerOpen}
        onClose={() => setCategoryDrawerOpen(false)}
        onCategoryUpdated={() => {
          loadCategories();
        }}
      />

      <Modal
        title="批量编辑分类"
        open={isBatchEditModalOpen}
        onCancel={() => setIsBatchEditModalOpen(false)}
        footer={null}
        width={500}
      >
        <Form onFinish={handleBatchEdit} layout="vertical">
          <Form.Item
            label={`已选择 ${selectedRowKeys.length} 个成就`}
            name="category"
            rules={[{ required: true, message: "请选择分类" }]}
          >
            <Select
              placeholder="选择新的分类"
              options={categories.map((cat) => ({
                value: cat.code,
                label: cat.name,
              }))}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                type="primary"
                htmlType="submit"
                loading={batchEditLoading}
              >
                确认更新
              </Button>
              <Button onClick={() => setIsBatchEditModalOpen(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
