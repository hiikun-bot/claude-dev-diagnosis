import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { VoiceCard, type VoiceCardData } from '@/components/voices/voice-card';
import { CATEGORIES, type CategoryId } from '@/lib/constants/categories';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

const TOP_TYPES = 3;
const TOP_THEMES = 5;
const LATEST_VOICES = 5;

const isCategoryId = (value: string): value is CategoryId => value in CATEGORIES;

export default async function HomePage() {
  const supabase = createClient();

  const [distRes, themesRankingRes, voicesRes, typesRes] = await Promise.all([
    supabase
      .from('v_type_distribution')
      .select('id, kanji, title, count, percentage')
      .order('count', { ascending: false })
      .limit(TOP_TYPES),
    supabase
      .from('v_theme_rankings')
      .select('id, title, category, recommended_count')
      .order('recommended_count', { ascending: false })
      .limit(TOP_THEMES),
    supabase
      .from('voices')
      .select('id, nickname, text, satisfaction, type_id, created_at')
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .limit(LATEST_VOICES),
    supabase.from('types').select('id, kanji, title, color_hex'),
  ]);

  const types = typesRes.data ?? [];
  const colorById = new Map(types.map((t) => [t.id, t.color_hex]));
  const typeBriefById = new Map(types.map((t) => [t.id, t]));

  const topTypes = (distRes.data ?? []).filter((row) => (row.count ?? 0) > 0);
  const topThemes = (themesRankingRes.data ?? []).filter(
    (row) => row.recommended_count > 0,
  );
  const totalCountRes = await supabase
    .from('results')
    .select('*', { count: 'exact', head: true });
  const totalCount = totalCountRes.count ?? 0;

  const latestVoices: VoiceCardData[] = (voicesRes.data ?? []).map((v) => ({
    id: v.id,
    nickname: v.nickname,
    text: v.text,
    satisfaction: v.satisfaction,
    created_at: v.created_at,
    type: v.type_id ? (typeBriefById.get(v.type_id) ?? null) : null,
  }));

  const hasAnyData =
    totalCount > 0 || topThemes.length > 0 || latestVoices.length > 0;

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="max-w-3xl w-full space-y-16">
        <section className="text-center space-y-6">
          <div className="space-y-3">
            <p className="text-sm font-medium text-primary-600 tracking-wider">
              16 タイプ診断
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
              初めの一歩！
              <br />
              Claude Code 開発診断
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground">
              Claude Code で何を作ればいいか、
              <br className="sm:hidden" />
              10 問の質問で見つけよう。
            </p>
          </div>

          <div className="pt-2 space-y-2">
            <Link
              href="/start"
              className="inline-block bg-primary-600 text-white px-10 py-4 rounded-xl text-lg font-medium hover:bg-primary-700 transition-colors shadow-lg"
            >
              診断をスタート
            </Link>
            <p className="text-xs text-muted-foreground">
              所要 3 分 / 匿名・無料
            </p>
          </div>

          {totalCount > 0 && (
            <p className="text-sm text-muted-foreground pt-2">
              累計診断数 <span className="font-bold text-foreground">{totalCount.toLocaleString('ja-JP')}</span> 人
            </p>
          )}
        </section>

        {hasAnyData && (
          <>
            {topTypes.length > 0 && (
              <section className="space-y-4">
                <SectionTitle emoji="🌟" title="人気タイプ" />
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {topTypes.map((row) => {
                    const color = colorById.get(row.id) ?? '#94a3b8';
                    return (
                      <li
                        key={row.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3"
                      >
                        <span
                          className="w-12 h-12 rounded-lg flex items-center justify-center font-bold text-2xl shrink-0"
                          style={{
                            color,
                            backgroundColor: `${color}1A`,
                            border: `1.5px solid ${color}`,
                          }}
                        >
                          {row.kanji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {row.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {row.percentage ?? 0}% ({row.count}人)
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="text-right">
                  <Link
                    href="/rankings"
                    className="text-sm text-primary-600 hover:underline"
                  >
                    16 タイプの分布を見る →
                  </Link>
                </div>
              </section>
            )}

            {topThemes.length > 0 && (
              <section className="space-y-4">
                <SectionTitle emoji="🏆" title="人気テーマ" />
                <ol className="space-y-2">
                  {topThemes.map((theme, index) => {
                    const category = isCategoryId(theme.category)
                      ? CATEGORIES[theme.category]
                      : null;
                    return (
                      <li
                        key={theme.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                      >
                        <span className="w-7 text-right text-sm font-bold text-muted-foreground shrink-0">
                          {index + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {theme.title}
                          </p>
                          {category && (
                            <p className="text-xs text-muted-foreground">
                              {category.emoji} {category.label}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {theme.recommended_count} 回
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <div className="text-right">
                  <Link
                    href="/rankings"
                    className="text-sm text-primary-600 hover:underline"
                  >
                    Top 20 を見る →
                  </Link>
                </div>
              </section>
            )}

            {latestVoices.length > 0 && (
              <section className="space-y-4">
                <SectionTitle emoji="💬" title="みんなの最新ひとこと" />
                <ul className="space-y-3">
                  {latestVoices.map((voice) => (
                    <li key={voice.id}>
                      <VoiceCard voice={voice} />
                    </li>
                  ))}
                </ul>
                <div className="text-right">
                  <Link
                    href="/voices"
                    className="text-sm text-primary-600 hover:underline"
                  >
                    みんなの声をもっと見る →
                  </Link>
                </div>
              </section>
            )}
          </>
        )}

        {!hasAnyData && (
          <section className="text-center text-sm text-muted-foreground border-t pt-8">
            <p>あなたのタイプに合わせた開発テーマと、</p>
            <p>Claude Code にそのまま投げられるスタータープロンプトをお届けします。</p>
          </section>
        )}
      </div>
    </main>
  );
}

function SectionTitle({ emoji, title }: { emoji: string; title: string }) {
  return (
    <h2 className="text-lg font-bold flex items-center gap-2">
      <span aria-hidden>{emoji}</span>
      {title}
    </h2>
  );
}
