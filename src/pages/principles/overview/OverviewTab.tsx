import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { FlowBox, FlowArrow, ArchBlock } from '../components';
import { RagQuestionJourney } from './RagQuestionJourney';
import {
  Upload, Search, FileText, MessageSquare,
  ArrowRight, Database, Cpu,
} from 'lucide-react';

export function OverviewTab() {
  return (
    <div className="space-y-6">
      {/* What is RAG */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">什么是 RAG？</h2>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700">
          <p>
            <strong>RAG（Retrieval-Augmented Generation，检索增强生成）</strong>是一种让 AI 在回答问题时，先去查资料、再作答的技术。
            它的核心思路是：<strong>不直接让 AI 凭空回答，而是先帮 AI 找到最相关的文档片段，再让 AI 基于这些片段来组织答案</strong>。
          </p>
          <p>打个比方：你问一个医生"我头疼怎么办"，好的医生不会直接猜，而是先看你病历（检索），再结合医学知识给你建议（生成）。RAG 就是让 AI 也走这个流程。</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="font-semibold text-blue-800 mb-1">传统 AI 问答</p>
              <p className="text-xs text-blue-800">用户提问 → AI 凭训练记忆回答 → 可能胡说八道（幻觉）</p>
            </div>
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <p className="font-semibold text-green-800 mb-1">RAG 问答</p>
              <p className="text-xs text-green-800">用户提问 → 系统查找相关文档 → AI 基于查到的资料回答 → 有依据、可溯源</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <RagQuestionJourney />

      {/* Architecture diagram */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">系统架构图</h2>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Ingestion lane */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Upload className="h-4 w-4 text-primary-600" />
              文档处理链路
            </p>
            <div className="flex flex-wrap items-center gap-y-2">
              <FlowBox color="blue">上传文件</FlowBox>
              <FlowArrow />
              <FlowBox color="blue">完整性检查</FlowBox>
              <FlowArrow />
              <FlowBox color="blue">文档加载</FlowBox>
              <FlowArrow />
              <FlowBox color="blue">分块 Chunking</FlowBox>
              <FlowArrow />
              <FlowBox color="blue">精化 / 元数据增强</FlowBox>
              <FlowArrow />
              <FlowBox color="blue">编码 Embedding</FlowBox>
              <FlowArrow />
              <FlowBox color="green">存储入库</FlowBox>
            </div>
          </div>

          <div className="h-px bg-gray-200" />

          {/* Query lane */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Search className="h-4 w-4 text-secondary-600" />
              查询检索链路
            </p>
            <div className="flex flex-wrap items-center gap-y-2">
              <FlowBox color="purple">用户查询</FlowBox>
              <FlowArrow />
              <FlowBox color="purple">查询处理</FlowBox>
              <div className="flex flex-col items-center gap-1 mx-2">
                <div className="flex items-center gap-2">
                  <FlowBox color="blue">稠密检索</FlowBox>
                  <span className="text-xs text-gray-500">+</span>
                  <FlowBox color="orange">稀疏检索</FlowBox>
                </div>
              </div>
              <FlowArrow />
              <FlowBox color="purple">RRF 融合</FlowBox>
              <FlowArrow />
              <FlowBox color="gray">重排序（可选）</FlowBox>
              <FlowArrow />
              <FlowBox color="green">响应构建</FlowBox>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key modules */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ArchBlock icon={FileText} title="文档处理" desc="完整性检查 → 加载 → 分块 → 精化 → 编码 → 存储" color="blue" />
        <ArchBlock icon={Search} title="混合检索" desc="稠密语义 + 稀疏关键词 + RRF 融合" color="green" />
        <ArchBlock icon={Database} title="重排序" desc="Cross-Encoder / LLM 二次精排" color="purple" />
        <ArchBlock icon={MessageSquare} title="响应构建" desc="Markdown + 引用 + 多模态图片" color="orange" />
      </div>

      {/* Key concepts */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">5 个核心概念</h2>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">1. Chunk（文本片段）</p>
              <p className="text-xs text-gray-600">
                把一篇长文章切成很多小段（比如每段 500 字）。为什么要切？因为 AI 一次读不了太长的东西，
                切成小段后系统可以只把最相关的几段给 AI 看。Chunk 就是系统的<strong>"知识原子"</strong>。
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">2. Embedding（嵌入向量）</p>
              <p className="text-xs text-gray-600">
                把一句话变成一串数字（比如 1024 个浮点数），这串数字就是这句话的<strong>"语义指纹"</strong>。
                语义相近的句子，它们的数字串也很接近。系统靠这个来判断"这句话和那段话是不是讲同一个意思"。
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">3. 向量数据库（Vector Store）</p>
              <p className="text-xs text-gray-600">
                一种专门存储 Embedding 的数据库。把成千上万个 chunk 的 Embedding 存进去后，
                当你输入一个问题时，系统只需在毫秒级别内找出<strong>"最相似的几十个 chunk"</strong>。
                就像把无数句话的"语义指纹"放进一个超级快的指纹库里比对。
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">4. BM25（关键词检索）</p>
              <p className="text-xs text-gray-600">
                经典的信息检索算法，和搜索引擎用的底层算法类似。它不看语义，只看<strong>关键词匹配</strong>。
                如果你搜"Azure OpenAI"，它会找同时出现这两个词的文档。适合找精确术语、型号、人名。
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">5. RRF（融合排序）</p>
              <p className="text-xs text-gray-600">
                系统有两条路找答案：一条靠<strong>语义</strong>（Embedding），一条靠<strong>关键词</strong>（BM25）。
                RRF 就是要把这两条路的结果<strong>合并成一份统一的排名</strong>，取各自之长。排名越靠前的 chunk，
                同时在两条路里位置都靠前。
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 text-sm mb-1">6. settings.yaml</p>
              <p className="text-xs text-gray-600">
                系统的<strong>"总开关"</strong>配置文件。你可以在这里切换用哪个公司的 Embedding 模型、
                用哪家的大语言模型、chunk 多大、要不要开重排序……改配置就改行为，不用改代码。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Config driven */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">配置驱动架构</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-700">
            <div className="bg-gray-100 rounded-lg px-3 py-2 font-mono text-xs">settings.yaml</div>
            <ArrowRight className="h-4 w-4 text-gray-400" />
            <div className="bg-primary-50 rounded-lg px-3 py-2 text-xs font-medium text-primary-700">ConfigService</div>
            <ArrowRight className="h-4 w-4 text-gray-400" />
            <div className="bg-secondary-50 rounded-lg px-3 py-2 text-xs font-medium text-secondary-700">Factory</div>
            <ArrowRight className="h-4 w-4 text-gray-400" />
            <div className="bg-green-50 rounded-lg px-3 py-2 text-xs font-medium text-green-700">具体组件实例</div>
          </div>
          <p className="text-sm text-gray-600">
            所有组件通过 settings.yaml 配置初始化，采用工厂模式实现可插拔替换。切换 Provider 或模型无需修改代码。
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="font-semibold text-blue-800 mb-1">已注册工厂</p>
              <ul className="list-disc list-inside text-blue-800 space-y-0.5">
                <li>EmbeddingFactory（OpenAI / Azure / Ollama / Qwen）</li>
                <li>VectorStoreFactory（ChromaDB）</li>
                <li>SplitterFactory（Recursive）</li>
                <li>EvaluatorFactory（Ragas / Custom）</li>
                <li>LLMFactory（多种 LLM 后端）</li>
              </ul>
            </div>
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <p className="font-semibold text-green-800 mb-1">懒加载机制</p>
              <p className="text-green-800">
                RagasEvaluator 等重型依赖采用延迟导入（lazy import），未安装时不影响系统启动。
                首次调用时自动尝试加载并缓存。
              </p>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
              <p className="font-semibold text-purple-800 mb-1">回退策略</p>
              <p className="text-purple-800">
                评估器可配置为 none/disabled，返回 NoneEvaluator（空操作）。
                所有组件初始化失败时抛出明确的错误信息。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data flow */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">数据流向与存储</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <Database className="h-4 w-4 text-blue-600" />
                持久化存储
              </div>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                <li><code>data/db/chroma/</code> — ChromaDB 向量数据库（SQLite 后端）</li>
                <li><code>data/db/bm25/{'{collection}'}/</code> — BM25 倒排索引 JSON</li>
                <li><code>data/db/ingestion_history.db</code> — SQLite 完整性检查记录</li>
                <li><code>data/db/image_index.db</code> — 图片元数据索引</li>
                <li><code>data/images/{'{collection}'}/</code> — 提取的图片文件</li>
                <li><code>logs/traces.jsonl</code> — 查询/摄取 trace 日志</li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <Cpu className="h-4 w-4 text-purple-600" />
                核心类型
              </div>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                <li><code>Document</code> — 原始文档：id, text, metadata（含图片列表）</li>
                <li><code>Chunk</code> — 文本片段：id, text, metadata（含 chunk_index, image_refs）</li>
                <li><code>ProcessedQuery</code> — 处理后查询：original_query, keywords, filters</li>
                <li><code>RetrievalResult</code> — 检索结果：chunk_id, score, text, metadata</li>
                <li><code>TraceContext</code> — 追踪：trace_id, stages[], total_elapsed_ms</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
