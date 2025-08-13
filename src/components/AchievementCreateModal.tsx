import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { achievementService, type CreateAchievementRequest, type RarityOption } from '../services/achievements';
import { ApiError, errorHandler } from '../utils/api';

interface AchievementCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdName: string) => void;
}

const defaultForm: CreateAchievementRequest = {
  name: '',
  grantType: 'manual',
  iconUrl: '',
  description: '',
  rarity: 'white',
  validityDays: 0,
  category: 'general',
  condition: '',
};

const CATEGORY_OPTIONS = [
  { value: 'general', label: '通用' },
  { value: 'culture', label: '文化' },
  { value: 'contribution', label: '贡献' },
];

export default function AchievementCreateModal({ isOpen, onClose, onSuccess }: AchievementCreateModalProps) {
  const [form, setForm] = useState<CreateAchievementRequest>(defaultForm);
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(defaultForm);
      setIconFile(null);
      setError(null);
      loadRarities();
    }
  }, [isOpen]);

  const loadRarities = async () => {
    try {
      const list = await achievementService.listRarities();
      setRarities(list);
      if (list.length > 0) {
        setForm(prev => ({ ...prev, rarity: list[0].code }));
      }
    } catch (err) {
      console.error('Load rarities error:', err);
    }
  };

  if (!isOpen) return null;

  const onChange = (field: keyof CreateAchievementRequest, value: string | number) => {
    setForm(prev => ({
      ...prev,
      [field]: value as any,
    }));
  };

  const onChangeNumber = (field: keyof CreateAchievementRequest, value: string) => {
    const parsed = value.trim() === '' ? undefined : Number(value);
    setForm(prev => ({
      ...prev,
      [field]: isNaN(parsed as number) ? undefined : (parsed as number),
    }));
  };

  const validate = (): string | null => {
    if (!form.name || form.name.trim().length === 0) return '请输入成就名称';
    if (form.name.length > 100) return '成就名称长度不能超过100个字符';
    if (!form.description || String(form.description).trim().length === 0) return '请输入成就描述';
    if (String(form.description).length > 20) return '成就描述长度不能超过20个字符';
    if (!form.condition || String(form.condition).trim().length === 0) return '请输入发放条件';
    if (String(form.condition).length > 50) return '发放条件长度不能超过50个字符';
    if (form.validityDays === undefined || form.validityDays === null) return '请输入有效期（天）';
    if (typeof form.validityDays !== 'number' || form.validityDays < 0) return '有效期必须为非负整数，0表示永久';
    if (!form.rarity || !rarities.find(r => r.code === form.rarity)) return '请选择有效的稀有度';
    if (!form.category) return '请选择分类';
    if (!iconFile && !(form.iconUrl && String(form.iconUrl).trim().length > 0)) return '请上传或填写图标URL';
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setIconFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      // 暂无上传接口，先用占位：若选择文件，提示用户需填写URL
      let iconUrlToUse: string | undefined = undefined;
      if (form.iconUrl && String(form.iconUrl).trim()) {
        iconUrlToUse = String(form.iconUrl).trim();
      } else if (iconFile) {
        // TODO: 后续接入上传接口，当前先阻止并提示
        setError('当前版本暂未接入文件上传，请先提供图标URL');
        setSubmitting(false);
        return;
      }

      const payload: CreateAchievementRequest = {
        name: form.name.trim(),
        grantType: 'manual',
        iconUrl: iconUrlToUse,
        description: String(form.description ?? '').trim(),
        rarity: String(form.rarity),
        validityDays: form.validityDays,
        category: String(form.category),
        condition: String(form.condition ?? '').trim(),
      } as CreateAchievementRequest;

      const created = await achievementService.create(payload);
      onSuccess(created.name);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(errorHandler.getUserFriendlyMessage(err));
      } else {
        setError((err as Error).message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-surface-overlay/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass-card w-full max-w-2xl mx-4 overflow-hidden">
        <div className="p-6 border-b border-border-muted flex items-center justify-between">
          <h2 className="text-xl font-semibold text-text-primary">新建成就</h2>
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
            <label className="block text-sm font-medium text-text-primary mb-1">名称<span className="text-brand-error">*</span></label>
            <input
              type="text"
              className="input-base"
              value={form.name}
              onChange={(e) => onChange('name', e.target.value)}
              placeholder="请输入成就名称"
              maxLength={100}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">稀有度<span className="text-brand-error">*</span></label>
              <select
                className="input-base"
                value={String(form.rarity)}
                onChange={(e) => onChange('rarity', e.target.value)}
                required
              >
                {rarities.map(opt => (
                  <option key={opt.code} value={opt.code}>{`${opt.name}（${opt.exp}）`}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">有效期（天）<span className="text-brand-error">*</span></label>
              <input
                type="number"
                className="input-base"
                value={form.validityDays ?? ''}
                onChange={(e) => onChangeNumber('validityDays', e.target.value)}
                min={0}
                required
                placeholder="0 表示永久"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-1">分类<span className="text-brand-error">*</span></label>
              <select
                className="input-base"
                value={String(form.category)}
                onChange={(e) => onChange('category', e.target.value)}
                required
              >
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
            <label className="block text-sm font-medium text-text-primary mb-1">发放条件<span className="text-brand-error">*</span></label>
            <input
              type="text"
              className="input-base"
              value={String(form.condition || '')}
              onChange={(e) => onChange('condition', e.target.value)}
              placeholder="例如：连续完成3次挑战"
              maxLength={50}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1">描述<span className="text-brand-error">*</span></label>
            <input
              className="input-base"
              value={String(form.description || '')}
              onChange={(e) => onChange('description', e.target.value)}
              placeholder="请输入成就描述（不超过20字）"
              maxLength={20}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1">图标 <span className="text-brand-error">*</span></label>
            <div className="space-y-2">
              <input
                type="url"
                className="input-base"
                value={String(form.iconUrl || '')}
                onChange={(e) => onChange('iconUrl', e.target.value)}
                placeholder="https://example.com/icon.png（当前版本优先使用URL）"
              />
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="block w-full text-sm text-text-muted"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? '创建中...' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
} 