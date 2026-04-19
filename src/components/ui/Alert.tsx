import { cn } from '@/utils/cn';
import { LucideIcon } from 'lucide-react';

interface AlertProps {
  variant?: 'info' | 'success' | 'warning' | 'error';
  icon?: LucideIcon;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Alert({ variant = 'info', icon: Icon, title, children, className }: AlertProps) {
  const variants = {
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    error: 'bg-red-50 border-red-200 text-red-800',
  };

  const iconColors = {
    info: 'text-blue-500',
    success: 'text-green-500',
    warning: 'text-yellow-500',
    error: 'text-red-500',
  };

  return (
    <div className={cn('border rounded-lg p-4', variants[variant], className)}>
      <div className="flex">
        {Icon && (
          <div className="flex-shrink-0">
            <Icon className={cn('h-5 w-5', iconColors[variant])} />
          </div>
        )}
        <div className={cn('ml-3', !Icon && 'ml-0')}>
          {title && (
            <h3 className="text-sm font-medium">{title}</h3>
          )}
          <div className={cn('text-sm', title && 'mt-1')}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
