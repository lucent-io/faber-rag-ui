import axios from 'axios';
import type {
  ComponentInfo,
  Document,
  Chunk,
  Image,
  DeleteResult,
  Trace,
  StageTiming,
  EvaluationReport,
  MCPQueryResult,
  CollectionStats,
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const configService = {
  async getComponentCards(): Promise<ComponentInfo[]> {
    const { data } = await api.get<ComponentInfo[]>('/config/components');
    return data;
  },

  async getSettings(): Promise<Record<string, any>> {
    const { data } = await api.get<Record<string, any>>('/config/settings');
    return data;
  },

  async updateSettings(settings: Record<string, any>): Promise<{ success: boolean; message: string }> {
    const { data } = await api.put('/config/settings', settings);
    return data;
  },

  async getCollectionStats(): Promise<CollectionStats[]> {
    const { data } = await api.get<CollectionStats[]>('/config/collections/stats');
    return data;
  },
};

export const dataService = {
  async listCollections(): Promise<string[]> {
    const { data } = await api.get<string[]>('/data/collections');
    return data;
  },

  async listDocuments(collection?: string): Promise<Document[]> {
    const params = collection ? { collection } : {};
    const { data } = await api.get<Document[]>('/data/documents', { params });
    return data;
  },

  async getChunks(sourceHash: string, collection?: string): Promise<Chunk[]> {
    const params = collection ? { collection } : {};
    const { data } = await api.get<Chunk[]>(`/data/documents/${sourceHash}/chunks`, { params });
    return data;
  },

  async getImages(sourceHash: string, collection?: string): Promise<Image[]> {
    const params = collection ? { collection } : {};
    const { data } = await api.get<Image[]>(`/data/documents/${sourceHash}/images`, { params });
    return data;
  },

  async deleteDocument(
    sourcePath: string,
    collection?: string,
    sourceHash?: string
  ): Promise<DeleteResult> {
    const { data } = await api.delete<DeleteResult>('/data/documents', {
      params: {
        source_path: sourcePath,
        collection: collection || 'default',
        source_hash: sourceHash,
      },
    });
    return data;
  },

  async resetAll(): Promise<{
    collections_deleted: number;
    bm25_cleared: boolean;
    images_cleared: boolean;
    integrity_cleared: boolean;
    traces_cleared: boolean;
    errors: string[];
  }> {
    const { data } = await api.delete('/data/reset');
    return data;
  },

  async uploadAndIngest(
    file: File,
    collection: string,
    onProgress?: (stage: string, current: number, total: number) => void
  ): Promise<{ doc_id: string; success: boolean; error?: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('collection', collection);

    const { data } = await api.post('/ingestion/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          // Simplified progress reporting
          onProgress('upload', percentCompleted, 100);
        }
      },
    });
    return data;
  },
};

export const traceService = {
  async listTraces(traceType?: 'query' | 'ingestion', limit = 100): Promise<Trace[]> {
    const params: any = { limit };
    if (traceType) params.trace_type = traceType;
    const { data } = await api.get<Trace[]>('/traces', { params });
    return data;
  },

  async getTrace(traceId: string): Promise<Trace | null> {
    try {
      const { data } = await api.get<Trace>(`/traces/${traceId}`);
      return data;
    } catch {
      return null;
    }
  },

  getStageTimings(trace: Trace): StageTiming[] {
    return trace.stages.map(stage => ({
      stage_name: stage.stage,
      elapsed_ms: stage.elapsed_ms,
      data: stage.data || {},
    }));
  },
};

export const evaluationService = {
  async runEvaluation(
    backend: string,
    goldenSetPath: string,
    topK: number,
    collection?: string,
    userAnswers?: Record<number, string>,
    testSetContent?: string,
  ): Promise<EvaluationReport> {
    const body: Record<string, any> = {
      backend,
      golden_set_path: goldenSetPath,
      top_k: topK,
      collection: collection || null,
      user_answers: userAnswers || {},
    };
    if (testSetContent) {
      body.test_set_content = testSetContent;
    }
    const { data } = await api.post<EvaluationReport>('/evaluation/run', body);
    return data;
  },

  async evaluateSingleTrace(
    query: string,
    meta: Record<string, any>,
    userAnswer: string
  ): Promise<{ metrics: Record<string, number>; error?: string; answer_used?: string }> {
    const { data } = await api.post('/evaluation/evaluate-trace', {
      query,
      meta,
      user_answer: userAnswer,
    });
    return data;
  },

  async getHistory(limit = 10): Promise<EvaluationReport[]> {
    const { data } = await api.get<EvaluationReport[]>('/evaluation/history', { params: { limit } });
    return data;
  },
};

export const queryService = {
  async query(
    query: string,
    topK = 10,
    collection = 'default'
  ): Promise<MCPQueryResult> {
    const { data } = await api.post('/query', {
      query,
      top_k: topK,
      collection,
    });

    let text = '';
    if (data.content && Array.isArray(data.content)) {
      const textItems = data.content
        .filter((item: any) => item.type === 'text')
        .map((item: any) => item.text);
      text = textItems.join('\n\n');
    }

    return {
      content: data.content || [],
      is_error: data.is_error || false,
      text: text || data.text || '',
      raw: data.raw || data,
    };
  },

  async healthCheck(): Promise<boolean> {
    try {
      await api.get('/health');
      return true;
    } catch {
      return false;
    }
  },
};

/** @deprecated Use queryService instead */
export const mcpService = queryService;

export default api;
