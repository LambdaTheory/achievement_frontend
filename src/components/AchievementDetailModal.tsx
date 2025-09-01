import { useState } from 'react';
import type { Achievement } from '../services/achievements';
import { achievementService } from '../services/achievements';

interface AchievementDetailModalProps {
  achievement: Achievement | null;
  isOpen: boolean;
  onClose: () => void;
  owned?: boolean;
  likeCount?: number;
  userId?: string;
}

interface LikerInfo {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  likeDate: string;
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
  likeCount = 0,
  userId
}: AchievementDetailModalProps) {
  const [showLikers, setShowLikers] = useState(false);
  const [likers, setLikers] = useState<LikerInfo[]>([]);
  const [loadingLikers, setLoadingLikers] = useState(false);

  if (!isOpen || !achievement) return null;

  const handleLikeCountClick = async () => {
    if (!owned || !userId || likeCount === 0) return;
    
    setLoadingLikers(true);
    try {
      const likersData = await achievementService.getAchievementLikers(userId, achievement.id);
      setLikers(Array.isArray(likersData) ? likersData : []);
      setShowLikers(true);
    } catch (error) {
      console.error('获取点赞用户列表失败:', error);
      setLikers([]);
    } finally {
      setLoadingLikers(false);
    }
  };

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
              <div 
                className={`bg-pink-50 rounded-xl p-4 text-center border border-pink-100 transition-all duration-200 ${
                  likeCount > 0 && userId ? 'cursor-pointer hover:bg-pink-100 hover:border-pink-200 hover:shadow-md transform hover:scale-105' : ''
                }`}
                onClick={handleLikeCountClick}
                title={likeCount > 0 && userId ? '点击查看点赞用户' : ''}
              >
                <div className="text-2xl font-bold text-pink-600 mb-1">
                  {loadingLikers ? '...' : likeCount}
                </div>
                <div className="text-sm text-pink-700 font-medium">
                  获赞数 {likeCount > 0 && userId && <span className="text-xs">(点击查看)</span>}
                </div>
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

      {/* Likers Modal */}
      {showLikers && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setShowLikers(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[70vh] overflow-hidden z-[10001]">
            {/* Header */}
            <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white p-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">点赞用户列表</h3>
              <button
                onClick={() => setShowLikers(false)}
                className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors duration-200"
              >
                <span className="text-lg">×</span>
              </button>
            </div>
            
            {/* Likers List */}
            <div className="p-4 overflow-y-auto max-h-[50vh]">
              {likers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  暂无点赞记录
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {Array.isArray(likers) && likers.map((liker, index) => (
                    <div key={`${liker.userId}-${index}`} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                        {liker.avatarUrl ? (
                          <img src={liker.avatarUrl} alt={liker.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-white text-sm font-bold">
                            {liker.name.slice(0, 1)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm leading-relaxed text-left">
                          <span className="font-bold text-blue-600">{liker.name}</span>
                          <span className="font-semibold text-gray-500 text-xs mx-1">在{new Date(liker.likeDate).toLocaleDateString('zh-CN', {
                            month: 'numeric',
                            day: 'numeric'
                          })}</span>
                          <span className="font-semibold text-pink-500 text-xs">给TA点赞了一次</span>
                          <span className="text-pink-400 font-normal">~</span>
                        </div>
                      </div>
                      <div className="text-pink-500 text-lg">
                        ♥
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}