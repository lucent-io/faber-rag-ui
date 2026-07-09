import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ArrowDown, BookOpen, FileText, MessageSquare, Search } from 'lucide-react';

const steps = [
  {
    number: 1,
    title: '先把资料变成可检索的知识',
    icon: FileText,
    input: '输入：Azure部署指南.pdf',
    output: '输出：Chunk_A、Chunk_B、Chunk_C，以及每个 chunk 的向量、关键词和来源信息',
    detail: '系统提取文字，再切成小段。这样查询时只需要取最相关的小段，不必每次把整份 PDF 都交给模型。',
  },
  {
    number: 2,
    title: '用户提出问题',
    icon: MessageSquare,
    input: '输入：“Azure 模型怎么配置？”',
    output: '输出：原问题 + 关键词 [Azure, 模型, 配置] + 可选过滤条件',
    detail: '原问题交给语义检索，关键词交给 BM25。两条检索路线看同一个问题，但各自擅长的判断不同。',
  },
  {
    number: 3,
    title: '两条路线同时查资料',
    icon: Search,
    input: '语义路线理解“怎么设置”；关键词路线精确匹配“Azure、模型、配置”',
    output: 'Dense 排名：[B, A, C]；BM25 排名：[A, B, C]',
    detail: 'Dense 能找到同义表达，BM25 能抓住产品名、型号等精确词。任何一路单独使用都有盲区。',
  },
  {
    number: 4,
    title: '合并、重排并生成可引用结果',
    icon: BookOpen,
    input: '输入：两份排名和候选 chunk 的正文',
    output: '输出：最终顺序 [A, B, C]，以及正文、来源文件、页码、分数',
    detail: 'RRF 先合并排名；重排器可再判断“哪个片段真正回答了问题”；ResponseBuilder 最后组织引用。',
  },
];

export function RagQuestionJourney() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-gray-900">一条问题如何走完整个 RAG 系统</h2>
      </CardHeader>
      <CardContent className="space-y-5 text-sm text-gray-700">
        <div className="rounded-md border border-blue-200 bg-blue-50 p-4">
          <p className="font-semibold text-blue-900">贯穿所有页面的例子</p>
          <p className="mt-1 text-blue-800">
            已上传《Azure 部署指南》，用户询问“Azure 模型怎么配置？”。下面只看数据每经过一个模块，发生了什么变化。
          </p>
        </div>

        <div className="space-y-2">
          {steps.map((step, index) => (
            <div key={step.number}>
              <div className="rounded-md border border-gray-200 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                    {step.number}
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <step.icon className="h-4 w-4 flex-shrink-0 text-primary-600" />
                      <h3 className="font-semibold text-gray-900">{step.title}</h3>
                    </div>
                    <p className="text-xs text-gray-600">{step.detail}</p>
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                      <div className="rounded-md bg-gray-50 px-3 py-2 text-xs"><strong>进入模块前：</strong>{step.input}</div>
                      <div className="rounded-md bg-green-50 px-3 py-2 text-xs text-green-900"><strong>离开模块后：</strong>{step.output}</div>
                    </div>
                  </div>
                </div>
              </div>
              {index < steps.length - 1 && <ArrowDown className="mx-auto my-1 h-4 w-4 text-gray-400" />}
            </div>
          ))}
        </div>

        <div className="rounded-md bg-gray-900 p-4 font-mono text-xs text-green-400">
          <p>最终返回给用户：</p>
          <p className="mt-2 text-white">在 settings.yaml 中设置 provider、model、base_url 和 api_key。</p>
          <p className="mt-1 text-gray-300">来源：[1] Azure部署指南.pdf，第 3 页，Chunk_A</p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-md border border-gray-200 p-3 text-xs">
            <p className="font-semibold text-gray-900">检索不是生成</p>
            <p className="mt-1 text-gray-600">检索负责找出资料；生成负责基于资料组织语言。找错资料时，模型再聪明也很难答对。</p>
          </div>
          <div className="rounded-md border border-gray-200 p-3 text-xs">
            <p className="font-semibold text-gray-900">Chunk 不是一份新文档</p>
            <p className="mt-1 text-gray-600">它只是原文的一小段，并保留来源、页码等 metadata，方便最后追溯原文。</p>
          </div>
          <div className="rounded-md border border-gray-200 p-3 text-xs">
            <p className="font-semibold text-gray-900">分数不是最终正确率</p>
            <p className="mt-1 text-gray-600">检索分数只表示相对相关程度；真正的系统质量还要通过评估集验证。</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
