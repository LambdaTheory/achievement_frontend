interface HeaderSectionProps {
  propUserId?: string;
  currentUser: any;
  editing: boolean;
  showDisplayedOnly: boolean;
  onEditToggle: () => void;
  onCancelEdit: () => void;
  onShowDisplayedOnlyChange: (value: boolean) => void;
}

export default function HeaderSection({
  propUserId,
  currentUser,
  editing,
  showDisplayedOnly,
  onEditToggle,
  onCancelEdit,
  onShowDisplayedOnlyChange,
}: HeaderSectionProps) {
  return (
    <div className="relative border border-brand-primary/10 rounded-2xl">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 via-purple-50/30 to-pink-50/50 rounded-3xl blur-3xl opacity-60"></div>

      <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-white/60 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-6">
          {/* Enhanced Title Section */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-2xl">🏆</span>
            </div>
            <div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                {propUserId ? "成就展示" : "我的成就殿堂"}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {propUserId ? "查看同事的精彩成就" : "展示你的荣耀时刻"}
              </p>
            </div>
          </div>

          {/* Enhanced Control Buttons */}
          <div className="flex items-center gap-4">
            {!!currentUser && !propUserId && (
              <button
                className={`group relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 focus:outline-none transform hover:scale-105 ${
                  editing
                    ? "bg-gray-100 text-gray-700 border-2 border-gray-200 hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus:ring-4 focus:ring-red-100"
                    : "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg hover:shadow-xl hover:from-indigo-600 hover:to-purple-700 focus:ring-4 focus:ring-purple-200"
                }`}
                onClick={() => (editing ? onCancelEdit() : onEditToggle())}
                title={editing ? "取消编辑" : "编辑展示"}
                aria-pressed={editing}
              >
                <span>{editing ? "✕" : "✨"}</span>
                <span>{editing ? "取消编辑" : "编辑展示"}</span>
                {!editing && (
                  <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                )}
              </button>
            )}

            {!propUserId && (
              <div className="flex bg-white/90 backdrop-blur-sm rounded-2xl p-1.5 border border-gray-200/60 shadow-lg">
                <button
                  onClick={() => onShowDisplayedOnlyChange(false)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    !showDisplayedOnly
                      ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg transform scale-105"
                      : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>🎯</span>
                    <span>全部成就</span>
                  </span>
                </button>
                <button
                  onClick={() => onShowDisplayedOnlyChange(true)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    showDisplayedOnly
                      ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg transform scale-105"
                      : "text-gray-600 hover:text-gray-800 hover:bg-gray-50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span>⭐</span>
                    <span>精选展示</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}