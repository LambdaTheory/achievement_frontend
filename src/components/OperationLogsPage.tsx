import { useEffect, useState } from 'react';
import { Table, Typography, DatePicker, Space, Button } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { api } from '@/utils/api';

interface AuditLogItem {
  id: number;
  operator: string;
  operatorName?: string | null;
  detail: string;
  action?: string | null;
  resourceType?: string | null;
  resourceId?: string | null;
  resourceName?: string | null;
  achievementId?: number | null;
  achievementName?: string | null;
  targetUserId?: string | null;
  targetUserName?: string | null;
  operateTime: string;
}

interface AuditLogResp {
  items: AuditLogItem[];
  pagination: { total: number; limit: number; offset: number };
}

export default function OperationLogsPage() {
  const [data, setData] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [start, setStart] = useState<Dayjs | null>(null);
  const [end, setEnd] = useState<Dayjs | null>(null);

  const fetchData = async (p = page, ps = pageSize) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { limit: ps, offset: (p - 1) * ps };
      if (start) params.startDate = start.startOf('day').toISOString();
      if (end) params.endDate = end.endOf('day').toISOString();
      const q = new URLSearchParams(
        Object.entries(params).reduce((acc, [k, v]) => {
          if (v === undefined || v === null) return acc;
          acc[k] = String(v);
          return acc;
        }, {} as Record<string, string>)
      ).toString();
      const resp = await api.get<AuditLogResp>(`/audit-logs${q ? `?${q}` : ''}`);
      setData(resp.items || []);
      setTotal(resp.pagination?.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(1, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, end]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Typography.Title level={4} style={{ margin: 0 }}>操作日志</Typography.Title>
        <Space>
          <DatePicker
            placeholder="开始日期"
            value={start}
            onChange={(v) => setStart(v)}
            allowClear
          />
          <DatePicker
            placeholder="结束日期"
            value={end}
            onChange={(v) => setEnd(v)}
            allowClear
          />
          <Button onClick={() => { setStart(null); setEnd(null); setPage(1); fetchData(1, pageSize); }}>重置</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={data}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, onChange: (p, ps) => { setPage(p); setPageSize(ps); fetchData(p, ps); } }}
        columns={[
          { title: '时间', dataIndex: 'operateTime', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss'), width: 180 },
          { title: '操作者', dataIndex: 'operator', width: 160, render: (_: any, r: AuditLogItem) => r.operatorName ? `${r.operatorName} (${r.operator})` : r.operator },
          { title: '动作', dataIndex: 'action', width: 160 },
          { title: '资源', dataIndex: 'resourceType', width: 200, render: (_: any, r: AuditLogItem) => r.resourceType ? `${r.resourceType}${r.resourceId ? `#${r.resourceId}` : ''}` : '-' },
          { title: '详情', dataIndex: 'detail' },
        ]}
      />
    </div>
  );
}


