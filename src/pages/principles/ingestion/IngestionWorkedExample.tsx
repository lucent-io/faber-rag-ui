import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Database, FileCheck, FileText, Scissors, Sparkles, Zap } from 'lucide-react';

const stages = [
  {
    icon: FileCheck,
    title: '1. 完整性检查：先确认是不是处理过',
    before: '文件：Azure部署指南.pdf（12 KB）',
    after: 'SHA256：8f21…c90a；历史表中没有该指纹，所以继续',
    why: '文件名可以改，文件内容指纹更可靠。同一文件再次上传时可直接跳过昂贵的解析和模型调用。',
  },
  {
    icon: FileText,
    title: '2. 加载：把 PDF 变成系统能处理的 Document',
    before: 'PDF 中有标题、两段正文和一张配置截图',
    after: 'Document.text 保存 Markdown；图片另存为 azure_3_1.png；正文留下 [IMAGE: azure_3_1]',
    why: '文本和图片采用不同方式处理，但通过图片 ID 保持关联，检索到文字时仍能找回原图。',
  },
  {
    icon: Scissors,
    title: '3. 分块：把长文切成可单独检索的小段',
    before: '一整篇长文，查询时无法精确指出相关位置',
    after: 'Chunk_A=模型配置；Chunk_B=连接测试；Chunk_C=常见错误',
    why: '重叠区会让上一段末尾在下一段再次出现，避免一句完整的话恰好被切断。',
  },
  {
    icon: Sparkles,
    title: '4. 精化与增强：让片段更干净、更容易理解',
    before: '“3.2 配 置\nprovider : qwen … 页脚 03”',
    after: '正文清理为“配置 provider: qwen”；metadata 增加标题、摘要、标签和图片引用',
    why: '精化改变可检索正文；元数据描述正文但不替代正文，可用于筛选、展示来源和调试。',
  },
  {
    icon: Zap,
    title: '5. 编码：同一个 chunk 生成两套检索凭据',
    before: 'Chunk_A：“Azure 模型配置 provider qwen”',
    after: 'Dense：[0.12, -0.07, … 共1024维]；Sparse：{azure:1, 模型:1, 配置:1, provider:1, qwen:1}',
    why: 'Dense 表示整体语义；Sparse 保留词频。后续语义检索和 BM25 检索会分别使用它们。',
  },
  {
    icon: Database,
    title: '6. 存储：分别放入最适合它的数据结构',
    before: '正文、向量、词频、图片和处理历史都已生成',
    after: 'ChromaDB 存正文+向量；BM25 JSON 存倒排索引；图片目录存原图；SQLite 存处理历史',
    why: '它们通过 chunk_id、document_id、image_id 相互关联，不是四份互不相干的数据。',
  },
];

export function IngestionWorkedExample() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-gray-900">完整例子：一份 PDF 入库后到底变成了什么</h2>
      </CardHeader>
      <CardContent className="space-y-5 text-sm text-gray-700">
        <div className="rounded-md border border-blue-200 bg-blue-50 p-4">
          <p className="font-semibold text-blue-900">原始文档《Azure 部署指南》</p>
          <div className="mt-2 space-y-1 rounded-md bg-white p-3 text-xs text-gray-700">
            <p><strong>模型配置：</strong>在 settings.yaml 中设置 provider、model、base_url 和 api_key。</p>
            <p><strong>连接测试：</strong>启动服务后访问 /health，返回 status=ok 表示连接成功。</p>
            <p><strong>常见错误：</strong>401 通常表示 api_key 错误，429 表示请求过于频繁。</p>
            <p><strong>图片：</strong>第 3 页有一张 settings.yaml 配置截图。</p>
          </div>
        </div>

        <div className="space-y-3">
          {stages.map((stage) => (
            <div key={stage.title} className="rounded-md border border-gray-200 p-4">
              <div className="flex items-center gap-2">
                <stage.icon className="h-4 w-4 flex-shrink-0 text-primary-600" />
                <h3 className="font-semibold text-gray-900">{stage.title}</h3>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="rounded-md bg-gray-50 px-3 py-2 text-xs"><strong>处理前：</strong>{stage.before}</div>
                <div className="rounded-md bg-green-50 px-3 py-2 text-xs text-green-900"><strong>处理后：</strong>{stage.after}</div>
              </div>
              <p className="mt-2 text-xs text-gray-600"><strong>为什么需要：</strong>{stage.why}</p>
            </div>
          ))}
        </div>

        <section className="space-y-3">
          <h3 className="font-semibold text-gray-900">把“分块和重叠”展开看</h3>
          <p className="text-xs text-gray-600">
            项目当前配置是 <code>chunk_size=200</code>、<code>chunk_overlap=20</code> 个字符。下面为了看清边界，用更短的句子演示：
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs">
              <p className="font-semibold text-blue-900">Chunk_A</p>
              <p className="mt-1 text-blue-800">模型配置需要填写 provider、model、base_url 和 <mark>api_key</mark></p>
            </div>
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-xs">
              <p className="font-semibold text-green-900">Chunk_B</p>
              <p className="mt-1 text-green-800"><mark>api_key</mark> 填写后启动服务，访问 /health 进行连接测试</p>
            </div>
            <div className="rounded-md border border-orange-200 bg-orange-50 p-3 text-xs">
              <p className="font-semibold text-orange-900">为什么重复 api_key</p>
              <p className="mt-1 text-orange-800">它位于切分边界。保留少量重叠后，A 和 B 都不会丢失这条关键关系。</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-gray-900">最终一个 Chunk 的完整样子</h3>
          <div className="overflow-x-auto rounded-md bg-gray-900 p-4 font-mono text-xs text-green-400">
            <pre>{`Chunk(
  id="8f21_chunk_0",
  text="模型配置需要填写 provider、model、base_url 和 api_key。",
  metadata={
    "source_path": "Azure部署指南.pdf",
    "page": 3,
    "chunk_index": 0,
    "title": "模型配置",
    "summary": "Azure 模型连接所需配置项",
    "tags": ["Azure", "配置"],
    "image_refs": ["azure_3_1"]
  }
)`}</pre>
          </div>
        </section>

        <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3 text-xs text-yellow-900">
          <strong>最容易混淆：</strong>Embedding 不是摘要，也不是加密后的正文；它是一组用于比较语义距离的数字。BM25 索引也不保存“答案”，它只记录某个词出现在哪些 chunk、出现几次。
        </div>
      </CardContent>
    </Card>
  );
}
