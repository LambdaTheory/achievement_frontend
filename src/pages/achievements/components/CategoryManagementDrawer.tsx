import { useEffect, useState } from 'react';
import {
  Drawer,
  Table,
  Button,
  Space,
  Input,
  Switch,
  Form,
  Modal,
  Popconfirm,
  Tooltip,
  Card,
  Statistic,
  Row,
  Col,
  Select,
  InputNumber,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import {
  categoriesService,
  type Category,
  type CategoryStats,
  type CreateCategoryRequest,
  type UpdateCategoryRequest,
  type PaginatedResult,
} from '../../../services/categories';
import { ApiError, errorHandler } from '../../../utils/api';
import { showSuccess, showError } from '../../../utils/notification';

interface CategoryManagementDrawerProps {
  open: boolean;
  onClose: () => void;
  onCategoryUpdated?: () => void;
}

interface CategoryFormData {
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  order: number;
}

export default function CategoryManagementDrawer({
  open,
  onClose,
  onCategoryUpdated,
}: CategoryManagementDrawerProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<CategoryStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(undefined);
  
  // 模态框状态
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  
  // 表单
  const [createForm] = Form.useForm<CategoryFormData>();
  const [editForm] = Form.useForm<CategoryFormData>();

  // 加载分类列表
  const loadCategories = async () => {
    try {
      setLoading(true);
      const result: PaginatedResult<Category> = await categoriesService.listPaginated({
        page,
        limit,
        search: search || undefined,
        isActive: isActiveFilter,
      });
      setCategories(result.items);
      setTotal(result.pagination.total);
    } catch (error) {
      console.error('加载分类列表失败:', error);
      if (error instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(error));
      } else {
        showError('加载分类列表失败');
      }
    } finally {
      setLoading(false);
    }
  };

  // 加载统计数据
  const loadStats = async () => {
    try {
      setStatsLoading(true);
      const statsData = await categoriesService.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  // 创建分类
  const handleCreate = async (values: CategoryFormData) => {
    try {
      const createData: CreateCategoryRequest = {
        code: values.code,
        name: values.name,
        description: values.description,
        isActive: values.isActive,
        order: values.order,
      };
      await categoriesService.create(createData);
      showSuccess('分类创建成功');
      setCreateModalOpen(false);
      createForm.resetFields();
      loadCategories();
      onCategoryUpdated?.();
    } catch (error) {
      console.error('创建分类失败:', error);
      if (error instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(error));
      } else {
        showError('创建分类失败');
      }
    }
  };

  // 更新分类
  const handleUpdate = async (values: CategoryFormData) => {
    if (!editingCategory) return;
    
    try {
      const updateData: UpdateCategoryRequest = {
        name: values.name,
        description: values.description,
        isActive: values.isActive,
        order: values.order,
      };
      await categoriesService.update(editingCategory.id, updateData);
      showSuccess('分类更新成功');
      setEditModalOpen(false);
      setEditingCategory(null);
      editForm.resetFields();
      loadCategories();
      onCategoryUpdated?.();
    } catch (error) {
      console.error('更新分类失败:', error);
      if (error instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(error));
      } else {
        showError('更新分类失败');
      }
    }
  };

  // 删除分类
  const handleDelete = async (id: number) => {
    try {
      await categoriesService.delete(id);
      showSuccess('分类删除成功');
      loadCategories();
      onCategoryUpdated?.();
    } catch (error) {
      console.error('删除分类失败:', error);
      if (error instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(error));
      } else {
        showError('删除分类失败');
      }
    }
  };

  // 切换状态
  const handleToggleActive = async (category: Category) => {
    try {
      await categoriesService.update(category.id, {
        isActive: !category.isActive,
      });
      showSuccess(`分类已${!category.isActive ? '启用' : '禁用'}`);
      loadCategories();
      onCategoryUpdated?.();
    } catch (error) {
      console.error('切换分类状态失败:', error);
      if (error instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(error));
      } else {
        showError('切换分类状态失败');
      }
    }
  };

  // 搜索
  const handleSearch = () => {
    setPage(1);
    loadCategories();
  };

  // 重置搜索
  const handleReset = () => {
    setSearch('');
    setIsActiveFilter(undefined);
    setPage(1);
  };

  // 打开编辑模态框
  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    editForm.setFieldsValue({
      code: category.code,
      name: category.name,
      description: category.description || '',
      isActive: category.isActive,
      order: category.order,
    });
    setEditModalOpen(true);
  };

  useEffect(() => {
    if (open) {
      loadCategories();
      loadStats();
    }
  }, [open, page, limit]);

  useEffect(() => {
    if (open) {
      handleReset();
    }
  }, [open]);

  const columns: ColumnsType<Category> = [
    {
      title: '代码',
      dataIndex: 'code',
      key: 'code',
      width: 160,
      render: (code: string) => (
        <code className="bg-gray-100 px-2 py-1 rounded text-sm">{code}</code>
      ),
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: (name: string) => (
        <span className="font-medium">{name}</span>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (description?: string) => (
        description ? (
          <Tooltip title={description}>
            <span className="text-gray-600">{description}</span>
          </Tooltip>
        ) : (
          <span className="text-gray-400">-</span>
        )
      ),
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      align: 'center',
      render: (isActive: boolean, record: Category) => (
        <Switch
          checked={isActive}
          onChange={() => handleToggleActive(record)}
          checkedChildren="启用"
          unCheckedChildren="禁用"
        />
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (createdAt: string) => (
        <span className="text-gray-500">
          {new Date(createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, record: Category) => (
        <Space size="small">
          <Button
            type="primary"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除分类「${record.name}」吗？`}
            onConfirm={() => handleDelete(record.id)}
            okText="删除"
            cancelText="取消"
            okType="danger"
          >
            <Button
              danger
              size="small"
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Drawer
        title="分类管理"
        placement="right"
        size="large"
        width={1000}
        open={open}
        onClose={onClose}
        extra={
          <Space>
            <Button
              icon={<BarChartOutlined />}
              onClick={() => setStatsModalOpen(true)}
            >
              统计
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateModalOpen(true)}
            >
              新建分类
            </Button>
          </Space>
        }
      >
        {/* 搜索区域 */}
        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
          <Row gutter={[16, 16]}>
            <Col span={8}>
              <Input
                placeholder="搜索分类名称或代码"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onPressEnter={handleSearch}
                prefix={<SearchOutlined />}
                allowClear
              />
            </Col>
            <Col span={6}>
              <Select
                placeholder="状态筛选"
                value={isActiveFilter}
                onChange={setIsActiveFilter}
                allowClear
                style={{ width: '100%' }}
                options={[
                  { label: '全部', value: undefined },
                  { label: '启用', value: true },
                  { label: '禁用', value: false },
                ]}
              />
            </Col>
            <Col span={10}>
              <Space>
                <Button
                  type="primary"
                  icon={<SearchOutlined />}
                  onClick={handleSearch}
                >
                  搜索
                </Button>
                <Button onClick={handleReset}>
                  重置
                </Button>
              </Space>
            </Col>
          </Row>
        </div>

        {/* 分类表格 */}
        <Table
          columns={columns}
          dataSource={categories}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            pageSize: limit,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPage(page);
              setLimit(pageSize || 20);
            },
          }}
          scroll={{ x: 800 }}
        />
      </Drawer>

      {/* 创建分类模态框 */}
      <Modal
        title="新建分类"
        open={createModalOpen}
        onCancel={() => {
          setCreateModalOpen(false);
          createForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreate}
          initialValues={{
            isActive: true,
            order: 0,
          }}
        >
          <Form.Item
            label="分类代码"
            name="code"
            rules={[
              { required: true, message: '请输入分类代码' },
              { pattern: /^[a-zA-Z0-9_-]+$/, message: '代码只能包含字母、数字、下划线和连字符' },
            ]}
          >
            <Input placeholder="例如：general, culture, contribution" />
          </Form.Item>
          
          <Form.Item
            label="分类名称"
            name="name"
            rules={[{ required: true, message: '请输入分类名称' }]}
          >
            <Input placeholder="例如：通用、文化、贡献" />
          </Form.Item>
          
          <Form.Item
            label="描述"
            name="description"
          >
            <Input.TextArea
              placeholder="分类描述（可选）"
              rows={3}
            />
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="排序"
                name="order"
                rules={[{ required: true, message: '请输入排序值' }]}
              >
                <InputNumber
                  min={0}
                  style={{ width: '100%' }}
                  placeholder="数值越小排序越靠前"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="状态"
                name="isActive"
                valuePropName="checked"
              >
                <Switch
                  checkedChildren="启用"
                  unCheckedChildren="禁用"
                />
              </Form.Item>
            </Col>
          </Row>
          
          <Form.Item className="mb-0 text-right">
            <Space>
              <Button
                onClick={() => {
                  setCreateModalOpen(false);
                  createForm.resetFields();
                }}
              >
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 编辑分类模态框 */}
      <Modal
        title="编辑分类"
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setEditingCategory(null);
          editForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleUpdate}
        >
          <Form.Item
            label="分类代码"
            name="code"
          >
            <Input disabled placeholder="分类代码不可修改" />
          </Form.Item>
          
          <Form.Item
            label="分类名称"
            name="name"
            rules={[{ required: true, message: '请输入分类名称' }]}
          >
            <Input placeholder="例如：通用、文化、贡献" />
          </Form.Item>
          
          <Form.Item
            label="描述"
            name="description"
          >
            <Input.TextArea
              placeholder="分类描述（可选）"
              rows={3}
            />
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="排序"
                name="order"
                rules={[{ required: true, message: '请输入排序值' }]}
              >
                <InputNumber
                  min={0}
                  style={{ width: '100%' }}
                  placeholder="数值越小排序越靠前"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="状态"
                name="isActive"
                valuePropName="checked"
              >
                <Switch
                  checkedChildren="启用"
                  unCheckedChildren="禁用"
                />
              </Form.Item>
            </Col>
          </Row>
          
          <Form.Item className="mb-0 text-right">
            <Space>
              <Button
                onClick={() => {
                  setEditModalOpen(false);
                  setEditingCategory(null);
                  editForm.resetFields();
                }}
              >
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                更新
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 统计模态框 */}
      <Modal
        title="分类统计"
        open={statsModalOpen}
        onCancel={() => setStatsModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setStatsModalOpen(false)}>
            关闭
          </Button>,
        ]}
        width={800}
      >
        <Row gutter={[16, 16]}>
          {stats.map((stat) => (
            <Col span={8} key={stat.categoryCode}>
              <Card>
                <Statistic
                  title={stat.categoryName}
                  value={stat.achievementCount}
                  suffix="个成就"
                  valueStyle={{ color: '#1890ff' }}
                />
                <div className="mt-2 text-sm text-gray-500">
                  用户获得: {stat.userAchievementCount} 次
                </div>
              </Card>
            </Col>
          ))}
        </Row>
        {stats.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            {statsLoading ? '加载中...' : '暂无统计数据'}
          </div>
        )}
      </Modal>
    </>
  );
}