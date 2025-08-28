import { useEffect, useMemo, useState } from 'react';
import { Table, Tag, Input, Space, Button, Modal, Form } from 'antd';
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8">
      <div className="max-w-full mx-auto ">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">通知模板管理</h1>
            <p className="text-gray-600">管理和配置系统通知模板</p>
          </div>
          <Space size="middle">
            <Button type="primary" onClick={() => setEditing({})} size="large" style={{ borderRadius: "8px" }}>新增模板</Button>
          </Space>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex gap-4 items-center">
            <Input
              placeholder="按类型过滤，如 achievement_granted"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              onPressEnter={load}
              style={{ width: 320, borderRadius: "6px" }}
              allowClear
            />
            <Button onClick={load} style={{ borderRadius: "6px" }}>刷新</Button>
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
        ) : data.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16">
            <div className="text-center">
              <p className="text-gray-500 text-lg font-medium">暂无通知模板</p>
              <p className="text-gray-400 text-sm mt-2">
                还没有创建任何通知模板，点击上方按钮开始创建
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <Table
              size="middle"
              rowKey={(r) => r.id}
              loading={loading}
              dataSource={data}
              columns={columns as any}
              bordered={false}
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
                showQuickJumper: true,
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


