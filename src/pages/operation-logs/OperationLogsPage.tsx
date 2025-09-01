import { useEffect, useState } from "react";
import {
  Table,
  DatePicker,
  Space,
  Button,
  Card,
  Row,
  Col,
  Tag,
  Avatar,
  Tooltip,
  Input,
  Select,
  Divider,
} from "antd";
import {
  SearchOutlined,
  ReloadOutlined,
  CalendarOutlined,
  UserOutlined,
  FileTextOutlined,
  SettingOutlined,
  DatabaseOutlined,
  CrownOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import { api } from "@/utils/api";
// import { userService } from "@/services/users"; // 不再需要，接口已返回用户信息
import { achievementService, type Achievement } from "@/services/achievements";
import AchievementDetailModal from "@/components/AchievementDetailModal";

const { RangePicker } = DatePicker;
const { Option } = Select;

interface UserDetails {
  userId: string;
  name: string;
  nickname?: string | null;
  avatarUrl?: string | null;
}

interface AchievementDetails {
  id: number;
  name: string;
  iconUrl?: string | null;
  description: string;
  rarity: string;
  category: string;
}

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
  user?: UserDetails;
  targetUserDetails?: UserDetails;
  achievementDetails?: AchievementDetails;
}

interface AuditLogResp {
  items: AuditLogItem[];
  pagination: { total: number; limit: number; offset: number };
}

interface OperationLogsPageProps {
  onOpenProfile?: (userId: string) => void;
}

export default function OperationLogsPage({ onOpenProfile }: OperationLogsPageProps = {}) {
  const [data, setData] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([
    null,
    null,
  ]);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [actionFilter, setActionFilter] = useState<string | undefined>(
    undefined
  );
  const [operatorFilter, setOperatorFilter] = useState("");
  const [userAvatars, setUserAvatars] = useState<Record<string, string>>({});
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [achievementRarities, setAchievementRarities] = useState<Record<number, string>>({});

  const fetchData = async (p = page, ps = pageSize) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { limit: ps, offset: (p - 1) * ps };
      const [start, end] = dateRange;
      if (start) params.startDate = start.startOf("day").toISOString();
      if (end) params.endDate = end.endOf("day").toISOString();
      if (searchKeyword) params.keyword = searchKeyword;
      if (actionFilter) params.action = actionFilter;
      if (operatorFilter) params.operator = operatorFilter;

      const q = new URLSearchParams(
        Object.entries(params).reduce((acc, [k, v]) => {
          if (v === undefined || v === null) return acc;
          acc[k] = String(v);
          return acc;
        }, {} as Record<string, string>)
      ).toString();
      const resp = await api.get<AuditLogResp>(
        `/audit-logs${q ? `?${q}` : ""}`
      );
      setData(resp.items || []);
      setTotal(resp.pagination?.total || 0);
      
      // 从接口返回的数据中提取成就稀有度信息
      const newRarities: Record<number, string> = {};
      (resp.items || []).forEach(item => {
        if (item.achievementDetails && item.achievementId) {
          newRarities[item.achievementId] = item.achievementDetails.rarity;
        }
      });
      setAchievementRarities(prev => ({ ...prev, ...newRarities }));
      
      // 从接口返回的数据中提取用户头像信息
      const newAvatars: Record<string, string> = {};
      (resp.items || []).forEach(item => {
        if (item.user && item.operator) {
          newAvatars[item.operator] = item.user.avatarUrl || "";
        }
        if (item.targetUserDetails && item.targetUserId) {
          newAvatars[item.targetUserId] = item.targetUserDetails.avatarUrl || "";
        }
      });
      setUserAvatars(prev => ({ ...prev, ...newAvatars }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(1, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, searchKeyword, actionFilter, operatorFilter]);

  const handleReset = () => {
    setDateRange([null, null]);
    setSearchKeyword("");
    setActionFilter(undefined);
    setOperatorFilter("");
    setPage(1);
    fetchData(1, pageSize);
  };

  const getActionIcon = (action: string | null) => {
    switch (action) {
      case "CREATE":
        return <CrownOutlined style={{ color: "#52c41a" }} />;
      case "UPDATE":
        return <SettingOutlined style={{ color: "#1890ff" }} />;
      case "DELETE":
        return <DatabaseOutlined style={{ color: "#ff4d4f" }} />;
      case "ASSIGN":
        return <TeamOutlined style={{ color: "#722ed1" }} />;
      case "grant_achievement":
        return <CrownOutlined style={{ color: "#52c41a" }} />;
      case "grant_achievement_reactivate":
        return <CrownOutlined style={{ color: "#faad14" }} />;
      case "revoke_achievement":
        return <DatabaseOutlined style={{ color: "#ff4d4f" }} />;
      case "auto_revoke_expired":
        return <DatabaseOutlined style={{ color: "#ff7a45" }} />;
      case "update_achievement":
        return <SettingOutlined style={{ color: "#1890ff" }} />;
      case "delete_achievement":
        return <DatabaseOutlined style={{ color: "#ff4d4f" }} />;
      default:
        return <FileTextOutlined style={{ color: "#8c8c8c" }} />;
    }
  };

  const getActionColor = (action: string | null) => {
    switch (action) {
      case "CREATE":
        return "success";
      case "UPDATE":
        return "processing";
      case "DELETE":
        return "error";
      case "ASSIGN":
        return "purple";
      case "grant_achievement":
        return "success";
      case "grant_achievement_reactivate":
        return "warning";
      case "revoke_achievement":
        return "error";
      case "auto_revoke_expired":
        return "volcano";
      case "update_achievement":
        return "processing";
      case "delete_achievement":
        return "error";
      default:
        return "default";
    }
  };

  const getActionText = (action: string | null) => {
    switch (action) {
      case "CREATE":
        return "创建";
      case "UPDATE":
        return "更新";
      case "DELETE":
        return "删除";
      case "ASSIGN":
        return "分配";
      case "grant_achievement":
        return "授予成就";
      case "grant_achievement_reactivate":
        return "重新激活成就";
      case "revoke_achievement":
        return "撤销成就";
      case "auto_revoke_expired":
        return "自动收回过期成就";
      case "update_achievement":
        return "更新成就";
      case "delete_achievement":
        return "删除成就";
      default:
        return action || "未知";
    }
  };

  const getResourceTypeText = (resourceType: string | null) => {
    switch (resourceType) {
      case "achievement":
        return "成就";
      case "user":
        return "用户";
      case "role":
        return "角色";
      case "permission":
        return "权限";
      case "notification":
        return "通知";
      case "template":
        return "模板";
      default:
        return resourceType || "未知";
    }
  };

  // 获取用户头像URL（已从接口数据中获取，此函数保留用于兼容性）
  const fetchUserAvatar = async (userId: string) => {
    if (userAvatars[userId]) {
      return userAvatars[userId];
    }
    // 如果没有缓存的头像信息，返回空字符串
    return "";
  };

  const getUserAvatar = (
    userName: string | null | undefined,
    userId: string
  ) => {
    if (userName) {
      // 如果有用户名，显示用户名的首字符
      return userName.charAt(0).toUpperCase();
    }
    // 否则显示用户ID的首字符
    return userId.charAt(0).toUpperCase();
  };

  // 渲染用户头像组件
  const renderUserAvatar = (
    userId: string,
    userName: string | null | undefined,
    size: "small" | "default" = "small",
    bgColor = "bg-blue-500"
  ) => {
    const avatarUrl = userAvatars[userId];

    // 如果还没有获取过头像，异步获取
    if (!(userId in userAvatars)) {
      fetchUserAvatar(userId);
    }

    return (
      <Avatar
        size={size}
        src={avatarUrl || undefined}
        className={`${bgColor} text-white font-medium`}
      >
        {!avatarUrl && getUserAvatar(userName, userId)}
      </Avatar>
    );
  };

  // 获取成就详情
  const handleAchievementClick = async (achievementId: number, achievementDetails?: AchievementDetails) => {
    try {
      // 如果已有成就详情，直接使用；否则从API获取
      let achievement: Achievement;
      if (achievementDetails) {
        achievement = {
          id: achievementDetails.id,
          name: achievementDetails.name,
          description: achievementDetails.description,
          rarity: achievementDetails.rarity,
          category: achievementDetails.category,
          iconUrl: achievementDetails.iconUrl,
          grantType: 'manual' // 默认值
        };
      } else {
        achievement = await achievementService.getById(achievementId);
      }
      
      setSelectedAchievement(achievement);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error('获取成就详情失败:', error);
    }
  };

  // 根据稀有度获取颜色
  const getRarityColor = (rarity?: string | null) => {
    if (!rarity) return '#666';
    
    const rarityLower = rarity.toLowerCase();
    switch (rarityLower) {
      case 'legendary':
      case '传说':
        return '#ff6b35';
      case 'epic':
      case '史诗':
        return '#9c27b0';
      case 'rare':
      case '稀有':
        return '#2196f3';
      case 'uncommon':
      case '不常见':
        return '#4caf50';
      case 'common':
      case '普通':
        return '#9e9e9e';
      default:
        return '#666';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-full mx-auto">
        {/* 标题区域 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">操作日志</h1>
          <p className="text-gray-600">查看系统中所有用户的操作记录和审计信息</p>
        </div>

        {/* 内容区域 */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">

          {/* 搜索区域 */}
          <div className="p-6 border-b border-gray-200 bg-gray-50">
            <Card size="small" className="bg-blue-50 border-blue-200">
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={8} lg={6}>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <CalendarOutlined /> 时间范围
                </label>
                <RangePicker
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates || [null, null])}
                  placeholder={["开始日期", "结束日期"]}
                  className="w-full"
                  allowClear
                />
              </div>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <SearchOutlined /> 关键词搜索
                </label>
                <Input
                  placeholder="搜索操作详情、用户等"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  allowClear
                  prefix={<SearchOutlined className="text-gray-400" />}
                />
              </div>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <SettingOutlined /> 操作类型
                </label>
                <Select
                  placeholder="选择操作类型"
                  value={actionFilter}
                  onChange={setActionFilter}
                  allowClear
                  className="w-full"
                >
                  <Option value="CREATE">创建</Option>
                  <Option value="UPDATE">更新</Option>
                  <Option value="DELETE">删除</Option>
                  <Option value="ASSIGN">分配</Option>
                </Select>
              </div>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  <UserOutlined /> 操作者
                </label>
                <Input
                  placeholder="输入操作者ID或姓名"
                  value={operatorFilter}
                  onChange={(e) => setOperatorFilter(e.target.value)}
                  allowClear
                  prefix={<UserOutlined className="text-gray-400" />}
                />
              </div>
            </Col>
          </Row>
          <Divider className="!my-4" />
          <div className="flex justify-end">
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={handleReset}
                type="default"
              >
                重置筛选
              </Button>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={() => {
                  setPage(1);
                  fetchData(1, pageSize);
                }}
              >
                搜索
              </Button>
            </Space>
          </div>
            </Card>
          </div>

          {/* 表格容器 */}
          <div className="overflow-x-auto p-4">
            <Table
          rowKey="id"
          loading={loading}
          dataSource={data}
          scroll={{ x: 'max-content' }}
          size="middle"
          className="custom-table [&_.ant-table-thead>tr>th]:bg-gray-50 [&_.ant-table-thead>tr>th]:font-semibold [&_.ant-table-thead>tr>th]:text-gray-700"
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条记录`,
            pageSizeOptions: ["10", "20", "50", "100"],
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps || 20);
              fetchData(p, ps || 20);
            },
            className: "px-6 py-4"
          }}
          columns={[
            {
              title: "操作时间",
              dataIndex: "operateTime",
              width: 180,
              fixed: "left",
              render: (v: string) => (
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900">
                    {dayjs(v).format("MM-DD HH:mm")}
                  </span>
                  <span className="text-xs text-gray-500">
                    {dayjs(v).format("YYYY")}
                  </span>
                </div>
              ),
              sorter: true,
            },
            {
              title: "操作者",
              dataIndex: "operator",
              width: 200,
              render: (_: any, record: AuditLogItem) => (
                <div className="flex items-center gap-2">
                  {renderUserAvatar(
                    record.operator,
                    record.operatorName,
                    "small",
                    "bg-blue-500"
                  )}
                  <div className="flex flex-col">
                    <span className="font-medium text-gray-900">
                      {record.operatorName || "未知用户"}
                    </span>
                    <span className="text-xs text-gray-500">
                      {record.operator}
                    </span>
                  </div>
                </div>
              ),
            },
            {
              title: "操作类型",
              dataIndex: "action",
              width: 120,
              render: (action: string | null) => (
                <div className="flex items-center gap-2">
                  {getActionIcon(action)}
                  <Tag color={getActionColor(action)} className="border-0">
                    {getActionText(action)}
                  </Tag>
                </div>
              ),
              filters: [
                { text: "创建", value: "CREATE" },
                { text: "更新", value: "UPDATE" },
                { text: "删除", value: "DELETE" },
                { text: "分配", value: "ASSIGN" },
                { text: "授予成就", value: "grant_achievement" },
                { text: "重新激活成就", value: "grant_achievement_reactivate" },
                { text: "撤销成就", value: "revoke_achievement" },
                { text: "自动收回过期成就", value: "auto_revoke_expired" },
                { text: "更新成就", value: "update_achievement" },
                { text: "删除成就", value: "delete_achievement" },
              ],
            },
            {
              title: "资源信息",
              dataIndex: "resourceType",
              width: 200,
              render: (_: any, record: AuditLogItem) => {
                if (!record.resourceType)
                  return <span className="text-gray-400">-</span>;
                
                // 如果是成就相关操作，显示成就信息
                if (record.achievementId && record.achievementName) {
                  return (
                    <div className="flex items-center gap-1">
                      <div className="flex items-center gap-2">
                        <CrownOutlined className="text-yellow-500" />
                        <span className="font-medium">成就</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        ID: {record.achievementId}
                      </span>
                      <span 
                         className="text-xs cursor-pointer hover:underline font-medium"
                         style={{ 
                           color: record.achievementDetails?.rarity
                             ? getRarityColor(record.achievementDetails.rarity)
                             : (achievementRarities[record.achievementId!] 
                               ? getRarityColor(achievementRarities[record.achievementId!]) 
                               : getRarityColor('common'))
                         }}
                         onClick={() => handleAchievementClick(record.achievementId!, record.achievementDetails)}
                       >
                         {record.achievementName}
                       </span>
                    </div>
                  );
                }
                
                return (
                  <div className="flex items-center gap-1">
                    <div className="flex items-center gap-2">
                      <DatabaseOutlined className="text-blue-500" />
                      <span className="font-medium">
                        {getResourceTypeText(record.resourceType)}
                      </span>
                    </div>
                    {record.resourceId && (
                      <span className="text-xs text-gray-500">
                        ID: {record.resourceId}
                      </span>
                    )}
                    {record.resourceName && (
                      <span className="text-xs text-blue-600">
                        {record.resourceName}
                      </span>
                    )}
                  </div>
                );
              },
            },
            {
              title: "目标用户",
              dataIndex: "targetUserId",
              width: 120,
              render: (_: any, record: AuditLogItem) => {
                if (!record.targetUserId)
                  return <span className="text-gray-400">-</span>;
                return (
                  <div 
                    className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded"
                    onClick={() => onOpenProfile?.(record.targetUserId!)}
                  >
                    {renderUserAvatar(
                      record.targetUserId,
                      record.targetUserName,
                      "small",
                      "bg-green-500"
                    )}
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-blue-600 hover:text-blue-800 underline cursor-pointer">
                        {record.targetUserName || "未知用户"}
                      </span>
                      <span className="text-xs text-gray-500">
                        {record.targetUserId}
                      </span>
                    </div>
                  </div>
                );
              },
            },
            {
              title: "操作详情",
              dataIndex: "detail",
              width: 300,
              ellipsis: {
                showTitle: false,
              },
              render: (detail: string) => (
                <Tooltip title={detail} placement="topLeft">
                  <div className="text-gray-700 max-w-[300px] overflow-hidden whitespace-nowrap text-ellipsis">{detail}</div>
                </Tooltip>
              ),
            },
          ]}
            />
          </div>
        </div>
      </div>

      <AchievementDetailModal
        achievement={selectedAchievement}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedAchievement(null);
        }}
        userId={undefined}
      />
    </div>
  );
}
