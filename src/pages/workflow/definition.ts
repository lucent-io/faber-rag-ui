import type { LucideIcon } from 'lucide-react';
import {
  Braces, Database, FileCheck, FileText, GitMerge, Layers, ListFilter,
  MessageSquare, Search, Sparkles, TextQuote, Zap,
} from 'lucide-react';
import { Position, type XYPosition } from '@xyflow/react';
import type { IngestionOptions, QueryOptions } from '@/services/workflows';
import type { Stage, Trace } from '@/types';

export type WorkflowMode = 'ingestion' | 'query';
export type IngestionStep = 'source' | 'integrity' | 'load' | 'split' | 'transform' | 'embed' | 'upsert';
export type QueryStep = 'question' | 'query_processing' | 'dense_retrieval' | 'sparse_retrieval' | 'fusion' | 'rerank' | 'build_response';
export type StepId = IngestionStep | QueryStep;
export type StepStatus = 'idle' | 'complete' | 'skipped' | 'warning' | 'error';

interface StepDefinition {
  title: string;
  icon: LucideIcon;
  position: XYPosition;
  input?: Position;
  output?: Position;
  fromAbove?: boolean;
}

export const steps: Record<StepId, StepDefinition> = {
  source: { title: '文档输入', icon: FileText, position: { x: 0, y: 0 }, output: Position.Right },
  integrity: { title: '重复检查', icon: FileCheck, position: { x: 200, y: 0 }, input: Position.Left, output: Position.Right },
  load: { title: '解析文档', icon: Braces, position: { x: 400, y: 0 }, input: Position.Left, output: Position.Right },
  split: { title: '切分片段', icon: Layers, position: { x: 600, y: 0 }, input: Position.Left, output: Position.Bottom },
  transform: { title: '增强片段', icon: Sparkles, position: { x: 600, y: 134 }, input: Position.Top, output: Position.Left },
  embed: { title: '向量编码', icon: Zap, position: { x: 400, y: 134 }, input: Position.Right, output: Position.Left, fromAbove: true },
  upsert: { title: '写入索引', icon: Database, position: { x: 200, y: 134 }, input: Position.Right },
  question: { title: '问题输入', icon: MessageSquare, position: { x: 0, y: 72 }, output: Position.Right },
  query_processing: { title: '查询预处理', icon: ListFilter, position: { x: 200, y: 72 }, input: Position.Left, output: Position.Right },
  dense_retrieval: { title: '向量召回', icon: Layers, position: { x: 400, y: 0 }, input: Position.Left, output: Position.Right },
  sparse_retrieval: { title: '关键词召回', icon: Search, position: { x: 400, y: 144 }, input: Position.Left, output: Position.Right },
  fusion: { title: '合并候选', icon: GitMerge, position: { x: 600, y: 72 }, input: Position.Left, output: Position.Bottom },
  rerank: { title: '重排', icon: ListFilter, position: { x: 400, y: 296 }, input: Position.Right, output: Position.Left },
  build_response: { title: '查询输出', icon: TextQuote, position: { x: 200, y: 296 }, input: Position.Right, fromAbove: true },
};

export const compactLayout: Record<StepId, Pick<StepDefinition, 'position' | 'input' | 'output'>> = {
  source: { position: { x: 0, y: 0 }, output: Position.Right },
  integrity: { position: { x: 188, y: 0 }, input: Position.Left, output: Position.Bottom },
  load: { position: { x: 188, y: 112 }, input: Position.Top, output: Position.Left },
  split: { position: { x: 0, y: 112 }, input: Position.Right, output: Position.Bottom },
  transform: { position: { x: 0, y: 224 }, input: Position.Top, output: Position.Right },
  embed: { position: { x: 188, y: 224 }, input: Position.Left, output: Position.Bottom },
  upsert: { position: { x: 188, y: 336 }, input: Position.Top },
  question: { position: { x: 0, y: 0 }, output: Position.Right },
  query_processing: { position: { x: 188, y: 0 }, input: Position.Left, output: Position.Bottom },
  dense_retrieval: { position: { x: 0, y: 112 }, input: Position.Top, output: Position.Bottom },
  sparse_retrieval: { position: { x: 188, y: 112 }, input: Position.Top, output: Position.Bottom },
  fusion: { position: { x: 188, y: 224 }, input: Position.Top, output: Position.Bottom },
  rerank: { position: { x: 188, y: 336 }, input: Position.Top, output: Position.Left },
  build_response: { position: { x: 0, y: 336 }, input: Position.Right },
};

export const ingestionSteps: IngestionStep[] = ['source', 'integrity', 'load', 'split', 'transform', 'embed', 'upsert'];
export const querySteps: QueryStep[] = [
  'question', 'query_processing', 'dense_retrieval', 'sparse_retrieval', 'fusion', 'rerank', 'build_response',
];

export const splitterLabels: Record<IngestionOptions['splitter'], string> = {
  recursive: '递归切分',
  fixed_length: '固定长度',
  semantic: '语义切分',
};
export const retrievalLabels: Record<QueryOptions['retrieval_mode'], string> = {
  hybrid: '混合检索', dense: '仅向量', sparse: '仅关键词',
};
export const rerankLabels: Record<QueryOptions['reranker'], string> = {
  none: '关闭', lexical: '词项覆盖率', llm: '大模型重排', cross_encoder: '交叉编码器',
};

export const defaultIngestion: IngestionOptions = {
  duplicate_policy: 'skip', extract_images: false, caption_images: false,
  splitter: 'recursive', chunk_size: 200, chunk_overlap: 20, similarity_threshold: 0.45,
  refinement: 'rules', metadata_enrichment: 'rules',
  embedding: 'local_hash', embedding_model: '', dimensions: 512, batch_size: 10, build_keywords: true,
};

export const defaultQuery: QueryOptions = {
  retrieval_mode: 'hybrid', remove_stopwords: true, max_keywords: 20, dense_top_k: 12, sparse_top_k: 12,
  bm25_k1: 1.5, bm25_b: 0.75, parallel_retrieval: true, fusion_method: 'rrf', fusion_top_k: 8, rrf_k: 60,
  reranker: 'none', rerank_model: '', rerank_top_k: 5, output: 'citations', output_top_k: 5,
  answer_model: '', temperature: 0.2, max_tokens: 800,
};

export const collectionNamePattern = '^[a-zA-Z0-9][a-zA-Z0-9_-]{1,61}[a-zA-Z0-9]$';

export const sampleQuestion = '海棠观测站什么时候巡检？';
const sampleDocument = `# 海棠观测站运行手册

海棠观测站的例行巡检安排在每周三上午九点。巡检人员需要检查供电、网络连接以及温湿度传感器，并将结果记录到值班日志。

数据每十五分钟采集一次，每天凌晨两点自动备份。备份失败时，值班人员应在当天检查磁盘空间和备份任务状态。

访客需要提前一天预约。暴雨预警期间暂停参观，新的开放时间由值班人员另行通知。

断网后设备会暂存采集结果。网络恢复时，设备先补传历史数据，再恢复正常的定时上报。`;

export function createSampleFile() {
  return new File([sampleDocument], '观测站手册.md', { type: 'text/markdown' });
}

export function findStage(trace: Trace | undefined, id: StepId): Stage | undefined {
  return trace?.stages.slice().reverse().find((stage) => stage.stage === id);
}

export function stageStatus(stage?: Stage, enabled = true): StepStatus {
  if (stage?.data.error) return 'error';
  if (stage?.data.warning) return 'warning';
  if (!enabled || stage?.data.skipped) return 'skipped';
  return stage ? 'complete' : 'idle';
}
