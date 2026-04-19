import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dataService, traceService } from '@/services/api';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { Upload, FileText, CheckCircle, XCircle, Loader2, Clock, Zap, Layers, Database } from 'lucide-react';
import { formatTimestamp } from '@/utils/date';
import { formatNumber } from '@/utils/number';
import { Document } from '@/types';

const STAGE_LABELS: Record<string, string> = {
  integrity: '检查文件完整性',
  load: '加载文档',
  split: '分块中',
  transform: '转换片段（LLM 优化 + 增强）',
  embed: '编码向量',
  upsert: '存储到数据库',
};

export function IngestionManager() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [collection, setCollection] = useState('default');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState('');
  const [processingStatus, setProcessingStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [expandedStage, setExpandedStage] = useState<{ docHash: string; stageName: string } | null>(null);
  const [selectedEmbedTerm, setSelectedEmbedTerm] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: documents, isLoading } = useQuery({
    queryKey: ['data', 'documents'],
    queryFn: () => dataService.listDocuments(),
  });

  const { data: traces } = useQuery({
    queryKey: ['traces', 'ingestion'],
    queryFn: () => traceService.listTraces('ingestion'),
  });

  const ingestMutation = useMutation({
    mutationFn: (file: File) =>
      dataService.uploadAndIngest(file, collection, (stage, current, total) => {
        setUploadProgress((current / total) * 100);
        setCurrentStage(STAGE_LABELS[stage] || stage);
      }),
    onSuccess: (result) => {
      if (result.success) {
        setProcessingStatus({ type: 'success', message: `成功将文件处理到集合 ${collection} 中` });
      } else {
        setProcessingStatus({ type: 'error', message: result.error || '处理失败' });
      }
      queryClient.invalidateQueries({ queryKey: ['data', 'documents'] });
      queryClient.invalidateQueries({ queryKey: ['traces', 'ingestion'] });
      setTimeout(() => {
        setUploadProgress(0);
        setCurrentStage('');
        setSelectedFile(null);
      }, 3000);
    },
    onError: (error: any) => {
      setProcessingStatus({ type: 'error', message: error.message || '处理失败' });
      setUploadProgress(0);
      setCurrentStage('');
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setProcessingStatus(null);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      setProcessingStatus({ type: 'info', message: '准备中...' });
      ingestMutation.mutate(selectedFile);
    }
  };

  const getTraceForDocument = (doc: Document) => {
    return traces?.find(t => {
      // metadata may contain source_hash or doc_hash directly
      if (t.metadata?.source_hash === doc.source_hash || t.metadata?.doc_hash === doc.source_hash) {
        return true;
      }
      // backend stores doc_id as "doc_" + 16-char prefix in load stage
      const loadStage = t.stages?.find((s: any) => s.stage === 'load');
      const docId = loadStage?.data?.doc_id;
      if (docId && doc.source_hash.startsWith(docId.replace('doc_', ''))) {
        return true;
      }
      // backend also stores full doc_hash in upsert stage image_store
      const upsertStage = t.stages?.find((s: any) => s.stage === 'upsert');
      const images = upsertStage?.data?.image_store?.images;
      if (images && images.some((img: any) => img.doc_hash === doc.source_hash)) {
        return true;
      }
      return false;
    });
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">上传并处理文档</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* File Input */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept=".pdf,.txt,.md,.docx"
                onChange={handleFileSelect}
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
              >
                选择文件
              </label>
              <p className="mt-2 text-sm text-gray-500">
                支持的文件格式：PDF、TXT、MD、DOCX
              </p>
            </div>

            {/* Selected File */}
            {selectedFile && (
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <FileText className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-xs text-gray-500">{formatNumber(selectedFile.size)} 字节</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedFile(null)}>
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Collection Input */}
            <Input
              label="集合名称"
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
              placeholder="default"
            />

            {/* Progress */}
            {(uploadProgress > 0 || currentStage) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{currentStage || '处理中...'}</span>
                  <span className="text-gray-900">{Math.round(uploadProgress)}%</span>
                </div>
                <Progress value={uploadProgress} />
              </div>
            )}

            {/* Status Message */}
            {processingStatus && (
              <Alert variant={processingStatus.type} icon={processingStatus.type === 'success' ? CheckCircle : processingStatus.type === 'error' ? XCircle : Loader2}>
                {processingStatus.message}
              </Alert>
            )}

            {/* Upload Button */}
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || ingestMutation.isPending}
              isLoading={ingestMutation.isPending}
              className="w-full"
            >
              开始处理
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Documents List */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">文档列表与处理历史</h2>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : documents && documents.length > 0 ? (
            <div className="space-y-4">
              {documents.map((doc) => {
                const trace = getTraceForDocument(doc);
                const timings = trace ? traceService.getStageTimings(trace) : [];

                return (
                  <div
                    key={doc.source_hash}
                    className="border border-gray-200 rounded-lg overflow-hidden"
                  >
                    {/* Document Header */}
                    <div className="p-4 bg-white border-b border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="h-5 w-5 text-primary-600 flex-shrink-0" />
                            <h3 className="font-medium text-gray-900 truncate">
                              {trace?.metadata?.source_path?.split('/').pop() || doc.source_path.split('/').pop()}
                            </h3>
                            <Badge variant="info">{doc.collection || 'default'}</Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span>{formatNumber(doc.chunk_count)} 个片段</span>
                            <span>{doc.image_count} 张图片</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Processing History */}
                    {trace ? (
                      <div className="p-4 bg-gray-50 space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Clock className="h-4 w-4" />
                            <span>处理时间：{formatTimestamp(trace.started_at)}</span>
                          </div>
                          <span className="text-gray-900 font-medium">
                            总耗时：{(trace.elapsed_ms ?? timings.reduce((s, t) => s + (t.elapsed_ms || 0), 0)).toFixed(0)} ms
                          </span>
                        </div>

                        {/* Horizontal Pipeline */}
                        {(() => {
                          const meaningfulStages = trace.stages?.filter((s: any) => (s.elapsed_ms || 0) > 0) || [];
                          const isExpanded = (stageName: string) =>
                            expandedStage?.docHash === doc.source_hash && expandedStage?.stageName === stageName;

                          const labelMap: Record<string, string> = {
                            load: '加载文档',
                            split: '文本分块',
                            transform: '片段优化',
                            embed: '向量编码',
                            upsert: '存储入库',
                          };
                          const iconMap: Record<string, any> = {
                            load: FileText,
                            split: Layers,
                            transform: Zap,
                            embed: Database,
                            upsert: CheckCircle,
                          };

                          return (
                            <div className="space-y-3">
                              {/* Pipeline nodes */}
                              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                                {meaningfulStages.map((stage: any, idx: number) => {
                                  const Icon = iconMap[stage.stage];
                                  const label = labelMap[stage.stage] || stage.stage;
                                  const active = isExpanded(stage.stage);

                                  return (
                                    <div key={stage.stage} className="flex items-center flex-shrink-0">
                                      {/* Connector */}
                                      {idx > 0 && (
                                        <div className="flex items-center mx-1">
                                          <div className="w-4 h-0.5 bg-gray-300" />
                                          <svg className="w-3 h-3 text-gray-400 -ml-1" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                      )}
                                      {/* Node */}
                                      <button
                                        onClick={() => {
                                          setSelectedEmbedTerm(null);
                                          setExpandedStage(active ? null : { docHash: doc.source_hash, stageName: stage.stage });
                                        }}
                                        className={`flex flex-col items-center px-3 py-2 rounded-lg border transition-all text-center min-w-[80px]
                                          ${active
                                            ? 'bg-primary-50 border-primary-400 ring-2 ring-primary-100'
                                            : 'bg-white border-gray-200 hover:border-primary-300 hover:shadow-sm'
                                          }`}
                                      >
                                        {Icon && <Icon className={`h-5 w-5 mb-1 ${active ? 'text-primary-600' : 'text-gray-500'}`} />}
                                        <span className={`text-xs font-medium ${active ? 'text-primary-700' : 'text-gray-700'}`}>
                                          {label}
                                        </span>
                                        <span className="text-xs text-gray-500 mt-0.5">
                                          {stage.elapsed_ms?.toFixed(0) || '—'} ms
                                        </span>
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Detail panel */}
                              {expandedStage?.docHash === doc.source_hash && (() => {
                                const stage = meaningfulStages.find((s: any) => s.stage === expandedStage.stageName);
                                if (!stage) return null;
                                return (
                                  <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                                    <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                                      <span className="text-sm font-medium text-gray-800">
                                        {labelMap[stage.stage] || stage.stage} — 阶段详情
                                      </span>
                                      <button
                                        onClick={() => setExpandedStage(null)}
                                        className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-200 transition-colors"
                                      >
                                        收起
                                      </button>
                                    </div>
                                    <div className="p-4">
                                      {(() => {
                                        const d = stage.data || {};
                                        switch (stage.stage) {
                                          case 'load':
                                            return (
                                              <div className="space-y-3 text-sm">
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                  <div className="bg-gray-50 rounded-lg p-3">
                                                    <p className="text-xs text-gray-500 mb-1">解析方法</p>
                                                    <p className="font-medium text-gray-800">{d.method || '—'}</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3">
                                                    <p className="text-xs text-gray-500 mb-1">文本长度</p>
                                                    <p className="font-medium text-gray-800">{formatNumber(d.text_length || 0)} 字符</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3">
                                                    <p className="text-xs text-gray-500 mb-1">图片数量</p>
                                                    <p className="font-medium text-gray-800">{d.image_count || 0} 张</p>
                                                  </div>
                                                </div>
                                                {d.text_preview && (
                                                  <div>
                                                    <p className="text-xs text-gray-500 mb-1">文本预览</p>
                                                    <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-700 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                                                      {d.text_preview}
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            );

                                          case 'split':
                                            return (
                                              <div className="space-y-3 text-sm">
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                  <div className="bg-gray-50 rounded-lg p-3">
                                                    <p className="text-xs text-gray-500 mb-1">分块方法</p>
                                                    <p className="font-medium text-gray-800">{d.method || '—'}</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3">
                                                    <p className="text-xs text-gray-500 mb-1">片段数量</p>
                                                    <p className="font-medium text-gray-800">{d.chunk_count || 0} 个</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3">
                                                    <p className="text-xs text-gray-500 mb-1">平均片段大小</p>
                                                    <p className="font-medium text-gray-800">{formatNumber(d.avg_chunk_size || 0)} 字符</p>
                                                  </div>
                                                </div>
                                                {d.chunks && d.chunks.length > 0 && (
                                                  <div>
                                                    <p className="text-xs text-gray-500 mb-1">片段列表（{d.chunks.length} 个）</p>
                                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                                      {d.chunks.map((chunk: any, i: number) => (
                                                        <div key={i} className="bg-gray-50 rounded-lg p-3 text-xs">
                                                          <div className="flex items-center justify-between mb-1">
                                                            <span className="font-medium text-gray-700">片段 {i + 1}</span>
                                                            <span className="text-gray-400">{chunk.char_len || chunk.text?.length || 0} 字符</span>
                                                          </div>
                                                          <p className="text-gray-600 line-clamp-3 leading-relaxed">{chunk.text || ''}</p>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            );

                                          case 'transform':
                                            return (
                                              <div className="space-y-3 text-sm">
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                                                    <p className="text-lg font-bold text-primary-600">{d.refined_by_llm || 0}</p>
                                                    <p className="text-xs text-gray-500 mt-0.5">LLM 优化片段</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                                                    <p className="text-lg font-bold text-primary-600">{d.enriched_by_llm || 0}</p>
                                                    <p className="text-xs text-gray-500 mt-0.5">LLM 增强片段</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                                                    <p className="text-lg font-bold text-primary-600">{d.refined_by_rule || 0}</p>
                                                    <p className="text-xs text-gray-500 mt-0.5">规则优化片段</p>
                                                  </div>
                                                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                                                    <p className="text-lg font-bold text-primary-600">{d.captioned_chunks || 0}</p>
                                                    <p className="text-xs text-gray-500 mt-0.5">图片描述片段</p>
                                                  </div>
                                                </div>
                                                {d.chunks && d.chunks.length > 0 && (
                                                  <div>
                                                    <p className="text-xs text-gray-500 mb-1">优化详情（展示前 3 个）</p>
                                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                                      {d.chunks.slice(0, 3).map((chunk: any, i: number) => (
                                                        <div key={i} className="bg-gray-50 rounded-lg p-3 text-xs">
                                                          <div className="flex items-center gap-2 mb-1.5">
                                                            <span className="font-medium text-gray-700">片段 {i + 1}</span>
                                                            {chunk.refined_by && (
                                                              <span className="px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 text-[10px]">优化：{chunk.refined_by}</span>
                                                            )}
                                                            {chunk.enriched_by && (
                                                              <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-700 text-[10px]">增强：{chunk.enriched_by}</span>
                                                            )}
                                                          </div>
                                                          {chunk.title && (
                                                            <p className="text-gray-800 font-medium mb-1">{chunk.title}</p>
                                                          )}
                                                          {chunk.summary && (
                                                            <p className="text-gray-500 line-clamp-2 mb-1">{chunk.summary}</p>
                                                          )}
                                                          {chunk.tags && chunk.tags.length > 0 && (
                                                            <div className="flex flex-wrap gap-1 mt-1">
                                                              {chunk.tags.map((tag: string, j: number) => (
                                                                <span key={j} className="px-1.5 py-0.5 rounded bg-gray-200 text-gray-600 text-[10px]">{tag}</span>
                                                              ))}
                                                            </div>
                                                          )}
                                                        </div>
                                                      ))}
                                                      {d.chunks.length > 3 && (
                                                        <p className="text-center text-xs text-gray-400 py-1">... 还有 {d.chunks.length - 3} 个片段</p>
                                                      )}
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            );

                                          case 'embed':
                                            return (
                                              <div className="space-y-3 text-sm">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                  <div className="bg-primary-50 rounded-lg p-3 border border-primary-100">
                                                    <div className="flex items-center gap-2 mb-2">
                                                      <Database className="h-4 w-4 text-primary-600" />
                                                      <span className="font-medium text-gray-800">语义编码（Dense）</span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mb-2">把文本转换成数字向量，用于理解含义、做相似度搜索</p>
                                                    <div className="flex gap-4">
                                                      <div>
                                                        <p className="text-lg font-bold text-primary-600">{d.dense_vector_count || 0}</p>
                                                        <p className="text-xs text-gray-500">片段编码完成</p>
                                                      </div>
                                                      <div>
                                                        <p className="text-lg font-bold text-primary-600">{d.dense_dimension || 0}D</p>
                                                        <p className="text-xs text-gray-500">向量维度</p>
                                                      </div>
                                                    </div>
                                                  </div>
                                                  <div className="bg-green-50 rounded-lg p-3 border border-green-100">
                                                    <div className="flex items-center gap-2 mb-2">
                                                      <Layers className="h-4 w-4 text-green-600" />
                                                      <span className="font-medium text-gray-800">关键词索引（Sparse）</span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mb-2">提取关键词并建立倒排索引，用于精确关键词匹配</p>
                                                    <div className="flex gap-4">
                                                      <div>
                                                        <p className="text-lg font-bold text-green-600">{d.sparse_doc_count || 0}</p>
                                                        <p className="text-xs text-gray-500">文档索引入库</p>
                                                      </div>
                                                      <div>
                                                        <p className="text-lg font-bold text-green-600">{d.successful_chunks || 0}</p>
                                                        <p className="text-xs text-gray-500">编码成功</p>
                                                      </div>
                                                    </div>
                                                  </div>
                                                </div>
                                                {d.failed_chunks > 0 && (
                                                  <div className="bg-red-50 rounded-lg p-3 border border-red-100 flex items-center gap-2 text-xs text-red-600">
                                                    <XCircle className="h-4 w-4" />
                                                    {d.failed_chunks} 个片段编码失败，可能影响检索效果
                                                  </div>
                                                )}
                                                {d.chunks && d.chunks.length > 0 && (
                                                  <div className="space-y-3">
                                                    {/* 关键词倒排索引 */}
                                                    {(() => {
                                                      const termMap: Record<string, Array<{ chunkIdx: number; chunkId: string; freq: number }>> = {};
                                                      d.chunks.forEach((chunk: any, idx: number) => {
                                                        chunk.top_terms?.forEach((t: any) => {
                                                          if (!termMap[t.term]) termMap[t.term] = [];
                                                          termMap[t.term].push({ chunkIdx: idx, chunkId: chunk.chunk_id || `片段${idx + 1}`, freq: t.freq });
                                                        });
                                                      });
                                                      const allTerms = Object.keys(termMap).sort();
                                                      return (
                                                        <div>
                                                          <p className="text-xs text-gray-500 mb-1.5">关键词索引（点击关键词查看所属片段）</p>
                                                          <div className="flex flex-wrap gap-1.5">
                                                            {allTerms.map(term => {
                                                              const isActive = selectedEmbedTerm === term;
                                                              const refs = termMap[term];
                                                              return (
                                                                <button
                                                                  key={term}
                                                                  onClick={() => setSelectedEmbedTerm(isActive ? null : term)}
                                                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] transition-all ${
                                                                    isActive
                                                                      ? 'bg-primary-600 text-white ring-2 ring-primary-200'
                                                                      : 'bg-primary-50 text-primary-700 hover:bg-primary-100'
                                                                  }`}
                                                                  title={`出现在 ${refs.length} 个片段中`}
                                                                >
                                                                  {term}
                                                                  <span className={`ml-1 ${isActive ? 'text-primary-200' : 'text-primary-400'}`}>
                                                                    {refs.reduce((s, r) => s + r.freq, 0)}
                                                                  </span>
                                                                </button>
                                                              );
                                                            })}
                                                          </div>
                                                          {selectedEmbedTerm && termMap[selectedEmbedTerm] && (
                                                            <div className="mt-2 bg-primary-50 rounded-lg p-3 border border-primary-100">
                                                              <div className="flex items-center justify-between mb-2">
                                                                <span className="text-sm font-medium text-primary-800">
                                                                  「{selectedEmbedTerm}」出现在以下片段：
                                                                </span>
                                                                <button
                                                                  onClick={() => setSelectedEmbedTerm(null)}
                                                                  className="text-xs text-primary-500 hover:text-primary-700 px-2 py-0.5 rounded hover:bg-primary-100 transition-colors"
                                                                >
                                                                  清除选择
                                                                </button>
                                                              </div>
                                                              <div className="space-y-1.5">
                                                                {termMap[selectedEmbedTerm].map((ref, idx) => (
                                                                  <div key={idx} className="flex items-center gap-3 text-xs">
                                                                    <span className="px-2 py-0.5 rounded bg-white text-primary-700 font-medium border border-primary-200">
                                                                      片段 {ref.chunkIdx + 1}
                                                                    </span>
                                                                    <span className="font-mono text-gray-500 truncate max-w-[200px]">
                                                                      {ref.chunkId}
                                                                    </span>
                                                                    <span className="text-gray-400 ml-auto">
                                                                      出现 {ref.freq} 次
                                                                    </span>
                                                                  </div>
                                                                ))}
                                                              </div>
                                                            </div>
                                                          )}
                                                        </div>
                                                      );
                                                    })()}

                                                    {/* 按片段视图 */}
                                                    <div>
                                                      <p className="text-xs text-gray-500 mb-1">各片段提取的关键词 Top 5</p>
                                                      <div className="space-y-2 max-h-64 overflow-y-auto">
                                                        {d.chunks.map((chunk: any, i: number) => (
                                                          <div key={i} className="bg-gray-50 rounded-lg p-3 text-xs">
                                                            <div className="flex items-center gap-2 mb-1.5">
                                                              <span className="font-medium text-gray-700">片段 {i + 1}</span>
                                                              <span className="font-mono text-gray-400 text-[10px] truncate max-w-[180px]">{chunk.chunk_id || ''}</span>
                                                              <span className="text-gray-400 ml-auto">{chunk.char_len || 0} 字符</span>
                                                            </div>
                                                            {chunk.top_terms && (
                                                              <div className="flex flex-wrap gap-1">
                                                                {chunk.top_terms.map((t: any, j: number) => (
                                                                  <button
                                                                    key={j}
                                                                    onClick={() => setSelectedEmbedTerm(t.term)}
                                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] transition-colors ${
                                                                      selectedEmbedTerm === t.term
                                                                        ? 'bg-primary-600 text-white'
                                                                        : 'bg-white text-primary-700 border border-primary-100 hover:border-primary-300'
                                                                    }`}
                                                                  >
                                                                    {t.term}
                                                                    <span className={`ml-1 ${selectedEmbedTerm === t.term ? 'text-primary-200' : 'text-primary-400'}`}>{t.freq}</span>
                                                                  </button>
                                                                ))}
                                                              </div>
                                                            )}
                                                          </div>
                                                        ))}
                                                      </div>
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            );

                                          case 'upsert':
                                            return (
                                              <div className="space-y-3 text-sm">
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                  {d.dense_store && (
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                      <div className="flex items-center gap-2 mb-2">
                                                        <Database className="h-4 w-4 text-primary-600" />
                                                        <span className="font-medium text-gray-800">密集向量存储</span>
                                                      </div>
                                                      <div className="space-y-1 text-xs">
                                                        <div className="flex justify-between"><span className="text-gray-500">后端</span><span>{d.dense_store.backend}</span></div>
                                                        <div className="flex justify-between"><span className="text-gray-500">集合</span><span>{d.dense_store.collection}</span></div>
                                                        <div className="flex justify-between"><span className="text-gray-500">存储数量</span><span className="font-semibold">{d.dense_store.count}</span></div>
                                                      </div>
                                                    </div>
                                                  )}
                                                  {d.sparse_store && (
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                      <div className="flex items-center gap-2 mb-2">
                                                        <Layers className="h-4 w-4 text-green-600" />
                                                        <span className="font-medium text-gray-800">稀疏索引存储</span>
                                                      </div>
                                                      <div className="space-y-1 text-xs">
                                                        <div className="flex justify-between"><span className="text-gray-500">后端</span><span>{d.sparse_store.backend}</span></div>
                                                        <div className="flex justify-between"><span className="text-gray-500">集合</span><span>{d.sparse_store.collection}</span></div>
                                                        <div className="flex justify-between"><span className="text-gray-500">存储数量</span><span className="font-semibold">{d.sparse_store.count}</span></div>
                                                      </div>
                                                    </div>
                                                  )}
                                                  {d.image_store && (
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                      <div className="flex items-center gap-2 mb-2">
                                                        <FileText className="h-4 w-4 text-orange-500" />
                                                        <span className="font-medium text-gray-800">图片存储</span>
                                                      </div>
                                                      <div className="space-y-1 text-xs">
                                                        <div className="flex justify-between"><span className="text-gray-500">后端</span><span>{d.image_store.backend}</span></div>
                                                        <div className="flex justify-between"><span className="text-gray-500">图片数量</span><span className="font-semibold">{d.image_store.count}</span></div>
                                                      </div>
                                                    </div>
                                                  )}
                                                </div>
                                                {d.chunk_mapping && d.chunk_mapping.length > 0 && (
                                                  <div>
                                                    <p className="text-xs text-gray-500 mb-1">Chunk 映射关系（{d.chunk_mapping.length} 条）</p>
                                                    <div className="bg-gray-50 rounded-lg overflow-hidden">
                                                      <table className="w-full text-xs">
                                                        <thead>
                                                          <tr className="bg-gray-100 text-gray-600">
                                                            <th className="text-left px-3 py-1.5 font-medium">Chunk ID</th>
                                                            <th className="text-left px-3 py-1.5 font-medium">Vector ID</th>
                                                            <th className="text-left px-3 py-1.5 font-medium">存储</th>
                                                          </tr>
                                                        </thead>
                                                        <tbody>
                                                          {d.chunk_mapping.map((m: any, i: number) => (
                                                            <tr key={i} className="border-t border-gray-200">
                                                              <td className="px-3 py-1.5 font-mono text-gray-700 truncate max-w-[150px]">{m.chunk_id}</td>
                                                              <td className="px-3 py-1.5 font-mono text-gray-500 truncate max-w-[150px]">{m.vector_id}</td>
                                                              <td className="px-3 py-1.5 text-gray-600">{m.store}</td>
                                                            </tr>
                                                          ))}
                                                        </tbody>
                                                      </table>
                                                    </div>
                                                  </div>
                                                )}
                                                {d.image_store?.images && d.image_store.images.length > 0 && (
                                                  <div>
                                                    <p className="text-xs text-gray-500 mb-1">图片列表</p>
                                                    <div className="flex flex-wrap gap-2">
                                                      {d.image_store.images.map((img: any, i: number) => (
                                                        <div key={i} className="bg-gray-50 rounded-lg p-2 text-xs">
                                                          <p className="font-mono text-gray-700 truncate max-w-[180px]">{img.image_id}</p>
                                                          <p className="text-gray-500 mt-0.5">第 {img.page} 页</p>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            );

                                          default:
                                            return (
                                              <pre className="text-xs bg-gray-50 rounded p-3 overflow-auto max-h-64">
                                                {JSON.stringify(d, null, 2)}
                                              </pre>
                                            );
                                        }
                                      })()}
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="p-4 bg-gray-50 text-sm text-gray-500 flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        暂无处理历史记录
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">尚未处理任何文档</p>
              <p className="text-sm text-gray-500 mt-1">
                请上传 PDF、TXT、MD 或 DOCX 文件，然后点击"开始处理"
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
