import { Card, CardContent, CardHeader } from '@/components/ui/Card';

export function EvaluationBasics() {
  return (
    <>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">先用一句话理解评估</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <p>
            评估就是给 RAG 系统出一套考卷，然后看它<strong>资料找得准不准</strong>、<strong>答案写得靠不靠谱</strong>。
            如果分数低，你就知道问题出在检索、排序、知识库内容，还是回答质量上。
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="font-semibold text-blue-900 mb-1">考题</p>
              <p className="text-xs text-blue-900">
                比如“系统如何做文档分块？”这就是一条测试问题。
              </p>
            </div>
            <div className="rounded-lg border border-green-200 bg-green-50 p-3">
              <p className="font-semibold text-green-900 mb-1">标准答案</p>
              <p className="text-xs text-green-900">
                你可以给参考答案，或者给正确 chunk ID，作为打分依据。
              </p>
            </div>
            <div className="rounded-lg border border-purple-200 bg-purple-50 p-3">
              <p className="font-semibold text-purple-900 mb-1">分数</p>
              <p className="text-xs text-purple-900">
                分数通常是 0 到 1，越接近 1 表示越好。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">一次评估会发生什么？</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
            {[
              ['1', '读取考题', '从 JSON 文件读取 query 和参考信息'],
              ['2', '重新检索', '每道题都走一遍混合检索'],
              ['3', '可选重排', '如果开启 rerank，就重新排序结果'],
              ['4', '生成待评答案', '没有人工答案时，会把检索片段拼成一个答案'],
              ['5', '计算指标', '把每题得分汇总成平均分'],
            ].map(([step, title, desc]) => (
              <div key={step} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                <div className="mb-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                  {step}
                </div>
                <p className="font-semibold text-gray-900">{title}</p>
                <p className="mt-1 text-xs text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            注意：评估不是问一次就结束。它会对每道考题重复执行“检索 → 评分”，所以题越多、模型越贵，耗时和成本越高。
          </p>
        </CardContent>
      </Card>
    </>
  );
}
