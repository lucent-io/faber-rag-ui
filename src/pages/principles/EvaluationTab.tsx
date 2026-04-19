import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ScoreBar } from './components';

export function EvaluationTab() {
  return (
    <div className="space-y-6">
      {/* What is evaluation */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">为什么要评估？</h2>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700">
          <p>
            RAG 系统的效果取决于两个环节：<strong>检索</strong>（找到相关片段）和<strong>生成</strong>（基于片段组织答案）。
            评估就是给这两个环节<strong>打分</strong>，告诉你系统表现好不好、哪里需要改进。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">评估流程</p>
              <ol className="list-decimal list-inside text-xs text-gray-600 space-y-1">
                <li>准备一组"标准考题"（Golden Test Set），每道题知道正确答案</li>
                <li>把考题丢给 RAG 系统，让它检索并生成答案</li>
                <li>对比系统输出和正确答案，计算各项指标分数</li>
                <li>分数低的地方 = 系统弱点，需要优化</li>
              </ol>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">EvaluatorFactory</p>
              <p className="text-xs text-gray-600">
                评估器也是通过工厂模式创建的。settings.yaml 中设置 <code>evaluation.provider</code>：
              </p>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-0.5 mt-1">
                <li><code>"ragas"</code> → 使用 LLM 作为评判者（需安装 ragas 包）</li>
                <li><code>"custom"</code> → 使用确定性指标（hit_rate、MRR）</li>
                <li><code>"none"</code> / <code>"disabled"</code> → 关闭评估</li>
                <li>Ragas 采用<strong>懒加载</strong>，未安装时不影响系统启动</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Ragas */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="info">LLM-as-Judge</Badge>
              <h2 className="text-lg font-bold text-gray-900">Ragas 评估</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">使用 LLM 作为评判者，无需人工标注参考答案。</p>
            <div className="space-y-3">
              <ScoreBar label="Faithfulness（忠实度）" score={8.5} color="blue" />
              <p className="text-xs text-gray-600 -mt-2">答案是否忠实于上下文？有无胡编乱造？</p>
              <ScoreBar label="Answer Relevancy（回答相关性）" score={7.8} color="green" />
              <p className="text-xs text-gray-600 -mt-2">答案是否真正回答了问题？有无答非所问？</p>
              <ScoreBar label="Context Precision（上下文精确度）" score={6.5} color="orange" />
              <p className="text-xs text-gray-600 -mt-2">检索片段是否精准？相关片段是否排在前面？</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-green-50 rounded-md p-2 border border-green-200">
                <p className="font-semibold text-green-800 mb-1">优点</p>
                <ul className="list-disc list-inside text-green-800 space-y-0.5">
                  <li>无需人工标注</li>
                  <li>维度丰富</li>
                  <li>与人工判断相关性高</li>
                </ul>
              </div>
              <div className="bg-red-50 rounded-md p-2 border border-red-200">
                <p className="font-semibold text-red-800 mb-1">缺点</p>
                <ul className="list-disc list-inside text-red-800 space-y-0.5">
                  <li>需要 LLM API，成本高</li>
                  <li>可能存在偏见</li>
                  <li>分数受 LLM 选择影响</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Custom */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="info">确定性指标</Badge>
              <h2 className="text-lg font-bold text-gray-900">Custom 评估</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">基于参考答案中的 chunk ID 进行精确匹配。</p>
            <div className="space-y-3">
              <ScoreBar label="Hit Rate（命中率）" score={9.0} color="blue" />
              <p className="text-xs text-gray-600 -mt-2">检索结果中是否包含至少一个正确答案？1 或 0</p>
              <ScoreBar label="MRR（平均倒数排名）" score={7.2} color="green" />
              <p className="text-xs text-gray-600 -mt-2">第一个正确答案排名的倒数，越靠前越高</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-green-50 rounded-md p-2 border border-green-200">
                <p className="font-semibold text-green-800 mb-1">优点</p>
                <ul className="list-disc list-inside text-green-800 space-y-0.5">
                  <li>计算简单，无需 LLM</li>
                  <li>结果确定可复现</li>
                  <li>适合评估召回能力</li>
                </ul>
              </div>
              <div className="bg-red-50 rounded-md p-2 border border-red-200">
                <p className="font-semibold text-red-800 mb-1">缺点</p>
                <ul className="list-disc list-inside text-red-800 space-y-0.5">
                  <li>需要预先标注 chunk ID</li>
                  <li>只关注 ID 匹配</li>
                  <li>无法评估生成质量</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Golden test set format */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">Golden Test Set 格式</h2>
        </CardHeader>
        <CardContent>
          <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
            <pre>{`[
  {
    "query": "系统的分块策略是什么？",
    "expected_chunks": ["chunk_id_001", "chunk_id_002"],
    "expected_answer": "系统支持递归字符分块..."
  }
]`}</pre>
          </div>
          <p className="text-xs text-gray-500 mt-2">上传 JSON 文件或直接在输入框中粘贴以上内容即可运行评估。</p>
        </CardContent>
      </Card>
    </div>
  );
}
