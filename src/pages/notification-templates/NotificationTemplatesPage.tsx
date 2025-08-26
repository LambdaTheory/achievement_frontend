import { useEffect, useMemo, useState } from 'react';
import { Card, Table, Tag, Typography, Input, Space, Button, Modal, Form } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { notificationsService, type NotificationTemplateItem } from '@/services/notifications';
import { ApiError, errorHandler } from '@/utils/api';

export default function NotificationTemplatesPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<NotificationTemplateItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [editing, setEditing] = useState<null | (Partial<NotificationTemplateItem> & { id?: number })>(null);
  const [form] = Form.useForm();

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const items = await notificationsService.listTemplates(typeFilter || undefined);
      setData(items);
    } catch (e) {
      const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 通过 key 强制重建 Form，使 initialValues 生效，避免回填时机问题
  const formKey = editing?.id ? `edit-${editing.id}` : 'new';

  const columns: ColumnsType<NotificationTemplateItem & { key: number }> = useMemo(() => [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '类型', dataIndex: 'type', width: 200, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '模板ID', dataIndex: 'templateId' },
    { title: '版本', dataIndex: 'templateVersionName', width: 140 },
    { title: '变量映射', dataIndex: 'variableMapping', render: (v: string | null | undefined) => v ? <code className="text-xs break-all">{v}</code> : <span className="text-gray-400">—</span> },
    {
      title: '操作',
      width: 200,
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => setEditing(record)}>编辑</Button>
          <Button size="small" danger onClick={async () => {
            Modal.confirm({
              title: '确认删除该模板？',
              content: `ID: ${record.id}, 类型: ${record.type}`,
              okText: '删除',
              okType: 'danger',
              cancelText: '取消',
              onOk: async () => {
                await notificationsService.deleteTemplate(record.id);
                await load();
              }
            })
          }}>删除</Button>
        </Space>
      )
    }
  ], []);

  return (
    <div className="space-y-4">
      <Typography.Title level={3}>通知模板管理</Typography.Title>
      <Card>
        <Space style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', width: '100%' }} align="center">
          <Space>
          <Input
            placeholder="按类型过滤，如 achievement_granted"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            onPressEnter={load}
            style={{ width: 320 }}
            allowClear
          />
            <Button onClick={load}>刷新</Button>
          </Space>
          <Button type="primary" onClick={() => setEditing({})}>新增模板</Button>
        </Space>
        {error && (
          <div className="p-2 mb-3 bg-red-50 border border-red-200 text-red-600 rounded text-sm">{error}</div>
        )}
        <Table
          size="small"
          rowKey={(r) => r.id}
          loading={loading}
          dataSource={data}
          columns={columns as any}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        open={!!editing}
        title={editing?.id ? `编辑模板 #${editing.id}` : '新增模板'}
        onCancel={() => setEditing(null)}
        onOk={async () => {
          const values = await form.validateFields();
          const payload = {
            type: values.type as string,
            templateId: values.templateId as string,
            templateVersionName: values.templateVersionName as string,
            variableMapping: values.variableMapping as string,
          };
          if (editing?.id) {
            await notificationsService.updateTemplate(editing.id, payload);
          } else {
            await notificationsService.createTemplate(payload);
          }
          setEditing(null);
          await load();
        }}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <Form
          key={formKey}
          form={form}
          layout="vertical"
          preserve={false}
          initialValues={{
            type: editing?.type ?? '',
            templateId: editing?.templateId ?? '',
            templateVersionName: editing?.templateVersionName ?? '1.0.0',
            variableMapping: (editing?.variableMapping as string | undefined) ?? '',
          }}
        >
          <Form.Item name="type" label="类型" rules={[{ required: true, message: '请输入类型' }]}>
            <Input placeholder="如 achievement_granted" />
          </Form.Item>
          <Form.Item name="templateId" label="模板ID" rules={[{ required: true, message: '请输入模板ID' }]}>
            <Input placeholder="飞书卡片模板ID" />
          </Form.Item>
          <Form.Item name="templateVersionName" label="模板版本">
            <Input placeholder="如 1.0.0" />
          </Form.Item>
          <Form.Item name="variableMapping" label="变量映射(JSON 字符串)" tooltip="可留空。将按字符串透传到后端保存。">
            <Input.TextArea placeholder='如 {"achievement_name": ""}' rows={4} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}


