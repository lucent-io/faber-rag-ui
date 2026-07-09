import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ArrowRight, BrainCircuit, ListOrdered, MessageSquare } from 'lucide-react';

export function DenseAndRerankExplainer() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-gray-900">稠密检索与重排序：从向量到最终引用</h2>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 text-sm text-gray-700">
        <section className="space-y-3">
          <h3 className="font-semibold text-gray-900">1. Embedding 模型把文字放进“语义坐标系”</h3>
          <p className="text-xs text-gray-600">
            项目实际使用 1024 维向量，人无法直接画出来。下面缩成 3 维演示，计算方法完全相同。每个数字本身没有可读含义，整组数字的位置才表示语义。
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs">
              <p className="font-semibold text-blue-900">查询向量</p>
              <p className="mt-1">“Azure 模型怎么配置？” → q = [1, 1, 0]</p>
            </div>
            <div className="rounded-md border border-gray-200 p-3 text-xs">
              <p>A：“填写 provider 和 model” → [1, 0.8, 0]</p>
              <p>B：“数据库备份方法” → [0.2, 0.1, 0.9]</p>
              <p>C：“启动 Azure 服务” → [0.8, 0.5, 0.4]</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-gray-900">2. 用余弦相似度比较方向是否接近</h3>
          <div className="overflow-x-auto rounded-md bg-gray-900 px-4 py-3 text-center font-mono text-xs text-green-400 sm:text-sm">
            cosine(q, d) = (q · d) / (|q| × |d|)
          </div>
          <p className="text-xs text-gray-600">
            点积 <code>q·d</code> 是对应数字相乘后相加；<code>|q|</code> 是向量长度。除以长度后，文本写得长或数字整体放大不会白白获得高分。
          </p>
          <div className="overflow-x-auto rounded-md border border-gray-200">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr><th className="px-3 py-2 text-left">chunk</th><th className="px-3 py-2 text-left">计算</th><th className="px-3 py-2 text-right">cosine</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <tr><td className="px-3 py-2 font-mono">A</td><td className="px-3 py-2 font-mono">1.8 / (1.414 × 1.281)</td><td className="px-3 py-2 text-right font-bold text-green-700">0.994</td></tr>
                <tr><td className="px-3 py-2 font-mono">C</td><td className="px-3 py-2 font-mono">1.3 / (1.414 × 1.025)</td><td className="px-3 py-2 text-right font-bold">0.897</td></tr>
                <tr><td className="px-3 py-2 font-mono">B</td><td className="px-3 py-2 font-mono">0.3 / (1.414 × 0.927)</td><td className="px-3 py-2 text-right font-bold">0.229</td></tr>
              </tbody>
            </table>
          </div>
          <div className="rounded-md border border-green-200 bg-green-50 p-3 text-xs text-green-900">
            Dense 排名为 A &gt; C &gt; B。即使 A 没有逐字重复“怎么配置”，它表达的“填写配置项”与问题语义最接近。
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ListOrdered className="h-4 w-4 text-purple-600" />
            <h3 className="font-semibold text-gray-900">3. RRF 与重排序不是同一件事</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-md border border-gray-200 p-3 text-xs">
              <p className="font-semibold text-gray-900">检索</p>
              <p className="mt-1 text-gray-600">从成千上万个 chunk 中快速召回几十个候选，目标是“别漏掉答案”。</p>
            </div>
            <div className="rounded-md border border-purple-200 bg-purple-50 p-3 text-xs">
              <p className="font-semibold text-purple-900">RRF 融合</p>
              <p className="mt-1 text-purple-800">只看 Dense 和 BM25 各自排第几，不重新阅读正文。</p>
            </div>
            <div className="rounded-md border border-orange-200 bg-orange-50 p-3 text-xs">
              <p className="font-semibold text-orange-900">重排序</p>
              <p className="mt-1 text-orange-800">把“问题 + 候选正文”成对阅读，慢一些，但能更精确判断是否真正回答问题。</p>
            </div>
          </div>

          <div className="space-y-2 rounded-md border border-gray-200 p-4 text-xs">
            <p className="font-semibold text-gray-900">具体例子：RRF 暂时得到 B &gt; A &gt; C</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-gray-100 px-2 py-1">B：Azure 服务价格说明</span>
              <ArrowRight className="h-3 w-3 text-gray-400" />
              <span className="rounded-md bg-gray-100 px-2 py-1">A：provider、model 配置步骤</span>
              <ArrowRight className="h-3 w-3 text-gray-400" />
              <span className="rounded-md bg-gray-100 px-2 py-1">C：服务启动方式</span>
            </div>
            <p className="pt-2 font-semibold text-green-800">Cross-Encoder 重新阅读后：A=0.96，C=0.61，B=0.18 → 最终 A &gt; C &gt; B</p>
            <p className="text-gray-600">B 因为多次出现 Azure，前期排名可能很高，但它讲的是价格，不回答“怎么配置”，所以被重排器降下去。</p>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-green-600" />
            <h3 className="font-semibold text-gray-900">4. ResponseBuilder 交付的是结果与引用，不是凭空创造依据</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-md bg-gray-900 p-3 font-mono text-xs text-green-400">
              <p>RetrievalResult {'{'}</p>
              <p>&nbsp;chunk_id: "8f21_chunk_0",</p>
              <p>&nbsp;score: 0.96,</p>
              <p>&nbsp;text: "填写 provider、model…",</p>
              <p>&nbsp;metadata: {'{'}source, page: 3{'}'}</p>
              <p>{'}'}</p>
            </div>
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-xs text-green-900">
              <p className="font-semibold">用户最终看到</p>
              <p className="mt-2">在 settings.yaml 中填写 provider、model、base_url 和 api_key。</p>
              <p className="mt-2 text-green-700">[1] Azure部署指南.pdf，第 3 页</p>
            </div>
          </div>
          <p className="text-xs text-gray-600">
            当前项目的 ResponseBuilder 主要格式化检索结果和引用。若要生成一段综合答案，还需要把这些候选片段作为 context 交给 LLM；引用仍必须来自实际检索到的 chunk。
          </p>
        </section>

        <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3 text-xs text-yellow-900">
          <strong>分数不要横向乱比：</strong>余弦分数、BM25 分数、RRF 分数和 rerank 分数来自不同公式。它们主要用于各自阶段内部排序，不能把 0.9 的余弦直接解释成“答案有 90% 正确”。
        </div>
      </CardContent>
    </Card>
  );
}
