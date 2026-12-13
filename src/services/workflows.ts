import { isAxiosError } from 'axios';
import api from './api';
import type { Trace } from '@/types';

export type Enhancement = 'off' | 'rules' | 'llm' | 'llm_batch';

export interface IngestionOptions {
  duplicate_policy: 'skip' | 'replace';
  extract_images: boolean;
  caption_images: boolean;
  splitter: 'recursive' | 'fixed_length' | 'semantic';
  chunk_size: number;
  chunk_overlap: number;
  similarity_threshold: number;
  refinement: Enhancement;
  metadata_enrichment: Enhancement;
  embedding: 'local_hash' | 'configured';
  embedding_model: string;
  dimensions: number;
  batch_size: number;
  build_keywords: boolean;
}

export interface QueryOptions {
  retrieval_mode: 'hybrid' | 'dense' | 'sparse';
  remove_stopwords: boolean;
  max_keywords: number;
  dense_top_k: number;
  sparse_top_k: number;
  bm25_k1: number;
  bm25_b: number;
  parallel_retrieval: boolean;
  fusion_method: 'rrf' | 'interleave';
  fusion_top_k: number;
  rrf_k: number;
  reranker: 'none' | 'lexical' | 'llm' | 'cross_encoder';
  rerank_model: string;
  rerank_top_k: number;
  output: 'citations' | 'answer';
  output_top_k: number;
  answer_model: string;
  temperature: number;
  max_tokens: number;
}

export interface WorkflowCapabilities {
  embedding: { provider: string; model: string; dimensions: number };
  llm: { provider: string; model: string };
  vision_available: boolean;
  cross_encoder_available: boolean;
}

interface RunResult {
  success: boolean;
  error: string | null;
  trace: Trace;
}

export interface IngestionRun extends RunResult {
  skipped: boolean;
  doc_id: string;
  chunk_count: number;
  image_count: number;
}

export interface QueryHit {
  chunk_id: string;
  score: number;
  text: string;
  source: string;
}

export interface QueryRun extends RunResult {
  text: string;
  hits: QueryHit[];
}

export interface ChunkPreview {
  chunk_count: number;
  text_length: number;
  chunks: Array<{ text: string; length: number }>;
}

function documentForm(file: File, options: IngestionOptions) {
  const form = new FormData();
  form.append('file', file);
  form.append('options', JSON.stringify(options));
  return form;
}

export const workflowService = {
  async capabilities() {
    const { data } = await api.get<WorkflowCapabilities>('/workflows/options');
    return data;
  },

  async preview(file: File, options: IngestionOptions) {
    const { data } = await api.post<ChunkPreview>('/workflows/ingestion/preview', documentForm(file, options));
    return data;
  },

  async ingest(file: File, collection: string, options: IngestionOptions) {
    const form = documentForm(file, options);
    form.append('collection', collection);
    const { data } = await api.post<IngestionRun>('/workflows/ingestion/run', form);
    return data;
  },

  async query(query: string, collection: string, options: QueryOptions) {
    const { data } = await api.post<QueryRun>('/workflows/query/run', { query, collection, options });
    return data;
  },
};

export function workflowError(error: unknown): string {
  if (isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map((item) => {
        const label = item.loc?.slice(1).join(' / ');
        return [label, item.msg].filter(Boolean).join(' · ');
      }).join('；');
    }
    if (!error.response) return '无法连接后端。请确认 RAG API 正在运行。';
  }
  return error instanceof Error ? error.message : '运行失败';
}
