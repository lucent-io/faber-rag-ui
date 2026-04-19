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
import { Scale, PlayCircle, Clock, AlertTriangle, FileText, HelpCircle } from 'lucide-react';
import { formatDuration } from '@/utils/number';
import { EvaluationReport } from '@/types';

export function EvaluationPanel() {
  const [backend, setBackend] = useState('ragas');
  const [topK, setTopK] = useState(10);
  const [collection, setCollection] = useState('');
  const [userAnswers] = useState<Record<number, string>>({});
  const [testSetContent, setTestSetContent] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');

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
      queryClient.invalidateQueries({ queryKey: ['evaluation', 'history'] });
    },
  });

  const handleRunEvaluation = () => {
    runEvaluationMutation.mutate();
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
        <EvaluationHelp />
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
              onChange={(e) => setBackend(e.target.value)}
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
                  onChange={(e) => setTestSetContent(e.target.value)}
                  placeholder={`请粘贴 JSON 内容，格式如下：\n{\n  "test_cases": [\n    {\n      "query": "工厂的安全规范有哪些？",\n      "reference_answer": "工厂安全规范包括..."\n    }\n  ]\n}`}
                  className="w-full h-40 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-mono"
                />
              </div>
            )}
          </div>
          {backend !== 'ragas' && (
            <Alert variant="info" icon={AlertTriangle} className="mt-4">
              Custom Evaluator 尚未完成数据集准备，当前仅为预留接口。
              建议使用 <strong>Ragas</strong> 后端进行评估。
            </Alert>
          )}
          <Button
            onClick={handleRunEvaluation}
            isLoading={runEvaluationMutation.isPending}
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

function EvaluationHelp() {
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
          <pre>{`{
  "test_cases": [
    {
      "query": "工厂的安全规范有哪些？",
      "reference_answer": "工厂安全规范包括佩戴安全帽、穿戴防护服、禁止烟火等。"
    },
    {
      "query": "生产线每天产能是多少？",
      "reference_answer": "生产线每天标准产能为 1000 件。"
    }
  ]
}`}</pre>
        </div>
        <ul className="list-disc list-inside mt-2 space-y-1 text-gray-600">
          <li><code className="bg-gray-100 px-1 rounded">query</code>：要问系统的问题（必填）</li>
          <li><code className="bg-gray-100 px-1 rounded">reference_answer</code>：你心目中的参考答案（可选，用来对比系统回答）</li>
        </ul>
      </section>

      {/* Configuration explanation */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">2. 配置参数说明</h4>
        <ul className="list-disc list-inside space-y-1 text-gray-600">
          <li><strong>评估后端</strong>：建议选 <strong>Ragas</strong>，目前最稳定。</li>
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
          三个指标的取值范围都是 0 ~ 1，越接近 1 越好。建议整体平均分达到 0.7 以上才算合格。
        </p>
      </section>

      {/* Steps */}
      <section>
        <h4 className="font-semibold text-gray-900 mb-1">4. 操作步骤</h4>
        <ol className="list-decimal list-inside space-y-1 text-gray-600">
          <li>准备好考题 JSON 文件。</li>
          <li>在上方"配置"区域上传文件或直接粘贴 JSON 内容，选择评估后端（推荐 Ragas）。</li>
          <li>点击 <strong>运行评估</strong>，等待系统完成所有考题的检索与评分。</li>
          <li>查看"评估结果"里的汇总指标和每道题的得分详情。</li>
          <li>如果分数不理想，可以去"数据浏览"检查知识库内容，或去"文档处理"补充更多资料。</li>
        </ol>
      </section>
    </div>
  );
}
