import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { achievementService, type Achievement, type RarityOption, type UpdateAchievementRequest } from '../services/achievements';
import { ApiError, errorHandler } from '../utils/api';

interface AchievementEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  achievement: Achievement;
  onUpdated: (updated: Achievement) => void;
}

const CATEGORY_OPTIONS = [
  { value: 'general', label: '通用' },
  { value: 'culture', label: '文化' },
  { value: 'contribution', label: '贡献' },
];

export default function AchievementEditModal({ isOpen, onClose, achievement, onUpdated }: AchievementEditModalProps) {
  const [form, setForm] = useState<UpdateAchievementRequest>({});
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      // 初始化表单为当前成就值
      setForm({
        name: achievement.name,
        iconUrl: achievement.iconUrl ?? '',
        description: achievement.description ?? '',
        rarity: achievement.rarity ?? '',
        validityDays: achievement.validityDays ?? 0,
        category: achievement.category ?? 'general',
        condition: achievement.condition ?? '',
        grantType: achievement.grantType,
      });
      setError(null);
      loadRarities();
    }
  }, [isOpen, achievement]);

  const rarityExpMap = useMemo(() => {
    const map: Record<string, number> = {};
    rarities.forEach(r => { map[r.code] = r.exp; });
    return map;
  }, [rarities]);

  const loadRarities = async () => {
    try {
      const list = await achievementService.listRarities();
      setRarities(list);
    } catch (err) {
      console.error('Load rarities error:', err);
    }
  };

  if (!isOpen) return null;

  const onChange = (field: keyof UpdateAchievementRequest, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value as any }));
  };

  const onChangeNumber = (field: keyof UpdateAchievementRequest, value: string) => {
    const parsed = value.trim() === '' ? undefined : Number(value);
    setForm(prev => ({ ...prev, [field]: isNaN(parsed as number) ? undefined : (parsed as number) }));
  };

  const validate = (): string | null => {
    if (form.name !== undefined) {
      if (!String(form.name).trim()) return '请输入成就名称';
      if (String(form.name).length > 100) return '成就名称长度不能超过100个字符';
    }
    if (form.description !== undefined) {
      if (!String(form.description).trim()) return '请输入成就描述';
      if (String(form.description).length > 20) return '成就描述长度不能超过20个字符';
    }
    if (form.condition !== undefined) {
      if (!String(form.condition).trim()) return '请输入发放条件';
      if (String(form.condition).length > 50) return '发放条件长度不能超过50个字符';
    }
    if (form.validityDays !== undefined) {
      if (typeof form.validityDays !== 'number' || form.validityDays < 0) return '有效期必须为非负整数，0表示永久';
    }
    if (form.rarity !== undefined) {
      if (!rarities.find(r => r.code === form.rarity)) return '请选择有效的稀有度';
    }
    if (form.grantType !== undefined && String(form.grantType).trim() !== 'manual') {
      return '仅支持手动发放';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = validate();
    if (msg) { setError(msg); return; }

    try {
      setSubmitting(true);
      setError(null);

      const payload: UpdateAchievementRequest = {
        name: String(form.name ?? '').trim() || undefined,
        iconUrl: form.iconUrl ? String(form.iconUrl).trim() : undefined,
        description: form.description !== undefined ? String(form.description).trim() : undefined,
        rarity: form.rarity ? String(form.rarity) : undefined,
        validityDays: form.validityDays,
        category: form.category ? String(form.category) : undefined,
        condition: form.condition !== undefined ? String(form.condition).trim() : undefined,
        grantType: form.grantType ? String(form.grantType) : undefined,
      } as UpdateAchievementRequest;

      const updated = await achievementService.update(achievement.id, payload);
      onUpdated(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setError(errorHandler.getUserFriendlyMessage(err));
      else setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-surface-overlay/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass-card w-full max-w-2xl mx-4 overflow-hidden">
        <div className="p-6 border-b border-border-muted flex items-center justify-between">
          <h2 className="text-xl font-semibold text-text-primary">编辑成就</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-2xl">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="glass-card p-3 border border-brand-error/30">
              <div className="flex items-center gap-2">
                <div className="text-lg">❌</div>
                <div className="text-brand-error text-sm">{error}</div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1">名称</label>
            <input
              type="text"
              className="input-base"
              value={String(form.name ?? '')}
              onChange={(e) => onChange('name', e.target.value)}
              placeholder="请输入成就名称"
              maxLength={100}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">稀有度</label>
              <select
                className="input-base"
                value={String(form.rarity ?? '')}
                onChange={(e) => onChange('rarity', e.target.value)}
              >
                <option value="">不修改</option>
                {rarities.map(opt => (
                  <option key={opt.code} value={opt.code}>{`${opt.name}（${opt.exp}）`}</option>
                ))}
              </select>
              {form.rarity && <p className="text-xs text-text-muted mt-1">当前经验值：{rarityExpMap[String(form.rarity)] ?? '-'}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">有效期（天）</label>
              <input
                type="number"
                className="input-base"
                value={form.validityDays ?? ''}
                onChange={(e) => onChangeNumber('validityDays', e.target.value)}
                min={0}
                placeholder="留空不修改，0 表示永久"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">分类</label>
              <select
                className="input-base"
                value={String(form.category ?? '')}
                onChange={(e) => onChange('category', e.target.value)}
              >
                <option value="">不修改</option>
                {CATEGORY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">发放形式</label>
              <input
                type="text"
                className="input-base"
                value="手动"
                readOnly
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1">发放条件</label>
            <input
              type="text"
              className="input-base"
              value={String(form.condition ?? '')}
              onChange={(e) => onChange('condition', e.target.value)}
              placeholder="例如：连续完成3次挑战"
              maxLength={50}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1">描述</label>
            <input
              className="input-base"
              value={String(form.description ?? '')}
              onChange={(e) => onChange('description', e.target.value)}
              placeholder="请输入成就描述（不超过20字）"
              maxLength={20}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1">图标 URL</label>
            <input
              type="url"
              className="input-base"
              value={String(form.iconUrl ?? '')}
              onChange={(e) => onChange('iconUrl', e.target.value)}
              placeholder="https://example.com/icon.png"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
} 