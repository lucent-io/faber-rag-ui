import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale/zh-CN';

export function formatTimestamp(isoTimestamp: string): string {
  if (!isoTimestamp || isoTimestamp === '—') return '—';

  try {
    const date = new Date(isoTimestamp);
    return format(date, 'yyyy-MM-dd HH:mm:ss', { locale: zhCN });
  } catch {
    return isoTimestamp.replace('T', ' ').split('.')[0].split('+')[0];
  }
}

export function formatRelativeTime(isoTimestamp: string): string {
  if (!isoTimestamp) return '—';

  try {
    const date = new Date(isoTimestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins} 分钟前`;
    if (diffHours < 24) return `${diffHours} 小时前`;
    if (diffDays < 30) return `${diffDays} 天前`;

    return format(date, 'yyyy-MM-dd', { locale: zhCN });
  } catch {
    return '—';
  }
}
