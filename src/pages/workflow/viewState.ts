import type { IngestionOptions, QueryOptions } from '@/services/workflows';
import type { Trace } from '@/types';
import {
  findStage, ingestionSteps, querySteps, retrievalLabels, rerankLabels, splitterLabels, stageStatus,
  type StepId,
} from './definition';
import type { FlowLink, StepView } from './WorkflowGraph';

function makeViews(ids: StepId[], summary: Record<string, string>, trace?: Trace, disabled: StepId[] = []): StepView[] {
  return ids.map((id) => {
    const stage = findStage(trace, id);
    const skippedDuplicate = trace?.metadata.skipped && !['source', 'integrity'].includes(id);
    return {
      id,
      summary: summary[id],
      status: stageStatus(stage, !disabled.includes(id) && !skippedDuplicate),
      elapsed: stage?.elapsed_ms,
    };
  });
}

const ingestionLinks = ingestionSteps.slice(1).map((target, index): FlowLink => ({
  source: ingestionSteps[index], target,
}));

export function ingestionView(options: IngestionOptions, file: File | null, collection: string, trace?: Trace) {
  const transform = options.refinement !== 'off' || options.metadata_enrichment !== 'off' || options.caption_images;
  const nodes = makeViews(ingestionSteps, {
    source: file?.name ?? '未选择文档',
    integrity: options.duplicate_policy === 'replace' ? '替换旧片段' : '跳过重复文档',
    load: options.extract_images ? '文本与 PDF 图片' : '文档文本',
    split: `${splitterLabels[options.splitter]} · ${options.chunk_size} / ${options.chunk_overlap}`,
    transform: transform ? '清理与元数据' : '已关闭',
    embed: `${options.embedding === 'local_hash' ? '本地哈希' : '服务端模型'} · ${options.dimensions} 维`,
    upsert: `${collection || '选择集合'} · ${options.build_keywords ? 'Chroma + BM25' : 'Chroma'}`,
  }, trace, transform ? [] : ['transform']);
  const links = transform ? ingestionLinks : [
    ...ingestionLinks.filter(({ source, target }) => source !== 'transform' && target !== 'transform'),
    { source: 'split', target: 'embed', targetHandle: 'above' } satisfies FlowLink,
  ];
  return { nodes, links };
}

export function queryView(options: QueryOptions, collection: string, trace?: Trace) {
  const dense = options.retrieval_mode !== 'sparse';
  const sparse = options.retrieval_mode !== 'dense';
  const rerank = options.reranker !== 'none';
  const links: FlowLink[] = [{ source: 'question', target: 'query_processing' }];
  if (dense) {
    links.push({ source: 'query_processing', target: 'dense_retrieval' });
    links.push({ source: 'dense_retrieval', target: 'fusion' });
  }
  if (sparse) {
    links.push({ source: 'query_processing', target: 'sparse_retrieval' });
    links.push({ source: 'sparse_retrieval', target: 'fusion' });
  }
  if (rerank) {
    links.push({ source: 'fusion', target: 'rerank' });
    links.push({ source: 'rerank', target: 'build_response' });
  } else {
    links.push({ source: 'fusion', target: 'build_response', targetHandle: 'above' });
  }

  const disabled: StepId[] = [];
  if (!dense) disabled.push('dense_retrieval');
  if (!sparse) disabled.push('sparse_retrieval');
  if (!rerank) disabled.push('rerank');

  const nodes = makeViews(querySteps, {
    question: collection || '未选集合',
    query_processing: options.remove_stopwords ? '分词 · 去停用词' : '分词 · 保留停用词',
    dense_retrieval: dense ? `Top ${options.dense_top_k}` : '已关闭',
    sparse_retrieval: sparse ? `BM25 · Top ${options.sparse_top_k}` : '已关闭',
    fusion: `${options.retrieval_mode === 'hybrid' ? options.fusion_method === 'rrf' ? 'RRF' : '交替合并' : retrievalLabels[options.retrieval_mode]} · Top ${options.fusion_top_k}`,
    rerank: rerankLabels[options.reranker],
    build_response: options.output === 'citations' ? '返回引用片段' : '生成回答',
  }, trace, disabled);
  return { links, nodes };
}
