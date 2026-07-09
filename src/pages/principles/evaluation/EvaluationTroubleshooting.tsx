import { Card, CardContent, CardHeader } from '@/components/ui/Card';

export function EvaluationTroubleshooting() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-gray-900">分数低时怎么排查？</h2>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <p className="font-semibold text-gray-900 mb-1">Hit Rate 低</p>
            <p className="text-xs text-gray-600">
              系统没找到正确资料。优先检查文档是否已摄取、chunk 是否太大/太小、关键词是否能匹配。
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <p className="font-semibold text-gray-900 mb-1">MRR 低</p>
            <p className="text-xs text-gray-600">
              找到了正确资料，但排得太靠后。可以调 dense/sparse 权重、Top-K、RRF 或 rerank。
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <p className="font-semibold text-gray-900 mb-1">Faithfulness 低</p>
            <p className="text-xs text-gray-600">
              答案可能没严格依据资料。需要优化提示词、引用上下文，或过滤不相关片段。
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
