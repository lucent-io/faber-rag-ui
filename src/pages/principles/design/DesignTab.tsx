import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import {
  Settings, Shield, Eye, Hash, Puzzle, Code,
  ArrowRight, Filter, Scale, Image, FileText,
} from 'lucide-react';
import { DesignIncidentExample } from './DesignIncidentExample';

const COLOR_STYLES = {
  blue: {
    card: 'bg-blue-50 border-blue-200',
    icon: 'text-blue-600',
    detailBorder: 'border-blue-100',
    codeBg: 'bg-blue-900',
  },
  green: {
    card: 'bg-green-50 border-green-200',
    icon: 'text-green-600',
    detailBorder: 'border-green-100',
    codeBg: 'bg-green-900',
  },
  purple: {
    card: 'bg-purple-50 border-purple-200',
    icon: 'text-purple-600',
    detailBorder: 'border-purple-100',
    codeBg: 'bg-purple-900',
  },
  orange: {
    card: 'bg-orange-50 border-orange-200',
    icon: 'text-orange-600',
    detailBorder: 'border-orange-100',
    codeBg: 'bg-orange-900',
  },
} as const;

const principles = [
  {
    icon: Settings,
    title: '可配置驱动',
    desc: 'settings.yaml 驱动所有组件，无需修改代码即可切换 Provider。',
    color: 'blue' as const,
    detail: '想象你在玩积木：settings.yaml 就是一张"说明书"，告诉系统"用哪块积木"。比如今天想用 OpenAI 的 Embedding，明天想换成 Qwen，只需要改配置文件里的一个字段，不用改任何代码。',
    example: 'embedding:\n  provider: "openai"  # 改成 "qwen" 就切换',
  },
  {
    icon: Shield,
    title: '优雅降级',
    desc: 'LLM 失败自动回退规则层，单路检索失败另一路兜底。',
    color: 'green' as const,
    detail: '就像去医院：先做高端检查（CT/MRI），如果机器坏了，医生还能用听诊器和问诊来诊断。系统也是这样——LLM 精化失败时，还有规则层兜底；一路检索失败时，另一路还能继续工作。',
    example: 'LLM 精化失败 → 用 regex 规则清理\n稠密检索失败 → 返回稀疏检索结果',
  },
  {
    icon: Eye,
    title: '可观测性',
    desc: '每个阶段记录 TraceContext，耗时、输入输出、错误信息全追踪。',
    color: 'purple' as const,
    detail: '就像快递物流跟踪：你随时能知道包裹"到哪了"。系统的 Trace 也一样，记录每个阶段花了多少时间、处理了多少数据、有没有报错。出问题时不抓瞎，看日志就知道卡在哪。',
    example: 'trace.jsonl:\n{"stage":"dense_retrieval","elapsed_ms":45}',
  },
  {
    icon: Hash,
    title: '幂等性',
    desc: '基于 SHA256 的完整性检查，相同文档不会重复处理。',
    color: 'orange' as const,
    detail: '幂等 = 做多少次结果都一样。就像按电梯按钮：按一次和按十次，电梯都只来一次。系统用 SHA256（文件指纹）判断：这个文件处理过没有？处理过就直接跳过，不浪费算力。',
    example: 'SHA256("你好") = a8f5f167f44f...\n同样文件 = 同样哈希 = 跳过处理',
  },
  {
    icon: Puzzle,
    title: '可插拔',
    desc: '工厂模式注册 Provider，新增后端只需实现接口并注册。',
    color: 'blue' as const,
    detail: '想象 USB 接口：键盘、鼠标、U 盘都能插，因为它们的接口标准一样。系统的工厂模式也一样——所有 Embedding 模型都实现同一个接口，新增一个模型就像"插一个新的 USB 设备"，其他地方不用改。',
    example: 'class MyEmbedding(BaseEmbedding):\n  def embed(self, text): ...\n\nfactory.register("my", MyEmbedding)',
  },
  {
    icon: Code,
    title: '确定性',
    desc: 'chunk ID 基于内容哈希生成，相同内容始终生成相同 ID。',
    color: 'green' as const,
    detail: '确定性 = 同样的输入永远得到同样的输出。chunk ID 不是随机生成的，而是根据内容算出来的哈希值。这样同一个文档分出来的 chunk，今天和明天 ID 都一样，不会重复入库，也方便追踪。',
    example: 'chunk_id = sha256(chunk_text)[:16]\n"今天天气" → 永远得到 "a3f7..."',
  },
];

export function DesignTab() {
  return (
    <div className="space-y-6">
      {/* Principles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {principles.map((p) => {
          const styles = COLOR_STYLES[p.color];
          return (
            <div key={p.title} className={`rounded-xl border p-5 space-y-3 ${styles.card}`}>
              <p.icon className={`h-6 w-6 ${styles.icon}`} />
              <h3 className="font-semibold text-gray-900">{p.title}</h3>
              <p className="text-sm text-gray-600">{p.desc}</p>
              <div className={`bg-white/70 rounded-lg p-3 border ${styles.detailBorder}`}>
                <p className="text-xs text-gray-600 leading-relaxed">{p.detail}</p>
              </div>
              <div className={`${styles.codeBg} rounded-lg p-3 font-mono text-xs text-green-400 overflow-x-auto`}>
                <pre>{p.example}</pre>
              </div>
            </div>
          );
        })}
      </div>

      <DesignIncidentExample />

      {/* Error handling */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">错误处理策略</h2>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-4">
            系统任何环节都可能出错：LLM 服务挂了、网络超时、文件解析失败。我们不希望一个环节出错就导致整个系统崩溃，所以每个环节都有"备用方案"。
          </p>
          <div className="space-y-3">
            {[
              {
                stage: '精化 / 元数据增强',
                strategy: 'LLM 调用失败 → 自动降级到规则层结果',
                detail: 'LLM 可能因为网络或额度问题不可用，此时系统用预先写好的正则规则来清理文本，虽然效果略差，但不会中断流程。',
                icon: Filter,
              },
              {
                stage: '重排序',
                strategy: 'Cross-Encoder / LLM 失败 → 返回原始融合顺序',
                detail: '重排序只是"锦上添花"，失败了也不影响检索结果的正确性，只是排名可能不够精准。',
                icon: Scale,
              },
              {
                stage: '图片处理',
                strategy: 'Vision LLM 失败 → 保留原始图片引用，不生成描述',
                detail: '图片描述失败时，系统仍然保留图片的引用标记，用户还是能看到图片，只是没有文字描述。',
                icon: Image,
              },
              {
                stage: '文档加载',
                strategy: '单页解析失败 → 跳过该页，继续处理后续页',
                detail: 'PDF 某一页可能格式异常导致解析失败，跳过这一页，其他正常页面继续处理，不因为一页坏掉而丢掉整份文档。',
                icon: FileText,
              },
            ].map((row) => (
              <div key={row.stage} className="rounded-lg border border-gray-200 p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <row.icon className="h-5 w-5 text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{row.stage}</p>
                    <p className="text-xs text-gray-600">{row.strategy}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-green-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-gray-500 pl-[52px]">{row.detail}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* TraceContext */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">TraceContext 可观测性</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <p>
            每个 Pipeline 阶段和查询阶段都记录 TraceContext，写入 <code>logs/traces.jsonl</code>。
            这是系统的"黑匣子"，出了任何问题都能回放整个过程。
          </p>

          <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
            <pre>{`{
  "trace_id": "550e8400-e29b-41d4-a716-446655440000",
  "trace_type": "query",
  "started_at": "2024-01-01T00:00:00+00:00",
  "finished_at": "2024-01-01T00:00:05+00:00",
  "total_elapsed_ms": 5234.56,
  "stages": [
    {
      "stage": "query_processing",
      "timestamp": "2024-01-01T00:00:00+00:00",
      "elapsed_ms": 12.3,
      "data": { "original": "什么是RAG", "keywords": ["什么", "RAG"] }
    },
    {
      "stage": "dense_retrieval",
      "timestamp": "2024-01-01T00:00:01+00:00",
      "elapsed_ms": 45.2,
      "data": { "method": "cosine", "top_k": 20, "result_count": 20 }
    },
    {
      "stage": "sparse_retrieval",
      "timestamp": "2024-01-01T00:00:01+00:00",
      "elapsed_ms": 8.5,
      "data": { "method": "bm25", "keywords": ["RAG"], "result_count": 20 }
    },
    {
      "stage": "fusion",
      "timestamp": "2024-01-01T00:00:01+00:00",
      "elapsed_ms": 1.2,
      "data": { "method": "rrf", "input_lists": 2, "top_k": 20, "result_count": 20 }
    },
    {
      "stage": "rerank",
      "timestamp": "2024-01-01T00:00:03+00:00",
      "elapsed_ms": 2340.1,
      "data": { "method": "cross_encoder", "input_count": 20, "output_count": 5 }
    },
    {
      "stage": "build_response",
      "timestamp": "2024-01-01T00:00:05+00:00",
      "elapsed_ms": 827.3,
      "data": { "citation_count": 5, "image_count": 0 }
    }
  ],
  "metadata": {}
}`}</pre>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="font-semibold text-blue-800 mb-1">查询阶段</p>
              <ul className="list-disc list-inside text-blue-800 space-y-0.5">
                <li>query_processing — 原始查询、提取的关键词</li>
                <li>dense_retrieval — 方法、Provider、top_k、结果数、chunk 快照</li>
                <li>sparse_retrieval — 方法、关键词数、top_k、结果数、chunk 快照</li>
                <li>fusion — 方法（rrf）、输入列表数、top_k、结果数</li>
                <li>rerank — 方法、Provider、输入/输出数、chunk 详情</li>
                <li>build_response — 响应构建信息</li>
              </ul>
            </div>
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <p className="font-semibold text-green-800 mb-1">摄取阶段</p>
              <ul className="list-disc list-inside text-green-800 space-y-0.5">
                <li>load — 文档 ID、文本长度、图片数</li>
                <li>split — 分块数、平均分块大小、每个 chunk 的详情</li>
                <li>transform — 精化/丰富方式、标题/标签/摘要</li>
                <li>embed — 稠密向量维度、稀疏统计、成功/失败数</li>
                <li>upsert — ChromaDB/BM25/图片存储详情</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backend Logging System */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold text-gray-900">后端日志系统实现</h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          <p>
            后端代码位于 <code>/Users/lyn/Desktop/faber-rag</code>（或 <code>/Users/lyn/PycharmProjects/faber-rag</code>）。
            系统使用 <strong>loguru</strong> 作为日志框架，实现双通道输出：控制台实时查看 + 文件持久化存储。
            每个模块通过 <code>get_logger(name)</code> 获取带名称的 logger，日志中自动包含模块名、函数名和行号。
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 mb-2">日志配置代码位置</p>
              <p className="text-gray-600 mb-2">
                <code>backend/app/core/logging.py</code> — 统一配置 loguru
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-0.5">
                <li>控制台输出：带颜色，格式含时间/级别/模块/函数/行号</li>
                <li>文件输出：<code>./data/logs/faber_rag.log</code></li>
                <li>文件按 500MB 自动轮转（rotation）</li>
                <li>保留最近 10 天日志（retention）</li>
                <li>日志级别通过环境变量 <code>LOG_LEVEL</code> 控制（默认 INFO）</li>
              </ul>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="font-semibold text-gray-900 mb-2">各模块日志记录点</p>
              <ul className="list-disc list-inside text-gray-700 space-y-0.5">
                <li><code>app/api/upload.py</code> — 文件上传成功/失败</li>
                <li><code>app/services/processing.py</code> — 文档加载、解析、清洗、分块各阶段耗时</li>
                <li><code>app/services/retrieval.py</code> — 模型加载、索引构建/保存/加载、BM25 构建</li>
                <li><code>app/services/advanced_retrieval.py</code> — LLM 查询扩展/重写失败</li>
                <li><code>app/core/database.py</code> — 数据库初始化完成</li>
                <li><code>app/main.py</code> — 应用启动/关闭生命周期</li>
              </ul>
            </div>
          </div>

          <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
            <pre>{`# backend/app/core/logging.py
import sys
from pathlib import Path
from loguru import logger
from app.core.config import get_settings

settings = get_settings()

# 清除默认 handler
logger.remove()

# 控制台输出 —— 带颜色，含模块名/函数名/行号
logger.add(
    sys.stdout,
    level=settings.LOG_LEVEL,
    format=(
        "<green>{time:YYYY-MM-DD HH:mm:ss}</green> | "
        "<level>{level: <8}</level> | "
        "<cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - "
        "<level>{message}</level>"
    ),
)

# 文件输出 —— 自动轮转 500MB，保留 10 天
log_path = Path(settings.LOG_FILE)
log_path.parent.mkdir(parents=True, exist_ok=True)

logger.add(
    settings.LOG_FILE,
    rotation="500 MB",
    retention="10 days",
    level=settings.LOG_LEVEL,
    encoding="utf-8",
)

# 每个模块获取自己的 logger
def get_logger(name: str):
    return logger.bind(name=name)
`}</pre>
          </div>

          <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
            <pre>{`# 实际日志输出示例
2024-01-15 09:23:45 | INFO     | app.main:lifespan:17 - Starting Faber RAG v0.1.0
2024-01-15 09:23:45 | INFO     | app.core.database:init_db:115 - Database initialized
2024-01-15 09:24:12 | INFO     | app.api.upload:upload_file:51 - File saved: ./data/uploads/abc123.pdf
2024-01-15 09:24:13 | INFO     | app.services.processing:process:706 - Loaded document: abc123, type: pdf
2024-01-15 09:24:13 | INFO     | app.services.processing:process:710 - Parsed document: 15432 chars
2024-01-15 09:24:13 | INFO     | app.services.processing:process:714 - Cleaned document: 15201 chars
2024-01-15 09:24:13 | INFO     | app.services.processing:process:719 - Created 12 chunks
2024-01-15 09:24:15 | INFO     | app.services.retrieval:build:378 - Building vector index...
2024-01-15 09:24:18 | INFO     | app.services.retrieval:build:398 - Building BM25 index...
2024-01-15 09:24:18 | INFO     | app.services.retrieval:build:402 - Hybrid index built successfully
2024-01-15 09:24:18 | ERROR    | app.services.processing:parse:192 - PDF parsing error: ...
`}</pre>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <p className="font-semibold text-blue-800 mb-1">为什么用 loguru？</p>
              <p className="text-blue-800">
                Python 标准库 logging 配置繁琐，loguru 开箱即用：自动处理线程安全、支持异步、自动轮转、格式美观。
                一行 <code>logger.bind(name=...)</code> 就能给每个模块打上标签。
              </p>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
              <p className="font-semibold text-purple-800 mb-1">日志级别怎么选？</p>
              <p className="text-purple-800">
                <strong>DEBUG</strong>：开发调试用，输出最详细。<br/>
                <strong>INFO</strong>：生产环境默认，记录关键流程节点。<br/>
                <strong>ERROR</strong>：只记录异常和失败，体积最小。<br/>
                通过 <code>.env</code> 文件中的 <code>LOG_LEVEL=INFO</code> 切换。
              </p>
            </div>
            <div className="bg-orange-50 rounded-lg p-3 border border-orange-200">
              <p className="font-semibold text-orange-800 mb-1">日志能做什么？</p>
              <p className="text-orange-800">
                1. 定位异常：看 ERROR 行的函数名和行号。<br/>
                2. 性能分析：对比相邻 INFO 行的时间戳算耗时。<br/>
                3. 审计追踪：谁上传了什么文件、生成了多少 chunk。<br/>
                4. 容量监控：日志文件大小反映系统活跃度。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
