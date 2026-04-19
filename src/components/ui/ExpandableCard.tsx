import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ExpandableCardProps {
  title: React.ReactNode;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  onToggle?: (isExpanded: boolean) => void;
}

export function ExpandableCard({
  title,
  children,
  defaultExpanded = false,
  className,
  headerClassName,
  contentClassName,
  onToggle,
}: ExpandableCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const handleToggle = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    onToggle?.(newState);
  };

  return (
    <div className={cn('border border-gray-200 rounded-lg overflow-hidden', className)}>
      <button
        onClick={handleToggle}
        className={cn(
          'w-full px-4 py-3 flex items-center justify-between bg-white hover:bg-gray-50 transition-colors',
          headerClassName
        )}
      >
        <span className="font-medium text-gray-900">{title}</span>
        {isExpanded ? (
          <ChevronDown className="h-5 w-5 text-gray-500" />
        ) : (
          <ChevronRight className="h-5 w-5 text-gray-500" />
        )}
      </button>
      {isExpanded && (
        <div className={cn('p-4 bg-gray-50 border-t border-gray-200', contentClassName)}>
          {children}
        </div>
      )}
    </div>
  );
}
