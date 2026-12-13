import {
  Background, BackgroundVariant, Handle, MarkerType, Panel, Position, ReactFlow, ReactFlowProvider, useReactFlow,
  type Edge, type Node, type NodeProps, type OnNodesChange, type XYPosition,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertTriangle, Check, XCircle, Maximize, Minus, Plus, RotateCcw } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { cn } from '@/utils/cn';
import { saveDraft, readDraft } from './draft';
import { compactLayout, steps, type StepId, type StepStatus, type WorkflowMode } from './definition';

export type StepView = {
  id: StepId;
  summary: string;
  status: StepStatus;
  elapsed?: number;
};

export type FlowLink = { source: StepId; target: StepId; targetHandle?: string };
type FlowNode = Node<StepView & { compact: boolean }, 'workflow'>;
type Positions = Partial<Record<StepId, XYPosition>>;

function WorkflowNode({ data, selected }: NodeProps<FlowNode>) {
  const { title, icon: Icon, fromAbove } = steps[data.id];
  const { input, output } = data.compact ? compactLayout[data.id] : steps[data.id];
  const icons = { complete: Check, error: XCircle, warning: AlertTriangle };
  const Status = data.status in icons ? icons[data.status as keyof typeof icons] : null;
  return (
    <div className={cn('workflow-node', selected && 'workflow-node-selected')} data-status={data.status}>
      {input && <Handle type="target" position={input} id="in" />}
      {fromAbove && <Handle type="target" position={Position.Top} id="above" />}
      <div className="workflow-node-heading">
        <Icon size={15} aria-hidden="true" />
        <span>{title}</span>
        {Status && <Status size={14} className="workflow-node-status" aria-hidden="true" />}
      </div>
      <div className="workflow-node-meta">
        <span className="truncate" title={data.summary}>{data.summary}</span>
        {data.elapsed !== undefined && data.status !== 'skipped' && <span>{Math.round(data.elapsed)} ms</span>}
      </div>
      {output && <Handle type="source" position={output} id="out" />}
    </div>
  );
}

const nodeTypes = { workflow: WorkflowNode };
const fitOptions = { padding: { x: 16, top: 16, bottom: 47 }, maxZoom: 1.13 };
const statusLabels: Record<StepStatus, string> = {
  idle: '待运行', complete: '已完成', skipped: '已跳过', warning: '已降级', error: '失败',
};

interface GraphProps {
  mode: WorkflowMode;
  nodes: StepView[];
  links: FlowLink[];
  selected: StepId;
  onSelect: (id: StepId) => void;
}

const compactMedia = '(max-width: 730px)';
function subscribeToWidth(onChange: () => void) {
  const media = window.matchMedia(compactMedia);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export function WorkflowGraph(props: GraphProps) {
  const compact = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(compactMedia).matches);
  return <ReactFlowProvider key={`${props.mode}-${compact}`}><Graph {...props} compact={compact} /></ReactFlowProvider>;
}

function Graph({ mode, nodes, links, selected, onSelect, compact }: GraphProps & { compact: boolean }) {
  const layoutKey = `faber.workflow.layout.${mode}.${compact ? 'compact' : 'wide'}.v1`;
  const [positions, setPositions] = useState<Positions>(() => readDraft(layoutKey, {}));
  const graph = useReactFlow<FlowNode>();
  const flowNodes = useMemo<FlowNode[]>(() => nodes.map((node) => ({
    id: node.id,
    type: 'workflow',
    position: positions[node.id] ?? (compact ? compactLayout[node.id].position : steps[node.id].position),
    data: { ...node, compact },
    selected: node.id === selected,
    ariaLabel: `${steps[node.id].title}，${statusLabels[node.status]}`,
  })), [compact, nodes, positions, selected]);

  const edges = useMemo<Edge[]>(() => links.map(({ source, target, targetHandle }) => ({
    id: `${source}-${target}`,
    source,
    target,
    sourceHandle: 'out',
    targetHandle: targetHandle ?? 'in',
    type: 'smoothstep',
    pathOptions: { borderRadius: 0, offset: 12 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b', width: 13, height: 13 },
    style: { stroke: '#64748b', strokeWidth: 1.4 },
  })), [links]);

  const onNodesChange: OnNodesChange<FlowNode> = (changes) => {
    const moves = changes.getByType('position');
    if (moves.length) {
      setPositions((current) => {
        const next = { ...current };
        for (const move of moves) {
          if (move.position) next[move.id as StepId] = move.position;
        }
        return next;
      });
    }
    const selection = changes.getByType('select').find((change) => change.selected);
    if (selection) onSelect(selection.id as StepId);
  };

  function restoreLayout() {
    setPositions({});
    saveDraft(layoutKey, {});
    requestAnimationFrame(() => void graph.fitView(fitOptions));
  }

  function selectFromMenu(id: StepId) {
    onSelect(id);
    if (graph.getZoom() < 0.7) {
      void graph.fitView({ nodes: [{ id }], duration: 180, maxZoom: 0.95 });
    }
  }

  return (
    <div className="workflow-board">
      <div className="workflow-board-bar">
        <span className="workflow-board-label">编排画布</span>
        <select aria-label="选择节点" value={selected} onChange={(event) => selectFromMenu(event.target.value as StepId)}>
          {nodes.map(({ id }) => <option key={id} value={id}>{steps[id].title}</option>)}
        </select>
        <button type="button" onClick={restoreLayout} title="恢复节点布局" aria-label="恢复节点布局"><RotateCcw size={15} /></button>
      </div>
      <div className="workflow-graph">
        <ReactFlow
          nodes={flowNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={(_, node) => onSelect(node.id as StepId)}
          onNodeDragStop={(_, node) => saveDraft(layoutKey, { ...positions, [node.id]: node.position })}
          nodesConnectable={false}
          edgesFocusable={false}
          elementsSelectable
          deleteKeyCode={null}
          minZoom={0.25}
          maxZoom={1.8}
          fitView
          fitViewOptions={fitOptions}
          aria-label={mode === 'ingestion' ? '索引构建编排画布' : '在线查询编排画布'}
        >
          <Background color="#d6dee2" gap={19} size={1} variant={BackgroundVariant.Dots} />
          <Panel position="bottom-left" className="workflow-zoom">
            <button type="button" onClick={() => void graph.zoomOut()} title="缩小" aria-label="缩小"><Minus size={16} /></button>
            <button type="button" onClick={() => void graph.zoomIn()} title="放大" aria-label="放大"><Plus size={16} /></button>
            <button type="button" onClick={() => void graph.fitView({ ...fitOptions, duration: 180 })} title="适应画布" aria-label="适应画布"><Maximize size={14} /></button>
          </Panel>
        </ReactFlow>
      </div>
    </div>
  );
}
