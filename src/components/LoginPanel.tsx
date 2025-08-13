import FeishuLogin from '@/components/FeishuLogin';

export default function LoginPanel() {

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full fade-in">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-brand-primary to-brand-secondary rounded-2xl mb-4">
            <svg className="w-8 h-8 text-text-inverse" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-2">成就运营后台</h1>
          <p className="text-text-muted">现代化的成就管理系统</p>
        </div>
        
        {/* Login Card */}
        <div className="glass-card p-8 mb-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-semibold text-text-primary mb-3">欢迎回来</h2>
            <p className="text-text-muted">
              使用飞书账号登录，访问成就运营后台
            </p>
          </div>
          
          <div className="flex justify-center">
            <FeishuLogin embedded  />
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-xs text-text-muted">
              登录即表示您同意我们的服务条款和隐私政策
            </p>
          </div>
        </div>
        
        {/* Features */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-surface-card p-4 rounded-xl">
            <div className="text-2xl mb-2">🏆</div>
            <p className="text-xs text-text-secondary">成就管理</p>
          </div>
          <div className="bg-surface-card p-4 rounded-xl">
            <div className="text-2xl mb-2">👥</div>
            <p className="text-xs text-text-secondary">团队协作</p>
          </div>
          <div className="bg-surface-card p-4 rounded-xl">
            <div className="text-2xl mb-2">📊</div>
            <p className="text-xs text-text-secondary">数据分析</p>
          </div>
        </div>
      </div>
    </div>
  );
}


