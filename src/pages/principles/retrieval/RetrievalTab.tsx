import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { FlowBox, FlowArrow, ComparisonCard, StageCard, CodeExample } from '../components';
import { Bm25Explainer } from './Bm25Explainer';
import { DenseAndRerankExplainer } from './DenseAndRerankExplainer';
import {
  Search, ArrowRight, BookOpen, Image, MessageSquare,
  Code, Hash, Settings,
} from 'lucide-react';

export function RetrievalTab() {
  return (
    <div className="space-y-6">
      {/* Flow diagram */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">检索流程图</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <FlowBox color="purple">用户查询 Query</FlowBox>
            <FlowArrow vertical />
            <FlowBox color="purple">查询处理 QueryProcessor</FlowBox>
            <div className="flex items-center gap-4 my-1">
              <div className="h-px w-8 bg-gray-300" />
              <span className="text-xs text-gray-500">并行执行</span>
              <div className="h-px w-8 bg-gray-300" />
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              <div className="flex flex-col items-center gap-2">
                <FlowBox color="blue">稠密检索 Dense</FlowBox>
                <p className="text-[10px] text-gray-500">余弦相似度 Top-K</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <FlowBox color="orange">稀疏检索 Sparse</FlowBox>
                <p className="text-[10px] text-gray-500">BM25 关键词 Top-K</p>
              </div>
            </div>
            <FlowArrow vertical />
            <FlowBox color="purple">RRF 融合 Reciprocal Rank Fusion</FlowBox>
            <FlowArrow vertical />
            <FlowBox color="gray">重排序 Reranker（可选）</FlowBox>
            <FlowArrow vertical />
            <FlowBox color="green">响应构建 ResponseBuilder</FlowBox>
          </div>
        </CardContent>
      </Card>

      {/* QueryProcessor Deep Dive */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">查询处理 QueryProcessor（源码级详解）</h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-gray-700">
            当用户输入查询后，系统首先经过 <code className="bg-gray-100 px-1 rounded text-xs">QueryProcessor</code> 进行预处理。
            这是整个检索链路的第一站，直接影响后续稠密和稀疏两路检索的质量。
            整个流水线分为 <strong>4 个阶段</strong>：规范化 → 过滤器提取 → 分词 → 关键词过滤。
          </p>

          {/* Stage 1 */}
          <StageCard number={1} title="查询规范化（_normalize）" icon={Search} color="blue">
            <p className="text-xs text-gray-600">将输入中所有的空白字符（多个空格、制表符、换行）压缩为单个空格。</p>
            <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
              normalized = " ".join(query.split())
            </div>
            <CodeExample
              input={`"  如何   配置\tAzure\nOpenAI？  "`}
              output={`"如何 配置 Azure OpenAI？"`}
            />
          </StageCard>

          {/* Stage 2 */}
          <StageCard number={2} title="过滤器提取（_extract_filters）" icon={Settings} color="blue">
            <p className="text-xs text-gray-600">
              使用正则 <code className="bg-gray-100 px-1 rounded">(\w+):([^\s]+)</code> 匹配 <code>key:value</code> 格式的过滤器语法。
              匹配到的过滤器从查询中移除，剩余文本进入分词阶段。
            </p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">输入别名</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">映射为</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">示例</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  <tr><td className="px-3 py-2 font-mono text-blue-700">collection / col / c</td><td className="px-3 py-2">collection</td><td className="px-3 py-2"><code>collection:docs</code></td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">type / doc_type / t</td><td className="px-3 py-2">doc_type</td><td className="px-3 py-2"><code>type:pdf</code></td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">source / src / s</td><td className="px-3 py-2">source_path</td><td className="px-3 py-2"><code>src:api.md</code></td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">tag / tags</td><td className="px-3 py-2">tags（数组）</td><td className="px-3 py-2"><code>tags:python,api</code></td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">其他任意 key</td><td className="px-3 py-2">原样保留</td><td className="px-3 py-2"><code>author:lyn</code></td></tr>
                </tbody>
              </table>
            </div>
            <CodeExample
              input={`"collection:api-docs 如何配置 Azure OpenAI？"`}
              output={`filters = {"collection": "api-docs"} | query = "如何配置 Azure OpenAI？"`}
            />
          </StageCard>

          {/* Stage 3 */}
          <StageCard number={3} title="分词（_tokenize）" icon={Hash} color="blue">
            <p className="text-xs text-gray-600">
              使用 <code className="bg-gray-100 px-1 rounded">jieba.lcut()</code> 进行分词。
              jieba 对中文进行分词的同时，会保持英文单词原样不变。
              分词后去除首尾空白，跳过纯标点符号/空白字符。
            </p>
            <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
              raw_tokens = jieba.lcut(text)  # 与索引端 SparseEncoder 使用相同分词器
            </div>
            <CodeExample
              input={`"如何配置 Azure OpenAI？"`}
              output={`["如何", "配置", "Azure", "OpenAI", "？"]`}
            />
            <div className="bg-yellow-50 rounded-md p-2 border border-yellow-200 text-xs">
              <p className="font-semibold text-yellow-800 mb-1">关键点</p>
              <ul className="list-disc list-inside text-yellow-800 space-y-0.5">
                <li>与索引端的 SparseEncoder 使用完全相同的 jieba 分词，保证 BM25 匹配的一致性</li>
                <li>英文单词原样保留，不做小写转换（在关键词过滤阶段才做大小写比较）</li>
                <li>纯标点会被正则 <code className="bg-yellow-100 px-1 rounded">[\s\W]+</code> 过滤掉</li>
              </ul>
            </div>
          </StageCard>

          {/* Stage 4 */}
          <StageCard number={4} title="关键词过滤（_filter_keywords）" icon={Hash} color="blue">
            <p className="text-xs text-gray-600">对分词结果依次应用 4 条过滤规则：</p>
            <div className="space-y-2">
              {[
                { rule: '去重（不区分大小写）', desc: '用 set 记录已出现的小写 token，重复的直接跳过', example: '"Azure" / "azure" 只保留第一个' },
                { rule: '停用词过滤', desc: '检查原始形式和小写形式是否在停用词表中', example: '"如何"、"的"、"is"、"the" 被过滤' },
                { rule: '最小长度过滤', desc: '丢弃长度小于 min_keyword_length 的 token', example: '默认 min_keyword_length = 1，单字也会被保留' },
                { rule: '最大数量截断', desc: '提取到 max_keywords 个后停止', example: '默认 max_keywords = 20' },
              ].map((item, i) => (
                <div key={i} className="flex gap-3 text-xs">
                  <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-[10px]">{i + 1}</div>
                  <div>
                    <p className="font-semibold text-gray-900">{item.rule}</p>
                    <p className="text-gray-600">{item.desc}</p>
                    <p className="text-gray-400">{item.example}</p>
                  </div>
                </div>
              ))}
            </div>
          </StageCard>

          {/* Stopwords */}
          <StageCard number={0} title="停用词表（共 106 个）" icon={Hash} color="gray">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">中文停用词（47 个）</p>
                <div className="bg-gray-50 rounded-md p-2 text-xs text-gray-700 font-mono leading-relaxed">
                  如何 怎么 怎样 什么 哪个 哪些 为什么 为何 谁 多少 几 是否 能否 可否
                  的 地 得 了 着 过 吗 呢 吧 啊 呀
                  在 于 和 与 或 及 并 而 但 但是 因为 所以 如果 那么 虽然 然而
                  我 你 他 她 它 我们 你们 他们 这 那 这个 那个 这些 那些 这里 那里
                  很 非常 特别 更 最 都 也 还 又 再 已 已经 正在 将 会 能 可以 应该 必须
                  是 有 做 进行 使用 通过
                  个 种 类
                  ？ 。 ！ ， 、
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">英文停用词（59 个）</p>
                <div className="bg-gray-50 rounded-md p-2 text-xs text-gray-700 font-mono leading-relaxed">
                  a an the
                  in on at to for of with by from as into about through between after before
                  and or but if then because while although
                  i you he she it we they this that these those what which who whom whose
                  is am are was were be been being have has had do does did will would could should may might must can
                  get use make
                  how why when where
                  not no yes so very just also too
                </div>
              </div>
            </div>
          </StageCard>

          {/* Config */}
          <StageCard number={0} title="QueryProcessorConfig 配置参数" icon={Settings} color="gray">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">参数名</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">默认值</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b">说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  <tr><td className="px-3 py-2 font-mono text-blue-700">stopwords</td><td className="px-3 py-2">DEFAULT_STOPWORDS.copy()</td><td className="px-3 py-2">停用词集合，可自定义</td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">min_keyword_length</td><td className="px-3 py-2">1</td><td className="px-3 py-2">关键词最小字符长度</td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">max_keywords</td><td className="px-3 py-2">20</td><td className="px-3 py-2">最多提取的关键词数量</td></tr>
                  <tr><td className="px-3 py-2 font-mono text-blue-700">enable_filter_parsing</td><td className="px-3 py-2">True</td><td className="px-3 py-2">是否解析 key:value 过滤器语法</td></tr>
                </tbody>
              </table>
            </div>
          </StageCard>

          {/* Full Example */}
          <div className="rounded-lg border border-primary-200 overflow-hidden bg-primary-50/30">
            <div className="bg-primary-50 px-4 py-2 border-b border-primary-200 flex items-center gap-2">
              <Code className="h-4 w-4 text-primary-600" />
              <h4 className="font-semibold text-sm text-primary-900">完整端到端示例</h4>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">原始查询</p>
                <code className="bg-white rounded px-2 py-1 border border-gray-200 block">"collection:api-docs   如何  配置的 Azure OpenAI 模型？"</code>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">Stage 1 规范化后</p>
                <code className="bg-white rounded px-2 py-1 border border-gray-200 block">"collection:api-docs 如何 配置的 Azure OpenAI 模型？"</code>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">Stage 2 提取过滤器后</p>
                <code className="bg-white rounded px-2 py-1 border border-gray-200 block">{'filters = {"collection": "api-docs"} | query = "如何 配置的 Azure OpenAI 模型？"'}</code>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">Stage 3 jieba 分词后</p>
                <code className="bg-white rounded px-2 py-1 border border-gray-200 block">["如何", "配置", "的", "Azure", "OpenAI", "模型", "？"]</code>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">Stage 4 关键词过滤后</p>
                <code className="bg-white rounded px-2 py-1 border border-gray-200 block">["配置", "Azure", "OpenAI", "模型"]</code>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">最终 ProcessedQuery</p>
                <div className="bg-gray-900 rounded-lg p-3 font-mono text-green-400">
                  <pre>{`ProcessedQuery(
  original_query="collection:api-docs   如何  配置的 Azure OpenAI 模型？",
  keywords=["配置", "Azure", "OpenAI", "模型"],
  filters={"collection": "api-docs"}
)`}</pre>
                </div>
              </div>
              <p className="text-gray-500">
                keywords 被 SparseRetriever 用于 BM25 关键词检索；original_query 被 DenseRetriever 用于 Embedding 语义检索；filters 被 HybridSearch 用于过滤结果。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dense vs Sparse */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ComparisonCard
          title="稠密检索 Dense Retrieval"
          badge="语义相似"
          items={[
            '查询文本通过 Embedding 模型编码为向量',
            '在向量数据库中查找最相似的 chunk 向量',
            '语义相近即可召回，不限于关键词匹配',
          ]}
          pros={['理解语义', '同义词鲁棒', '适合概念性问题']}
          cons={['对精确词不敏感', 'Embedding 有成本', '向量存储占用大']}
        />
        <ComparisonCard
          title="稀疏检索 Sparse Retrieval"
          badge="关键词匹配"
          items={[
            'jieba 中文分词 + BM25 算法',
            '预先建立倒排索引',
            '根据词频和文档长度计算相关性得分',
          ]}
          pros={['精确关键词敏感', '本地计算无成本', '适合术语、型号、人名']}
          cons={['无法理解语义', '同义词无效', '受分词质量影响']}
        />
      </div>

      <DenseAndRerankExplainer />

      <Bm25Explainer />

      {/* HybridSearch orchestration */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">混合检索 HybridSearch</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <p>
            <code>HybridSearch.search()</code> 协调 DenseRetriever 和 SparseRetriever，默认并行执行（ThreadPoolExecutor，max_workers=2，30 秒超时）。
          </p>
          <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
            <pre>{`# 错误降级策略
if dense_error and sparse_error: raise RuntimeError("Both failed")
elif dense_error:  fused = sparse_results
elif sparse_error: fused = dense_results
else:              fused = rrf_fuse(dense_results, sparse_results)`}</pre>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="font-semibold text-blue-800 mb-1">DenseRetriever</p>
              <p className="text-blue-800">embedding_client.embed([query]) → vector_store.query(vector, top_k, filters)</p>
              <p className="text-blue-800 mt-1">top_k 层级: per-query &gt; settings.retrieval.dense_top_k &gt; default=10</p>
            </div>
            <div className="bg-orange-50 rounded-lg p-3 border border-orange-200">
              <p className="font-semibold text-orange-800 mb-1">SparseRetriever</p>
              <p className="text-orange-800">使用 ProcessedQuery.keywords 查询 BM25 索引</p>
              <p className="text-orange-800 mt-1">对每个关键词累加 BM25 分数，按总分降序排序</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
              <p className="font-semibold text-purple-800 mb-1">配置</p>
              <ul className="list-disc list-inside text-purple-800 space-y-0.5">
                <li>dense_top_k = 20</li>
                <li>sparse_top_k = 20</li>
                <li>fusion_top_k = 10</li>
                <li>parallel_retrieval = True</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* RRF */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">RRF 融合</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-700">
            稠密检索和稀疏检索的分数尺度不兼容（余弦相似度 vs BM25）。RRF 只使用排名位置来融合，无需归一化。
          </p>
          <div className="bg-gray-100 rounded-lg p-4 font-mono text-sm text-center text-gray-800">
            RRF_score(d) = Σ 1 / (k + rankᵢ(d))
          </div>
          <p className="text-xs text-gray-600">
            遍历每个非空结果列表，按排名（从 1 开始）计算贡献值 <code>1.0 / (k + rank)</code>，累加到同一 chunk_id 的分数上。
            最终按 RRF 分数降序排列，分数相同时按 chunk_id 排序保证确定性。
          </p>
          <div className="bg-blue-50 rounded-md p-3 border border-blue-200 text-xs">
            <p className="font-semibold text-blue-800 mb-1">RRF 数值例子（k = 60）</p>
            <div className="bg-white rounded p-2 font-mono text-blue-900">
              <p>稠密检索结果排名：Chunk_A 第1名，Chunk_B 第3名，Chunk_C 第5名</p>
              <p>稀疏检索结果排名：Chunk_B 第1名，Chunk_A 第2名，Chunk_D 第4名</p>
              <p className="mt-1">Chunk_A 的 RRF 分数 = 1/(60+1) + 1/(60+2) = 0.0164 + 0.0161 = <strong>0.0325</strong></p>
              <p>Chunk_B 的 RRF 分数 = 1/(60+3) + 1/(60+1) = 0.0159 + 0.0164 = <strong>0.0323</strong></p>
              <p>Chunk_C 的 RRF 分数 = 1/(60+5) + 0             = 0.0154         = <strong>0.0154</strong></p>
              <p>Chunk_D 的 RRF 分数 = 0             + 1/(60+4)  = 0.0156         = <strong>0.0156</strong></p>
              <p className="text-blue-500 mt-1">↑ 最终排序：Chunk_A &gt; Chunk_B &gt; Chunk_D &gt; Chunk_C</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-gray-600">
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <p className="font-semibold text-green-800 mb-1">优点</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>无需分数归一化</li>
                <li>对单路结果也有照顾</li>
                <li>结果稳定可复现</li>
              </ul>
            </div>
            <div className="bg-red-50 rounded-lg p-3 border border-red-200">
              <p className="font-semibold text-red-800 mb-1">缺点</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>无法调整稠密/稀疏权重</li>
                <li>k 值需要调优</li>
              </ul>
            </div>
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="font-semibold text-blue-800 mb-1">参数</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>k = 60（平滑常数）</li>
                <li>dense_top_k = 20</li>
                <li>sparse_top_k = 20</li>
                <li>fusion_top_k = 10</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reranker comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ComparisonCard
          title="Cross-Encoder"
          badge="推荐"
          items={['将 (query, passage) 作为一对输入模型', '输出相关性分数', '比 Bi-Encoder 更精准']}
          pros={['精度显著更高', '模型小巧可本地运行', '不需要 LLM API']}
          cons={['每个候选都需过模型', '只能处理较短文本']}
        />
        <ComparisonCard
          title="LLM 重排序"
          badge="高精度"
          items={['LLM 对候选片段打分 0-3', '使用结构化 JSON prompt', '理解能力最强']}
          pros={['理解能力最强', '可自定义评分标准']}
          cons={['需要 LLM API，成本高', '响应慢，延迟大', '打分可能波动']}
        />
        <ComparisonCard
          title="NoneReranker"
          badge="关闭"
          items={['直接返回融合结果', '不进行二次排序', '延迟最低']}
          pros={['零额外延迟', '检索质量足够时推荐']}
          cons={['缺少精细排序']}
          muted
        />
      </div>

      {/* ResponseBuilder */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">响应构建 ResponseBuilder</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <BookOpen className="h-4 w-4 text-blue-600" />
                Markdown 格式
              </div>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                <li>查询标题、结果数量</li>
                <li>每个结果的排名、相关度分数、来源路径、页码</li>
                <li>引用片段（默认最多 1000 字符，按词边界截断）</li>
                <li>最多显示 10 条结果，超出提示 "还有 N 条未显示"</li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <MessageSquare className="h-4 w-4 text-green-600" />
                引用系统
              </div>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                <li>CitationGenerator 生成 [1]、[2] 编号</li>
                <li>每个 Citation 包含 chunk_id, source, page, score, text_snippet</li>
                <li>同时输出结构化 citations JSON，方便下游消费</li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <Image className="h-4 w-4 text-purple-600" />
                多模态支持
              </div>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                <li>检查 metadata.images 列表或解析 [IMAGE: id] 占位符</li>
                <li>读取图片文件，检测 MIME 类型</li>
                <li>编码为 base64，嵌入到响应中</li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <ArrowRight className="h-4 w-4 text-red-600" />
                空结果处理
              </div>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                <li>返回友好提示：未找到相关结果</li>
                <li>给出改进建议：换关键词、检查文档是否已上传</li>
                <li>is_empty=True, citations=[]</li>
              </ul>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-sm font-semibold text-gray-900 mb-2">实际输出示例</p>
            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
              <pre>{`## 检索结果

针对查询 **"如何配置 Azure OpenAI"** 找到 3 条相关结果：

### [1] 结果 1
**相关度:** 95.2%
**来源:** \`docs/api-guide.pdf\`
**页码:** 12

> 首先登录 Azure 门户，找到 OpenAI 服务资源。
> 在"密钥和终结点"页面中，复制 API 密钥和终结点 URL...

### [2] 结果 2
**相关度:** 87.1%
**来源:** \`docs/setup.md\`

> 配置 settings.yaml 中的 embedding 部分：
> provider: azure, model: text-embedding-3-small...

### [3] 结果 3
**相关度:** 72.4%
**来源:** \`docs/faq.pdf\`
**页码:** 5

> Azure OpenAI 的配置需要在订阅中先申请访问权限...

---

## 引用来源
- [1] \`docs/api-guide.pdf\` (p.12)
- [2] \`docs/setup.md\`
- [3] \`docs/faq.pdf\` (p.5)`}</pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
