import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Button, Space, Upload, Alert, Row, Col, InputNumber, Tooltip } from 'antd';
import { UploadOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { achievementService, type CreateAchievementRequest, type RarityOption, type CategoryOption } from '../services/achievements';
import { ApiError, errorHandler } from '../utils/api';

interface AchievementCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdName: string) => void;
}

const defaultForm: CreateAchievementRequest = {
  name: '',
  grantType: 'manual',
  iconUrl: '',
  description: '',
  rarity: 'white',
  validityDays: 0,
  category: 'general',
  condition: '',
};

// 分类选项将从API动态获取

export default function AchievementCreateModal({ isOpen, onClose, onSuccess }: AchievementCreateModalProps) {
  const [form] = Form.useForm();
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      form.setFieldsValue(defaultForm);
      setIconFile(null);
      setError(null);
      loadRarities();
      loadCategories();
    }
  }, [isOpen, form]);

  const loadRarities = async () => {
    try {
      const list = await achievementService.listRarities();
      setRarities(list);
      if (list.length > 0) {
        form.setFieldValue('rarity', list[0].code);
      }
    } catch (err) {
      console.error('Load rarities error:', err);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await achievementService.listCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
      setError('加载分类选项失败');
    }
  };

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setIconFile(file);
  };

  const handleSubmit = async (values: any) => {
    try {
      setSubmitting(true);
      setError(null);

      // 暂无上传接口，先用占位：若选择文件，提示用户需填写URL
      let iconUrlToUse: string | undefined = undefined;
      if (values.iconUrl && String(values.iconUrl).trim()) {
        iconUrlToUse = String(values.iconUrl).trim();
      } else if (iconFile) {
        // TODO: 后续接入上传接口，当前先阻止并提示
        setError('当前版本暂未接入文件上传，请先提供图标URL');
        setSubmitting(false);
        return;
      }

      const payload: CreateAchievementRequest = {
        name: values.name.trim(),
        grantType: 'manual',
        iconUrl: iconUrlToUse,
        description: String(values.description ?? '').trim(),
        rarity: String(values.rarity),
        validityDays: values.validityDays,
        category: String(values.category),
        condition: String(values.condition ?? '').trim(),
      } as CreateAchievementRequest;

      const created = await achievementService.create(payload);
      onSuccess(created.name);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(errorHandler.getUserFriendlyMessage(err));
      } else {
        setError((err as Error).message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="新建成就"
      open={isOpen}
      onCancel={onClose}
      footer={null}
      width={800}
      destroyOnClose
      styles={{
        body: { padding: '24px' }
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
      
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        size="large"
        initialValues={defaultForm}
      >
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="成就名称"
              name="name"
              rules={[
                { required: true, message: '请输入成就名称' },
                { max: 100, message: '成就名称长度不能超过100个字符' }
              ]}
            >
              <Input placeholder="请输入成就名称" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="稀有度"
              name="rarity"
              rules={[
                { required: true, message: '请选择稀有度' }
              ]}
            >
              <Select
                placeholder="选择稀有度"
                options={rarities.map(opt => ({
                  label: `${opt.name}（${opt.exp} 经验）`,
                  value: opt.code
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label={
                <span>
                  有效期（天）
                  <Tooltip title="0天代表永久有效期">
                    <QuestionCircleOutlined style={{ marginLeft: 4, color: '#999' }} />
                  </Tooltip>
                </span>
              }
              name="validityDays"
              rules={[
                { required: true, message: '请输入有效期' },
                { type: 'number', min: 0, message: '有效期必须为非负整数' }
              ]}
            >
              <InputNumber
                placeholder="0 表示永久"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="分类"
              name="category"
              rules={[
                { required: true, message: '请选择分类' }
              ]}
            >
              <Select
                placeholder="选择分类"
                options={categories.map(opt => ({
                  value: opt.code,
                  label: opt.name
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="发放形式"
              name="grantType"
            >
              <Input value="手动" disabled />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="发放条件"
              name="condition"
              rules={[
                { required: true, message: '请输入发放条件' },
                { max: 50, message: '发放条件长度不能超过50个字符' }
              ]}
            >
              <Input placeholder="例如：连续完成3次挑战" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="成就描述"
              name="description"
              rules={[
                { required: true, message: '请输入成就描述' },
                { max: 20, message: '成就描述长度不能超过20个字符' }
              ]}
            >
              <Input placeholder="请输入成就描述" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="图标 URL"
              name="iconUrl"
              rules={[
                { type: 'url', message: '请输入有效的URL地址' }
              ]}
            >
              <Input placeholder="https://example.com/icon.png" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="图标文件（可选）"
            >
              <Upload
                beforeUpload={() => false}
                onChange={(info) => {
                  if (info.file.originFileObj) {
                    setIconFile(info.file.originFileObj);
                  }
                }}
                maxCount={1}
                accept="image/*"
              >
                <Button icon={<UploadOutlined />}>选择图片文件</Button>
              </Upload>
              <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                当前版本优先使用URL，文件上传功能待后续开发
              </div>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item style={{ marginBottom: 0, marginTop: 32 }}>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={onClose} size="large">
              取消
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              size="large"
            >
              创建成就
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}