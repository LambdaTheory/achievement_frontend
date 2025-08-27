interface EmptyStateProps {
  isViewingOthers?: boolean;
}

export default function EmptyState({ isViewingOthers = false }: EmptyStateProps) {
  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-amber-50/50 via-orange-50/30 to-red-50/50 rounded-3xl blur-3xl opacity-60"></div>
      <div className="relative bg-white/80 backdrop-blur-sm rounded-3xl p-16 text-center border border-orange-200/60 shadow-lg">
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl flex items-center justify-center shadow-xl">
          <span className="text-4xl">🏆</span>
        </div>
        <h4 className="text-2xl font-bold text-gray-800 mb-3">
          暂无成就展示
        </h4>
        <p className="text-gray-600 text-lg mb-4">
          {isViewingOthers ? "TA 还没有展示任何成就" : "你的成就之旅即将开始"}
        </p>
        <p className="text-gray-500 text-sm leading-relaxed max-w-md mx-auto">
          {isViewingOthers 
            ? "TA 可能还在努力获取成就，或者选择了不展示成就。" 
            : "继续努力工作，完成更多项目，解锁精彩的成就徽章！每一个成就都代表着你的成长足迹。"
          }
        </p>
        <div className="mt-8 flex items-center justify-center gap-2">
          <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce"></div>
          <div
            className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.1s" }}
          ></div>
          <div
            className="w-2 h-2 bg-red-400 rounded-full animate-bounce"
            style={{ animationDelay: "0.2s" }}
          ></div>
        </div>
      </div>
    </div>
  );
}