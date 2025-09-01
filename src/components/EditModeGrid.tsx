import { useState } from "react";
import type { Achievement } from "../services/achievements";

type ShowcaseItem = {
  achievement: Achievement;
  owned: boolean;
};

interface EditModeGridProps {
  showcaseOwnedOnly: ShowcaseItem[];
  orderedIds: number[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  onCancel: () => void;
  onSave: () => void;
}

export default function EditModeGrid({
  showcaseOwnedOnly,
  orderedIds,
  onReorder,
  onCancel,
  onSave,
}: EditModeGridProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", e.currentTarget.outerHTML);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
      onReorder(draggedIndex, dropIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  return (
    <>
      {/* Enhanced Achievement Grid for Drag & Drop Sorting */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
        {orderedIds.map((achievementId, index) => {
          const achievement = showcaseOwnedOnly.find(item => item.achievement.id === achievementId)?.achievement;
          if (!achievement) return null;
          
          const displayOrder = index + 1;
          const isDragging = draggedIndex === index;
          const isDragOver = dragOverIndex === index;

          return (
            <div
              key={achievement.id}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={`group relative flex flex-col items-center p-5 rounded-3xl transition-all duration-300 cursor-move select-none ${
                isDragging 
                  ? "opacity-50 scale-95 bg-gradient-to-br from-gray-100 to-gray-200 border-2 border-gray-300" 
                  : isDragOver
                  ? "bg-gradient-to-br from-green-50 to-emerald-100 border-2 border-green-400 shadow-2xl scale-105"
                  : "bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-blue-300 shadow-xl hover:shadow-2xl hover:scale-105"
              }`}
            >
              {/* Drag Handle Indicator */}
              <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-gray-400 rounded-full opacity-60 group-hover:opacity-100 transition-opacity"></div>
              
              {/* Order Badge */}
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg z-10">
                <span className="text-white text-sm font-bold">
                  {displayOrder}
                </span>
              </div>

              {/* Achievement Icon */}
              <div className="relative w-24 h-24 rounded-2xl overflow-hidden shadow-lg ring-4 ring-blue-200">
                {achievement.iconUrl ? (
                  <img
                    src={achievement.iconUrl}
                    alt={achievement.name}
                    className="w-full h-full object-cover transition-all duration-300 group-hover:scale-110 pointer-events-none"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-medium bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600">
                    🏆
                  </div>
                )}
              </div>

              {/* Achievement Info */}
              <div className="mt-4 text-center pointer-events-none">
                <div
                  className="text-sm font-semibold truncate max-w-[7rem] text-blue-700"
                  title={achievement.name}
                >
                  {achievement.name}
                </div>
                <div className="mt-1 text-xs text-blue-600 font-medium">
                  第 {displayOrder} 位
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Enhanced Action Buttons */}
      <div className="flex items-center justify-between pt-6 border-t border-gray-200">
        <div className="text-sm text-gray-500">
          共 {orderedIds.length} 个成就，拖动成就卡片调整展示顺序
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
            className="px-8 py-3 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-indigo-700 focus:ring-blue-200"
          >
            保存顺序
          </button>
        </div>
      </div>
    </>
  );
}
