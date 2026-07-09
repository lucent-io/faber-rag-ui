import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { AlertTriangle, Calculator, Database, Lightbulb } from 'lucide-react';

const chunks = [
  { id: 'Chunk_A', content: 'Azure Azure 模型 配置 指南', length: 5, azureTf: 2, modelTf: 1 },
  { id: 'Chunk_B', content: 'Azure 模型 部署', length: 3, azureTf: 1, modelTf: 1 },
  { id: 'Chunk_C', content: 'Qwen 模型 参数', length: 3, azureTf: 0, modelTf: 1 },
  { id: 'Chunk_D', content: 'Python 接口 示例', length: 3, azureTf: 0, modelTf: 0 },
  { id: 'Chunk_E', content: '数据库 备份 恢复', length: 3, azureTf: 0, modelTf: 0 },
  { id: 'Chunk_F', content: '发票 审核 流程', length: 3, azureTf: 0, modelTf: 0 },
  { id: 'Chunk_G', content: '权限 管理 说明', length: 3, azureTf: 0, modelTf: 0 },
  { id: 'Chunk_H', content: '向量 检索 原理', length: 3, azureTf: 0, modelTf: 0 },
];

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-md bg-gray-900 px-4 py-3 text-center font-mono text-xs text-green-400 sm:text-sm">
      {children}
    </div>
  );
}

export function Bm25Explainer() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-orange-600" />
          <h2 className="text-lg font-bold text-gray-900">TF-IDF 与 BM25：关键词检索到底怎么算分</h2>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 text-sm text-gray-700">
        <div className="rounded-md border border-orange-200 bg-orange-50 p-4">
          <p className="font-semibold text-orange-900">先记住一句话</p>
          <p className="mt-1 text-orange-800">
            TF-IDF 会奖励“在当前 chunk 出现很多、但在整个资料库很少见”的词；BM25 在这个思路上又增加了
            <strong> 词频饱和</strong>和<strong>长度修正</strong>。本项目最终使用 BM25，不直接使用 TF-IDF 排名。
          </p>
        </div>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-600" />
            <h3 className="font-bold text-gray-900">例子的全部资料：8 个 chunk</h3>
          </div>
          <p className="text-xs text-gray-600">
            假设用户搜索“Azure 模型”。下面每一行都是文档切分后的一小段，空格表示 jieba 分词后的词项。
          </p>
          <div className="overflow-x-auto rounded-md border border-gray-200">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="px-3 py-2 text-left">chunk</th>
                  <th className="px-3 py-2 text-left">分词后的内容</th>
                  <th className="px-3 py-2 text-center">长度</th>
                  <th className="px-3 py-2 text-center">TF(Azure)</th>
                  <th className="px-3 py-2 text-center">TF(模型)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {chunks.map((chunk) => (
                  <tr key={chunk.id} className={chunk.azureTf || chunk.modelTf ? 'bg-blue-50/40' : 'bg-white'}>
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-blue-700">{chunk.id}</td>
                    <td className="whitespace-nowrap px-3 py-2">{chunk.content}</td>
                    <td className="px-3 py-2 text-center">{chunk.length}</td>
                    <td className="px-3 py-2 text-center">{chunk.azureTf}</td>
                    <td className="px-3 py-2 text-center">{chunk.modelTf}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-600">
            总词数是 26，所以平均 chunk 长度 <code>avgdl = 26 / 8 = 3.25</code>。只有 A、B、C 包含查询词，其他 chunk 的关键词分数为 0。
          </p>
        </section>

        <section className="space-y-4">
          <h3 className="font-bold text-gray-900">第一步：理解 TF、DF 和 IDF</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-md border border-blue-200 bg-blue-50 p-3">
              <p className="font-semibold text-blue-900">TF：一个 chunk 里出现几次</p>
              <p className="mt-1 text-xs text-blue-800">A 中 Azure 出现 2 次，所以 TF=2；B 中出现 1 次，所以 TF=1。</p>
            </div>
            <div className="rounded-md border border-green-200 bg-green-50 p-3">
              <p className="font-semibold text-green-900">DF：有几个 chunk 包含它</p>
              <p className="mt-1 text-xs text-green-800">Azure 在 A、B 中出现，所以 DF=2；模型在 A、B、C 中出现，所以 DF=3。</p>
            </div>
            <div className="rounded-md border border-purple-200 bg-purple-50 p-3">
              <p className="font-semibold text-purple-900">IDF：这个词有多稀有</p>
              <p className="mt-1 text-xs text-purple-800">出现于越少 chunk，区分能力越强，IDF 越高；到处都有的词价值较低。</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-gray-900">第二步：先用 TF-IDF 算一遍</h3>
          <Formula>TF-IDF(term, chunk) = TF × ln(N / DF)</Formula>
          <div className="space-y-1 rounded-md border border-gray-200 bg-gray-50 p-3 font-mono text-xs">
            <p>N = 8 个 chunk</p>
            <p>IDF(Azure) = ln(8 / 2) = <strong>1.386</strong></p>
            <p>IDF(模型) = ln(8 / 3) = <strong>0.981</strong></p>
          </div>
          <div className="overflow-x-auto rounded-md border border-gray-200">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">chunk</th>
                  <th className="px-3 py-2 text-left">计算过程</th>
                  <th className="px-3 py-2 text-right">TF-IDF 总分</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <tr><td className="px-3 py-2 font-mono">A</td><td className="px-3 py-2 font-mono">2×1.386 + 1×0.981</td><td className="px-3 py-2 text-right font-bold">3.753</td></tr>
                <tr><td className="px-3 py-2 font-mono">B</td><td className="px-3 py-2 font-mono">1×1.386 + 1×0.981</td><td className="px-3 py-2 text-right font-bold">2.367</td></tr>
                <tr><td className="px-3 py-2 font-mono">C</td><td className="px-3 py-2 font-mono">0×1.386 + 1×0.981</td><td className="px-3 py-2 text-right font-bold">0.981</td></tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-600">
            排名是 A &gt; B &gt; C。但普通 TF-IDF 有两个问题：同一个词重复 100 次可能得到很高奖励；长 chunk 因为词多，也更容易碰巧命中。
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-gray-900">第三步：BM25 如何改进 TF-IDF</h3>
          <Formula>
            score = IDF × [TF × (k1 + 1)] / [TF + k1 × (1 - b + b × dl / avgdl)]
          </Formula>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-md border border-gray-200 p-3">
              <p className="font-semibold text-gray-900">k1 = 1.5</p>
              <p className="mt-1 text-xs text-gray-600">控制词频奖励逐渐饱和。出现第 2 次有帮助，但不会简单变成 2 倍价值。</p>
            </div>
            <div className="rounded-md border border-gray-200 p-3">
              <p className="font-semibold text-gray-900">b = 0.75</p>
              <p className="mt-1 text-xs text-gray-600">控制长度修正。chunk 比平均长度越长，命中同样次数时得分越低。</p>
            </div>
            <div className="rounded-md border border-gray-200 p-3">
              <p className="font-semibold text-gray-900">dl / avgdl</p>
              <p className="mt-1 text-xs text-gray-600">当前 chunk 长度除以平均长度。A 是 5/3.25，B 是 3/3.25。</p>
            </div>
          </div>
          <div className="rounded-md border border-orange-200 bg-orange-50 p-3 text-xs text-orange-900">
            <p className="font-semibold">本项目的 BM25 IDF 不是上面的 TF-IDF IDF</p>
            <p className="mt-1 font-mono">IDF = ln((N - DF + 0.5) / (DF + 0.5))</p>
            <p className="mt-1">IDF(Azure)=ln(6.5/2.5)=0.956；IDF(模型)=ln(5.5/3.5)=0.452。</p>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold text-gray-900">第四步：代入数字，算出本项目的真实 BM25 分数</h3>
          <div className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-4 text-xs">
            <div>
              <p className="font-semibold text-gray-900">Chunk_A：长度 5，Azure 出现 2 次，模型出现 1 次</p>
              <p className="mt-1 break-words font-mono text-gray-600">Azure = 0.956 × [2×2.5 / (2 + 1.5×(0.25 + 0.75×5/3.25))] = 1.1636</p>
              <p className="break-words font-mono text-gray-600">模型 = 0.452 × [1×2.5 / (1 + 1.5×(0.25 + 0.75×5/3.25))] = 0.3638</p>
              <p className="mt-1 font-semibold text-blue-700">A 总分 = 1.1636 + 0.3638 = 1.5274</p>
            </div>
            <div className="border-t border-gray-200 pt-3">
              <p className="font-semibold text-gray-900">Chunk_B：长度 3，两个查询词各出现 1 次</p>
              <p className="mt-1 break-words font-mono text-gray-600">Azure = 0.956 × [1×2.5 / (1 + 1.5×(0.25 + 0.75×3/3.25))] = 0.9898</p>
              <p className="break-words font-mono text-gray-600">模型 = 0.452 × [1×2.5 / (1 + 1.5×(0.25 + 0.75×3/3.25))] = 0.4682</p>
              <p className="mt-1 font-semibold text-blue-700">B 总分 = 0.9898 + 0.4682 = 1.4580</p>
            </div>
            <div className="border-t border-gray-200 pt-3">
              <p className="font-semibold text-gray-900">Chunk_C：长度 3，只出现“模型”</p>
              <p className="mt-1 font-mono text-gray-600">C 总分 = 0 + 0.4682 = 0.4682</p>
            </div>
          </div>
          <div className="rounded-md border border-green-200 bg-green-50 p-4">
            <p className="font-semibold text-green-900">最终稀疏检索排序：A（1.5274）&gt; B（1.4580）&gt; C（0.4682）</p>
            <p className="mt-1 text-xs text-green-800">
              A 的 Azure 多出现一次，但 A 也更长，所以它只比 B 高一点。这正是 BM25 的目的：奖励明确命中，同时抑制重复堆词和长文本的天然优势。
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex gap-3 rounded-md border border-blue-200 bg-blue-50 p-3">
            <Lightbulb className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
            <div className="text-xs text-blue-900">
              <p className="font-semibold">BM25 分数没有固定满分</p>
              <p className="mt-1">1.528 不是“满分 10 分中的 1.528”。它只用于同一次查询中比较 chunk，数值会随资料库内容变化。</p>
            </div>
          </div>
          <div className="flex gap-3 rounded-md border border-yellow-200 bg-yellow-50 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-yellow-700" />
            <div className="text-xs text-yellow-900">
              <p className="font-semibold">项目当前公式的一个注意点</p>
              <p className="mt-1">某个词出现在超过一半 chunk 时，IDF 会变成负数。它通常是区分度很低的常见词，因此查询处理阶段应尽量过滤停用词。</p>
            </div>
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
