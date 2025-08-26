import { useEffect, useMemo, useState } from 'react';
import { achievementService, type Achievement, type PaginatedResult, type RarityOption } from '../../services/achievements';
import { ApiError, errorHandler } from '../../utils/api';
import { Button } from '../../components/ui/button';
import AchievementGrantModal from './components/AchievementGrantModal';
import AchievementRevokeModal from './components/AchievementRevokeModal';
import { authService, type UserInfo } from '../../services/auth';
import AchievementEditModal from './components/AchievementEditModal';
import AchievementCreateModal from '../../components/AchievementCreateModal';
import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Popconfirm, Input, Select, Space, Button as AntButton } from 'antd';

const CATEGORY_LABELS: Record<string, string> = {
  general: '通用',
  culture: '文化',
  contribution: '贡献',
};

export default function AchievementsList() {
  const [items, setItems] = useState<Achievement[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState('');
  const [category, setCategory] = useState('');
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  // antd 表格已内置选择器可选，当前不使用选择集

  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [grantOpen, setGrantOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Achievement | null>(null);

  const rarityNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    rarities.forEach(r => { map[r.code] = r.name; });
    return map;
  }, [rarities]);

  // 表格分页自带上一页/下一页按钮，移除手动按钮后无需这两个派生状态
  const canGrant = useMemo(() => currentUser?.permissions?.includes('achievement:grant') ?? false, [currentUser]);
  const canRevoke = useMemo(() => currentUser?.permissions?.includes('achievement:revoke') ?? false, [currentUser]);
  const canCreate = useMemo(() => currentUser?.permissions?.includes('achievement:create') ?? false, [currentUser]);

  const fetchRarities = async () => {
    try {
      const rs = await achievementService.listRarities();
      setRarities(rs);
    } catch (err) {
      // 非关键数据，失败忽略，仅不显示映射名称
      console.warn('Load rarities failed:', err);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const me = await authService.getCurrentUser();
      setCurrentUser(me);
    } catch (e) {
      // ignore silently; UI will hide grant if unauth
      console.warn('Failed to load current user');
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res: PaginatedResult<Achievement> = await achievementService.listPaginated({ page, limit, search: search || undefined, rarity: rarity || undefined, category: category || undefined });
      setItems(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      console.error('Load achievements error:', err);
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (id: number, name: string) => {
    if (!window.confirm(`确认删除成就「${name}」？此操作不可恢复`)) return;
    try {
      await achievementService.remove(id);
      // 刷新当前页
      await fetchData();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(errorHandler.getUserFriendlyMessage(err));
      } else {
        setError((err as Error).message);
      }
    }
  };

  useEffect(() => {
    fetchRarities();
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchData();
  };

  const columns: ColumnsType<Achievement> = [
    {
      title: '成就名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text: string) => <span className="font-medium text-gray-800">{text}</span>,
    },
    {
      title: '图标',
      dataIndex: 'iconUrl',
      key: 'iconUrl',
      width: 80,
      render: (url?: string | null, record?: Achievement) => (
        url ? <img src={url} alt={record?.name} className="w-10 h-10 rounded object-cover" /> : <div className="w-10 h-10 rounded bg-gray-100" />
      ),
    },
    {
      title: '稀有度',
      dataIndex: 'rarity',
      key: 'rarity',
      width: 100,
      render: (v?: string | null) => v ? (rarityNameMap[v] || v) : '-',
    },
    { title: '分类', dataIndex: 'category', key: 'category', width: 100, render: (v?: string | null) => v ? (CATEGORY_LABELS[v] || v) : '-' },
    {
      title: '有效期',
      dataIndex: 'validityDays',
      key: 'validityDays',
      width: 100,
      render: (v?: number | null) => (typeof v === 'number' ? (v === 0 ? '永久' : `${v} 天`) : '-')
    },
    { title: '发放方式', dataIndex: 'grantType', key: 'grantType', width: 120 },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '操作',
      key: 'action',
      fixed: 'right',
      width: 180,
      render: (_: unknown, item: Achievement) => (
        <Space>
          {(currentUser?.permissions?.includes('achievement:write') ?? false) && (
            <Button onClick={() => { setEditing(item); setEditOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white">编辑</Button>
          )}
          {(currentUser?.permissions?.includes('achievement:delete') ?? false) && (
            <Popconfirm title={`确认删除「${item.name}」？`} okText="删除" okButtonProps={{ danger: true }} cancelText="取消" onConfirm={() => onDelete(item.id, item.name)}>
              <Button className="bg-red-600 hover:bg-red-700 text-white">删除</Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-800">全部成就</h1>
          <div className="flex gap-2">
            {canCreate && (
              <Button onClick={() => setCreateOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white">新建成就</Button>
            )}
            {canGrant && (
              <Button onClick={() => setGrantOpen(true)} className="bg-green-600 hover:bg-green-700 text-white">发放成就</Button>
            )}
            {canRevoke && (
              <Button onClick={() => setRevokeOpen(true)} className="bg-red-600 hover:bg-red-700 text-white">收回成就</Button>
            )}
          </div>
        </div>

        <form onSubmit={onSearch} className="mb-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <Input
            placeholder="搜索名称/描述/条件"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
            size="middle"
          />
          <Select
            value={rarity || undefined}
            onChange={(v) => setRarity(v || '')}
            placeholder="全部稀有度"
            options={[{ value: '', label: '全部稀有度' }, ...rarities.map(r => ({ value: r.code, label: r.name }))]}
            size="middle"
          />
          <Select
            value={category || undefined}
            onChange={(v) => setCategory(v || '')}
            placeholder="全部分类"
            options={[{ value: '', label: '全部分类' }, ...Object.entries(CATEGORY_LABELS).map(([code, label]) => ({ value: code, label }))]}
            size="middle"
          />
          <div className="flex gap-2 items-center">
            <AntButton type="primary" htmlType="submit">查询</AntButton>
            <Select
              value={String(limit)}
              onChange={(v) => { setLimit(Number(v)); setPage(1); }}
              options={[10,20,50,100].map(n => ({ value: String(n), label: `${n}/页` }))}
              style={{ width: 120 }}
              size="middle"
            />
          </div>
        </form>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">{error}</div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-3 text-gray-600">加载中...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-gray-500">暂无成就</div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <Table
              rowKey="id"
              columns={columns}
              dataSource={items}
              pagination={{
                current: page,
                pageSize: limit,
                total,
                showTotal: (t) => `第 ${page} / ${totalPages} 页 · 共 ${t} 条`,
                onChange: (p, ps) => {
                  setLimit(ps);
                  setPage(p);
                }
              }}
            />
          </div>
        )}

        {/* 底部多余的翻页按钮移除，保留表格自带分页 */}
      </div>

      {grantOpen && (
        <AchievementGrantModal
          isOpen={grantOpen}
          onClose={() => setGrantOpen(false)}
          onSuccess={() => { setGrantOpen(false); fetchData(); }}
          currentUserPermissions={currentUser?.permissions || []}
        />
      )}
      {createOpen && (
        <AchievementCreateModal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          onSuccess={() => { setCreateOpen(false); fetchData(); }}
        />
      )}
      {revokeOpen && (
        <AchievementRevokeModal
          isOpen={revokeOpen}
          onClose={() => setRevokeOpen(false)}
          onSuccess={() => { /* 刷新不强制 */ }}
          currentUserPermissions={currentUser?.permissions || []}
        />
      )}
      {editOpen && editing && (
        <AchievementEditModal
          isOpen={editOpen}
          onClose={() => { setEditOpen(false); setEditing(null); }}
          achievement={editing}
          onUpdated={() => { setEditOpen(false); setEditing(null); fetchData(); }}
        />
      )}
    </div>
  );
}