import type { ReactNode } from 'react';
import { ArrowRight, FileText, FlaskConical, Loader2, Upload, X } from 'lucide-react';
import type {
  Enhancement, IngestionOptions, QueryOptions, WorkflowCapabilities,
} from '@/services/workflows';
import {
  rerankLabels, retrievalLabels, splitterLabels, type IngestionStep, type QueryStep,
} from './definition';

type Choice<T extends string> = { value: T; label: string; disabled?: boolean };
type Update<T> = (patch: Partial<T>) => void;

function choices<T extends string>(labels: Record<T, string>): Choice<T>[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

function ChoiceField<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: Choice<T>[]; onChange: (value: T) => void;
}) {
  return (
    <label className="workflow-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

function NumberField({ label, value, min, max, step = 1, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void;
}) {
  return (
    <label className="workflow-field">
      <span>{label}</span>
      <input type="number" value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        aria-invalid={!validNumber(value, min, max, step)}
        onChange={(event) => onChange(event.target.valueAsNumber)} />
    </label>
  );
}

export function validNumber(value: number, min: number, max: number, step = 1) {
  return Number.isFinite(value) && value >= min && value <= max && (step !== 1 || Number.isInteger(value));
}

function TextField({ label, value, placeholder, onChange }: {
  label: string; value: string; placeholder?: string; onChange: (value: string) => void;
}) {
  return (
    <label className="workflow-field">
      <span>{label}</span>
      <input value={value} placeholder={placeholder} maxLength={200} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Toggle({ label, checked, onChange, disabled }: {
  label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean;
}) {
  return (
    <label className="workflow-toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function FieldRow({ children }: { children: ReactNode }) {
  return <div className="workflow-field-row">{children}</div>;
}

const enhancementChoices = choices<Enhancement>({
  off: '跳过', rules: '本地规则', llm: '大模型逐片处理', llm_batch: '大模型批量处理',
});

interface IngestionProps {
  step: IngestionStep;
  options: IngestionOptions;
  update: Update<IngestionOptions>;
  file: File | null;
  setFile: (file: File | null) => void;
  collection: string;
  setCollection: (collection: string) => void;
  capabilities?: WorkflowCapabilities;
  onSample: () => void;
  onPreview: () => void;
  previewing: boolean;
  canPreview: boolean;
}

export function IngestionSettings({
  step, options, update, file, setFile, collection, setCollection,
  capabilities, onSample, onPreview, previewing, canPreview,
}: IngestionProps) {
  switch (step) {
    case 'source':
      return (
        <>
          {file ? (
            <div className="workflow-file">
              <FileText size={18} aria-hidden="true" />
              <div className="min-w-0">
                <strong className="block truncate" title={file.name}>{file.name}</strong>
                <div>{new Intl.NumberFormat('zh-CN').format(file.size)} 字节</div>
              </div>
              <button type="button" onClick={() => setFile(null)} title="移除文件" aria-label="移除文件"><X size={16} /></button>
            </div>
          ) : (
            <label className="workflow-file-picker"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                setFile(event.dataTransfer.files[0] ?? null);
              }}>
              <Upload size={20} aria-hidden="true" />
              <strong>选择或拖入文档</strong>
              <span>PDF · TXT · MD · DOCX</span>
              <input className="sr-only" type="file" aria-label="选择文档" accept=".pdf,.txt,.md,.docx"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            </label>
          )}
          <button className="workflow-secondary" type="button" onClick={onSample}><FileText size={15} />载入示例</button>
        </>
      );
    case 'integrity':
      return <ChoiceField label="同一集合内重复上传" value={options.duplicate_policy} onChange={(value) => update({ duplicate_policy: value })}
        options={choices({ skip: '跳过已索引文档', replace: '重新切分并替换旧片段' })} />;
    case 'load':
      return (
        <>
          <div className="workflow-readonly"><span>文本解析</span><strong>{file?.name.toLowerCase().match(/\.(pdf|docx)$/) ? 'MarkItDown' : file ? 'UTF-8' : '按文件格式选择'}</strong></div>
          <Toggle label="提取 PDF 图片" checked={options.extract_images}
            onChange={(value) => update({ extract_images: value, caption_images: value && options.caption_images })} />
        </>
      );
    case 'split':
      return (
        <>
          <ChoiceField label="切分方式" value={options.splitter} options={choices(splitterLabels)}
            onChange={(value) => update({ splitter: value })} />
          <FieldRow>
            <NumberField label="片段长度（字符）" min={8} max={4000} value={options.chunk_size}
              onChange={(value) => update({ chunk_size: value })} />
            <NumberField label="重叠（字符）" min={0} max={Math.max(0, options.chunk_size - 1)} value={options.chunk_overlap}
              onChange={(value) => update({ chunk_overlap: value })} />
          </FieldRow>
          {options.splitter === 'semantic' && <NumberField label="相似度阈值" min={0} max={1} step={0.01}
            value={options.similarity_threshold} onChange={(value) => update({ similarity_threshold: value })} />}
          {options.chunk_overlap >= options.chunk_size && <p className="workflow-inline-error">重叠长度必须小于片段长度。</p>}
          <button type="button" className="workflow-secondary" disabled={!canPreview || previewing} onClick={onPreview}>
            {previewing ? <Loader2 size={15} className="animate-spin" /> : <FlaskConical size={15} />}预览分块
          </button>
        </>
      );
    case 'transform':
      return (
        <>
          <ChoiceField label="片段清理" value={options.refinement} options={enhancementChoices}
            onChange={(value) => update({ refinement: value })} />
          <ChoiceField label="元数据补充" value={options.metadata_enrichment} options={enhancementChoices}
            onChange={(value) => update({ metadata_enrichment: value })} />
          <Toggle label="生成图片描述" checked={options.caption_images}
            disabled={!options.extract_images || !capabilities?.vision_available}
            onChange={(value) => update({ caption_images: value })} />
        </>
      );
    case 'embed':
      return (
        <>
          <ChoiceField label="编码方式" value={options.embedding} options={[
            { value: 'local_hash', label: '本地词项哈希' },
            { value: 'configured', label: '服务端模型', disabled: !capabilities },
          ]} onChange={(value) => update({
            embedding: value,
            dimensions: value === 'configured' ? capabilities?.embedding.dimensions ?? 512 : 512,
          })} />
          {options.embedding === 'configured' && <TextField label="模型名称" value={options.embedding_model}
            placeholder={capabilities?.embedding.model} onChange={(value) => update({ embedding_model: value })} />}
          <FieldRow>
            <NumberField label="向量维度" min={64} max={8192} value={options.dimensions}
              onChange={(value) => update({ dimensions: value })} />
            <NumberField label="编码批大小" min={1} max={100} value={options.batch_size}
              onChange={(value) => update({ batch_size: value })} />
          </FieldRow>
        </>
      );
    case 'upsert':
      return (
        <>
          <TextField label="写入集合" value={collection} placeholder="rag-lab" onChange={setCollection} />
          <div className="workflow-readonly"><span>向量库</span><strong>Chroma</strong></div>
          <Toggle label="同时构建 BM25 索引" checked={options.build_keywords}
            onChange={(value) => update({ build_keywords: value })} />
        </>
      );
  }
}

interface QueryProps {
  step: QueryStep;
  options: QueryOptions;
  update: Update<QueryOptions>;
  question: string;
  setQuestion: (query: string) => void;
  collection: string;
  setCollection: (collection: string) => void;
  collections: string[];
  loadingCollections: boolean;
  capabilities?: WorkflowCapabilities;
  onSample: () => void;
}

export function QuerySettings({
  step, options, update, question, setQuestion, collection, setCollection,
  collections, loadingCollections, capabilities, onSample,
}: QueryProps) {
  switch (step) {
    case 'question':
      return (
        <>
          <label className="workflow-field">
            <span>查询问题</span>
            <textarea value={question} rows={4} maxLength={4000} placeholder="输入要检索的问题"
              onChange={(event) => setQuestion(event.target.value)} />
          </label>
          <ChoiceField label="查询集合" value={collection}
            options={[
              { value: '', label: loadingCollections ? '正在加载集合' : '选择已有集合' },
              ...collections.map((name) => ({ value: name, label: name })),
            ]} onChange={setCollection} />
          <button className="workflow-secondary" type="button" onClick={onSample}><ArrowRight size={15} />填入示例问题</button>
        </>
      );
    case 'query_processing':
      return (
        <>
          <Toggle label="过滤常见停用词" checked={options.remove_stopwords} onChange={(value) => update({ remove_stopwords: value })} />
          <NumberField label="关键词数量上限" min={1} max={100} value={options.max_keywords}
            onChange={(value) => update({ max_keywords: value })} />
        </>
      );
    case 'dense_retrieval':
      return (
        <>
          <Toggle label="启用向量召回" checked={options.retrieval_mode !== 'sparse'} disabled={options.retrieval_mode === 'dense'}
            onChange={(value) => update({ retrieval_mode: value ? 'hybrid' : 'sparse' })} />
          <div className="workflow-readonly"><span>查询编码</span><strong>跟随索引集合</strong></div>
          <NumberField label="向量召回数量" min={1} max={100} value={options.dense_top_k}
            onChange={(value) => update({ dense_top_k: value })} />
        </>
      );
    case 'sparse_retrieval':
      return (
        <>
          <Toggle label="启用关键词召回" checked={options.retrieval_mode !== 'dense'} disabled={options.retrieval_mode === 'sparse'}
            onChange={(value) => update({ retrieval_mode: value ? 'hybrid' : 'dense' })} />
          <NumberField label="关键词召回数量" min={1} max={100} value={options.sparse_top_k}
            onChange={(value) => update({ sparse_top_k: value })} />
          <FieldRow>
            <NumberField label="BM25 k1" min={0.01} max={5} step={0.01} value={options.bm25_k1}
              onChange={(value) => update({ bm25_k1: value })} />
            <NumberField label="BM25 b" min={0} max={1} step={0.01} value={options.bm25_b}
              onChange={(value) => update({ bm25_b: value })} />
          </FieldRow>
        </>
      );
    case 'fusion':
      return (
        <>
          <ChoiceField label="检索路径" value={options.retrieval_mode} options={choices(retrievalLabels)}
            onChange={(value) => update({ retrieval_mode: value })} />
          {options.retrieval_mode === 'hybrid' && (
            <>
              <ChoiceField label="融合算法" value={options.fusion_method}
                options={choices({ rrf: 'RRF 排名融合', interleave: '两路交替合并' })}
                onChange={(value) => update({ fusion_method: value })} />
              <Toggle label="并行执行两路召回" checked={options.parallel_retrieval}
                onChange={(value) => update({ parallel_retrieval: value })} />
              {options.fusion_method === 'rrf' && <NumberField label="RRF 常数" min={1} max={200} value={options.rrf_k}
                onChange={(value) => update({ rrf_k: value })} />}
            </>
          )}
          <NumberField label="合并后候选上限" min={1} max={100} value={options.fusion_top_k}
            onChange={(value) => update({ fusion_top_k: value })} />
        </>
      );
    case 'rerank':
      return (
        <>
          <ChoiceField label="重排方式" value={options.reranker}
            options={choices(rerankLabels).map((option) => ({
              ...option, disabled: option.value === 'cross_encoder' && !capabilities?.cross_encoder_available,
            }))}
            onChange={(value) => update({ reranker: value, rerank_model: '' })} />
          {options.reranker !== 'none' && <NumberField label="重排后保留数量" min={1} max={100} value={options.rerank_top_k}
            onChange={(value) => update({ rerank_top_k: value })} />}
          {(options.reranker === 'llm' || options.reranker === 'cross_encoder') &&
            <TextField label="重排模型" value={options.rerank_model} placeholder={options.reranker === 'llm' ? capabilities?.llm.model : '服务端模型'}
              onChange={(value) => update({ rerank_model: value })} />}
        </>
      );
    case 'build_response':
      return (
        <>
          <ChoiceField label="输出方式" value={options.output}
            options={choices({ citations: '返回引用片段', answer: '生成带引用的回答' })}
            onChange={(value) => update({ output: value })} />
          <NumberField label="引用片段上限" value={options.output_top_k} min={1} max={100}
            onChange={(value) => update({ output_top_k: value })} />
          {options.output === 'answer' && (
            <>
              <TextField label="回答模型" value={options.answer_model} placeholder={capabilities?.llm.model}
                onChange={(value) => update({ answer_model: value })} />
              <FieldRow>
                <NumberField label="随机度" min={0} max={2} step={0.1} value={options.temperature}
                  onChange={(value) => update({ temperature: value })} />
                <NumberField label="最大 Token" min={64} max={8192} value={options.max_tokens}
                  onChange={(value) => update({ max_tokens: value })} />
              </FieldRow>
            </>
          )}
        </>
      );
  }
}
