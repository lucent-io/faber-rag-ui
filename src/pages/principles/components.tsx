import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

/* ------------------------------------------------------------------ */
/*  Flow diagram primitives                                             */
/* ------------------------------------------------------------------ */

export function FlowBox({
  children,
  color = 'blue',
  className,
}: {
  children: React.ReactNode;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'gray' | 'red';
  className?: string;
}) {
  const map = {
    blue:   'bg-blue-50  border-blue-200  text-blue-900',
    green:  'bg-green-50 border-green-200 text-green-900',
    purple: 'bg-purple-50 border-purple-200 text-purple-900',
    orange: 'bg-orange-50 border-orange-200 text-orange-900',
    gray:   'bg-gray-50  border-gray-200  text-gray-900',
    red:    'bg-red-50   border-red-200   text-red-900',
  };
  return (
    <div className={cn('rounded-lg border px-4 py-3 text-sm font-medium text-center min-w-[100px]', map[color], className)}>
      {children}
    </div>
  );
}

export function FlowArrow({ vertical = false }: { vertical?: boolean }) {
  return vertical ? (
    <div className="flex flex-col items-center py-1">
      <div className="w-0.5 h-4 bg-gray-300" />
      <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-gray-300" />
    </div>
  ) : (
    <div className="flex items-center px-2">
      <div className="h-0.5 w-4 bg-gray-300" />
      <div className="w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[6px] border-l-gray-300" />
    </div>
  );
}

export function ArchBlock({
  icon: Icon,
  title,
  desc,
  color = 'blue',
}: {
  icon: any;
  title: string;
  desc: string;
  color?: 'blue' | 'green' | 'purple' | 'orange';
}) {
  const map = {
    blue:   'bg-blue-50  border-blue-200',
    green:  'bg-green-50 border-green-200',
    purple: 'bg-purple-50 border-purple-200',
    orange: 'bg-orange-50 border-orange-200',
  };
  const iconMap = {
    blue:   'text-blue-600',
    green:  'text-green-600',
    purple: 'text-purple-600',
    orange: 'text-orange-600',
  };
  return (
    <div className={cn('rounded-xl border p-4 flex flex-col items-center text-center gap-2', map[color])}>
      <Icon className={cn('h-8 w-8', iconMap[color])} />
      <div>
        <p className="font-semibold text-gray-900 text-sm">{title}</p>
        <p className="text-xs text-gray-600 mt-1 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Comparison card                                                     */
/* ------------------------------------------------------------------ */

export function ComparisonCard({
  title,
  badge,
  items,
  pros,
  cons,
  muted = false,
}: {
  title: string;
  badge: string;
  items: string[];
  pros?: string[];
  cons?: string[];
  muted?: boolean;
}) {
  return (
    <div className={cn('rounded-lg border p-4 space-y-3', muted ? 'opacity-70 bg-gray-50' : 'bg-white')}>
      <div className="flex items-center gap-2">
        <Badge variant={muted ? 'default' : 'info'}>{badge}</Badge>
        <span className="font-medium text-sm text-gray-900">{title}</span>
      </div>
      <ul className="list-disc list-inside text-xs text-gray-700 space-y-1">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
      {pros && cons && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div className="bg-green-50 rounded-md p-2">
            <p className="text-[10px] font-semibold text-green-700 mb-0.5">优点</p>
            <ul className="text-[10px] text-green-800 space-y-0.5 list-disc list-inside">
              {pros.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
          <div className="bg-red-50 rounded-md p-2">
            <p className="text-[10px] font-semibold text-red-700 mb-0.5">缺点</p>
            <ul className="text-[10px] text-red-800 space-y-0.5 list-disc list-inside">
              {cons.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Score bar                                                           */
/* ------------------------------------------------------------------ */

export function ScoreBar({ label, score, color = 'blue' }: { label: string; score: number; color?: 'blue' | 'green' | 'orange' | 'purple' }) {
  const colorMap = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    orange: 'bg-orange-500',
    purple: 'bg-purple-500',
  };
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-gray-700">{label}</span>
        <span className="font-medium text-gray-900">{score.toFixed(1)}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div className={cn('h-2 rounded-full transition-all', colorMap[color])} style={{ width: `${score * 10}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Stage card (numbered vertical step)                                 */
/* ------------------------------------------------------------------ */

export function StageCard({
  number,
  title,
  icon: Icon,
  color = 'blue',
  children,
}: {
  number: number;
  title: string;
  icon: any;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'gray';
  children: React.ReactNode;
}) {
  const bgMap = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
    gray: 'bg-gray-500',
  };
  return (
    <div className="rounded-lg border border-gray-200 overflow-hidden">
      <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center gap-2">
        <div className={cn('w-6 h-6 rounded-full text-white flex items-center justify-center text-xs font-bold', bgMap[color])}>
          {number}
        </div>
        <Icon className="h-4 w-4 text-gray-600" />
        <h4 className="font-semibold text-sm text-gray-900">{title}</h4>
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Code block with input/output example                                */
/* ------------------------------------------------------------------ */

export function CodeExample({ input, output }: { input: string; output: string }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
      <div className="bg-red-50 rounded-md p-2 border border-red-200">
        <p className="font-semibold text-red-700 mb-1">输入</p>
        <code className="text-red-800">{input}</code>
      </div>
      <div className="bg-green-50 rounded-md p-2 border border-green-200">
        <p className="font-semibold text-green-700 mb-1">输出</p>
        <code className="text-green-800">{output}</code>
      </div>
    </div>
  );
}
