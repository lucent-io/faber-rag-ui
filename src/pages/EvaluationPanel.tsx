import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { evaluationService } from '@/services/api';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Alert } from '@/components/ui/Alert';
import { MetricCard } from '@/components/ui/MetricCard';
import { ExpandableCard } from '@/components/ui/ExpandableCard';
import { Badge } from '@/components/ui/Badge';
import { Scale, PlayCircle, Clock, AlertTriangle, FileText, HelpCircle, Braces } from 'lucide-react';
import { formatDuration } from '@/utils/number';
import { EvaluationReport } from '@/types';

const CUSTOM_TEMPLATE = JSON.stringify({
  test_cases: [
    {
      query: 'Azure 模型怎么配置？',
      expected_sources: ['Azure部署指南.pdf'],
    },
    {
      query: 'API Key 错误时会返回什么状态码？',
      expected_chunk_ids: ['请替换为数据浏览页面中的真实 chunk ID'],
    },
  ],
}, null, 2);

const RAGAS_TEMPLATE = JSON.stringify({
  test_cases: [
    {
      query: 'Azure 模型怎么配置？',
      reference_answer: '在 settings.yaml 中填写 provider、model、base_url 和 api_key。',
    },
  ],
}, null, 2);

function validateTestSet(content: string, backend: string): string | null {
  if (!content.trim()) return '请上传或粘贴 Golden Test Set JSON。';

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    return `JSON 格式错误：${error instanceof Error ? error.message : '无法解析'}`;
  }

  const cases = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { test_cases?: unknown }).test_cases)
      ? (parsed as { test_cases: unknown[] }).test_cases
      : null;

  if (!cases || cases.length === 0) {
    return 'JSON 必须是非空数组，或包含非空 test_cases 数组。';
  }

  for (let index = 0; index < cases.length; index += 1) {
    const testCase = cases[index];
    if (!testCase || typeof testCase !== 'object') {
      return `第 ${index + 1} 道题必须是 JSON 对象。`;
    }
    const record = testCase as Record<string, unknown>;
    if (typeof record.query !== 'string' || !record.query.trim()) {
      return `第 ${index + 1} 道题缺少非空 query。`;
    }
    if (backend === 'custom') {
      const ids = record.expected_chunk_ids;
      const sources = record.expected_sources;
      const hasIds = typeof ids === 'string' || (Array.isArray(ids) && ids.length > 0);
      const hasSources = typeof sources === 'string' || (Array.isArray(sources) && sources.length > 0);
      if (!hasIds && !hasSources) {
        return `第 ${index + 1} 道题需要 expected_chunk_ids 或 expected_sources。`;
      }
    }
  }

  return null;
}

function getRequestError(error: unknown): string {
  const responseDetail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof responseDetail === 'string') return responseDetail;
  return error instanceof Error ? error.message : '评估请求失败，请检查后端日志。';
}

export function EvaluationPanel() {
  const [backend, setBackend] = useState('ragas');
  const [topK, setTopK] = useState(10);
  const [collection, setCollection] = useState('');
  const [userAnswers] = useState<Record<number, string>>({});
  const [testSetContent, setTestSetContent] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [validationError, setValidationError] = useState('');

  const queryClient = useQueryClient();

  const { data: history } = useQuery({
    queryKey: ['evaluation', 'history'],
    queryFn: () => evaluationService.getHistory(10),
  });

  const runEvaluationMutation = useMutation({
    mutationFn: () =>
      evaluationService.runEvaluation(
        backend,
        '',
        topK,
        collection || undefined,
        userAnswers,
        testSetContent,
      ),
    onSuccess: () => {
      setValidationError('');
      queryClient.invalidateQueries({ queryKey: ['evaluation', 'history'] });
    },
  });

  const handleRunEvaluation = () => {
    const error = validateTestSet(testSetContent, backend);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError('');
    runEvaluationMutation.mutate();
  };

  const handleUseTemplate = () => {
    setInputMode('paste');
    setUploadedFileName('');
    setTestSetContent(backend === 'custom' ? CUSTOM_TEMPLATE : RAGAS_TEMPLATE);
    setValidationError('');
  };

  return (
    <div className="space-y-6">
      {/* Help Documentation */}
      <ExpandableCard
        title={
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary-600" />
            <span>如何使用评估功能</span>
          </div>
        }
        defaultExpanded={false}
      >
        <EvaluationHelp backend={backend} />
      </ExpandableCard>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">配置</h2>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              label="评估后端"
              value={backend}
              onChange={(e) => {
                setBackend(e.target.value);
                setValidationError('');
              }}
              options={[
                { value: 'ragas', label: 'Ragas' },
                { value: 'custom', label: 'Custom' },
                { value: 'composite', label: 'Composite' },
              ]}
            />
            <Input
              label="Top-K（返回数量）"
              type="number"
              min={1}
              max={50}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
            />
            <Input
              label="集合（可选）"
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
              placeholder="default"
            />
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    checked={inputMode === 'upload'}
                    onChange={() => setInputMode('upload')}
                    className="h-4 w-4 text-primary-600"
                  />
                  上传 JSON 文件
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="radio"
                    checked={inputMode === 'paste'}
                    onChange={() => setInputMode('paste')}
                    className="h-4 w-4 text-primary-600"
                  />
                  直接粘贴 JSON
                </label>
              </div>
              <Button variant="ghost" size="sm" icon={Braces} onClick={handleUseTemplate}>
                填入 {backend === 'custom' ? 'Custom' : 'Ragas'} 示例
              </Button>
            </div>
            {inputMode === 'upload' ? (
              <div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-sm text-gray-700">
                    <FileText className="h-4 w-4 text-gray-500" />
                    选择文件
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadedFileName(file.name);
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          setTestSetContent(event.target?.result as string);
                          setValidationError('');
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </label>
                  {uploadedFileName && (
                    <span className="text-sm text-gray-600">{uploadedFileName}</span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  选择 JSON 格式的考题文件，系统会自动读取并评估
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  JSON 考题内容
                </label>
                <textarea
                  value={testSetContent}
                  onChange={(e) => {
                    setTestSetContent(e.target.value);
                    setValidationError('');
                  }}
                  placeholder={backend === 'custom' ? CUSTOM_TEMPLATE : RAGAS_TEMPLATE}
                  className="w-full h-40 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-mono"
                />
              </div>
            )}
          </div>
          {backend === 'custom' && (
            <Alert variant="success" className="mt-4" title="Custom Evaluator 已可用">
              每道题提供 <code>expected_sources</code>（来源文件名，更容易准备）或
              <code> expected_chunk_ids</code>（精确到片段）。系统会计算 Hit Rate 和 MRR，不调用评估模型。
            </Alert>
          )}
          {validationError && (
            <Alert variant="error" icon={AlertTriangle} className="mt-4" title="数据集无法运行">
              {validationError}
            </Alert>
          )}
          {runEvaluationMutation.isError && !validationError && (
            <Alert variant="error" icon={AlertTriangle} className="mt-4" title="评估失败">
              {getRequestError(runEvaluationMutation.error)}
            </Alert>
          )}
          <Button
            onClick={handleRunEvaluation}
            isLoading={runEvaluationMutation.isPending}
            disabled={!testSetContent.trim()}
            className="mt-4"
            icon={PlayCircle}
          >
            运行评估
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {runEvaluationMutation.data && (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">评估结果</h2>
          </CardHeader>
          <CardContent>
            <EvaluationResult report={runEvaluationMutation.data} />
          </CardContent>
        </Card>
      )}

      {/* History */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">评估历史</h2>
        </CardHeader>
        <CardContent>
          {history && history.length > 0 ? (
            <div className="space-y-3">
              {history.map((report, idx) => (
                <ExpandableCard
                  key={idx}
                  title={
                    <div className="flex items-center gap-3">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium">
                        {report.evaluator_name} · {report.query_count} 查询
                      </span>
                      <Badge variant="info">{formatDuration(report.total_elapsed_ms)}</Badge>
                    </div>
                  }
                >
                  <EvaluationResult report={report} />
                </ExpandableCard>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Scale className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">暂无评估历史</p>
              <p className="text-sm text-gray-500 mt-1">
                配置评估器并点击"运行评估"开始
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EvaluationResult({ report }: { report: EvaluationReport }) {
  const metrics = report.aggregate_metrics || {};

  return (
    <div className="space-y-4">
      {/* Aggregate Metrics */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3">汇总指标</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(metrics).map(([name, value]) => (
            <MetricCard
              key={name}
              label={name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              value={value.toFixed(4)}
            />
          ))}
        </div>
      </div>

      {/* Query Results */}
      {report.query_results && report.query_results.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-3">查询详情</h3>
          <div className="space-y-2">
            {report.query_results.map((qr, idx) => (
              <ExpandableCard
                key={idx}
                title={
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <span className="text-sm line-clamp-1">"{qr.query}"</span>
                    </div>
                    <span className="text-xs text-gray-500">{formatDuration(qr.elapsed_ms)}</span>
                  </div>
                }
              >
                <div className="space-y-3">
                  {/* Metrics */}
                  {qr.metrics && Object.keys(qr.metrics).length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {Object.entries(qr.metrics).map(([name, value]) => (
                        <div key={name} className="bg-gray-50 p-2 rounded text-center">
                          <p className="text-xs text-gray-600 capitalize">{name.replace(/_/g, ' ')}</p>
                          <p className="font-semibold text-gray-900">{value.toFixed(4)}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Retrieved Chunks */}
                  {qr.retrieved_chunk_ids && qr.retrieved_chunk_ids.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-1">检索到的片段 ({qr.retrieved_chunk_ids.length}):</p>
                      <div className="bg-gray-50 p-2 rounded text-xs font-mono max-h-32 overflow-auto">
                        {qr.retrieved_chunk_ids.map((id, i) => (
                          <span key={i} className="inline-block mr-1 mb-1">
                            {id.slice(0, 12)}...
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Generated Answer */}
                  {qr.generated_answer && (
                    <div>
                      <p className="text-sm text-gray-600 mb-1">生成的答案:</p>
                      <p className="text-sm text-gray-900 bg-gray-50 p-2 rounded max-h-32 overflow-auto">
                        {qr.generated_answer.slice(0, 500)}
                        {qr.generated_answer.length > 500 && '...'}
                      </p>
                    </div>
                  )}
                </div>
              </ExpandableCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function EvaluationHelp({ backend }: { backend: string }) {
  return (
    <div className="space-y-5 text-sm text-gray-700">
      {/* What is evaluation */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">评估是什么？</h4>
        <p>
          评估功能用来检测你的知识库检索效果好不好。简单说，就是出一批"考题"让系统去回答，
          然后自动打分，告诉你系统回答得怎么样、找的资料准不准。
        </p>
      </section>

      {/* How to prepare golden test set */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">1. 准备考题（Golden Test Set）</h4>
        <p className="mb-2">
          考题需要写成一个 JSON 文件，直接在配置区上传即可。格式如下：
        </p>
        <div className="bg-gray-50 rounded-lg p-3 font-mono text-xs overflow-auto">
          <pre>{backend === 'custom' ? CUSTOM_TEMPLATE : RAGAS_TEMPLATE}</pre>
        </div>
        <ul className="list-disc list-inside mt-2 space-y-1 text-gray-600">
          <li><code className="bg-gray-100 px-1 rounded">query</code>：要问系统的问题（必填）</li>
          {backend === 'custom' ? (
            <>
              <li><code className="bg-gray-100 px-1 rounded">expected_sources</code>：正确答案所在的文件名或路径</li>
              <li><code className="bg-gray-100 px-1 rounded">expected_chunk_ids</code>：正确片段 ID；与来源文件二选一即可</li>
            </>
          ) : (
            <li><code className="bg-gray-100 px-1 rounded">reference_answer</code>：你心目中的参考答案</li>
          )}
        </ul>
      </section>

      {/* Configuration explanation */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">2. 配置参数说明</h4>
        <ul className="list-disc list-inside space-y-1 text-gray-600">
          <li><strong>Custom</strong>：检查资料是否找对，速度快、无模型费用，需要正确来源或 chunk ID。</li>
          <li><strong>Ragas</strong>：检查回答是否忠实、切题，需要可用的评估模型和依赖。</li>
          <li><strong>Top-K</strong>：每次检索返回多少条片段。一般 10 就够了。</li>
          <li><strong>集合</strong>：指定要评估的知识库集合，留空则使用默认集合。</li>
          <li>
            <strong>考题输入</strong>：两种方式二选一：
            <ul className="list-circle list-inside ml-4 mt-1 space-y-0.5">
              <li>上传 JSON 文件（推荐，最方便）</li>
              <li>直接粘贴 JSON 内容</li>
            </ul>
          </li>
        </ul>
      </section>

      {/* Metrics explanation */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">3. 评分指标怎么看</h4>
        <div className="space-y-2">
          <div className="bg-primary-50 rounded-lg p-3">
            <p className="font-medium text-primary-800">Faithfulness（忠实度）</p>
            <p className="text-gray-600 mt-0.5">
              系统给出的回答是否忠于检索到的原文资料。分数越高，说明回答越靠谱、越不胡编乱造。
            </p>
          </div>
          <div className="bg-primary-50 rounded-lg p-3">
            <p className="font-medium text-primary-800">Hit Rate（命中率）</p>
            <p className="text-gray-600 mt-0.5">Custom 指标。正确来源或 chunk 出现在 Top-K 中就是 1，否则是 0。</p>
          </div>
          <div className="bg-primary-50 rounded-lg p-3">
            <p className="font-medium text-primary-800">MRR（平均倒数排名）</p>
            <p className="text-gray-600 mt-0.5">Custom 指标。首次命中排第 1 得 1，排第 2 得 0.5，排第 3 得 0.333。</p>
          </div>
          <div className="bg-primary-50 rounded-lg p-3">
            <p className="font-medium text-primary-800">Answer Relevancy（回答相关性）</p>
            <p className="text-gray-600 mt-0.5">
              系统的回答是否真正回答了用户的问题。分数越高，说明越切题，没有答非所问。
            </p>
          </div>
          <div className="bg-primary-50 rounded-lg p-3">
            <p className="font-medium text-primary-800">Context Precision（上下文精确度）</p>
            <p className="text-gray-600 mt-0.5">
              检索到的资料片段是否精准、排序是否合理。分数越高，说明系统找资料找得越准。
            </p>
          </div>
        </div>
        <p className="text-gray-500 mt-2 text-xs">
          所有指标的取值范围都是 0 ~ 1，越接近 1 越好；不同指标衡量的对象不同，不要直接混为一个总分。
        </p>
      </section>

      {/* Steps */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">4. 操作步骤</h4>
        <ol className="list-decimal list-inside space-y-1 text-gray-600">
          <li>准备好考题 JSON 文件。</li>
          <li>选择评估后端，点击“填入示例”可直接生成对应格式，再替换成自己的题目和标签。</li>
          <li>点击 <strong>运行评估</strong>，等待系统完成所有考题的检索与评分。</li>
          <li>查看"评估结果"里的汇总指标和每道题的得分详情。</li>
          <li>如果分数不理想，可以去"数据浏览"检查知识库内容，或去"文档处理"补充更多资料。</li>
        </ol>
      </section>
    </div>
  );
}
