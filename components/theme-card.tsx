'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Database, InitialPrompt } from '@/lib/supabase/types';

type ThemeRow = Database['public']['Tables']['themes']['Row'];

export type ThemeCardProps = {
  theme: ThemeRow;
  matchReason?: string;
  isStep1?: boolean;
};

/**
 * テーマカードコンポーネント
 *
 * 表示要素:
 * - タイトル、カテゴリバッジ、難易度バッジ
 * - あなたに合う理由（タイプ別のマッチング理由）
 * - ピッチ（このテーマの魅力）
 * - スタータープロンプト（コピー可能）
 * - ワンポイントアドバイス 3 つ
 */
export function ThemeCard({ theme, matchReason, isStep1 }: ThemeCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const prompt = theme.initial_prompt as InitialPrompt;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(prompt.starter_prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        'rounded-xl border bg-white dark:bg-slate-900 p-6 transition-all',
        isStep1 ? 'border-2 border-primary-600 shadow-lg' : 'border-slate-200 dark:border-slate-800'
      )}
    >
      {isStep1 && (
        <div className="mb-3 text-xs font-bold text-primary-600 tracking-wider">
          ★ まずこれから始めよう！ ★
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold">{theme.title}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {theme.description}
          </p>
        </div>
        <div className="flex flex-col gap-1 text-xs shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
            {theme.difficulty_label}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
            {theme.estimated_hours}h
          </span>
        </div>
      </div>

      {matchReason && (
        <div className="mt-4 p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20">
          <p className="text-sm font-medium mb-1">💡 なぜあなたに合うか</p>
          <p className="text-sm text-muted-foreground">{matchReason}</p>
        </div>
      )}

      <div className="mt-4">
        <p className="text-sm font-medium mb-2">✨ こんなの、どうですか？</p>
        <p className="text-sm text-muted-foreground">{prompt.pitch}</p>
      </div>

      <div className="mt-4 text-xs text-muted-foreground">
        技術: {theme.tech_stack_summary}
      </div>

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="mt-4 text-sm text-primary-600 hover:underline"
      >
        {expanded ? '▲ 閉じる' : '▼ Claude Code に投げてみる'}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 animate-fade-in">
          <div>
            <p className="text-sm font-medium mb-2">
              💬 Claude Code に、まずこう投げてみてください
            </p>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-sm leading-relaxed whitespace-pre-wrap">
              {prompt.starter_prompt}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              {copied ? '✓ コピーしました' : '📋 このプロンプトをコピー'}
            </button>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">🧭 ワンポイントアドバイス</p>
            <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
              {prompt.tips.map((tip, i) => (
                <li key={i} className="leading-relaxed">
                  {tip}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
