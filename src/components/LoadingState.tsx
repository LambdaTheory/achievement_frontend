export default function LoadingState() {
  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 via-purple-50/30 to-pink-50/50 rounded-3xl blur-3xl opacity-60"></div>
      <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl p-12 border border-white/60 shadow-lg">
        <div className="flex flex-col items-center justify-center space-y-6">
          {/* Enhanced Loading Animation */}
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 rounded-full animate-spin">
              <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl animate-pulse">🏆</span>
            </div>
          </div>

          {/* Loading Text */}
          <div className="text-center">
            <h4 className="text-lg font-semibold text-gray-800 mb-2">
              加载成就展示中...
            </h4>
            <p className="text-gray-600 text-sm">
              正在为你准备精彩的成就内容
            </p>
          </div>

          {/* Loading Dots */}
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
            <div
              className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
              style={{ animationDelay: "0.1s" }}
            ></div>
            <div
              className="w-2 h-2 bg-pink-400 rounded-full animate-bounce"
              style={{ animationDelay: "0.2s" }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}