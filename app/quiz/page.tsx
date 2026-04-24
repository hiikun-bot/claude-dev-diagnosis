import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { QuizFlow } from '@/components/quiz/quiz-flow';

export const dynamic = 'force-dynamic';

export default async function QuizPage() {
  const supabase = createClient();

  const [questionsRes, choicesRes, typesRes, themesRes] = await Promise.all([
    supabase.from('questions').select('*').order('id', { ascending: true }),
    supabase.from('choices').select('*').order('sort_order', { ascending: true }),
    supabase.from('types').select('*'),
    supabase.from('themes').select('*').eq('is_active', true),
  ]);

  const fetchError =
    questionsRes.error ?? choicesRes.error ?? typesRes.error ?? themesRes.error;

  if (
    fetchError ||
    !questionsRes.data?.length ||
    !choicesRes.data?.length ||
    !typesRes.data?.length ||
    !themesRes.data?.length
  ) {
    // 初期データが入っていない場合への先回り（pnpm seed 未実行など）
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-4">
          <h2 className="text-2xl font-bold">診断データを読み込めませんでした</h2>
          <p className="text-sm text-muted-foreground">
            Supabase の接続設定（<code>.env.local</code>）と、
            <br />
            <code>pnpm seed</code> による初期データ投入をご確認ください。
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700 transition-colors"
          >
            トップに戻る
          </Link>
        </div>
      </main>
    );
  }

  return (
    <QuizFlow
      questions={questionsRes.data}
      choices={choicesRes.data}
      types={typesRes.data}
      themes={themesRes.data}
    />
  );
}
