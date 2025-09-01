import { useEffect, useMemo, useState } from 'react';
import { api, ApiError, errorHandler } from '@/utils/api';
import { showError, showSuccess, showWarning } from '@/utils/notification';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import 'highlight.js/styles/github.min.css';

type TemplateField = {
  key: string;
  label: string;
  required: boolean;
  type: 'text' | 'markdown';
  maxLength?: number;
};

import { useNavigate } from 'react-router-dom';

export default function SelfReportEditor({ onBack }: { onBack?: () => void }) {
  const navigate = useNavigate();
  // 模板仅用于占位渲染
  const [, setTemplate] = useState<TemplateField[]>([]);
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestId, setLatestId] = useState<number | null>(null);
  const [latestStatus, setLatestStatus] = useState<string | null>(null);
  const [pendingDialogOpen, setPendingDialogOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get<{ id?: number; fields: TemplateField[] }>(`/self-reports/templates/current`);
        setTemplate(res?.fields || []);
        // 将模板渲染为 placeholder
        const pl = renderTemplateAsPlaceholder(res?.fields || []);
        setContent('');
        const el = document.getElementById('self-report-textarea') as HTMLTextAreaElement | null;
        if (el) el.placeholder = pl || '在此输入你的自述，支持 Markdown（最多200字）';

        // 预填充：读取我最近一条自述（任意状态）
        try {
          // 优先读取待审核一条，决定是否展示“撤回”按钮
          const pending = await api.get<{ id: number; content: string; status: string } | null>('/self-reports/descriptions/my/pending');
          if (pending) {
            setLatestId(pending.id);
            setLatestStatus(pending.status);
            setPendingDialogOpen(true);
          }

          // 内容预填：优先最近已批准；若无则回退到最近一条任意状态
          let preloadContent = '';
          try {
            const latestApproved = await api.get<{ id: number; content: string; status: string } | null>('/self-reports/descriptions/my/latest/approved');
            if (latestApproved?.content) {
              preloadContent = latestApproved.content;
            }
          } catch {/* ignore */}
          if (!preloadContent) {
            try {
              const latest = await api.get<{ id: number; content: string; status: string } | null>('/self-reports/descriptions/my/latest');
              if (latest) {
                if (!pending) {
                  setLatestId(latest.id);
                  setLatestStatus(latest.status);
                }
                if (latest.content) preloadContent = latest.content;
              }
            } catch {/* ignore */}
          }
          setContent(preloadContent);
        } catch {
          // ignore
        }
      } catch (e) {
        const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const helperText = useMemo(() => '支持 Markdown，提交后进入审批；最多200字。', []);

  const submit = async () => {
    if (!content.trim()) {
      showWarning('请输入自述内容');
      return;
    }
    if (content.trim().length >= 200) {
      showWarning('自述内容不能超过200字');
      return;
    }
    if (latestStatus === 'pending') {
      showWarning('已存在待审核的自述，请撤回后再提交');
      return;
    }
    try {
      setSaving(true);
      await api.post(`/self-reports/descriptions`, { content, submit: true });
      showSuccess('提交成功，待管理员审批');
      if (onBack) onBack();
      else navigate(-1);
    } catch (e) {
      const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const withdraw = async () => {
    if (!latestId) {
      showWarning('没有可撤回的自述');
      return;
    }
    try {
      setSaving(true);
      await api.post(`/self-reports/descriptions/${latestId}/withdraw`, {});
      showSuccess('撤回成功');
      setLatestStatus('withdrawn');
      setPendingDialogOpen(false);
    } catch (e) {
      const msg = e instanceof ApiError ? errorHandler.getUserFriendlyMessage(e) : (e as Error).message;
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-6 border border-gray-200 text-gray-600">加载中...</div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-0 overflow-hidden">
      {pendingDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-lg w-[90%] max-w-md p-5">
            <div className="text-base font-semibold text-gray-900 mb-2">存在正在审核的自述</div>
            <div className="text-sm text-gray-600 mb-4">你当前有一条正在审核的自述，撤回后才能重新编辑提交。</div>
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1.5 rounded bg-gray-200 text-gray-800 text-sm" onClick={() => (onBack ? onBack() : navigate(-1))}>返回</button>
              <button className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-sm" onClick={withdraw} disabled={saving}>撤回</button>
            </div>
          </div>
        </div>
      )}
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
        <div className="text-base font-medium text-gray-800">编辑自述</div>
        <div className="flex items-center gap-2">
          <button
            className={`px-3 py-1.5 rounded text-sm ${preview ? 'bg-gray-700 text-white' : 'bg-white border text-gray-700 hover:bg-gray-100'}`}
            onClick={() => setPreview(v => !v)}
          >
            {preview ? '返回编辑' : '预览'}
          </button>
          <button className="px-3 py-1.5 rounded bg-gray-200 text-gray-800 text-sm" onClick={() => (onBack ? onBack() : navigate(-1))}>返回</button>
          {latestStatus === 'pending' && (
            <button
              className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-sm"
              onClick={withdraw}
              disabled={saving}
            >撤回</button>
          )}
          <button
            className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-sm"
            onClick={submit}
            disabled={saving || latestStatus === 'pending'}
          >提交</button>
        </div>
      </div>

      {error && <div className="m-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">{error}</div>}

      {/* 编辑/预览区域采用两栏结构，桌面并排，移动端上下 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        {/* 编辑器 */}
        <div className={`p-4 ${preview ? 'hidden md:block' : ''}`}>
          <textarea
            id="self-report-textarea"
            className={`w-full min-h-[360px] p-3 border rounded outline-none focus:ring-2 ${
              content.trim().length >= 200 
                ? 'border-red-500 focus:ring-red-500 bg-red-50' 
                : 'border-gray-300 focus:ring-blue-500'
            }`}
            placeholder="在此输入你的自述，支持 Markdown（最多200字）"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={200}
          />
          <div className="mt-2 text-xs text-gray-500">{helperText}（{content.trim().length}/200）</div>
        </div>

        {/* 预览 */}
        <div className={`p-4 border-t md:border-l md:border-t-0 bg-white ${preview ? '' : 'hidden md:block'}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-500">预览</div>
            <button
              className="px-2 py-1 rounded bg-gray-200 text-gray-800 text-xs"
              onClick={() => (onBack ? onBack() : navigate(-1))}
            >返回上一页</button>
          </div>
          <div className="prose prose-sm md:prose-lg max-w-none">
            <MarkdownPreview content={content} />
          </div>
        </div>
      </div>
    </div>
  );
}

function renderTemplateAsPlaceholder(fields: TemplateField[]): string {
  if (!fields || fields.length === 0) return '';
  // 简化：将字段名拼接为多行占位
  return fields.map(f => `${f.label}${f.required ? '（必填）' : ''}`).join('\n');
}

function MarkdownPreview({ content }: { content: string }) {
  // 配置：换行与 GFM（marked v12 的类型不暴露 highlight 选项，这里使用 hook 方式处理代码块）
  marked.setOptions({ breaks: true, gfm: true });
  // 针对代码块进行高亮转换
  const renderer = new marked.Renderer();
  // 兼容 marked v12 的 Code token 结构：第一个参数是对象
  // @ts-expect-error - 运行时兼容不同签名
  renderer.code = ({ text, lang, escaped }: { text: string; lang?: string; escaped?: boolean }, info?: any) => {
    const language = (lang || '').trim();
    let highlighted = '';
    try {
      if (language && hljs.getLanguage(language)) {
        highlighted = hljs.highlight(text, { language }).value;
      } else {
        highlighted = hljs.highlightAuto(text).value;
      }
    } catch {
      highlighted = text;
    }
    return `<pre><code class="hljs ${language}">${highlighted}</code></pre>`;
  };

  const html = useMemo(() => {
    const raw = marked.parse(content || '', { renderer }) as string;
    const safe = DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
    return safe;
  }, [content]);
  return <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
}


