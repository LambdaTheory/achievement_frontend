import { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import 'highlight.js/styles/github.min.css';

export default function MarkdownView({ markdown, size = 'sm' }: { markdown: string; size?: 'sm' | 'lg' }) {
  marked.setOptions({ breaks: true, gfm: true });
  const renderer = new marked.Renderer();
  // 兼容 marked v12 的 Renderer.code 运行时入参结构
  // @ts-ignore
  renderer.code = ({ text, lang }: { text: string; lang?: string }) => {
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
    const raw = marked.parse(markdown || '', { renderer }) as string;
    return DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
  }, [markdown]);

  return (
    <div
      className={`prose max-w-none ${size === 'lg' ? 'prose-lg' : 'prose-sm'} prose-pre:whitespace-pre-wrap`}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}


