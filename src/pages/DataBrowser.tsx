import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataService } from '@/services/api';
import { Card, CardContent } from '@/components/ui/Card';
import { ExpandableCard } from '@/components/ui/ExpandableCard';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { FileText, Image as ImageIcon, Trash2, AlertTriangle, RefreshCw } from 'lucide-react';
import { formatTimestamp, formatRelativeTime } from '@/utils/date';
import { formatNumber } from '@/utils/number';
import { Document } from '@/types';

export function DataBrowser() {
  const [selectedCollection, setSelectedCollection] = useState<string>('');
  const [expandedDocs, setExpandedDocs] = useState<Set<string>>(new Set());
  const [confirmReset, setConfirmReset] = useState(false);
  const queryClient = useQueryClient();

  const { data: collections } = useQuery({
    queryKey: ['data', 'collections'],
    queryFn: dataService.listCollections,
  });

  const { data: documents, isLoading, refetch } = useQuery({
    queryKey: ['data', 'documents', selectedCollection],
    queryFn: () => dataService.listDocuments(selectedCollection || undefined),
  });

  const { data: chunks, isLoading: loadingChunks } = useQuery({
    queryKey: ['data', 'chunks', Array.from(expandedDocs)[0], selectedCollection],
    queryFn: () => {
      const docHash = Array.from(expandedDocs)[0];
      return docHash ? dataService.getChunks(docHash, selectedCollection || undefined) : [];
    },
    enabled: expandedDocs.size > 0,
  });

  const { data: images, isLoading: loadingImages } = useQuery({
    queryKey: ['data', 'images', Array.from(expandedDocs)[0], selectedCollection],
    queryFn: () => {
      const docHash = Array.from(expandedDocs)[0];
      return docHash ? dataService.getImages(docHash, selectedCollection || undefined) : [];
    },
    enabled: expandedDocs.size > 0,
  });

  const deleteMutation = useMutation({
    mutationFn: ({ sourcePath, collection, sourceHash }: {
      sourcePath: string;
      collection: string;
      sourceHash?: string;
    }) => dataService.deleteDocument(sourcePath, collection, sourceHash),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['data', 'documents'] });
      queryClient.invalidateQueries({ queryKey: ['data', 'collections'] });
    },
  });

  const resetMutation = useMutation({
    mutationFn: dataService.resetAll,
    onSuccess: () => {
      queryClient.invalidateQueries();
      setConfirmReset(false);
    },
  });

  const handleToggleExpand = (docHash: string) => {
    const newExpanded = new Set(expandedDocs);
    if (newExpanded.has(docHash)) {
      newExpanded.delete(docHash);
    } else {
      newExpanded.clear();
      newExpanded.add(docHash);
    }
    setExpandedDocs(newExpanded);
  };

  const handleDelete = (doc: Document) => {
    if (window.confirm(`确定要删除文档 "${doc.source_path}" 吗？此操作不可撤销。`)) {
      deleteMutation.mutate({
        sourcePath: doc.source_path,
        collection: doc.collection || 'default',
        sourceHash: doc.source_hash,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Collection Filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">集合:</label>
          <select
            value={selectedCollection}
            onChange={(e) => setSelectedCollection(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">全部集合</option>
            {collections?.map((col) => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            刷新
          </Button>
        </div>
        <span className="text-sm text-gray-600">
          共 {documents?.length || 0} 个文档
        </span>
      </div>

      {/* Documents List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : documents && documents.length > 0 ? (
        <div className="space-y-4">
          {documents.map((doc) => {
            const isExpanded = expandedDocs.has(doc.source_hash);
            const docChunks = isExpanded && chunks ? chunks.filter(c => c.metadata?.doc_hash === doc.source_hash) : [];
            const docImages = isExpanded && images ? images.filter(img => img.doc_hash === doc.source_hash) : [];

            return (
              <Card key={doc.source_hash} className="overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="h-5 w-5 text-primary-600 flex-shrink-0" />
                        <h3 className="font-medium text-gray-900 truncate">
                          {doc.source_path.split('/').pop()}
                        </h3>
                        {doc.collection && (
                          <Badge variant="info">{doc.collection}</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>{formatNumber(doc.chunk_count)} 个片段</span>
                        <span>{doc.image_count} 张图片</span>
                        <span>{formatRelativeTime(doc.processed_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleExpand(doc.source_hash)}
                      >
                        {isExpanded ? '收起' : '展开'}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(doc)}
                        isLoading={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-4 bg-gray-50 space-y-4">
                    {/* Document Metadata */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">来源:</span>
                        <p className="text-gray-900 truncate">{doc.source_path}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Hash:</span>
                        <code className="text-xs bg-gray-200 px-1 rounded">
                          {doc.source_hash.slice(0, 16)}...
                        </code>
                      </div>
                      <div>
                        <span className="text-gray-600">处理时间:</span>
                        <p className="text-gray-900">{formatTimestamp(doc.processed_at)}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">集合:</span>
                        <p className="text-gray-900">{doc.collection || 'default'}</p>
                      </div>
                    </div>

                    {/* Chunks */}
                    {loadingChunks ? (
                      <div className="text-center py-4">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto"></div>
                      </div>
                    ) : docChunks.length > 0 ? (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">
                          片段 ({docChunks.length})
                        </h4>
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                          {docChunks.slice(0, 5).map((chunk, idx) => (
                            <div
                              key={chunk.id}
                              className="bg-white p-3 rounded-lg border border-gray-200"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-gray-600">
                                  Chunk #{idx + 1}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {chunk.text.length} 字符
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 line-clamp-3">
                                {chunk.text}
                              </p>
                            </div>
                          ))}
                          {docChunks.length > 5 && (
                            <p className="text-center text-sm text-gray-500">
                              还有 {docChunks.length - 5} 个片段...
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-4">暂无片段数据</p>
                    )}

                    {/* Images */}
                    {loadingImages ? (
                      <div className="text-center py-4">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto"></div>
                      </div>
                    ) : docImages.length > 0 ? (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">
                          图片 ({docImages.length})
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {docImages.map((image) => (
                            <div
                              key={image.image_id}
                              className="bg-white p-2 rounded-lg border border-gray-200"
                            >
                              <div className="aspect-square bg-gray-100 rounded flex items-center justify-center">
                                <ImageIcon className="h-8 w-8 text-gray-400" />
                              </div>
                              <p className="text-xs text-gray-600 mt-1 truncate">
                                第 {image.page} 页
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-4">暂无图片</p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">暂无文档</p>
              <p className="text-sm text-gray-500 mt-1">
                请使用文档处理页面上传并处理文件
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reset All Data */}
      <ExpandableCard
        title="危险区域：清空所有数据"
        headerClassName="bg-red-50 border-red-200"
        contentClassName="bg-red-50"
      >
        <Alert variant="error" icon={AlertTriangle}>
          <p className="font-medium">高风险操作</p>
          <p className="mt-1">
            此操作将<strong>永久删除</strong>所有数据：ChromaDB 集合、BM25 索引、图片、处理历史记录和追踪日志。
            <strong>此操作无法撤销！</strong>
          </p>
        </Alert>

        {!confirmReset ? (
          <Button
            variant="danger"
            className="mt-4"
            onClick={() => setConfirmReset(true)}
          >
            清空所有数据
          </Button>
        ) : (
          <div className="flex items-center gap-3 mt-4">
            <Button
              variant="danger"
              onClick={() => resetMutation.mutate()}
              isLoading={resetMutation.isPending}
            >
              确认删除
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmReset(false)}
            >
              取消
            </Button>
          </div>
        )}
      </ExpandableCard>
    </div>
  );
}
