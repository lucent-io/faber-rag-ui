import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { traceService, evaluationService } from '@/services/api';
import { Card, CardContent } from '@/components/ui/Card';
import { ExpandableCard } from '@/components/ui/ExpandableCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Textarea } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { MetricCard } from '@/components/ui/MetricCard';
import { Search, Database, Layers, Merge, ArrowUpDown, Scale, ChevronDown, ChevronRight } from 'lucide-react';
import { formatTimestamp } from '@/utils/date';
import { formatDuration } from '@/utils/number';

const STAGE_ICONS: Record<string, any> = {
  query_processing: Search,
  dense_retrieval: Database,
  sparse_retrieval: Layers,
  fusion: Merge,
  rerank: ArrowUpDown,
};

export function QueryTraces() {
  const [keyword, setKeyword] = useState('');
  const [expandedTraces, setExpandedTraces] = useState<Set<string>>(new Set());
  const [evaluationAnswers, setEvaluationAnswers] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  const { data: allTraces } = useQuery({
    queryKey: ['traces', 'query'],
    queryFn: () => traceService.listTraces('query', 100),
  });

  const evaluateMutation = useMutation({
    mutationFn: ({ query, meta, userAnswer }: {
      query: string;
      meta: Record<string, any>;
      userAnswer: string;
    }) => evaluationService.evaluateSingleTrace(query, meta, userAnswer),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traces', 'query'] });
    },
  });

  const traces = allTraces?.filter(t =>
    !keyword ||
    t.metadata?.query?.toLowerCase().includes(keyword.toLowerCase())
  );

  const handleToggleTrace = (traceId: string) => {
    const newExpanded = new Set(expandedTraces);
    if (newExpanded.has(traceId)) {
      newExpanded.delete(traceId);
    } else {
      newExpanded.add(traceId);
    }
    setExpandedTraces(newExpanded);
  };

  const handleEvaluate = (traceId: string, query: string, meta: Record<string, any>) => {
    const answer = evaluationAnswers[traceId];
    if (!answer) return;
    evaluateMutation.mutate({ query, meta, userAnswer: answer });
  };

  return (
    <div className="space-y-6">
      {/* Search */}
      <Card>
        <CardContent className="py-4">
          <Input
            label="搜索查询关键词"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="输入关键词过滤查询..."
          />
        </CardContent>
      </Card>

      {/* Query History */}
      <div>
        <h2 className="text-lg font-semibold mb-4">查询历史 ({traces?.length || 0})</h2>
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

              const query = trace.metadata?.query || '—';
              const source = trace.metadata?.source || 'unknown';
              const topK = trace.metadata?.top_k || 10;

              return (
                <Card key={trace.trace_id} className="overflow-hidden">
                  {/* Header */}
                  <div
                    className="p-4 bg-white border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => handleToggleTrace(trace.trace_id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Search className="h-5 w-5 text-primary-600 flex-shrink-0" />
                          <h3 className="font-medium text-gray-900 line-clamp-1">
                            "{query}"
                          </h3>
                          <Badge variant="info">{source === 'mcp' ? 'MCP' : 'API'}</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>Top-K: {topK}</span>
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
                            onClick={() => handleEvaluate(trace.trace_id, query, trace.metadata)}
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
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">暂无查询追踪</p>
                <p className="text-sm text-gray-500 mt-1">请先运行查询！</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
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
