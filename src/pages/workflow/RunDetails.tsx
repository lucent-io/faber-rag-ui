import type { ReactNode } from 'react';
import { Activity, AlertCircle, CheckCircle2, Clock, FlaskConical, Loader2 } from 'lucide-react';
import { MarkdownContent } from '@/components/MarkdownContent';
import type { ChunkPreview, IngestionRun, QueryHit, QueryRun } from '@/services/workflows';
import type { Stage } from '@/types';
import { steps, type StepId, type WorkflowMode } from './definition';

export function NodeInspector({ id, number, stage, busy, children }: {
  id: StepId; number: number; stage?: Stage; busy: boolean; children: ReactNode;
}) {
  const { icon: Icon, title } = steps[id];
  return (
    <aside className="workflow-inspector" aria-label="节点配置">
      <header className="workflow-inspector-heading">
        <span className="workflow-inspector-icon"><Icon size={18} aria-hidden="true" /></span>
        <div className="min-w-0">
          <div className="workflow-overline">节点 {String(number).padStart(2, '0')}</div>
          <h2>{title}</h2>
        </div>
      </header>
      <fieldset className="workflow-fields" disabled={busy}>{children}</fieldset>
      {stage && <StageResult stage={stage} />}
    </aside>
  );
}

function StageResult({ stage }: { stage: Stage }) {
  const { data } = stage;
  const count = Object.entries({
    result_count: '候选片段', output_count: '输出片段', chunk_count: '切出片段',
    dense_vector_count: '向量数量', text_length: '文本字符', image_count: '图片数量',
    captioned_chunks: '图片描述片段',
  }).filter(([key]) => typeof data[key] === 'number');
  return (
    <section className="workflow-stage-result">
      <div className="workflow-stage-heading">
        <strong>本次输出</strong>
        <span><Clock size={13} /> {Math.round(stage.elapsed_ms)} ms</span>
      </div>
      {typeof data.error === 'string' && <p className="workflow-inline-error">{data.error}</p>}
      {typeof data.warning === 'string' && <p className="workflow-inline-error">{data.warning}</p>}
      {data.skipped && <p className="workflow-quiet">{data.reason ?? '本次跳过'}</p>}
      {Array.isArray(data.keywords) && <div className="workflow-keywords">
        {data.keywords.map((keyword: string) => <span key={keyword}>{keyword}</span>)}
      </div>}
      {count.length > 0 && <dl className="workflow-stage-counts">
        {count.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{data[key]}</dd></div>)}
      </dl>}
      {typeof data.text_preview === 'string' && <p className="workflow-snippet">{data.text_preview}</p>}
      {Array.isArray(data.chunks) && data.chunks.length > 0 && (
        <div className="workflow-stage-items">
          {data.chunks.slice(0, 5).map((chunk: Partial<QueryHit> & Record<string, unknown>, index: number) => (
            <details key={chunk.chunk_id ?? index}>
              <summary>片段 {index + 1}{typeof chunk.score === 'number' ? ` · ${chunk.score.toFixed(4)}` : ''}</summary>
              <p className="workflow-snippet">
                {String(chunk.text ?? chunk.text_preview ?? chunk.text_after_preview ?? chunk.chunk_id ?? '')}
              </p>
            </details>
          ))}
        </div>
      )}
      <details className="workflow-json">
        <summary>阶段数据</summary>
        <pre>{JSON.stringify(data, null, 2)}</pre>
      </details>
    </section>
  );
}

export function RunDetails({ mode, result, preview, pending, error, onQuery }: {
  mode: WorkflowMode;
  result?: IngestionRun | QueryRun;
  preview?: ChunkPreview;
  pending: boolean;
  error?: string;
  onQuery: () => void;
}) {
  if (pending) {
    return <section className="workflow-run-summary" aria-live="polite">
      <Loader2 className="animate-spin" size={17} aria-hidden="true" />
      <h2>正在{mode === 'ingestion' ? '构建索引' : '执行查询'}</h2>
    </section>;
  }
  if (error && !result) {
    return <div className="workflow-error" role="alert"><AlertCircle size={17} />{error}</div>;
  }
  if (preview) {
    return <section className="workflow-output">
      <header className="workflow-run-summary">
        <FlaskConical size={17} aria-hidden="true" />
        <h2>分块预览</h2>
        <span className="workflow-quiet">{preview.chunk_count} 个片段 · {preview.text_length} 字符</span>
      </header>
      <ol className="workflow-result-list">
        {preview.chunks.map((chunk, index) => (
          <li key={index}>
            <div><strong>片段 {index + 1}</strong><span>{chunk.length} 字符</span></div>
            <p>{chunk.text}</p>
          </li>
        ))}
      </ol>
      {preview.chunk_count > preview.chunks.length && <p className="workflow-quiet px-4 py-3">显示前 {preview.chunks.length} 个片段</p>}
    </section>;
  }
  if (!result) {
    return <section className="workflow-run-summary workflow-run-empty">
      <Activity size={17} aria-hidden="true" /><h2>运行结果</h2><span>尚未运行</span>
    </section>;
  }

  const query = 'hits' in result ? result : undefined;
  const ingestion = 'chunk_count' in result ? result : undefined;
  const title = !result.success ? '运行失败'
    : query ? '查询完成'
    : ingestion?.skipped ? '文档已存在'
    : '索引构建完成';

  return (
    <section className="workflow-output" aria-live="polite">
      <header className="workflow-run-summary">
        {result.success ? <CheckCircle2 size={17} className="workflow-success-icon" /> : <AlertCircle size={17} className="workflow-error-icon" />}
        <h2>{title}</h2>
        <span className="workflow-quiet">
          {result.trace.metadata.collection} · {Math.round(result.trace.elapsed_ms ?? 0)} ms
        </span>
        {ingestion?.success && <button className="workflow-secondary" type="button" onClick={onQuery}>查询此集合</button>}
      </header>
      {result.error && <div className="workflow-error" role="alert">{result.error}</div>}
      {ingestion?.success && !ingestion.skipped &&
        <p className="workflow-output-line">写入 {ingestion.chunk_count} 个片段，提取 {ingestion.image_count} 张图片。</p>}
      {query && !query.hits.length && query.success && <p className="workflow-output-line">没有命中片段。</p>}
      {query?.hits.length ? (
        <>
          {result.trace.metadata.options?.output === 'answer' && query.text &&
            <div className="workflow-answer"><MarkdownContent content={query.text} /></div>}
          <ol className="workflow-result-list">
            {query.hits.map((hit, index) => (
              <li key={hit.chunk_id}>
                <div><strong>[{index + 1}] {hit.source || hit.chunk_id}</strong><span>分数 {hit.score.toFixed(4)}</span></div>
                <p>{hit.text}</p>
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
