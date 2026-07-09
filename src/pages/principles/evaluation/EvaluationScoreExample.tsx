import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';

export function EvaluationScoreExample() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-gray-900">分数是怎么算出来的？</h2>
      </CardHeader>
      <CardContent className="space-y-5 text-sm text-gray-700">
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="info">Custom 示例</Badge>
            <p className="font-semibold text-gray-900">完整例子：从一篇文档，到 chunk，再到分数</p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-3 text-xs">
            <p className="font-semibold text-gray-900">原始文档：rag-system-guide.md</p>
            <div className="mt-2 space-y-2 text-gray-600">
              <p>第 1 段：RAG 是检索增强生成。它会先查资料，再让大模型根据资料回答。</p>
              <p>第 2 段：文档进入系统后，会被切成多个 chunk。chunk_size 控制每段长度，chunk_overlap 控制相邻片段的重叠内容。</p>
              <p>第 3 段：Embedding 会把文本变成向量。向量越接近，说明语义越相似。</p>
              <p>第 4 段：BM25 负责关键词匹配。它适合找包含同样词语的文本。</p>
            </div>
            <p className="mt-2 text-gray-500">
              chunk 不是一种特殊文件，它只是“文档被切开后的一小段文本”。这里为了讲清楚，给每段起了简单名字。
            </p>
          </div>

          <div>
            <p className="mt-4 mb-2 font-semibold text-gray-900">切块以后，一共有 4 个 chunk</p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
              <div className="rounded-md border border-gray-200 bg-white p-3">
                <p className="font-semibold text-gray-900">chunk_A</p>
                <p className="mt-1 text-gray-600">讲 RAG 是什么：先查资料，再回答。</p>
              </div>
              <div className="rounded-md border border-green-200 bg-green-50 p-3">
                <p className="font-semibold text-green-900">chunk_B</p>
                <p className="mt-1 text-green-900">讲文档分块：chunk_size 和 chunk_overlap。</p>
              </div>
              <div className="rounded-md border border-gray-200 bg-white p-3">
                <p className="font-semibold text-gray-900">chunk_C</p>
                <p className="mt-1 text-gray-600">讲 Embedding：把文本变成向量。</p>
              </div>
              <div className="rounded-md border border-gray-200 bg-white p-3">
                <p className="font-semibold text-gray-900">chunk_D</p>
                <p className="mt-1 text-gray-600">讲 BM25：用关键词匹配文本。</p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <p className="font-semibold text-gray-900">测试题目</p>
              <p className="mt-1 text-gray-600">系统如何做文档分块？</p>
            </div>
            <div className="rounded-lg border border-green-200 bg-green-50 p-3">
              <p className="font-semibold text-green-900">标准答案位置</p>
              <p className="mt-1 text-green-900">
                <code>expected_chunk_ids: ["chunk_B"]</code>
              </p>
              <p className="mt-1 text-green-900">意思是：这道题应该找到 chunk_B，因为 chunk_B 讲的就是文档分块。</p>
            </div>
          </div>

          <p className="mt-4 mb-2 font-semibold text-gray-900">检索阶段返回的是 chunk 列表，不是最终答案</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-center">
            <div className="rounded-md border border-gray-200 bg-white p-3">
              <p className="font-semibold text-gray-900">第 1 名</p>
              <p className="mt-1">chunk_A</p>
              <p className="mt-1 text-gray-500">相似度 0.72，讲 RAG，不是标准答案</p>
            </div>
            <div className="rounded-md border border-green-200 bg-green-50 p-2 font-semibold text-green-800">
              <p>第 2 名</p>
              <p className="mt-1">chunk_B</p>
              <p className="mt-1">相似度 0.69，标准答案在这里</p>
            </div>
            <div className="rounded-md border border-gray-200 bg-white p-3">
              <p className="font-semibold text-gray-900">第 3 名</p>
              <p className="mt-1">chunk_C</p>
              <p className="mt-1 text-gray-500">相似度 0.43，讲向量，不是标准答案</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900">
              <p className="font-semibold">Hit Rate = 1</p>
              <p className="mt-1">
                只问一件事：标准 chunk 有没有被检索出来？chunk_B 出现在返回列表里，所以是 1。没出现就是 0。
              </p>
            </div>
            <div className="rounded-lg border border-purple-200 bg-purple-50 p-3 text-purple-900">
              <p className="font-semibold">MRR = 1 / 2 = 0.5</p>
              <p className="mt-1">
                再问一件事：第一个正确 chunk 排第几？chunk_B 排第 2，所以分数是 1 除以 2。
              </p>
            </div>
          </div>

          <p className="mt-3 rounded-lg bg-white p-3 text-xs text-gray-700">
            所以 Custom 不关心系统最后说得漂不漂亮。它只关心：
            <strong>有没有找到正确 chunk，以及正确 chunk 排得靠不靠前。</strong>
            如果系统只返回了 chunk_A、chunk_C、chunk_D，没有返回 chunk_B，那么 Hit Rate = 0，MRR = 0。
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="info">Ragas 示例</Badge>
            <p className="font-semibold text-gray-900">接着上面的例子：看最终回答质量</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <p className="font-semibold text-gray-900">题目</p>
              <p className="mt-1 text-gray-600">系统如何做文档分块？</p>
            </div>
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900">
              <p className="font-semibold">拿到的资料</p>
              <p className="mt-1">
                系统把长文档切成 chunk。chunk_size 控制长度，chunk_overlap 控制重叠。
              </p>
            </div>
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-green-900">
              <p className="font-semibold">生成阶段返回的答案</p>
              <p className="mt-1">
                系统把文档切成 chunk，并用 chunk_size 和 chunk_overlap 控制切分效果。
              </p>
            </div>
          </div>

          <p className="mt-3 rounded-lg bg-white p-3 text-xs text-gray-700">
            这里要分清两次“返回”：检索阶段返回 chunk_A、chunk_B、chunk_C 这种资料列表；
            生成阶段才返回一段人能读懂的自然语言答案。Ragas 主要检查第二步的答案质量，同时也会参考第一步拿到的资料。
          </p>

          <p className="mt-4 mb-2">老师会这样打分，真实返回值通常是 0 到 1 的小数：</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-green-200 bg-white p-3">
              <p className="font-semibold text-gray-900">Faithfulness 忠实度：0.92</p>
              <p className="mt-1 text-gray-600">
                好回答里的内容都来自资料，没有偷偷加“资料没说过”的东西。
              </p>
            </div>
            <div className="rounded-lg border border-green-200 bg-white p-3">
              <p className="font-semibold text-gray-900">Answer Relevancy 相关性：0.88</p>
              <p className="mt-1 text-gray-600">
                题目问“怎么分块”，回答也在讲“怎么分块”，没有跑题。
              </p>
            </div>
            <div className="rounded-lg border border-green-200 bg-white p-3">
              <p className="font-semibold text-gray-900">Context Precision 上下文精确度：0.73</p>
              <p className="mt-1 text-gray-600">
                系统拿来回答的资料本身就是分块相关资料，不是无关资料。
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <p className="font-semibold">坏回答例子</p>
            <p className="mt-1">系统会先上传到云端，再由人工审核后切分。</p>
            <p className="mt-2">
              问题来了：资料里根本没有“云端”和“人工审核”。所以忠实度会低，因为它编了。
            </p>
          </div>

          <p className="mt-3 rounded-lg bg-white p-3 text-xs text-gray-700">
            所以 Ragas 不只是看资料找没找对。它还会看：
            <strong>最终答案有没有根据资料说话，有没有真正回答问题。</strong>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
