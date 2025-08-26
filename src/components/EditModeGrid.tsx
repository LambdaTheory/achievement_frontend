import type { Achievement } from "../services/achievements";

type ShowcaseItem = {
  achievement: Achievement;
  owned: boolean;
};

interface EditModeGridProps {
  showcaseOwnedOnly: ShowcaseItem[];
  selectedIds: number[];
  onToggleSelected: (id: number) => void;
  onCancel: () => void;
  onSave: () => void;
}

export default function EditModeGrid({
  showcaseOwnedOnly,
  selectedIds,
  onToggleSelected,
  onCancel,
  onSave,
}: EditModeGridProps) {
  return (
    <>
      {/* Enhanced Achievement Grid for Editing */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
        {showcaseOwnedOnly.map(({ achievement, owned }, index) => {
          const isSelected = selectedIds.includes(achievement.id);
          const selectionOrder = selectedIds.indexOf(achievement.id) + 1;

          return (
            <button
              key={achievement.id}
              onClick={() => onToggleSelected(achievement.id)}
              className={`group relative flex flex-col items-center p-5 rounded-3xl transition-all duration-500 transform hover:scale-105 focus:outline-none focus:ring-4 ${
                isSelected
                  ? "bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-blue-300 shadow-xl scale-105 focus:ring-blue-200"
                  : "bg-white/80 backdrop-blur-sm border-2 border-gray-200 hover:border-blue-300 hover:shadow-lg focus:ring-gray-200"
              }`}
            >
              {/* Selection Order Badge */}
              {isSelected && (
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg z-10">
                  <span className="text-white text-sm font-bold">
                    {selectionOrder}
                  </span>
                </div>
              )}

              {/* Achievement Icon */}
              <div
                className={`relative w-24 h-24 rounded-2xl overflow-hidden shadow-lg transition-all duration-300 ${
                  isSelected ? "ring-4 ring-blue-200" : ""
                }`}
              >
                {achievement.iconUrl ? (
                  <img
                    src={achievement.iconUrl}
                    alt={achievement.name}
                    className="w-full h-full object-cover transition-all duration-300 group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-medium bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600">
                    🏆
                  </div>
                )}

                {/* Selection Overlay */}
                {isSelected && (
                  <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-blue-600 text-lg">✓</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Achievement Info */}
              <div className="mt-4 text-center">
                <div
                  className={`text-sm font-semibold truncate max-w-[7rem] transition-colors ${
                    isSelected ? "text-blue-700" : "text-gray-700"
                  }`}
                  title={achievement.name}
                >
                  {achievement.name}
                </div>
                {isSelected && (
                  <div className="mt-1 text-xs text-blue-600 font-medium animate-pulse">
                    第 {selectionOrder} 个
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Enhanced Action Buttons */}
      <div className="flex items-center justify-between pt-6 border-t border-gray-200">
        <div className="text-sm text-gray-500">
          {selectedIds.length > 0
            ? `已选择 ${selectedIds.length} 个成就`
            : "请选择要展示的成就"}
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={onCancel}
            className="px-6 py-3 rounded-2xl font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200"
          >
            取消
          </button>
          <button
            onClick={onSave}
            disabled={selectedIds.length === 0}
            className={`px-8 py-3 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 ${
              selectedIds.length > 0
                ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-indigo-700 focus:ring-blue-200"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }`}
          >
            保存展示
          </button>
        </div>
      </div>
    </>
  );
}