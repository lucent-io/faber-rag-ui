import { Card, CardContent, CardHeader } from '@/components/ui/Card';

export function GoldenTestSetCard() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-bold text-gray-900">Golden Test Set 怎么写？</h2>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-700">
          Golden Test Set 就是一份 JSON 考卷。后端现在支持两种写法：推荐用对象包一层 <code>test_cases</code>，
          也兼容直接写数组。
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-900 mb-2">Ragas 常用格式：给参考答案</p>
            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
              <pre>{`{
  "test_cases": [
    {
      "query": "系统的分块策略是什么？",
      "reference_answer": "系统使用递归分块，并可配置 chunk 大小和 overlap。"
    }
  ]
}`}</pre>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-900 mb-2">Custom 常用格式：给正确来源或 chunk ID</p>
            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
              <pre>{`{
  "test_cases": [
    {
      "query": "系统的分块策略是什么？",
      "expected_sources": ["系统设计说明.pdf"]
    },
    {
      "query": "chunk overlap 默认是多少？",
      "expected_chunk_ids": ["doc_0001_chunk_0003"]
    }
  ]
}`}</pre>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-700">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="font-semibold text-gray-900 mb-1">字段解释</p>
            <ul className="list-disc list-inside space-y-1">
              <li><code>query</code>：要问系统的问题，必填。</li>
              <li><code>reference_answer</code>：参考答案，Ragas 更常用。</li>
              <li><code>expected_sources</code>：正确答案所在文件，Custom 可用，准备最简单。</li>
              <li><code>expected_chunk_ids</code>：正确资料片段 ID，Custom 可用，评分更精确。</li>
            </ul>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="font-semibold text-gray-900 mb-1">小白建议</p>
            <ul className="list-disc list-inside space-y-1">
              <li>先准备 5 到 10 个你非常熟悉的问题。</li>
              <li>不知道 chunk ID 时先填写来源文件名；同一文件内容很多时再改用 chunk ID。</li>
              <li>先用 Custom 看资料是否找对。</li>
              <li>检索稳定后，再用 Ragas 看回答是否可靠。</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
