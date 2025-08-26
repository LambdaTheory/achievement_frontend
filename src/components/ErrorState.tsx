interface ErrorStateProps {
  error: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export default function ErrorState({ error, onRetry, onDismiss }: ErrorStateProps) {
  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-red-50/50 via-orange-50/30 to-yellow-50/50 rounded-3xl blur-3xl opacity-60"></div>
      <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl p-12 border border-white/60 shadow-lg">
        <div className="flex flex-col items-center justify-center space-y-6">
          {/* Error Icon */}
          <div className="relative">
            <div className="w-20 h-20 bg-gradient-to-br from-red-100 to-red-200 rounded-full flex items-center justify-center">
              <div className="w-16 h-16 bg-gradient-to-br from-red-400 to-red-500 rounded-full flex items-center justify-center shadow-lg">
                <span className="text-3xl text-white">⚠️</span>
              </div>
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full animate-pulse"></div>
          </div>

          {/* Error Message */}
          <div className="text-center max-w-md">
            <h4 className="text-xl font-bold text-gray-800 mb-3">
              哎呀，出了点问题
            </h4>
            <p className="text-gray-600 mb-2">成就数据加载失败</p>
            <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-3 font-mono">
              {error}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4">
            {onRetry && (
              <button
                onClick={onRetry}
                className="group relative px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-700 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
                <div className="relative flex items-center gap-2">
                  <span className="text-lg">🔄</span>
                  <span>重新加载</span>
                </div>
              </button>
            )}

            {onDismiss && (
              <button
                onClick={onDismiss}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors duration-200"
              >
                忽略错误
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}