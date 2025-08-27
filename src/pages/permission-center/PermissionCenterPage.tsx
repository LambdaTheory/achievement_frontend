import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Select, Table, Tag, Popconfirm } from 'antd';
import { showError, showSuccess } from '@/utils/notification';
import { userService, type User } from '@/services/users';

export default function PermissionCenterPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [onlyNonAdmins, setOnlyNonAdmins] = useState<'all' | 'nonAdmin' | 'admin'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const list = await userService.getAllUsers();
      setUsers(list);
    } catch (e) {
      showError('加载用户失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const filtered = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return users
      .filter(u => {
        if (onlyNonAdmins === 'nonAdmin') return !(u.roles.includes('admin') || u.roles.includes('super_admin'));
        if (onlyNonAdmins === 'admin') return (u.roles.includes('admin') || u.roles.includes('super_admin'));
        return true;
      })
      .filter(u => (k ? (u.name?.toLowerCase().includes(k) || u.id.toLowerCase().includes(k)) : true));
  }, [users, keyword, onlyNonAdmins]);

  const grantAdmin = async (userId: string) => {
    try {
      await userService.assignRole({ userId, roleType: 'admin' });
      showSuccess('已授予管理员');
      setRefreshing(true);
      await fetchUsers();
    } catch (e: any) {
      showError(e?.message || '授予管理员失败');
    } finally {
      setRefreshing(false);
    }
  };

  const revokeAdmin = async (userId: string) => {
    try {
      const { api } = await import('@/utils/api');
      await api.delete(`/permissions/user/${encodeURIComponent(userId)}/roles/${encodeURIComponent('admin')}`);
      showSuccess('已收回管理员');
      setRefreshing(true);
      await fetchUsers();
    } catch (e: any) {
      showError(e?.message || '收回管理员失败');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder="搜索姓名或ID"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ width: 260 }}
        />
        <Select
          value={onlyNonAdmins}
          onChange={(v) => setOnlyNonAdmins(v)}
          style={{ width: 180 }}
          options={[
            { label: '全部用户', value: 'all' },
            { label: '仅普通用户', value: 'nonAdmin' },
            { label: '仅管理员/超管', value: 'admin' },
          ]}
        />
        <Button onClick={fetchUsers} loading={loading || refreshing}>刷新</Button>
      </div>

      <Table
        rowKey={(u) => u.id}
        dataSource={filtered}
        loading={loading}
        pagination={{ pageSize: 10 }}
        columns={[
          { title: '用户ID', dataIndex: 'id', key: 'id', width: 200 },
          {
            title: '姓名',
            key: 'name',
            width: 220,
            render: (_, u: User) => (
              <div className="flex items-center gap-2">
                {u.avatar ? (
                  <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-white text-xs">
                    {(u.name || '?').charAt(0).toUpperCase()}
                  </div>
                )}
                <span>{u.name}</span>
              </div>
            )
          },
          {
            title: '角色',
            key: 'roles',
            render: (_, u: User) => (
              <div className="flex gap-1 flex-wrap">
                {(u.roles?.length ? u.roles : ['user']).map(r => (
                  <Tag key={r} color={r === 'super_admin' ? 'red' : (r === 'admin' ? 'blue' : 'default')}>
                    {r === 'super_admin' ? '超级管理员' : r === 'admin' ? '管理员' : '用户'}
                  </Tag>
                ))}
              </div>
            )
          },
          {
            title: '操作',
            key: 'actions',
            width: 260,
            render: (_, u: User) => {
              const isAdmin = u.roles.includes('admin') || u.roles.includes('super_admin');
              const isSuperAdmin = u.roles.includes('super_admin');
              return (
                <div className="flex gap-2">
                  {!isAdmin && (
                    <Button type="primary" onClick={() => grantAdmin(u.id)}>授予管理员</Button>
                  )}
                  {isAdmin && !isSuperAdmin && (
                    <Popconfirm title="确认收回该用户的管理员权限？" onConfirm={() => revokeAdmin(u.id)}>
                      <Button danger>收回管理员</Button>
                    </Popconfirm>
                  )}
                </div>
              );
            }
          },
        ]}
      />
    </div>
  );
}

