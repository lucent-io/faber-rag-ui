import { useState } from 'react';
import { cn } from '@/utils/cn';
import {
  BookOpen, Search, Layers, FileText, Scale, Cpu,
} from 'lucide-react';
import { OverviewTab } from './principles/overview/OverviewTab';
import { IngestionTab } from './principles/ingestion/IngestionTab';
import { RetrievalTab } from './principles/retrieval/RetrievalTab';
import { EvaluationTab } from './principles/evaluation/EvaluationTab';
import { DesignTab } from './principles/design/DesignTab';

const TABS = [
  { key: 'overview', label: '架构总览', icon: Layers },
  { key: 'ingestion', label: '文档处理', icon: FileText },
  { key: 'retrieval', label: '检索流程', icon: Search },
  { key: 'evaluation', label: '评估系统', icon: Scale },
  { key: 'design', label: '设计原则', icon: Cpu },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function SystemPrinciples() {
  const [tab, setTab] = useState<TabKey>('overview');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="h-8 w-8" />
          <h1 className="text-2xl font-bold">系统原理</h1>
        </div>
        <p className="text-white/90">
          了解 Faber RAG 系统各个模块的设计原理与实现细节
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-primary-50 text-primary-700 border border-primary-200'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              )}
            >
              <Icon className={cn('h-4 w-4', active ? 'text-primary-600' : 'text-gray-400')} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {tab === 'overview' && <OverviewTab />}
      {tab === 'ingestion' && <IngestionTab />}
      {tab === 'retrieval' && <RetrievalTab />}
      {tab === 'evaluation' && <EvaluationTab />}
      {tab === 'design' && <DesignTab />}
    </div>
  );
}
