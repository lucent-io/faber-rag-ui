import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { configService, dataService, traceService } from '@/services/api';
import { MetricCard } from '@/components/ui/MetricCard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { Database, FileText, Search, Cpu, HardDrive, Layers, Zap, Eye, Edit2, Check, X } from 'lucide-react';
import { formatNumber } from '@/utils/number';

const COMPONENT_KEYS: Record<string, string> = {
  LLM: 'llm',
  Embedding: 'embedding',
  'Vector Store': 'vector_store',
  Retrieval: 'retrieval',
  Reranker: 'rerank',
  'Vision LLM': 'vision_llm',
  Ingestion: 'ingestion',
};

const COMPONENT_ICONS: Record<string, any> = {
  LLM: Cpu,
  Embedding: Zap,
  'Vector Store': Database,
  Retrieval: Layers,
  Reranker: Search,
  'Vision LLM': Eye,
  Ingestion: HardDrive,
};

// Fields that can be edited for each component (flat key-value)
const EDITABLE_FIELDS: Record<string, { key: string; label: string; type: 'text' | 'number' | 'boolean' }[]> = {
  llm: [
    { key: 'provider', label: 'Provider', type: 'text' },
    { key: 'model', label: 'Model', type: 'text' },
    { key: 'temperature', label: 'Temperature', type: 'number' },
    { key: 'max_tokens', label: 'Max Tokens', type: 'number' },
    { key: 'base_url', label: 'Base URL', type: 'text' },
  ],
  embedding: [
    { key: 'provider', label: 'Provider', type: 'text' },
    { key: 'model', label: 'Model', type: 'text' },
    { key: 'dimensions', label: 'Dimensions', type: 'number' },
    { key: 'base_url', label: 'Base URL', type: 'text' },
  ],
  vector_store: [
    { key: 'provider', label: 'Provider', type: 'text' },
    { key: 'persist_directory', label: 'Persist Directory', type: 'text' },
    { key: 'collection_name', label: 'Collection Name', type: 'text' },
  ],
  retrieval: [
    { key: 'dense_top_k', label: 'Dense Top-K', type: 'number' },
    { key: 'sparse_top_k', label: 'Sparse Top-K', type: 'number' },
    { key: 'fusion_top_k', label: 'Fusion Top-K', type: 'number' },
    { key: 'rrf_k', label: 'RRF K', type: 'number' },
  ],
  rerank: [
    { key: 'enabled', label: 'Enabled', type: 'boolean' },
    { key: 'provider', label: 'Provider', type: 'text' },
    { key: 'model', label: 'Model', type: 'text' },
    { key: 'top_k', label: 'Top-K', type: 'number' },
  ],
  vision_llm: [
    { key: 'enabled', label: 'Enabled', type: 'boolean' },
    { key: 'provider', label: 'Provider', type: 'text' },
    { key: 'model', label: 'Model', type: 'text' },
    { key: 'max_image_size', label: 'Max Image Size', type: 'number' },
    { key: 'base_url', label: 'Base URL', type: 'text' },
  ],
  ingestion: [
    { key: 'chunk_size', label: 'Chunk Size', type: 'number' },
    { key: 'chunk_overlap', label: 'Chunk Overlap', type: 'number' },
    { key: 'splitter', label: 'Splitter', type: 'text' },
    { key: 'batch_size', label: 'Batch Size', type: 'number' },
  ],
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export function Overview() {
  const queryClient = useQueryClient();

  const {
    data: components,
    isLoading: loadingComponents,
    isError: componentsError,
    error: componentsErrorDetail,
  } = useQuery({
    queryKey: ['config', 'components'],
    queryFn: configService.getComponentCards,
  });

  const { data: settings } = useQuery({
    queryKey: ['config', 'settings'],
    queryFn: configService.getSettings,
  });

  const { data: documents } = useQuery({
    queryKey: ['data', 'documents'],
    queryFn: () => dataService.listDocuments(),
  });

  const { data: traces } = useQuery({
    queryKey: ['traces', 'query'],
    queryFn: () => traceService.listTraces('query'),
  });

  const { data: collectionStats } = useQuery({
    queryKey: ['config', 'collections'],
    queryFn: configService.getCollectionStats,
  });

  const updateMutation = useMutation({
    mutationFn: configService.updateSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['config'] });
      setEditingComponent(null);
      setDraft(null);
    },
  });

  const [editingComponent, setEditingComponent] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, any> | null>(null);

  const totalChunks = collectionStats?.reduce((sum, stat) => sum + stat.chunk_count, 0) || 0;

  const handleEdit = (componentName: string) => {
    const key = COMPONENT_KEYS[componentName];
    if (!key || !settings) return;
    const componentSettings = settings[key] || {};
    setDraft(JSON.parse(JSON.stringify(componentSettings)));
    setEditingComponent(componentName);
  };

  const handleCancel = () => {
    setEditingComponent(null);
    setDraft(null);
  };

  const handleSave = () => {
    if (!draft || !editingComponent || !settings) return;
    const key = COMPONENT_KEYS[editingComponent];
    const newSettings = JSON.parse(JSON.stringify(settings));
    newSettings[key] = draft;
    updateMutation.mutate(newSettings);
  };

  const handleDraftChange = (fieldKey: string, value: any) => {
    setDraft(prev => {
      if (!prev) return prev;
      return { ...prev, [fieldKey]: value };
    });
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">欢迎使用 Faber RAG 系统</h1>
        <p className="text-white/90">
          查看组件配置、数据统计，管理您的知识库
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          label="集合总数"
          value={formatNumber(collectionStats?.length || 0)}
          icon={Database}
        />
        <MetricCard
          label="文档总数"
          value={formatNumber(documents?.length || 0)}
          icon={FileText}
        />
        <MetricCard
          label="Chunk 总数"
          value={formatNumber(totalChunks)}
          icon={Layers}
        />
        <MetricCard
          label="查询总数"
          value={formatNumber(traces?.length || 0)}
          icon={Search}
        />
      </div>

      {/* Component Configuration */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">组件配置</h2>
        </CardHeader>
        <CardContent>
          {updateMutation.error && (
            <Alert variant="error" className="mb-4">
              保存失败: {String(updateMutation.error)}
            </Alert>
          )}
          {loadingComponents ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : componentsError ? (
            <Alert variant="error">
              组件配置加载失败，请确认后端 API 已启动并可访问。错误信息：
              {getErrorMessage(componentsErrorDetail)}
            </Alert>
          ) : components && components.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {components.map((component) => {
                const Icon = COMPONENT_ICONS[component.name];
                const isEditing = editingComponent === component.name;
                const editKey = COMPONENT_KEYS[component.name];
                const fields = editKey ? EDITABLE_FIELDS[editKey] : [];

                return (
                  <div
                    key={component.name}
                    className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        {Icon && <Icon className="h-5 w-5 text-primary-600 mr-2" />}
                        <h3 className="font-semibold text-gray-900">{component.name}</h3>
                      </div>
                      {!isEditing && (
                        <button
                          onClick={() => handleEdit(component.name)}
                          className="text-gray-400 hover:text-primary-600 transition-colors"
                          title="编辑配置"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {isEditing && draft && fields ? (
                      <div className="space-y-3">
                        {fields.map((field) => (
                          <div key={field.key}>
                            {field.type === 'boolean' ? (
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!!draft[field.key]}
                                  onChange={(e) => handleDraftChange(field.key, e.target.checked)}
                                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="text-sm font-medium text-gray-700">{field.label}</span>
                              </label>
                            ) : field.type === 'number' ? (
                              <Input
                                label={field.label}
                                type="number"
                                value={draft[field.key] ?? ''}
                                onChange={(e) => handleDraftChange(field.key, Number(e.target.value))}
                              />
                            ) : (
                              <Input
                                label={field.label}
                                value={draft[field.key] ?? ''}
                                onChange={(e) => handleDraftChange(field.key, e.target.value)}
                              />
                            )}
                          </div>
                        ))}
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            onClick={handleSave}
                            isLoading={updateMutation.isPending}
                            icon={Check}
                          >
                            保存
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={handleCancel}
                            icon={X}
                          >
                            取消
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Provider:</span>
                          <code className="bg-gray-200 px-2 py-0.5 rounded text-xs">
                            {component.provider}
                          </code>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Model:</span>
                          <code className="bg-gray-200 px-2 py-0.5 rounded text-xs">
                            {component.model}
                          </code>
                        </div>
                        {Object.entries(component.extra).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-gray-600">{key}:</span>
                            <span className="text-gray-900">
                              {typeof value === 'boolean' ? (value ? '是' : '否') : String(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">暂无组件配置</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
