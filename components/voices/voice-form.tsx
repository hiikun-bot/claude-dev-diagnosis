'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const MAX_LENGTH = 140;

type VoiceFormProps = {
  resultId: string;
  typeId: string;
  nickname: string | null;
};

export function VoiceForm({ resultId, typeId, nickname }: VoiceFormProps) {
  const [text, setText] = useState('');
  const [satisfaction, setSatisfaction] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [posted, setPosted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = text.trim();
  const canSubmit =
    trimmed.length > 0 && trimmed.length <= MAX_LENGTH && !submitting;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: insertErr } = await supabase.from('voices').insert({
        result_id: resultId,
        type_id: typeId,
        nickname,
        text: trimmed,
        satisfaction,
      });
      if (insertErr) throw insertErr;
      setPosted(true);
    } catch (e) {
      console.error('[voices] insert failed', e);
      setError('投稿に失敗しました。通信状況をご確認のうえ、もう一度お試しください。');
      setSubmitting(false);
    }
  };

  if (posted) {
    return (
      <div className="rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50 dark:bg-primary-900/10 p-5 space-y-3">
        <p className="font-medium">投稿ありがとうございました！</p>
        <p className="text-sm text-muted-foreground">
          いただいたひとことは、「みんなの声」に並びます。
        </p>
        <Link
          href="/voices"
          className="inline-block text-sm font-medium text-primary-600 hover:underline"
        >
          みんなの声を見る →
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="例: 毎朝のメール処理が地獄… / Slack の議事録要約を作りたい"
          rows={3}
          maxLength={MAX_LENGTH}
          disabled={submitting}
          className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-primary-600 disabled:opacity-60"
        />
        <p className="text-xs text-muted-foreground text-right">
          {text.length} / {MAX_LENGTH}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">満足度（任意）</span>
        <div className="flex gap-1" role="radiogroup" aria-label="満足度">
          {[1, 2, 3, 4, 5].map((n) => {
            const filled = satisfaction !== null && n <= satisfaction;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={satisfaction === n}
                onClick={() => setSatisfaction(satisfaction === n ? null : n)}
                disabled={submitting}
                className={cn(
                  'w-9 h-9 text-2xl leading-none transition-colors disabled:opacity-60',
                  filled
                    ? 'text-yellow-500'
                    : 'text-slate-300 dark:text-slate-700 hover:text-yellow-400',
                )}
              >
                ★
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="px-6 py-3 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
      >
        {submitting ? '投稿中...' : '投稿する'}
      </button>
    </form>
  );
}
