import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ComparisonCard, StageCard, CodeExample } from '../components';
import { IngestionWorkedExample } from './IngestionWorkedExample';
import {
  CheckCircle, FileText, Box, Filter, Hash, Zap,
  Database, Image,
} from 'lucide-react';

export function IngestionTab() {
  return (
    <div className="space-y-6">
      {/* Pipeline overview */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">文档处理流水线</h2>
        </CardHeader>
        <CardContent className="space-y-2">
          {[
            { n: 1, title: '完整性检查', icon: CheckCircle, color: 'text-blue-600', badge: 'bg-blue-500', desc: 'SHA256 哈希去重，避免重复计算' },
            { n: 2, title: '文档加载', icon: FileText, color: 'text-blue-600', badge: 'bg-blue-500', desc: 'PDF 提取文本 + 图片分离到 data/images' },
            { n: 3, title: '分块 Chunking', icon: Box, color: 'text-blue-600', badge: 'bg-blue-500', desc: '递归字符分块 / 语义分块 / 固定长度' },
            { n: 4, title: '精化 & 元数据增强', icon: Filter, color: 'text-purple-600', badge: 'bg-purple-500', desc: '规则清洗 + 可选 LLM 重写；标题/摘要/标签增强' },
            { n: 5, title: '编码 Embedding', icon: Zap, color: 'text-orange-600', badge: 'bg-orange-500', desc: '稠密向量（Embedding API）+ 稀疏向量（jieba + BM25）' },
            { n: 6, title: '存储 Upsert', icon: Database, color: 'text-green-600', badge: 'bg-green-500', desc: 'ChromaDB + BM25 磁盘索引 + 图片 JSON 索引' },
          ].map((step) => (
            <div key={step.n} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${step.badge}`}>
                  {step.n}
                </div>
                {step.n < 6 && <div className="w-0.5 flex-1 bg-gray-200 my-1" />}
              </div>
              <div className="flex-1 pb-5">
                <div className="flex items-center gap-2 mb-1">
                  <step.icon className={`h-4 w-4 ${step.color}`} />
                  <h4 className="font-semibold text-gray-900 text-sm">{step.title}</h4>
                </div>
                <p className="text-xs text-gray-600">{step.desc}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <IngestionWorkedExample />

      {/* Stage 1: IntegrityChecker */}
      <StageCard number={1} title="完整性检查 SQLiteIntegrityChecker" icon={CheckCircle} color="blue">
        <p className="text-xs text-gray-600">
          <strong>什么是哈希？</strong> 就像给文件算一个"指纹"——无论文件多大，最终都得到一串固定长度的字符（如 64 位十六进制字符串）。
          只要文件内容变一个标点，指纹就完全不同。系统用这个指纹来判断"这个文件我之前是不是处理过"。
        </p>
        <p className="text-xs text-gray-600 mt-2">
          计算文件 SHA256 哈希（64KB 分块读取），在 SQLite 中查询是否已处理。status='success' 时跳过；status='failed' 时允许重试。
        </p>
        <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
          <pre>{`# SQLite Schema
CREATE TABLE ingestion_history (
    file_hash TEXT PRIMARY KEY,
    file_path TEXT NOT NULL,
    status TEXT NOT NULL,     -- 'success' | 'failed'
    collection TEXT,
    error_msg TEXT,
    processed_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
PRAGMA journal_mode=WAL;  -- 支持并发访问`}</pre>
        </div>
        <CodeExample
          input="should_skip('abc123...') → status='success'"
          output="True（跳过，使用 force=True 强制重新处理）"
        />
        <div className="bg-yellow-50 rounded-md p-2 border border-yellow-200 text-xs">
          <p className="font-semibold text-yellow-800 mb-1">关键点</p>
          <ul className="list-disc list-inside text-yellow-800 space-y-0.5">
            <li>SHA256 以 64KB 块读取，避免大文件内存溢出</li>
            <li>失败记录不跳过，支持自动重试</li>
            <li>WAL 模式允许多进程并发写入</li>
          </ul>
        </div>
      </StageCard>

      {/* Stage 2: DocumentLoader */}
      <StageCard number={2} title="文档加载 PdfLoader" icon={FileText} color="blue">
        <p className="text-xs text-gray-600">
          使用 markitdown 提取 PDF 文本为 Markdown，同时用 PyMuPDF (fitz) 提取嵌入图片。
          图片保存到 <code>data/images/{'{collection}'}/</code>，文本中插入 <code>[IMAGE: id]</code> 占位符。
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
            <p className="font-semibold text-gray-700 mb-1">markitdown 输出</p>
            <code className="text-gray-800">result.text_content</code>
            <p className="text-gray-600 mt-1">保留 Markdown 格式（标题、列表、表格、代码块）</p>
          </div>
          <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
            <p className="font-semibold text-gray-700 mb-1">图片提取</p>
            <code className="text-gray-800">doc.extract_image(xref)</code>
            <p className="text-gray-600 mt-1">每张图片生成 ID: <code>{'{doc_hash[:8]}_{page}_{seq}'}</code></p>
          </div>
        </div>
        <CodeExample
          input="document.metadata.images = [{'id': 'a1b2_0_1', 'path': 'data/images/docs/a1b2_0_1.png', 'page': 1}]"
          output="document.text 中包含 '[IMAGE: a1b2_0_1]' 占位符"
        />
      </StageCard>

      {/* What is chunking - visual example */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">什么是分块？直观例子</h2>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700">
          <p>
            假设你有一篇 3000 字的文档，AI 一次最多看懂 500 字。如果不分块，系统要么只能处理前 500 字，要么全塞给 AI 导致信息丢失。
            <strong>分块就是把长文档切成许多小段</strong>，每段独立存进数据库，查询时只取最相关的几段给 AI。
          </p>
          <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
            <pre>{`原始文档（3000 字）
├─ 第一段："第一章 系统介绍\n\n本文档介绍..."  →  chunk_0001（500 字）
├─ 第二段："1.2 安装步骤\n\n首先你需要..."     →  chunk_0002（500 字）
├─ 第三段："1.3 配置文件\n\nsettings.yaml..." →  chunk_0003（500 字）
└─ ...还有更多 chunk`}</pre>
          </div>
          <p className="text-xs text-gray-500">
            每个 chunk 都有自己的 ID、文本内容、元数据（标题、来源、页码、图片引用等）。ID 基于内容哈希生成，
            所以同样的内容永远生成同样的 ID。
          </p>
        </CardContent>
      </Card>

      {/* Stage 3: RecursiveSplitter */}
      <StageCard number={3} title="分块 RecursiveSplitter" icon={Box} color="blue">
        <p className="text-xs text-gray-600">
          基于 LangChain RecursiveCharacterTextSplitter，按优先级尝试多个分隔符拆分，优先保持语义完整性。
        </p>
        <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
          <pre>{`DEFAULT_SEPARATORS = [
    "\\n\\n",   # 段落（最高优先级）
    "\\n",      # 换行
    ". ",       # 句子
    "! ",
    "? ",
    "; ",
    ", ",       # 子句
    " ",        # 单词
    "",         # 字符（最后兜底）
]`}</pre>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-blue-50 rounded-md p-2 border border-blue-200">
            <p className="font-semibold text-blue-700 mb-1">chunk_size</p>
            <p className="text-blue-800">单个 chunk 最大字符数（len() 计算）。默认从 settings.ingestion.chunk_size 读取。</p>
          </div>
          <div className="bg-blue-50 rounded-md p-2 border border-blue-200">
            <p className="font-semibold text-blue-700 mb-1">chunk_overlap</p>
            <p className="text-blue-800">相邻 chunk 重叠字符数。保证上下文不丢失，必须小于 chunk_size。</p>
          </div>
        </div>
        <CodeExample
          input="text='第一章\\n\\n第一节内容...\\n\\n第二节内容...', chunk_size=100, chunk_overlap=20"
          output="['第一章\\n\\n第一节内容...', '内容...\\n\\n第二节内容...']（重叠 20 字符）"
        />
        <div className="bg-blue-50 rounded-md p-3 border border-blue-200 text-xs">
          <p className="font-semibold text-blue-800 mb-1">为什么要有重叠（chunk_overlap）？</p>
          <p className="text-blue-800">
            假设 chunk_size=100，chunk_overlap=20：
          </p>
          <div className="bg-white rounded p-2 mt-1 font-mono text-blue-900">
            <p>Chunk 1: "今天天气很好，适合出门..."（字符 1-100）</p>
            <p>Chunk 2: "适合出门散步，顺便买菜..."（字符 81-180）</p>
            <p className="text-blue-500 mt-1">↑ 重叠 20 个字符，保证"适合出门"这个短语不被切断在两段之间</p>
          </div>
          <p className="text-blue-800 mt-1">
            没有重叠时，一个完整的句子可能被切成两半，导致检索时漏掉关键信息。
          </p>
        </div>
        <div className="bg-yellow-50 rounded-md p-2 border border-yellow-200 text-xs">
          <p className="font-semibold text-yellow-800 mb-1">Chunk ID 生成</p>
          <code className="text-yellow-800">{`chunk_id = f"{doc_id}_{index:04d}_{sha256(text)[:8]}"`}</code>
          <p className="text-yellow-800 mt-1">基于内容哈希，相同文本始终生成相同 ID（确定性设计）</p>
        </div>
      </StageCard>

      {/* Stage 4a: ChunkRefiner */}
      <StageCard number={4} title="精化 ChunkRefiner" icon={Filter} color="purple">
        <p className="text-xs text-gray-600">
          两层精化：规则层始终执行，LLM 层可选（batch_mode 批量处理或 parallel 逐条并行）。
        </p>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-700">规则层 6 步清洗：</p>
          <ol className="list-decimal list-inside text-xs text-gray-700 space-y-0.5">
            <li>提取并保护代码块（<code>```...```</code>）</li>
            <li>移除页眉页脚分隔线（<code>{'─{10,}'}</code> + Page/Footer/Section/©）</li>
            <li>移除 HTML 注释（<code>{'<!--.*?-->'}</code>）</li>
            <li>移除 HTML 标签（保留内容）</li>
            <li>规范化空白（多个空格 → 一个；3+ 换行 → 2 个）</li>
            <li>恢复保护的代码块</li>
          </ol>
        </div>
        <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
          <pre>{`# Batch 模式（默认，省 Token）
LLM 一次处理 batch_size 个 chunk（默认 10）
Prompt: config/prompts/chunk_refinement_batch.txt
输出格式：--- CHUNK_START:{chunk_id} ---\\n{text}\\n--- CHUNK_END:{chunk_id} ---

# Parallel 模式（高质量，5 并发线程）
ThreadPoolExecutor(max_workers=5)
Prompt: config/prompts/chunk_refinement.txt`}</pre>
        </div>
        <CodeExample
          input="metadata.refined_by = 'llm' | 'rule'"
          output="LLM 失败时自动降级到规则层，refined_by 记录实际使用的层"
        />
      </StageCard>

      {/* Stage 4b: MetadataEnricher */}
      <StageCard number={4} title="元数据增强 MetadataEnricher" icon={Hash} color="purple">
        <p className="text-xs text-gray-600">
          为每个 chunk 提取标题、摘要、标签。规则层始终执行，LLM 层可选增强。
        </p>
        <div className="space-y-2 text-xs text-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
              <p className="font-semibold mb-1">标题提取</p>
              <ol className="list-decimal list-inside space-y-0.5">
                <li>Markdown 标题 <code>^#{'{1,6}'}\s+(.+)$</code></li>
                <li>首行（≤100 字符，不以标点结尾）</li>
                <li>首句（≤150 字符）</li>
                <li>前 100 字符 + "..."</li>
              </ol>
            </div>
            <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
              <p className="font-semibold mb-1">摘要提取</p>
              <p>按句子边界拆分，取前 N 句（默认 3 句，最多 500 字符）</p>
            </div>
            <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
              <p className="font-semibold mb-1">标签提取</p>
              <ol className="list-decimal list-inside space-y-0.5">
                <li>大写专有名词 <code>\b[A-Z][a-z]+\b</code></li>
                <li>代码标识符（camelCase / snake_case）</li>
                <li>Markdown 加粗/斜体词</li>
              </ol>
              <p className="text-gray-500 mt-1">最多 10 个，去重</p>
            </div>
          </div>
        </div>
      </StageCard>

      {/* Stage 4c: ImageCaptioner */}
      <StageCard number={4} title="图片描述 ImageCaptioner" icon={Image} color="purple">
        <p className="text-xs text-gray-600">
          识别 chunk 文本中的 <code>[IMAGE: id]</code> 占位符，使用 Vision LLM 生成描述，替换为 <code>[IMAGE: id]\n(Description: ...)</code>。
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
            <p className="font-semibold text-gray-700 mb-1">性能优化</p>
            <ul className="list-disc list-inside text-gray-700 space-y-0.5">
              <li>仅处理实际引用的图片（非元数据中的所有图片）</li>
              <li>线程安全缓存避免重复 API 调用</li>
              <li>并行处理：ThreadPoolExecutor(max_workers=3)</li>
              <li>Vision LLM 未启用或失败时跳过，不中断 Pipeline</li>
            </ul>
          </div>
          <div className="bg-gray-50 rounded-md p-2 border border-gray-200">
            <p className="font-semibold text-gray-700 mb-1">替换逻辑</p>
            <code className="text-gray-800 block">
              placeholder = "[IMAGE: {'{id}'}]"<br />
              replacement = "[IMAGE: {'{id}'}]\n(Description: {'{caption}'})"
            </code>
          </div>
        </div>
      </StageCard>

      {/* Stage 5: Encoding */}
      <StageCard number={5} title="编码 DenseEncoder + SparseEncoder" icon={Zap} color="orange">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="info">稠密编码</Badge>
              <span className="text-sm font-semibold text-gray-900">DenseEncoder</span>
            </div>
            <p className="text-xs text-gray-600">
              调用 Embedding API 将文本转为高维向量。支持 OpenAI、Azure、Ollama、Qwen。
              按 <code>batch_size</code>（默认 100）批量处理。
            </p>
            <div className="bg-gray-50 rounded-md p-2 text-xs font-mono">
              <p className="text-gray-700">OpenAI: text-embedding-3-small/large/ada-002</p>
              <p className="text-gray-700">Qwen: text-embedding-v1/v2/v3（支持 1024/768/512 维）</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="info">稀疏编码</Badge>
              <span className="text-sm font-semibold text-gray-900">SparseEncoder</span>
            </div>
            <p className="text-xs text-gray-600">
              使用 jieba 分词 + BM25 算法，为每个 chunk 生成词频统计。
            </p>
            <div className="bg-gray-50 rounded-md p-2 text-xs font-mono space-y-1">
              <p className="text-gray-700">输出: term_frequencies, doc_length, unique_terms</p>
              <p className="text-gray-700">与 QueryProcessor 使用相同 jieba.lcut() 分词</p>
            </div>
            <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400 mt-2">
              <pre>{`# 一个 chunk 的 SparseEncoder 输出示例
{
  "chunk_id": "doc_abc_0001_c0535e4b",
  "term_frequencies": {
    "Azure": 3,      # 这个词出现了 3 次
    "OpenAI": 2,
    "配置": 2,
    "模型": 1,
    "API": 1
  },
  "doc_length": 120,      # 总共 120 个词
  "unique_terms": 85      # 不重复的词有 85 个
}`}</pre>
            </div>
          </div>
        </div>
      </StageCard>

      {/* Stage 6: Storage */}
      <StageCard number={6} title="存储 VectorStore + BM25Indexer + ImageStorage" icon={Database} color="green">
        <div className="space-y-4">
          {/* ChromaDB */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="info">向量存储</Badge>
              <span className="text-sm font-semibold text-gray-900">ChromaDB</span>
            </div>
            <p className="text-xs text-gray-600">
              使用余弦相似度（<code>hnsw:space: cosine</code>）。ChromaDB 返回 cosine distance（0=相同，2=相反），系统将其转换为相似度分数：
            </p>
            <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
              score = 1.0 - (distance / 2.0)  #  clamped to [0.0, 1.0]
            </div>
            <p className="text-xs text-gray-600">
              Metadata 经过清理确保 ChromaDB 兼容（仅字符串/整数/浮点/布尔值），空元数据用 <code>{"'_placeholder': 'true'"}</code> 占位。
            </p>
          </div>

          {/* BM25Indexer */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="info">BM25 索引</Badge>
              <span className="text-sm font-semibold text-gray-900">BM25Indexer</span>
            </div>
            <div className="bg-gray-900 rounded-lg p-3 font-mono text-xs text-green-400">
              <pre>{`# IDF
idf = log((N - df + 0.5) / (df + 0.5))

# BM25 Score
score = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (doc_len / avg_len)))

# Parameters
k1 = 1.5   # term frequency saturation
b  = 0.75  # length normalization`}</pre>
            </div>
            <div className="bg-blue-50 rounded-md p-3 border border-blue-200 text-xs mt-2"
            >
              <p className="font-semibold text-blue-800 mb-1"
              >BM25 查询过程示例</p
              >
              <p className="text-blue-800"
              >假设用户查询 "Azure OpenAI 配置"，QueryProcessor 提取关键词 ["Azure", "OpenAI", "配置"]</p
              >
              <div className="bg-white rounded p-2 mt-1 font-mono text-blue-900"
              >
                <p
                >Chunk A: "Azure OpenAI 服务配置指南..." → Azure(tf=1) + OpenAI(tf=1) + 配置(tf=1) → score = 8.5</p
                >
                <p
                >Chunk B: "OpenAI GPT-4 模型介绍..." → OpenAI(tf=1) → score = 3.2</p
                >
                <p
                >Chunk C: "AWS 云服务配置..." → 配置(tf=1) → score = 1.8</p
                >
                <p className="text-blue-500 mt-1"
                >↑ 三个词都匹配的 Chunk A 得分最高，排在最前面</p
                >
              </div
              >
            </div
            >
            <p className="text-xs text-gray-600 mt-2"
            >
              索引存储为 JSON 文件 <code>data/db/bm25/{'{collection}'}_bm25.json</code>，采用原子写入（先写 .tmp 再 rename）。
            </p>
          </div>

          {/* ImageStorage */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="info">图片索引</Badge>
              <span className="text-sm font-semibold text-gray-900">ImageStorage</span>
            </div>
            <p className="text-xs text-gray-600">
              SQLite 索引 <code>data/db/image_index.db</code>，记录图片 ID、文件路径、集合、文档哈希、页码。
              实际图片文件存储在 <code>data/images/{'{collection}'}/</code>。
            </p>
          </div>
        </div>
      </StageCard>

      {/* Chunking comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ComparisonCard
          title="递归字符分块"
          badge="当前实现"
          items={['按优先级拆分：段落 → 换行 → 句子 → 单词 → 字符', '优先保持语义完整性', 'Markdown 感知']}
          pros={['尊重文档结构', '分隔符层级丰富', 'Markdown 感知']}
          cons={['对结构化文档可能不均匀', '依赖 langchain']}
        />
        <ComparisonCard
          title="语义分块"
          badge="预留接口"
          items={['按语义边界拆分', '计算句子嵌入相似度', 'chunk 质量更高']}
          pros={['边界在语义变化处', '避免主题被拆散']}
          cons={['额外 Embedding 计算', '实现复杂，调参难']}
          muted
        />
        <ComparisonCard
          title="固定长度分块"
          badge="预留接口"
          items={['按固定字符数截断', '简单直接', '不考虑语义边界']}
          pros={['实现最简单', 'chunk 大小均匀']}
          cons={['可能截断句子', '检索质量较差']}
          muted
        />
      </div>

      {/* Pipeline orchestration */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">Pipeline 编排器</h2>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-700">
          <p>
            <code>IngestionPipeline.run()</code> 编排 6 个阶段，每个阶段记录 <code>TraceContext</code>。
            任意阶段失败时调用 <code>integrity_checker.mark_failed()</code>，已成功的阶段不回滚。
          </p>
          <div className="bg-gray-50 rounded-lg p-3 font-mono text-xs">
            <p>force=True → 跳过完整性检查，强制重新处理</p>
            <p>on_progress 回调 → 每阶段完成通知前端进度</p>
            <p>PipelineResult → success, chunk_count, vector_ids, stages</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
