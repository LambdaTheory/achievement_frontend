import React from 'react';
import type { Achievement } from '../services/achievements';

interface AchievementDetailModalProps {
  achievement: Achievement | null;
  isOpen: boolean;
  onClose: () => void;
  owned?: boolean;
  likeCount?: number;
}

const getRarityColor = (rarity: string) => {
  switch (rarity?.toLowerCase()) {
    case 'legendary':
    case '传奇':
      return {
        gradient: 'from-yellow-400 via-amber-500 to-orange-600',
        bg: 'from-yellow-50 to-amber-50',
        border: 'border-yellow-300',
        text: 'text-yellow-700'
      };
    case 'epic':
    case '史诗':
      return {
        gradient: 'from-purple-400 via-violet-500 to-indigo-600',
        bg: 'from-purple-50 to-violet-50',
        border: 'border-purple-300',
        text: 'text-purple-700'
      };
    case 'rare':
    case '稀有':
      return {
        gradient: 'from-blue-400 via-cyan-500 to-teal-600',
        bg: 'from-blue-50 to-cyan-50',
        border: 'border-blue-300',
        text: 'text-blue-700'
      };
    default:
      return {
        gradient: 'from-gray-400 via-gray-500 to-gray-600',
        bg: 'from-gray-50 to-gray-100',
        border: 'border-gray-300',
        text: 'text-gray-700'
      };
  }
};

const getRarityLabel = (rarity: string) => {
  switch (rarity?.toLowerCase()) {
    case 'legendary':
      return '传奇';
    case 'epic':
      return '史诗';
    case 'rare':
      return '稀有';
    case 'common':
      return '普通';
    default:
      return rarity || '未知';
  }
};

export default function AchievementDetailModal({ 
  achievement, 
  isOpen, 
  onClose, 
  owned = false,
  likeCount = 0 
}: AchievementDetailModalProps) {
  if (!isOpen || !achievement) return null;

  const rarityColors = getRarityColor(achievement.rarity || '');
  const rarityLabel = getRarityLabel(achievement.rarity || '');

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 z-[9998]"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden transform transition-all duration-300 scale-100 z-[9999] flex flex-col">
        {/* Header with Gradient Background */}
        <div className={`relative bg-gradient-to-br ${rarityColors.bg} p-8 text-center`}>
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 bg-white/80 hover:bg-white rounded-full flex items-center justify-center text-gray-600 hover:text-gray-800 transition-colors duration-200"
          >
            <span className="text-lg">×</span>
          </button>
          
          {/* Achievement Icon */}
          <div className={`relative w-24 h-24 mx-auto mb-6 rounded-3xl bg-gradient-to-br ${rarityColors.gradient} p-1 shadow-lg`}>
            <div className="w-full h-full bg-white rounded-3xl flex items-center justify-center">
              {achievement.iconUrl ? (
                <img 
                  src={achievement.iconUrl} 
                  alt={achievement.name}
                  className="w-16 h-16 object-contain"
                />
              ) : (
                <span className="text-4xl">🏆</span>
              )}
            </div>
            
            {/* Rarity Badge */}
            <div className={`absolute -bottom-2 left-1/2 transform -translate-x-1/2 px-3 py-1 bg-gradient-to-r ${rarityColors.gradient} text-white text-xs font-bold rounded-full shadow-lg`}>
              {rarityLabel}
            </div>
          </div>
          
          {/* Achievement Name */}
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {achievement.name}
          </h2>
          
          {/* Status Badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
            owned 
              ? 'bg-green-100 text-green-700 border border-green-200'
              : 'bg-gray-100 text-gray-600 border border-gray-200'
          }`}>
            <span>{owned ? '✅' : '🔒'}</span>
            <span>{owned ? '已获得' : '未获得'}</span>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-8 space-y-6 overflow-y-auto flex-1">
          {/* Description */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <span>📝</span>
              <span>成就描述</span>
            </h3>
            <p className="text-gray-600 leading-relaxed bg-gray-50 rounded-xl p-4 whitespace-pre-wrap break-words">
              {achievement.description || '暂无描述'}
            </p>
          </div>
          
          {/* Achievement Stats */}
          <div className="grid grid-cols-2 gap-4">
            {/* Rarity Display */}
            <div className={`bg-gradient-to-br ${rarityColors.bg} rounded-xl p-4 text-center border ${rarityColors.border}`}>
              <div className={`text-2xl font-bold ${rarityColors.text} mb-1`}>
                {rarityLabel}
              </div>
              <div className={`text-sm ${rarityColors.text} font-medium`}>稀有度</div>
            </div>
            
            {/* Like Count (if owned) */}
            {owned && (
              <div className="bg-pink-50 rounded-xl p-4 text-center border border-pink-100">
                <div className="text-2xl font-bold text-pink-600 mb-1">
                  {likeCount}
                </div>
                <div className="text-sm text-pink-700 font-medium">获赞数</div>
              </div>
            )}
            
            {/* Category Info */}
            {achievement.category && (
              <div className="bg-indigo-50 rounded-xl p-4 text-center border border-indigo-100">
                <div className="text-lg font-bold text-indigo-600 mb-1">
                  {achievement.category}
                </div>
                <div className="text-sm text-indigo-700 font-medium">分类</div>
              </div>
            )}
          </div>
          
          {/* Additional Info */}
          {achievement.condition && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <span>🎯</span>
                <span>获得条件</span>
              </h3>
              <p className="text-gray-600 leading-relaxed bg-amber-50 rounded-xl p-4 border border-amber-100 whitespace-pre-wrap break-words">
                {achievement.condition}
              </p>
            </div>
          )}
        </div>
        

      </div>
    </div>
  );
}