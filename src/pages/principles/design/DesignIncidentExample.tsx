import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Activity, AlertTriangle, CheckCircle, Settings } from 'lucide-react';

const timeline = [
  { time: '0 ms', stage: 'query_processing', result: '提取关键词 [Azure, 模型, 配置]', status: 'ok' },
  { time: '8 ms', stage: 'parallel_retrieval', result: 'Dense 和 BM25 两路同时启动', status: 'ok' },
  { time: '2010 ms', stage: 'dense_retrieval', result: 'Embedding API timeout', status: 'error' },
  { time: '23 ms', stage: 'sparse_retrieval', result: 'BM25 返回 3 个候选', status: 'ok' },
  { time: '2035 ms', stage: 'fallback', result: '使用 BM25 结果继续构建响应', status: 'ok' },
];

export function DesignIncidentExample() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-gray-900">完整例子：Embedding 超时时，设计原则怎样一起工作</h2>
      </CardHeader>
      <CardContent className="space-y-5 text-sm text-gray-700">
        <div className="rounded-md border border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-700" />
            <div>
              <p className="font-semibold text-yellow-900">故障场景</p>
              <p className="mt-1 text-xs text-yellow-800">
                用户查询“Azure 模型怎么配置？”，但生成查询向量时，Embedding 服务超过 2 秒没有响应。目标是尽量返回有用结果，同时留下足够信息供开发者定位问题。
              </p>
            </div>
          </div>
        </div>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-purple-600" />
            <h3 className="font-semibold text-gray-900">Trace 记录的完整时间线</h3>
          </div>
          <div className="overflow-x-auto rounded-md border border-gray-200">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr><th className="px-3 py-2 text-left">时间</th><th className="px-3 py-2 text-left">阶段</th><th className="px-3 py-2 text-left">结果</th><th className="px-3 py-2 text-center">状态</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {timeline.map((item) => (
                  <tr key={item.stage}>
                    <td className="px-3 py-2 font-mono">{item.time}</td>
                    <td className="px-3 py-2 font-mono text-blue-700">{item.stage}</td>
                    <td className="px-3 py-2">{item.result}</td>
                    <td className="px-3 py-2 text-center">
                      {item.status === 'ok'
                        ? <CheckCircle className="mx-auto h-4 w-4 text-green-600" />
                        : <AlertTriangle className="mx-auto h-4 w-4 text-red-600" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-gray-900">同一场故障里，六条原则分别做了什么</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              ['优雅降级', 'Dense 失败没有让整个请求失败；BM25 成功时仍返回关键词检索结果，并标记发生了降级。'],
              ['可观测性', '所有阶段共用同一个 trace_id，能看出不是 BM25 慢，而是 embedding 调用耗时 2002 ms 后超时。'],
              ['配置驱动', '超时时间、dense_top_k、sparse_top_k 和 Provider 来自配置。换服务或调参数时不必重写查询流程。'],
              ['可插拔', 'DenseRetriever 依赖统一的 Embedding 接口。Qwen 不稳定时可换 OpenAI、Azure 或 Ollama 实现。'],
              ['确定性', '同一批候选在 RRF 分数相同时按 chunk_id 排序，故障重放不会得到随机顺序。'],
              ['幂等性', '这次查询故障不影响已入库文档；相同 PDF 再次上传时仍由 SHA256 判断并跳过重复处理。'],
            ].map(([title, text]) => (
              <div key={title} className="rounded-md border border-gray-200 p-3 text-xs">
                <p className="font-semibold text-gray-900">{title}</p>
                <p className="mt-1 text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-gray-900">日志和 Trace 有什么区别</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-md bg-gray-900 p-3 font-mono text-xs text-green-400">
              <p className="text-white">日志：一条事件发生了什么</p>
              <p className="mt-2">ERROR embedding request timed out</p>
              <p>provider=qwen timeout_ms=2000</p>
              <p>trace_id=7b19...</p>
            </div>
            <div className="rounded-md border border-purple-200 bg-purple-50 p-3 text-xs text-purple-900">
              <p className="font-semibold">Trace：一次请求从头到尾经历了什么</p>
              <p className="mt-2">它把多条日志、多个阶段按 trace_id 串成一条时间线，并记录每阶段输入摘要、输出数量和耗时。</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-blue-600" />
            <h3 className="font-semibold text-gray-900">开发者根据证据做什么</h3>
          </div>
          <div className="rounded-md border border-gray-200 p-4 text-xs">
            <p>1. 用 <code>trace_id=7b19...</code> 找到整次请求，而不是在大量日志里猜。</p>
            <p className="mt-1">2. 确认 BM25 23 ms 正常，问题仅发生在 Embedding API。</p>
            <p className="mt-1">3. 检查 Provider 状态和网络；必要时调整超时或切换 Embedding Provider。</p>
            <p className="mt-1">4. 用相同查询复测，比较修复前后的 dense_retrieval 耗时和结果数量。</p>
          </div>
        </section>

        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <strong>优雅降级不等于吞掉错误：</strong>用户可以先拿到 BM25 结果，但系统必须记录 Dense 失败。若 Dense 和 Sparse 两路都失败，则应明确返回错误，不能伪装成“没有相关文档”。
        </div>
      </CardContent>
    </Card>
  );
}
