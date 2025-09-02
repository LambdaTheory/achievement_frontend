import { useEffect, useMemo, useState } from "react";
import { ApiError, errorHandler } from "@/utils/api";
import { showError, showSuccess } from "@/utils/notification";
import { selfReportService } from "@/services/selfReports";
import MarkdownView from "@/components/MarkdownView";
import { Table, Avatar, Button, Space, Tabs, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";

type PendingItem = {
  id: number;
  userId: string;
  content: string;
  status: string;
  submitTime: string;
  approveTime?: string;
  approverId?: string;
  rejectReason?: string;
  user?: { userId: string; name: string; avatarUrl?: string | null } | null;
};

interface SelfReportReviewListProps {
  onReviewComplete?: (() => void) | null;
}

export default function SelfReportReviewList({
  onReviewComplete,
}: SelfReportReviewListProps) {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;
  const [preview, setPreview] = useState<PendingItem | null>(null);
  const [rejecting, setRejecting] = useState<PendingItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [activeTab, setActiveTab] = useState("pending");

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(total / limit)),
    [total]
  );

  const load = async (p = page, tab = activeTab) => {
    try {
      setLoading(true);
      setError(null);
      const offset = (p - 1) * limit;
      let res;
      if (tab === "pending") {
        res = await selfReportService.listPending({ limit, offset });
      } else {
        // 全部记录
        res = await selfReportService.listAll({ limit, offset });
      }
      setItems(res.items as PendingItem[]);
      setTotal(res.pagination.total);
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

  useEffect(() => {
    load(1, activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleTabChange = (key: string) => {
    setActiveTab(key);
    setPage(1);
  };

  const onReview = async (id: number, approve: boolean) => {
    try {
      await selfReportService.review(id, { approve });
      // 审核后刷新当前页
      await load(page);
      // 刷新父组件的待审核数量
      if (onReviewComplete) {
        onReviewComplete();
      }
      showSuccess(approve ? "审核通过成功" : "驳回成功");
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? errorHandler.getUserFriendlyMessage(e)
          : (e as Error).message;
      showError(msg);
    }
  };

  const getStatusTag = (status: string) => {
    const statusMap = {
      pending: { color: "orange", text: "待审核" },
      approved: { color: "green", text: "已通过" },
      rejected: { color: "red", text: "已驳回" },
      draft: { color: "gray", text: "草稿" },
      withdrawn: { color: "purple", text: "已撤回" },
    };
    const config = statusMap[status as keyof typeof statusMap] || {
      color: "default",
      text: status,
    };
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const columns: ColumnsType<PendingItem> = [
    {
      title: "用户",
      dataIndex: "user",
      key: "user",
      width: 200,
      render: (_: unknown, item: PendingItem) => (
        <div className="flex items-center gap-2 min-w-0">
          <Avatar src={item.user?.avatarUrl} size={32}>
            {!item.user?.avatarUrl
              ? (item.user?.name || item.userId).slice(0, 1)
              : undefined}
          </Avatar>
          <div className="text-gray-800 truncate">
            {item.user?.name || item.userId}
          </div>
        </div>
      ),
    },
    {
      title: "内容（摘要）",
      dataIndex: "content",
      key: "content",
      width: 200,
      render: (text: string) => (
        <div className="text-gray-700 line-clamp-2 w-[200px] text-ellipsis">{text}</div>
      ),
    },
    ...(activeTab === "all"
      ? [
          {
            title: "状态",
            dataIndex: "status",
            key: "status",
            width: 100,
            render: (status: string) => getStatusTag(status),
          },
        ]
      : []),
    {
      title: "提交时间",
      dataIndex: "submitTime",
      key: "submitTime",
      width: 160,
      render: (v: string) => (
        <span className="text-gray-500">{new Date(v).toLocaleString()}</span>
      ),
    },
    ...(activeTab === "all"
      ? [
          {
            title: "审核时间",
            dataIndex: "approveTime",
            key: "approveTime",
            width: 160,
            render: (v: string) =>
              v ? (
                <span className="text-gray-500">
                  {new Date(v).toLocaleString()}
                </span>
              ) : (
                <span className="text-gray-400">-</span>
              ),
          },
        ]
      : []),
    {
      title: "操作",
      key: "action",
      width: activeTab === "pending" ? 220 : 120,
      render: (_: unknown, item: PendingItem) => (
        <Space>
          <Button onClick={() => setPreview(item)}>查看全文</Button>
          {activeTab === "pending" && (
            <>
              <Button type="primary" onClick={() => onReview(item.id, true)}>
                通过
              </Button>
              <Button
                danger
                onClick={() => {
                  setRejecting(item);
                  setRejectReason("");
                }}
              >
                驳回
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: "pending",
      label: "待审核",
      children: null,
    },
    {
      key: "all",
      label: "全部记录",
      children: null,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8">
      <div className="max-w-full mx-auto ">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              员工自述审核
            </h1>
            <p className="text-gray-600">审核和管理员工自述内容</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm">
            <div className="flex items-center">{error}</div>
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
          <Tabs
            activeKey={activeTab}
            onChange={handleTabChange}
            items={tabItems}
            className="px-6 pt-6"
          />

          <div className="px-6 pb-6">
            {loading ? (
              <div className="p-16">
                <div className="flex flex-col items-center justify-center">
                  <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <span className="text-gray-600 font-medium">加载中...</span>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="p-16">
                <div className="text-center">
                  <p className="text-gray-500 text-lg font-medium">
                    {activeTab === "pending"
                      ? "暂无待审核自述"
                      : "暂无自述记录"}
                  </p>
                  <p className="text-gray-400 text-sm mt-2">
                    {activeTab === "pending"
                      ? "当前没有需要审核的员工自述内容"
                      : "当前没有任何自述记录"}
                  </p>
                </div>
              </div>
            ) : (
              <Table
                rowKey="id"
                columns={columns}
                dataSource={items}
                size="middle"
                bordered={false}
                pagination={{
                  current: page,
                  pageSize: limit,
                  total,
                  showTotal: (t) =>
                    `第 ${page} / ${totalPages} 页 · 共 ${t} 条`,
                  showSizeChanger: false,
                  showQuickJumper: true,
                  onChange: (p) => {
                    setPage(p);
                    load(p);
                  },
                  style: { marginTop: "16px" },
                }}
                style={{
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* 预览弹窗（Markdown 内容） */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setPreview(null)}
          />
          <div className="relative bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* 头部 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">自述预览</h2>
              </div>
              <button
                className="w-8 h-8 rounded-lg bg-white/80 hover:bg-white text-gray-500 hover:text-gray-700 flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow"
                onClick={() => setPreview(null)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* 内容区域 */}
            <div className="overflow-auto max-h-[calc(90vh-140px)]">
              {/* 信息卡片 */}
              <div className="p-6 bg-gray-50 border-b border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">提交人</div>
                      <div className="font-medium text-gray-900">{preview.user?.name || preview.userId}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">提交时间</div>
                      <div className="font-medium text-gray-900">{new Date(preview.submitTime).toLocaleString()}</div>
                    </div>
                  </div>
                  
                  {activeTab === "all" && (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm text-gray-500">状态</div>
                          <div className="font-medium">{getStatusTag(preview.status)}</div>
                        </div>
                      </div>
                      
                      {preview.approveTime && (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                          </div>
                          <div>
                            <div className="text-sm text-gray-500">审核时间</div>
                            <div className="font-medium text-gray-900">{new Date(preview.approveTime).toLocaleString()}</div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
                
                {activeTab === "all" && preview.status === "rejected" && preview.rejectReason && (
                  <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-red-800 mb-1">驳回原因</div>
                        <div className="text-sm text-red-700">{preview.rejectReason}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Markdown 内容 */}
              <div className="p-6">
                <div className="prose prose-sm max-w-none">
                  <MarkdownView markdown={preview.content} size="lg" />
                </div>
              </div>
            </div>
            
            {/* 底部操作栏 */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                className="px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 shadow-sm hover:shadow"
                onClick={() => setPreview(null)}
              >
                关闭
              </button>
              {activeTab === "pending" && (
                <button
                  className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow flex items-center gap-2"
                  onClick={async () => {
                    await onReview(preview.id, true);
                    setPreview(null);
                  }}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  通过审核
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 驳回弹窗（填写原因） */}
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setRejecting(null)}
          />
          <div className="relative bg-white rounded-xl shadow-2xl max-w-2xl w-full">
            {/* 头部 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-red-50 to-pink-50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">填写驳回原因</h2>
              </div>
              <button
                className="w-8 h-8 rounded-lg bg-white/80 hover:bg-white text-gray-500 hover:text-gray-700 flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow"
                onClick={() => setRejecting(null)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* 内容区域 */}
            <div className="p-6">
              {/* 提交人信息 */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">提交人</div>
                    <div className="font-medium text-gray-900">{rejecting.user?.name || rejecting.userId}</div>
                  </div>
                </div>
              </div>
              
              {/* 驳回原因输入 */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  驳回原因 <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={6}
                  placeholder="请详细说明驳回的原因，以便提交人了解并改进..."
                  className="w-full border border-gray-300 rounded-lg p-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none transition-all duration-200"
                />
                <div className="text-xs text-gray-500">
                  请提供具体、建设性的反馈意见
                </div>
              </div>
            </div>
            
            {/* 底部操作栏 */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                className="px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 shadow-sm hover:shadow"
                onClick={() => setRejecting(null)}
              >
                取消
              </button>
              <button
                className={`px-4 py-2 rounded-lg text-white text-sm font-medium transition-all duration-200 shadow-sm hover:shadow flex items-center gap-2 ${
                  rejectReason.trim()
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-red-300 cursor-not-allowed"
                }`}
                disabled={!rejectReason.trim()}
                onClick={async () => {
                  try {
                    await selfReportService.review(rejecting.id, {
                      approve: false,
                      reason: rejectReason.trim(),
                    });
                    // 发送驳回通知
                    await selfReportService.sendRejectNotification(
                      rejecting.id,
                      rejectReason.trim()
                    );
                    setRejecting(null);
                    await load(page);
                    showSuccess("驳回成功");
                  } catch (e) {
                    const msg =
                      e instanceof ApiError
                        ? errorHandler.getUserFriendlyMessage(e)
                        : (e as Error).message;
                    showError(msg);
                  }
                }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                提交驳回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
