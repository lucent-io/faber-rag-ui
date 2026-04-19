import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';

interface MarkdownContentProps {
  content: string;
}

const components: Components = {
  h2: ({ children }) => (
    <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b border-gray-200">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-base font-semibold text-gray-800 mt-5 mb-2 flex items-center gap-2">
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-primary-100 text-primary-700 text-xs font-bold">
        {(children as string)?.match?.(/\[(\d+)\]/)?.[1] || '•'}
      </span>
      <span>{(children as string)?.replace?.(/^\[\d+\]\s*/, '') || children}</span>
    </h3>
  ),
  p: ({ children }) => (
    <p className="text-sm text-gray-700 leading-relaxed mb-3">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-gray-900">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-primary-300 bg-primary-50/50 pl-4 py-2 pr-3 my-3 rounded-r-lg text-sm text-gray-700 italic">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="text-xs font-mono bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="bg-gray-900 text-gray-100 text-xs p-4 rounded-lg overflow-auto my-3">
      {children}
    </pre>
  ),
  ul: ({ children }) => (
    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1 my-2">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal list-inside text-sm text-gray-700 space-y-1 my-2">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="leading-relaxed">{children}</li>
  ),
};

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="max-w-none">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
