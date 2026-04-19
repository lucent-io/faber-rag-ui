import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryService, traceService, dataService, evaluationService } from '@/services/api';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ExpandableCard } from '@/components/ui/ExpandableCard';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { MetricCard } from '@/components/ui/MetricCard';
import {
  Search, HelpCircle, XCircle, FileText,
  Database, Layers, Merge, ArrowUpDown, Scale, ChevronDown, ChevronRight,
} from 'lucide-react';
import { formatTimestamp } from '@/utils/date';
import { formatDuration } from '@/utils/number';
import { MarkdownContent } from '@/components/MarkdownContent';

const STAGE_ICONS: Record<string, any> = {
  query_processing: Search,
  dense_retrieval: Database,
  sparse_retrieval: Layers,
  fusion: Merge,
  rerank: ArrowUpDown,
};

export function Query() {
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState('default');
  const [topK, setTopK] = useState(10);
  const [useRerank, setUseRerank] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [traceKeyword, setTraceKeyword] = useState('');
  const [expandedTraces, setExpandedTraces] = useState<Set<string>>(new Set());
  const [evaluationAnswers, setEvaluationAnswers] = useState<Record<string, string>>({});

  const queryClient = useQueryClient();

  const [queryHistory, setQueryHistory] = useState<Array<{ query: string; text: string; timestamp: string }>>(() => {
    try {
      const raw = localStorage.getItem('faber_query_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const queryMutation = useMutation({
    mutationFn: () => queryService.query(query, topK, collection),
    onSuccess: (result) => {
      if (!result.is_error && result.text) {
        setQueryHistory(prev => {
          const next = [
            { query, text: result.text, timestamp: new Date().toISOString() },
            ...prev.filter(h => h.query !== query).slice(0, 19),
          ];
          localStorage.setItem('faber_query_history', JSON.stringify(next));
          return next;
        });
      }
    },
  });

  const { data: allQueryTraces } = useQuery({
    queryKey: ['traces', 'query'],
    queryFn: () => traceService.listTraces('query', 100),
  });

  const { data: allDocuments } = useQuery({
    queryKey: ['data', 'documents'],
    queryFn: () => dataService.listDocuments(),
  });

  const { data: ingestionTraces } = useQuery({
    queryKey: ['traces', 'ingestion'],
    queryFn: () => traceService.listTraces('ingestion'),
  });

  const evaluateMutation = useMutation({
    mutationFn: ({ queryText, meta, userAnswer }: {
      queryText: string;
      meta: Record<string, any>;
      userAnswer: string;
    }) => evaluationService.evaluateSingleTrace(queryText, meta, userAnswer),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traces', 'query'] });
    },
  });

  const traces = allQueryTraces?.filter(t =>
    !traceKeyword ||
    t.metadata?.query?.toLowerCase().includes(traceKeyword.toLowerCase())
  );

  // Build map from temp source_path to original document name
  const sourcePathToName = useMemo(() => {
    const map: Record<string, string> = {};
    if (!allDocuments || !ingestionTraces) return map;
    for (const doc of allDocuments) {
      const trace = ingestionTraces.find((t: any) => {
        if (t.metadata?.source_hash === doc.source_hash || t.metadata?.doc_hash === doc.source_hash) return true;
        const loadStage = t.stages?.find((s: any) => s.stage === 'load');
        const docId = loadStage?.data?.doc_id;
        if (docId && doc.source_hash.startsWith(docId.replace('doc_', ''))) return true;
        const upsertStage = t.stages?.find((s: any) => s.stage === 'upsert');
        const images = upsertStage?.data?.image_store?.images;
        if (images && images.some((img: any) => img.doc_hash === doc.source_hash)) return true;
        return false;
      });
      if (trace?.metadata?.source_path) {
        map[doc.source_path] = trace.metadata.source_path;
        const basename = doc.source_path.split('/').pop();
        if (basename) map[basename] = trace.metadata.source_path;
      }
    }
    return map;
  }, [allDocuments, ingestionTraces]);

  const processedText = useMemo(() => {
    if (!queryMutation.data?.text) return '';
    let text = queryMutation.data.text;
    for (const [path, name] of Object.entries(sourcePathToName)) {
      const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(escaped, 'g'), name);
    }
    return text;
  }, [queryMutation.data?.text, sourcePathToName]);

  const handleQuery = () => {
    if (query.trim()) {
      queryMutation.mutate();
    }
  };

  const handleToggleTrace = (traceId: string) => {
    const next = new Set(expandedTraces);
    if (next.has(traceId)) next.delete(traceId);
    else next.add(traceId);
    setExpandedTraces(next);
  };

  const handleEvaluate = (traceId: string, queryText: string, meta: Record<string, any>) => {
    const answer = evaluationAnswers[traceId];
    if (!answer) return;
    evaluateMutation.mutate({ queryText, meta, userAnswer: answer });
  };

  return (
    <div className="space-y-6">
      {/* Help Documentation */}
      <ExpandableCard
        title={
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary-600" />
            <span>如何使用智能查询</span>
          </div>
        }
        defaultExpanded={false}
      >
        <QueryHelp />
      </ExpandableCard>

      {/* Query Input */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">查询输入</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            label="输入查询内容"
            rows={4}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="请输入您的问题，例如：工厂的生产流程是什么？"
          />

          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            {showAdvanced ? '隐藏' : '显示'}高级选项
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <Input
                label="集合名称"
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
                placeholder="default"
              />
              <Input
                label="返回结果数量"
                type="number"
                min={1}
                max={50}
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
              />
              <div className="md:col-span-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useRerank}
                    onChange={(e) => setUseRerank(e.target.checked)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium text-gray-700">启用重排序</span>
                </label>
                <p className="text-xs text-gray-500 mt-1 ml-6">
                  启用重排序可以提高结果质量，但会增加响应时间
                </p>
              </div>
            </div>
          )}

          <Button
            onClick={handleQuery}
            isLoading={queryMutation.isPending}
            disabled={!query.trim()}
            className="w-full"
            size="lg"
            icon={Search}
          >
            开始查询
          </Button>
        </CardContent>
      </Card>

      {/* Query Result */}
      {queryMutation.data && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-semibold">智能检索结果</h2>
            </div>
          </CardHeader>
          <CardContent>
            {queryMutation.data.is_error ? (
              <Alert variant="error" icon={XCircle}>
                {queryMutation.data.text || '查询失败'}
              </Alert>
            ) : (
              <div className="bg-gray-50/80 p-5 rounded-xl border border-gray-100">
                <MarkdownContent content={processedText} />
              </div>
            )}

            {/* 查询处理阶段 */}
            {(() => {
              const currentTrace = allQueryTraces?.find(
                (t) => t.metadata?.query === query && t.trace_type === 'query'
              );
              if (!currentTrace?.stages?.length) return null;
              const totalMs = currentTrace.elapsed_ms || currentTrace.stages.reduce((s, st) => s + (st.elapsed_ms || 0), 0);
              return (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">处理阶段详情</span>
                    <span className="text-gray-500">总耗时: {totalMs.toFixed(0)} ms</span>
                  </div>
                  <div className="space-y-2">
                    {currentTrace.stages.map((stage, idx) => {
                      const pct = totalMs > 0 ? Math.min(((stage.elapsed_ms || 0) / totalMs) * 100, 100) : 0;
                      return (
                        <div key={idx} className="bg-white rounded-lg border border-gray-200 p-3">
                          <div className="flex items-center justify-between text-sm mb-1.5">
                            <span className="font-medium text-gray-700">{stage.stage}</span>
                            <span className="text-gray-500">{stage.elapsed_ms?.toFixed(0) || '—'} ms</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-1.5">
                            <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <ExpandableCard
              title="查看原始响应 (JSON)"
              className="mt-4"
              defaultExpanded={false}
            >
              <pre className="text-xs bg-gray-100 p-3 rounded overflow-auto max-h-96">
                {JSON.stringify(queryMutation.data.raw || queryMutation.data, null, 2)}
              </pre>
            </ExpandableCard>
          </CardContent>
        </Card>
      )}

      {/* Query History — 合并 QueryTraces 完整功能 */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">查询历史</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="搜索查询关键词"
            value={traceKeyword}
            onChange={(e) => setTraceKeyword(e.target.value)}
            placeholder="输入关键词过滤查询..."
          />

          {traces && traces.length > 0 ? (
            <div className="space-y-4">
              {traces.map((trace) => {
                const isExpanded = expandedTraces.has(trace.trace_id);
                const timings = traceService.getStageTimings(trace);
                const timingsByName = Object.fromEntries(timings.map(t => [t.stage_name, t]));

                const denseData = timingsByName.dense_retrieval?.data || {};
                const sparseData = timingsByName.sparse_retrieval?.data || {};
                const fusionData = timingsByName.fusion?.data || {};
                const rerankData = timingsByName.rerank?.data || {};

                const denseCount = denseData.result_count || 0;
                const sparseCount = sparseData.result_count || 0;
                const fusionCount = fusionData.result_count || (denseCount + sparseCount);
                const rerankCount = rerankData.output_count || 0;

                const qText = trace.metadata?.query || '—';
                const source = trace.metadata?.source || 'unknown';
                const qTopK = trace.metadata?.top_k || 10;

                const tQuery = (qText).trim().toLowerCase();
                const historyItem = queryHistory.find(h => h.query.trim().toLowerCase() === tQuery);

                return (
                  <div key={trace.trace_id} className="border border-gray-200 rounded-lg overflow-hidden">
                    {/* Header */}
                    <div
                      className="p-4 bg-white border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => handleToggleTrace(trace.trace_id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Search className="h-5 w-5 text-primary-600 flex-shrink-0" />
                            <h3 className="font-medium text-gray-900 line-clamp-1">"{qText}"</h3>
                            <Badge variant="info">{source === 'mcp' ? 'Direct' : 'API'}</Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span>Top-K: {qTopK}</span>
                            <span>{formatTimestamp(trace.started_at)}</span>
                            <span className="font-medium">{formatDuration(trace.elapsed_ms || 0)}</span>
                          </div>
                        </div>
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5 text-gray-400 ml-2 flex-shrink-0" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-gray-400 ml-2 flex-shrink-0" />
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    {isExpanded && (
                      <div className="p-4 bg-gray-50 space-y-4">
                        {/* Metrics */}
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          <MetricCard label="Dense Hits" value={denseCount} />
                          <MetricCard label="Sparse Hits" value={sparseCount} />
                          <MetricCard label="Fused" value={fusionCount} />
                          <MetricCard label="After Rerank" value={rerankCount || '—'} />
                          <MetricCard label="Total Time" value={formatDuration(trace.elapsed_ms || 0)} />
                        </div>

                        {/* Diagnostics */}
                        {(denseData.error || sparseData.error || (denseCount === 0 && sparseCount === 0)) && (
                          <Alert variant="warning">
                            {denseData.error && <p>Dense Retrieval 失败: {denseData.error}</p>}
                            {sparseData.error && <p>Sparse Retrieval 失败: {sparseData.error}</p>}
                            {!denseData.error && !sparseData.error && denseCount === 0 && sparseCount === 0 && (
                              <p>未找到结果。集合可能为空，或者查询与任何索引内容不匹配。</p>
                            )}
                          </Alert>
                        )}

                        {/* Cached Result */}
                        {historyItem?.text && (
                          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                            <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                              <span className="text-xs font-medium text-gray-600">检索结果</span>
                              <span className="text-[10px] text-gray-400">{historyItem.text.length} 字符</span>
                            </div>
                            <div className="p-3 text-xs text-gray-700 line-clamp-6 leading-relaxed whitespace-pre-wrap">
                              {historyItem.text}
                            </div>
                          </div>
                        )}

                        {/* Stages */}
                        {timings.length > 0 && (
                          <div className="space-y-3">
                            {timings.map((timing) => {
                              const Icon = STAGE_ICONS[timing.stage_name];
                              return (
                                <ExpandableCard
                                  key={timing.stage_name}
                                  title={
                                    <div className="flex items-center gap-2">
                                      {Icon && <Icon className="h-4 w-4" />}
                                      <span className="capitalize">{timing.stage_name.replace('_', ' ')}</span>
                                      <span className="text-gray-500">({formatDuration(timing.elapsed_ms)})</span>
                                    </div>
                                  }
                                  defaultExpanded={false}
                                >
                                  <StageContent stage={timing} />
                                </ExpandableCard>
                              );
                            })}
                          </div>
                        )}

                        {/* Ragas Evaluation */}
                        <div className="border-t border-gray-200 pt-4">
                          <h4 className="font-medium text-gray-900 mb-3">Ragas 评估</h4>
                          <div className="space-y-3">
                            <Textarea
                              label="生成的回答"
                              rows={3}
                              value={evaluationAnswers[trace.trace_id] || ''}
                              onChange={(e) => setEvaluationAnswers(prev => ({
                                ...prev,
                                [trace.trace_id]: e.target.value,
                              }))}
                              placeholder="请输入系统生成的回答..."
                            />
                            <Button
                              onClick={() => handleEvaluate(trace.trace_id, qText, trace.metadata || {})}
                              disabled={!evaluationAnswers[trace.trace_id] || evaluateMutation.isPending}
                              isLoading={evaluateMutation.isPending}
                            >
                              <Scale className="h-4 w-4 mr-2" />
                              Ragas 评估
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">暂无查询追踪</p>
              <p className="text-sm text-gray-500 mt-1">请先运行查询！</p>
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}

function StageContent({ stage }: { stage: any }) {
  const data = stage.data;

  if (stage.stage_name === 'query_processing') {
    return (
      <div className="space-y-2 text-sm">
        <div>
          <span className="text-gray-600">Original Query:</span>
          <p className="text-gray-900 mt-1">{data.original_query || '—'}</p>
        </div>
        <div>
          <span className="text-gray-600">Method:</span>
          <code className="bg-gray-200 px-2 py-0.5 rounded text-xs">{data.method || '—'}</code>
        </div>
        {data.keywords && data.keywords.length > 0 && (
          <div>
            <span className="text-gray-600">Keywords:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {data.keywords.map((kw: string, i: number) => (
                <Badge key={i} variant="info">{kw}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (['dense_retrieval', 'sparse_retrieval', 'fusion', 'rerank'].includes(stage.stage_name)) {
    const chunks = data.chunks || [];
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
          <div>
            <span className="text-gray-600">Method:</span>
            <p className="font-medium">{data.method || '—'}</p>
          </div>
          <div>
            <span className="text-gray-600">Results:</span>
            <p className="font-medium">{data.result_count || data.output_count || chunks.length}</p>
          </div>
          {data.provider && (
            <div>
              <span className="text-gray-600">Provider:</span>
              <p className="font-medium">{data.provider}</p>
            </div>
          )}
        </div>
        {chunks.length > 0 && (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {chunks.slice(0, 5).map((chunk: any, i: number) => (
              <div key={i} className="bg-white p-2 rounded border border-gray-200 text-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-600">#{i + 1}</span>
                  <span className="text-xs text-gray-500">
                    Score: {chunk.score?.toFixed(4) || '—'}
                  </span>
                </div>
                <p className="line-clamp-2 text-gray-700">{chunk.text || '—'}</p>
              </div>
            ))}
            {chunks.length > 5 && (
              <p className="text-center text-sm text-gray-500">
                还有 {chunks.length - 5} 个结果...
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto max-h-48">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

function QueryHelp() {
  return (
    <div className="space-y-5 text-sm text-gray-700">
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">智能查询是什么？</h4>
        <p>
          智能查询功能让你直接向知识库提问，系统会自动检索相关资料并给出带引用的回答。
          底层使用混合检索（语义 + 关键词），帮助你快速找到知识库中的答案。
        </p>
      </section>

      <section>
        <h4 className="font-semibold text-gray-900 mb-1">1. 查询输入</h4>
        <p className="mb-2">在输入框中输入你的问题，例如：</p>
        <ul className="list-disc list-inside space-y-1 text-gray-600">
          <li>"工厂的安全规范有哪些？"</li>
          <li>"产品 QA 流程的详细步骤是什么？"</li>
          <li>"仓库管理的注意事项有哪些？"</li>
        </ul>
      </section>

      <section>
        <h4 className="font-semibold text-gray-900 mb-1">2. 高级选项</h4>
        <ul className="list-disc list-inside space-y-1 text-gray-600">
          <li><strong>集合名称</strong>：限定搜索的知识库集合，默认 "default"。</li>
          <li><strong>返回结果数量</strong>：控制返回多少条检索片段，默认 10 条。</li>
          <li><strong>启用重排序</strong>：开启后会对检索结果二次排序，结果更精准但耗时更长。</li>
        </ul>
      </section>

      <section>
        <h4 className="font-semibold text-gray-900 mb-1">3. 结果解读</h4>
        <p className="mb-2">查询成功后，系统会展示：</p>
        <ul className="list-disc list-inside space-y-1 text-gray-600">
          <li><strong>检索结果</strong>：带引用的 Markdown 格式化回答，可直接阅读。</li>
          <li><strong>来源引用</strong>：回答底部列出所有参考来源及页码。</li>
          <li><strong>处理阶段</strong>：初始化、搜索、重排序、构建响应等各阶段耗时。</li>
        </ul>
      </section>

      <section>
        <h4 className="font-semibold text-gray-900 mb-1">4. 查询历史</h4>
        <p>
          页面下方会展示所有查询历史，点击每条记录可展开查看详细信息，
          包括检索到的片段数量、各阶段耗时，以及检索结果原文。
        </p>
      </section>

      <section>
        <h4 className="font-semibold text-gray-900 mb-1">5. 操作步骤</h4>
        <ol className="list-decimal list-inside space-y-1 text-gray-600">
          <li>确保已在"文档处理"页面上传并处理过文档。</li>
          <li>在输入框中输入问题，点击 <strong>开始查询</strong>。</li>
          <li>查看检索结果和引用来源。</li>
          <li>如需更精准的搜索，可在高级选项中调整参数。</li>
          <li>如果查不到结果，去"数据浏览"确认文档是否已入库。</li>
        </ol>
      </section>
    </div>
  );
}
