export interface ComponentInfo {
  name: string;
  provider: string;
  model: string;
  extra: Record<string, any>;
}

export interface Document {
  source_path: string;
  source_hash: string;
  collection: string;
  chunk_count: number;
  image_count: number;
  processed_at: string;
}

export interface Chunk {
  id: string;
  text: string;
  metadata: Record<string, any>;
}

export interface Image {
  image_id: string;
  file_path: string;
  page: number;
  doc_hash: string;
}

export interface Trace {
  trace_id: string;
  trace_type: 'query' | 'ingestion';
  started_at: string;
  elapsed_ms: number | null;
  metadata: Record<string, any>;
  stages: Stage[];
}

export interface Stage {
  stage: string;
  timestamp: string;
  elapsed_ms: number;
  data: Record<string, any>;
}

export interface StageTiming {
  stage_name: string;
  elapsed_ms: number;
  data: Record<string, any>;
}

export interface DeleteResult {
  success: boolean;
  chunks_deleted: number;
  images_deleted: number;
  errors: string[];
}

export interface EvaluationMetrics {
  [key: string]: number;
}

export interface EvaluationReport {
  evaluator_name: string;
  query_count: number;
  total_elapsed_ms: number;
  aggregate_metrics: EvaluationMetrics;
  query_results: QueryResult[];
}

export interface QueryResult {
  query: string;
  elapsed_ms: number;
  metrics: EvaluationMetrics;
  retrieved_chunk_ids: string[];
  generated_answer?: string;
}

export interface MCPQueryResult {
  content: any[];
  is_error: boolean;
  text: string;
  raw: Record<string, any>;
}

export interface CollectionStats {
  collection: string;
  chunk_count: number;
}
