import FeishuLogin from "@/components/FeishuLogin";

export default function LoginPanel() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* 简约几何背景 */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-blue-100/30 to-indigo-100/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-gradient-to-br from-violet-100/20 to-purple-100/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-br from-emerald-100/25 to-teal-100/25 rounded-full blur-2xl"></div>
      </div>

      {/* 主要内容 */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* 登录卡片 */}
          <div className="relative">
            {/* 卡片阴影 */}
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-200/20 via-purple-200/20 to-emerald-200/20 rounded-3xl blur-xl"></div>

            {/* 主卡片 */}
            <div className="relative bg-white/90 backdrop-blur-2xl border border-white/60 rounded-3xl p-12 shadow-2xl">
              {/* 顶部装饰线 */}
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-20 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent rounded-full"></div>
              </div>

              <div className="text-center space-y-10">
                {/* 简约图标 */}
                <div className="flex justify-center">
                  <div className="relative">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl transform hover:scale-105 transition-all duration-300">
                      <svg
                        className="w-10 h-10 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </div>
                    <div className="absolute -inset-2 bg-gradient-to-br from-blue-400/30 to-indigo-500/30 rounded-2xl blur-lg animate-pulse"></div>
                  </div>
                </div>

                {/* 标题文本 */}
                <div className="space-y-4">
                  <h1 className="text-3xl font-bold text-slate-800">
                    安全登录
                  </h1>
                  <p className="text-slate-600 text-lg leading-relaxed">
                    使用企业飞书账号验证身份
                  </p>
                </div>

                {/* 登录组件 */}
                <div className="pt-4">
                  <FeishuLogin embedded />
                </div>
              </div>
            </div>
          </div>

          {/* 底部信息 */}
          <div className="text-center mt-8">
            <p className="text-sm text-slate-500">企业级工作台 · 安全可靠</p>
          </div>
        </div>
      </div>
    </div>
  );
}
