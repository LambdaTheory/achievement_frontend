import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { userService, type User } from '../services/users';
import { ApiError, errorHandler } from '../utils/api';

interface AdminAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AdminAssignmentModal({ isOpen, onClose, onSuccess }: AdminAssignmentModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const allUsers = await userService.getAllUsers();
      
      // 过滤出非管理员用户
      const nonAdminUsers = allUsers.filter((user: User) => 
        !user.roles.includes('admin') && !user.roles.includes('super_admin')
      );
      setUsers(nonAdminUsers);
    } catch (error) {
      console.error('Fetch users error:', error);
      if (error instanceof ApiError) {
        setError(errorHandler.getUserFriendlyMessage(error));
      } else {
        setError((error as Error).message);
      }
    } finally {
      setLoading(false);
    }
  };

  const assignAdminRole = async (userId: string) => {
    try {
      setAssigning(userId);
      setError(null);

      await userService.assignRole({
        userId: userId,
        role: 'admin'
      });

      // 从列表中移除已分配的用户
      setUsers(users.filter(user => user.id !== userId));
      onSuccess();
    } catch (error) {
      console.error('Assign admin role error:', error);
      if (error instanceof ApiError) {
        setError(errorHandler.getUserFriendlyMessage(error));
      } else {
        setError((error as Error).message);
      }
    } finally {
      setAssigning(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-surface-overlay/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass-card max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden">
        <div className="p-6 border-b border-border-muted">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-text-primary">分配管理员权限</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="ml-3 text-gray-600">正在加载用户列表...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>没有找到可分配管理员权限的用户</p>
              <p className="text-sm mt-2">所有用户都已经是管理员或超级管理员</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              <p className="text-sm text-gray-600 mb-4">
                选择要分配管理员权限的用户（共 {users.length} 个用户）：
              </p>
              
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-3">
                    {user.avatar && (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-10 h-10 rounded-full"
                      />
                    )}
                    <div>
                      <h3 className="font-medium text-gray-800">{user.name}</h3>
                      <p className="text-sm text-gray-500">
                        ID: {user.id}
                      </p>
                      {user.email && (
                        <p className="text-sm text-gray-500">{user.email}</p>
                      )}
                    </div>
                  </div>
                  
                  <Button
                    onClick={() => assignAdminRole(user.id)}
                    disabled={assigning === user.id}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 text-sm"
                  >
                    {assigning === user.id ? (
                      <div className="flex items-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        分配中...
                      </div>
                    ) : (
                      '分配管理员'
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-end space-x-3">
            <Button
              onClick={onClose}
              className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2"
            >
              关闭
            </Button>
            <Button
              onClick={fetchUsers}
              disabled={loading}
              className="bg-green-500 hover:bg-green-600 text-white px-6 py-2"
            >
              刷新列表
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}