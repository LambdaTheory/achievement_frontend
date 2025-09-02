import { useEffect, useMemo, useState } from 'react';
import { ApiError, errorHandler } from '@/utils/api';
import { showError, showSuccess } from '@/utils/notification';
import { selfReportService } from '@/services/selfReports';
import MarkdownView from '@/components/MarkdownView';
import { Table, Avatar, Button, Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';

type PendingItem = {
  id: number;
  userId: string;
  content: string;
  status: string;
  submitTime: string;
  user?: { userId: string; name: string; avatarUrl?: string | null } | null;
};

interface SelfReportReviewListProps {
  onReviewComplete?: (() => void) | null;
}

export default function SelfReportReviewList({ onReviewComplete }: SelfReportReviewListProps) {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;
  const [preview, setPreview] = useState<PendingItem | null>(null);
  const [rejecting, setRejecting] = useState<PendingItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / limit)), [total]);

  const load = async (p = page) => {
    try {
      setLoading(true);
      setError(null);
      const offset = (p - 1) * limit;
      const res = await selfReportService.listPending({ limit, offset });
      setItems(res.items as PendingItem[]);
      setTotal(res.pagination.total);
    } catch (e) {
      const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onReview = async (id: number, approve: boolean) => {
    try {
      await selfReportService.review(id, { approve });
      // 审核后刷新当前页
      await load(page);
      // 刷新父组件的待审核数量
      if (onReviewComplete) {
        onReviewComplete();
      }
      showSuccess(approve ? '审核通过成功' : '驳回成功');
    } catch (e) {
      const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
      showError(msg);
    }
  };



  const columns: ColumnsType<PendingItem> = [
    {
      title: '用户',
      dataIndex: 'user',
      key: 'user',
      width: 260,
      render: (_: unknown, item: PendingItem) => (
        <div className="flex items-center gap-2 min-w-0">
          <Avatar src={item.user?.avatarUrl} size={32}>
            {!item.user?.avatarUrl ? (item.user?.name || item.userId).slice(0, 1) : undefined}
          </Avatar>
          <div className="text-gray-800 truncate">{item.user?.name || item.userId}</div>
        </div>
      ),
    },
    {
      title: '内容（摘要）',
      dataIndex: 'content',
      key: 'content',
      render: (text: string) => <div className="text-gray-700 line-clamp-2">{text}</div>,
    },
    {
      title: '提交时间',
      dataIndex: 'submitTime',
      key: 'submitTime',
      width: 180,
      render: (v: string) => <span className="text-gray-500">{new Date(v).toLocaleString()}</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_: unknown, item: PendingItem) => (
        <Space>
          <Button onClick={() => setPreview(item)}>查看全文</Button>
          <Button type="primary" onClick={() => onReview(item.id, true)}>通过</Button>
          <Button danger onClick={() => { setRejecting(item); setRejectReason(''); }}>驳回</Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8">
      <div className="max-w-full mx-auto ">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">员工自述审核</h1>
            <p className="text-gray-600">审核和管理员工自述内容</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm">
            <div className="flex items-center">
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
              <p className="text-gray-500 text-lg font-medium">暂无待审核自述</p>
              <p className="text-gray-400 text-sm mt-2">
                当前没有需要审核的员工自述内容
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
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
                showTotal: (t) => `第 ${page} / ${totalPages} 页 · 共 ${t} 条`,
                showSizeChanger: false,
                showQuickJumper: true,
                onChange: (p) => { setPage(p); load(p); },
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


      {/* 预览弹窗（Markdown 内容） */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setPreview(null)} />
          <div className="relative bg-white rounded-lg shadow-lg max-w-3xl w-[90vw] max-h-[85vh] overflow-auto p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-lg font-semibold text-gray-900">自述预览</div>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => setPreview(null)}>关闭</button>
            </div>
            <div className="mb-4">
              <div className="text-sm text-gray-600 mb-2">提交人：{preview.user?.name || preview.userId} · {new Date(preview.submitTime).toLocaleString()}</div>
              <MarkdownView markdown={preview.content} size="lg" />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button className="px-3 py-1 rounded bg-gray-200 text-gray-800 text-sm hover:bg-gray-300" onClick={() => setPreview(null)}>取消</button>
              <button className="px-3 py-1 rounded bg-green-600 text-white text-sm hover:bg-green-700" onClick={async () => { await onReview(preview.id, true); setPreview(null); }}>通过</button>
            </div>
          </div>
        </div>
      )}

      {/* 驳回弹窗（填写原因） */}
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setRejecting(null)} />
          <div className="relative bg-white rounded-lg shadow-lg max-w-xl w-[90vw] p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-lg font-semibold text-gray-900">填写驳回原因</div>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => setRejecting(null)}>关闭</button>
            </div>
            <div className="text-sm text-gray-700 mb-2">提交人：{rejecting.user?.name || rejecting.userId}</div>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              rows={5}
              placeholder="请填写驳回原因（必填）"
              className="w-full border border-gray-300 rounded p-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
            />
            <div className="mt-3 flex items-center justify-end gap-2">
              <button className="px-3 py-1 rounded bg-gray-200 text-gray-800 text-sm hover:bg-gray-300" onClick={() => setRejecting(null)}>取消</button>
              <button
                className={`px-3 py-1 rounded text-white text-sm ${rejectReason.trim() ? 'bg-red-600 hover:bg-red-700' : 'bg-red-300 cursor-not-allowed'}`}
                disabled={!rejectReason.trim()}
                onClick={async () => { 
                  try {
                    await selfReportService.review(rejecting.id, { approve: false, reason: rejectReason.trim() }); 
                    // 发送驳回通知
                    await selfReportService.sendRejectNotification(rejecting.id, rejectReason.trim());
                    setRejecting(null); 
                    await load(page);
                    showSuccess('驳回成功');
                  } catch (e) {
                    const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
                    showError(msg);
                  }
                }}
              >提交驳回</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



