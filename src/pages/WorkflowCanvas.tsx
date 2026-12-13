import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Database, Loader2, Play, RotateCcw, Search } from 'lucide-react';
import { dataService } from '@/services/api';
import { workflowError, workflowService, type IngestionOptions, type QueryOptions } from '@/services/workflows';
import {
  collectionNamePattern, createSampleFile, defaultIngestion, defaultQuery, findStage,
  ingestionSteps, querySteps, sampleQuestion, type IngestionStep, type QueryStep, type WorkflowMode,
} from './workflow/definition';
import { useDraft } from './workflow/draft';
import { IngestionSettings, QuerySettings, validNumber } from './workflow/NodeSettings';
import { NodeInspector, RunDetails } from './workflow/RunDetails';
import { WorkflowGraph } from './workflow/WorkflowGraph';
import { ingestionView, queryView } from './workflow/viewState';
import './workflow/workflow.css';

export function WorkflowCanvas() {
  const [params, setParams] = useSearchParams();
  const mode: WorkflowMode = params.get('mode') === 'query' ? 'query' : 'ingestion';
  function changeMode(next: WorkflowMode) {
    setParams(next === 'query' ? { mode: 'query' } : {});
  }

  const queryClient = useQueryClient();
  const [workflow, setWorkflow] = useDraft('faber.workflow.settings.v1', {
    ingestionCollection: 'rag-lab',
    queryCollection: '',
    ingestion: defaultIngestion,
    query: defaultQuery,
  });
  const ingestion = { ...defaultIngestion, ...workflow.ingestion };
  const query = { ...defaultQuery, ...workflow.query };
  const [file, setFile] = useState<File | null>(null);
  const [question, setQuestion] = useState('');
  const [ingestionStep, setIngestionStep] = useState<IngestionStep>('source');
  const [queryStep, setQueryStep] = useState<QueryStep>('question');
  const [previewActive, setPreviewActive] = useState(false);

  const { data: capabilities } = useQuery({
    queryKey: ['workflows', 'capabilities'],
    queryFn: workflowService.capabilities,
  });
  const { data: collections, isPending: loadingCollections } = useQuery({
    queryKey: ['data', 'collections'],
    queryFn: dataService.listCollections,
    enabled: mode === 'query',
  });
  const preview = useMutation({
    mutationFn: ({ file, options }: { file: File; options: IngestionOptions }) => workflowService.preview(file, options),
  });
  const build = useMutation({
    mutationFn: ({ file, collection, options }: { file: File; collection: string; options: IngestionOptions }) =>
      workflowService.ingest(file, collection, options),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['data'] });
      void queryClient.invalidateQueries({ queryKey: ['config', 'collections'] });
      void queryClient.invalidateQueries({ queryKey: ['traces', 'ingestion'] });
    },
  });
  const search = useMutation({
    mutationFn: ({ question, collection, options }: { question: string; collection: string; options: QueryOptions }) =>
      workflowService.query(question, collection, options),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['traces', 'query'] }),
  });

  function clearBuild() {
    setPreviewActive(false);
    build.reset();
    preview.reset();
  }

  function updateIngestion(patch: Partial<IngestionOptions>) {
    setWorkflow((current) => ({ ...current, ingestion: { ...defaultIngestion, ...current.ingestion, ...patch } }));
    clearBuild();
  }
  function updateQuery(patch: Partial<QueryOptions>) {
    setWorkflow((current) => ({ ...current, query: { ...defaultQuery, ...current.query, ...patch } }));
    search.reset();
  }
  function changeFile(next: File | null) {
    setFile(next);
    clearBuild();
  }
  function changeIngestionCollection(next: string) {
    setWorkflow((current) => ({ ...current, ingestionCollection: next }));
    clearBuild();
  }
  function changeQueryCollection(next: string) {
    setWorkflow((current) => ({ ...current, queryCollection: next }));
    search.reset();
  }
  function changeQuestion(next: string) {
    setQuestion(next);
    search.reset();
  }
  function goToBuiltCollection() {
    const collection = build.variables?.collection;
    if (!collection) return;
    changeQueryCollection(collection);
    if (build.variables?.file.name === '观测站手册.md') setQuestion(sampleQuestion);
    setQueryStep('question');
    changeMode('query');
  }

  const supportedFile = file && /\.(pdf|txt|md|docx)$/i.test(file.name) && file.size > 0;
  const canPreview = !!supportedFile && validIngestion(ingestion) && !build.isPending;
  const collectionNames = Array.from(new Set([
    ...(collections ?? []),
    ...(build.data?.success && build.variables ? [build.variables.collection] : []),
  ]));
  const isIngestion = mode === 'ingestion';
  const activeStep = isIngestion ? ingestionStep : queryStep;
  const activeSteps = isIngestion ? ingestionSteps : querySteps;
  const trace = isIngestion ? (previewActive ? undefined : build.data?.trace) : search.data?.trace;
  const pending = isIngestion ? build.isPending || preview.isPending : search.isPending;
  const current = isIngestion
    ? ingestionView(ingestion, file, workflow.ingestionCollection, trace)
    : queryView(query, workflow.queryCollection, trace);

  const validation = isIngestion
    ? (file && !supportedFile ? '请选择非空的 PDF、TXT、MD 或 DOCX 文档。'
      : !new RegExp(collectionNamePattern).test(workflow.ingestionCollection.trim())
        ? '集合名称需为 3 至 63 个字母、数字、连字符或下划线，首尾为字母或数字。'
        : !validIngestion(ingestion) ? '请检查切分或向量编码节点的数值。' : '')
    : (!validQuery(query) ? '请检查查询节点的数值。' : '');
  const canRun = !pending && !validation && (isIngestion
    ? !!supportedFile
    : Boolean(question.trim() && collectionNames.includes(workflow.queryCollection)));

  function run() {
    if (!canRun) return;
    if (mode === 'ingestion' && file) {
      setPreviewActive(false);
      preview.reset();
      build.mutate({ file, collection: workflow.ingestionCollection.trim(), options: ingestion });
    } else if (mode === 'query') {
      search.mutate({ question: question.trim(), collection: workflow.queryCollection, options: query });
    }
  }

  function resetParameters() {
    if (isIngestion) updateIngestion(defaultIngestion);
    else updateQuery(defaultQuery);
  }

  const result = isIngestion ? (previewActive ? undefined : build.data) : search.data;
  const error = isIngestion ? (previewActive ? preview.error : build.error) : search.error;

  return (
    <div className="workflow-workspace">
      <header className="workflow-toolbar">
        <div className="workflow-mode" role="group" aria-label="流程类型">
          <button type="button" aria-pressed={isIngestion} onClick={() => changeMode('ingestion')}>
            <Database size={16} />索引构建
          </button>
          <button type="button" aria-pressed={!isIngestion} onClick={() => changeMode('query')}>
            <Search size={16} />在线查询
          </button>
        </div>
        <div className="workflow-toolbar-actions">
          <button className="workflow-tool" type="button" onClick={resetParameters} disabled={pending}
            title="恢复默认参数" aria-label="恢复默认参数"><RotateCcw size={17} /></button>
          <button className="workflow-run" type="button" disabled={!canRun} onClick={run}>
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} />}
            {pending ? (preview.isPending && isIngestion ? '预览中' : '运行中') : '运行流程'}
          </button>
        </div>
      </header>
      {validation && <p className="workflow-validation" role="alert">{validation}</p>}

      <div className="workflow-editor">
        <WorkflowGraph mode={mode} nodes={current.nodes} links={current.links} selected={activeStep}
          onSelect={(id) => {
            if (isIngestion) setIngestionStep(id as IngestionStep);
            else setQueryStep(id as QueryStep);
          }} />
        <NodeInspector id={activeStep} number={activeSteps.findIndex((step) => step === activeStep) + 1}
          stage={findStage(trace, activeStep)} busy={pending}>
          {isIngestion
            ? <IngestionSettings
                step={ingestionStep} options={ingestion} update={updateIngestion} file={file} setFile={changeFile}
                collection={workflow.ingestionCollection} setCollection={changeIngestionCollection}
                capabilities={capabilities} onSample={() => changeFile(createSampleFile())}
                onPreview={() => {
                  if (!file || !canPreview) return;
                  setPreviewActive(true);
                  preview.mutate({ file, options: ingestion });
                }}
                previewing={preview.isPending} canPreview={canPreview}
              />
            : <QuerySettings
                step={queryStep} options={query} update={updateQuery} question={question} setQuestion={changeQuestion}
                collection={workflow.queryCollection} setCollection={changeQueryCollection}
                collections={collectionNames} loadingCollections={loadingCollections} capabilities={capabilities}
                onSample={() => changeQuestion(sampleQuestion)}
              />}
        </NodeInspector>
      </div>

      <RunDetails mode={mode} pending={pending} result={result}
        preview={isIngestion && previewActive ? preview.data : undefined}
        error={error ? workflowError(error) : undefined} onQuery={goToBuiltCollection} />
    </div>
  );
}

function validIngestion(value: IngestionOptions) {
  return validNumber(value.chunk_size, 8, 4000) &&
    validNumber(value.chunk_overlap, 0, value.chunk_size - 1) &&
    validNumber(value.similarity_threshold, 0, 1, 0.01) &&
    validNumber(value.dimensions, 64, 8192) &&
    validNumber(value.batch_size, 1, 100);
}

function validQuery(value: QueryOptions) {
  return [value.max_keywords, value.dense_top_k, value.sparse_top_k, value.fusion_top_k,
    value.rerank_top_k, value.output_top_k].every((count) => validNumber(count, 1, 100)) &&
    validNumber(value.rrf_k, 1, 200) &&
    validNumber(value.bm25_k1, 0.01, 5, 0.01) &&
    validNumber(value.bm25_b, 0, 1, 0.01) &&
    validNumber(value.temperature, 0, 2, 0.1) &&
    validNumber(value.max_tokens, 64, 8192);
}
