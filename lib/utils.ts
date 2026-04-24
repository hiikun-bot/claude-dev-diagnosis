import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Tailwind クラス結合の定番 (shadcn/ui と同じ実装)
 *
 * 使用例:
 *   <div className={cn('text-lg', isActive && 'font-bold', className)} />
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * 投稿一覧などで使う、日本語の相対時刻表示
 *
 * SSR で実行されると「リクエスト時刻」基準。クライアント側でリアルタイム更新はしない。
 */
export function formatRelativeJa(iso: string, now: number = Date.now()): string {
  const diff = now - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'たった今';
  if (minutes < 60) return `${minutes} 分前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 時間前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 日前`;
  return new Date(iso).toLocaleDateString('ja-JP');
}
