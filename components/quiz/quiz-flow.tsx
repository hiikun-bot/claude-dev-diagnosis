'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { calcScoreVector, judgeTypeId, type AnswerForScoring } from '@/lib/scoring/judge-type';
import { matchThemes } from '@/lib/scoring/match-themes';
import { cn } from '@/lib/utils';
import type { ChoiceWeights, Database } from '@/lib/supabase/types';

type QuestionRow = Database['public']['Tables']['questions']['Row'];
type ChoiceRow = Database['public']['Tables']['choices']['Row'];
type TypeRow = Database['public']['Tables']['types']['Row'];
type ThemeRow = Database['public']['Tables']['themes']['Row'];

type Answer = { choiceId?: string; freeText?: string };

type QuizFlowProps = {
  questions: QuestionRow[];
  choices: ChoiceRow[];
  types: TypeRow[];
  themes: ThemeRow[];
};

const NICKNAME_STORAGE_KEY = 'quiz_nickname';
// 全軸 0 → ASMF 落とし、判定不能時のフォールバック先
const FALLBACK_TYPE_ID = 'takumi';

export function QuizFlow({ questions, choices, types, themes }: QuizFlowProps) {
  const router = useRouter();

  const sortedQuestions = useMemo(
    () => [...questions].sort((a, b) => a.id - b.id),
    [questions],
  );

  const choicesByQuestion = useMemo(() => {
    const map = new Map<number, ChoiceRow[]>();
    for (const choice of choices) {
      const list = map.get(choice.question_id);
      if (list) list.push(choice);
      else map.set(choice.question_id, [choice]);
    }
    map.forEach((list) => list.sort((a, b) => a.sort_order - b.sort_order));
    return map;
  }, [choices]);

  const choiceById = useMemo(() => {
    const map = new Map<string, ChoiceRow>();
    for (const choice of choices) {
      map.set(choice.id, choice);
    }
    return map;
  }, [choices]);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = sortedQuestions.length;
  const current = sortedQuestions[index];
  const currentAnswer = answers[current.id];
  const currentChoices = choicesByQuestion.get(current.id) ?? [];
  const isLast = index === total - 1;
  const progressPct = Math.round(((index + 1) / total) * 100);

  const canProceed =
    !current.is_required ||
    (current.question_type === 'free_text'
      ? true
      : Boolean(currentAnswer?.choiceId));

  const setChoice = (choiceId: string) => {
    setAnswers((prev) => ({ ...prev, [current.id]: { choiceId } }));
  };

  const setFreeText = (text: string) => {
    setAnswers((prev) => ({ ...prev, [current.id]: { freeText: text } }));
  };

  const handlePrev = () => {
    if (submitting) return;
    if (index > 0) setIndex(index - 1);
  };

  const handleNext = () => {
    if (submitting) return;
    if (!canProceed) return;
    if (!isLast) {
      setIndex(index + 1);
      return;
    }
    void handleSubmit();
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();

      const nickname =
        typeof window !== 'undefined'
          ? window.sessionStorage.getItem(NICKNAME_STORAGE_KEY)
          : null;

      // 1. セッションを作成
      const { data: session, error: sessionErr } = await supabase
        .from('sessions')
        .insert({
          nickname,
          user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        })
        .select('id')
        .single();
      if (sessionErr || !session) {
        throw sessionErr ?? new Error('session insert failed');
      }

      // 2. 回答行とスコアリング用配列を組み立てる
      const answerRows: Database['public']['Tables']['answers']['Insert'][] = [];
      const answersForScoring: AnswerForScoring[] = [];

      for (const question of sortedQuestions) {
        const a = answers[question.id];
        if (!a) continue;

        if (question.question_type === 'free_text') {
          const text = a.freeText?.trim();
          if (text) {
            answerRows.push({
              session_id: session.id,
              question_id: question.id,
              choice_id: null,
              free_text: text,
            });
          }
          continue;
        }

        if (!a.choiceId) continue;
        const choice = choiceById.get(a.choiceId);
        if (!choice) continue;

        answerRows.push({
          session_id: session.id,
          question_id: question.id,
          choice_id: choice.id,
          free_text: null,
        });
        answersForScoring.push({
          question_id: question.id,
          weights: choice.weights as ChoiceWeights,
        });
      }

      if (answerRows.length > 0) {
        const { error: ansErr } = await supabase.from('answers').insert(answerRows);
        if (ansErr) throw ansErr;
      }

      // 3. タイプ判定 → 結果保存
      const { typeId, scores } = judgeTypeId(answersForScoring, types);
      const finalTypeId = typeId ?? FALLBACK_TYPE_ID;
      const scoreVector = calcScoreVector(answersForScoring);

      const { data: result, error: resultErr } = await supabase
        .from('results')
        .insert({
          session_id: session.id,
          type_id: finalTypeId,
          nickname,
          axis_scores: scores,
          score_vector: scoreVector,
        })
        .select('id')
        .single();
      if (resultErr || !result) {
        throw resultErr ?? new Error('result insert failed');
      }

      // 4. テーマをマッチングして result_themes に保存
      const matchedThemes = matchThemes(themes, finalTypeId, scoreVector);
      if (matchedThemes.length > 0) {
        const themeRows = matchedThemes.map((theme, i) => ({
          result_id: result.id,
          theme_id: theme.id,
          category: theme.category,
          rank: i + 1,
          is_step1: theme.is_step1,
          score: theme.score,
        }));
        const { error: rtErr } = await supabase
          .from('result_themes')
          .insert(themeRows);
        if (rtErr) throw rtErr;
      }

      // 5. セッション完了マーク（失敗しても結果遷移は止めない）
      await supabase
        .from('sessions')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', session.id);

      router.push(`/result/${result.id}`);
    } catch (e) {
      console.error('[quiz] submit failed', e);
      setError('診断結果の保存に失敗しました。通信状況をご確認のうえ、もう一度お試しください。');
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center p-6">
      <div className="max-w-xl w-full space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>
              {index + 1} / {total}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div
            className="h-2 bg-muted rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={index + 1}
            aria-valuemin={1}
            aria-valuemax={total}
          >
            <div
              className="h-full bg-primary-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold leading-snug">
            Q{current.id}. {current.text}
          </h2>
          {current.hint && (
            <p className="text-sm text-muted-foreground">{current.hint}</p>
          )}
        </div>

        {current.question_type === 'single_choice' ? (
          <div className="space-y-3">
            {currentChoices.map((choice) => {
              const selected = currentAnswer?.choiceId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => setChoice(choice.id)}
                  disabled={submitting}
                  className={cn(
                    'w-full text-left p-4 rounded-xl border transition-all',
                    'min-h-[44px] disabled:opacity-60',
                    selected
                      ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 ring-2 ring-primary-600'
                      : 'border-slate-200 dark:border-slate-800 hover:border-primary-500',
                  )}
                  aria-pressed={selected}
                >
                  <div className="font-medium">{choice.label}</div>
                  {choice.example && (
                    <div className="text-sm text-muted-foreground mt-1">
                      例: {choice.example}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            <textarea
              value={currentAnswer?.freeText ?? ''}
              onChange={(event) => setFreeText(event.target.value)}
              placeholder="例: 毎朝の日報作成が地獄…（任意・最大140文字）"
              rows={4}
              maxLength={140}
              disabled={submitting}
              className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-primary-600 disabled:opacity-60"
            />
            <p className="text-xs text-muted-foreground text-right">
              {(currentAnswer?.freeText ?? '').length} / 140
            </p>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-between items-center pt-2">
          <button
            type="button"
            onClick={handlePrev}
            disabled={index === 0 || submitting}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 disabled:hover:text-muted-foreground"
          >
            ← 戻る
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!canProceed || submitting}
            className="px-6 py-3 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
          >
            {submitting
              ? '診断中...'
              : isLast
                ? '結果を見る →'
                : '次へ →'}
          </button>
        </div>

        {isLast && !submitting && (
          <p className="text-xs text-muted-foreground text-center pt-2">
            ここまで来たらあと一歩！結果ページが開きます。
          </p>
        )}
      </div>
    </main>
  );
}
