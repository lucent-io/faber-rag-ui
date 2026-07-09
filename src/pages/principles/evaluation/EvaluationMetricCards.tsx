import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ScoreBar } from '../components';

export function EvaluationMetricCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="info">确定性指标</Badge>
            <h2 className="text-lg font-bold text-gray-900">Custom 评估</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Custom 像“选择题自动批改”：你告诉系统正确答案所在的 chunk ID，它检查检索结果里有没有这些 ID。
            它不需要 LLM，速度快、结果稳定，最适合先检查“找资料”这一步。
          </p>

          <div className="space-y-3">
            <ScoreBar label="Hit Rate（命中率）" score={9.0} color="blue" />
            <p className="text-xs text-gray-600 -mt-2">
              检索结果里只要出现一个正确 chunk，就算命中。命中为 1，没命中为 0。
            </p>
            <ScoreBar label="MRR（平均倒数排名）" score={7.2} color="green" />
            <p className="text-xs text-gray-600 -mt-2">
              第一个正确 chunk 排得越靠前，分数越高。排第 1 是 1，排第 2 是 0.5。
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
            <p className="font-semibold text-gray-900 mb-1">适合什么时候用？</p>
            <p>你已经知道每道题应该命中哪些 chunk，想快速判断检索是否找对资料。</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="info">LLM-as-Judge</Badge>
            <h2 className="text-lg font-bold text-gray-900">Ragas 评估</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Ragas 像“请一个老师批作文”：它用另一个大模型判断答案是否忠于资料、是否回答问题、上下文是否相关。
            它能看生成质量，但需要额外模型调用，成本和依赖都更高。
          </p>
          <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-900">
            Ragas 也有分数。后端拿到的是 <code>0 ~ 1</code> 的小数，比如 <code>0.85</code>；
            页面为了更直观，会按 10 分制展示成 <code>8.5 / 10</code>。分数越高，代表这一项越好。
          </p>

          <div className="space-y-3">
            <ScoreBar label="Faithfulness（忠实度）" score={8.5} color="blue" />
            <p className="text-xs text-gray-600 -mt-2">答案有没有根据检索片段说话，有没有编造。</p>
            <ScoreBar label="Answer Relevancy（回答相关性）" score={7.8} color="green" />
            <p className="text-xs text-gray-600 -mt-2">答案是否真正回应了问题，而不是答非所问。</p>
            <ScoreBar label="Context Precision（上下文精确度）" score={6.5} color="orange" />
            <p className="text-xs text-gray-600 -mt-2">检索出来的片段是否相关，相关片段是否排在前面。</p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold mb-1">当前实现提醒</p>
            <p>
              后端已支持 OpenAI-compatible 配置，但 Ragas 依赖本身需要能正常导入。
              如果环境里的 Ragas 依赖版本不匹配，Ragas 后端会失败；这时先用 Custom 验证检索链路。
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
