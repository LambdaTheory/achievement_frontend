import { useEffect, useState } from 'react';
import { userService } from '@/services/users';
import { Avatar } from 'antd';

type DirectoryUser = { id: string; name: string; nickname?: string; avatar?: string };

export interface ContactsProps {
  onOpenProfile?: (userId: string) => void;
}

export default function Contacts({ onOpenProfile }: ContactsProps) {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const list = await userService.getDirectory();
        setUsers(list);
      } catch (e) {
        setError('加载通讯录失败');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.nickname && user.nickname.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner w-8 h-8"></div>
        <span className="ml-3 text-text-muted">加载通讯录...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-6 border border-brand-error/30">
        <div className="flex items-center gap-3">
          <div className="text-2xl">❌</div>
          <div>
            <h3 className="text-text-primary font-medium">加载失败</h3>
            <p className="text-text-muted text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">团队通讯录</h1>
          <p className="text-text-muted">浏览和组织成员信息</p>
        </div>
        
        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="搜索成员..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-base w-64"
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-text-muted">
            🔍
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4">
          <div className="text-2xl font-bold gradient-text">{users.length}</div>
          <div className="text-text-muted text-sm">总成员数</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-2xl font-bold gradient-text">{filteredUsers.length}</div>
          <div className="text-text-muted text-sm">搜索结果</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-2xl font-bold gradient-text">
            {users.filter(u => u.nickname).length}
          </div>
          <div className="text-text-muted text-sm">有昵称成员</div>
        </div>
      </div>

      {/* User List */}
      <div className="glass-card p-6">
        <h2 className="text-xl font-semibold text-text-primary mb-4">团队成员</h2>
        
        {filteredUsers.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">
              {searchTerm ? '未找到匹配的成员' : '暂无成员'}
            </h3>
            <p className="text-text-muted">
              {searchTerm ? '请尝试其他搜索词' : '团队中还没有成员'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                onClick={() => onOpenProfile?.(user.id)}
                className="card-base p-4 cursor-pointer hover-lift group"
              >
                <div className="flex items-center gap-3">
                  <div className="avatar-base w-12 h-12 flex-shrink-0">
                    {user.avatar ? (
                      <img 
                        src={user.avatar} 
                        alt={user.name} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-text-inverse font-bold">
                        {user.name.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-text-primary truncate group-hover:text-brand-primary transition-colors">
                      {user.name}
                    </h3>
                    {user.nickname && (
                      <p className="text-text-muted text-sm truncate">
                        @{user.nickname}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-text-muted">查看资料</span>
                  <span className="text-brand-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


