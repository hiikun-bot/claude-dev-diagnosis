import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { CATEGORIES, type CategoryId } from '@/lib/constants/categories';

export const dynamic = 'force-dynamic';

const TOP_THEMES_LIMIT = 20;

const isCategoryId = (value: string): value is CategoryId => value in CATEGORIES;

export default async function RankingsPage() {
  const supabase = createClient();

  const [distRes, themesRes, typesRes] = await Promise.all([
    supabase
      .from('v_type_distribution')
      .select('id, kanji, title, sort_order, count, percentage')
      .order('count', { ascending: false }),
    supabase
      .from('v_theme_rankings')
      .select('id, title, category, difficulty_label, recommended_count, unique_users')
      .order('recommended_count', { ascending: false })
      .limit(TOP_THEMES_LIMIT),
    supabase.from('types').select('id, color_hex'),
  ]);

  const distribution = distRes.data ?? [];
  const themeRanking = themesRes.data ?? [];
  const types = typesRes.data ?? [];
  const colorById = new Map(types.map((t) => [t.id, t.color_hex]));

  const totalDiagnoses = distribution.reduce((sum, row) => sum + (row.count ?? 0), 0);
  const maxThemeCount = themeRanking[0]?.recommended_count ?? 0;
  const hasData = totalDiagnoses > 0;

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl w-full space-y-10">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">ランキング</h1>
          <p className="text-sm text-muted-foreground">
            累計 {totalDiagnoses.toLocaleString('ja-JP')} 人の診断結果から集計しています。
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span aria-hidden>📊</span> タイプ別分布
          </h2>

          {hasData ? (
            <ul className="space-y-2">
              {distribution.map((row) => {
                const color = colorById.get(row.id) ?? '#94a3b8';
                const pct = row.percentage ?? 0;
                return (
                  <li
                    key={row.id}
                    className="flex items-center gap-3 text-sm"
                  >
                    <span
                      className="w-10 h-10 rounded-lg flex items-center justify-center font-bold shrink-0"
                      style={{
                        color,
                        backgroundColor: `${color}1A`,
                        border: `1.5px solid ${color}`,
                      }}
                    >
                      {row.kanji}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium truncate">{row.title}</span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {row.count}人 ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, pct)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyHint />
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span aria-hidden>🏆</span> 人気テーマ Top {TOP_THEMES_LIMIT}
          </h2>

          {themeRanking.length > 0 && maxThemeCount > 0 ? (
            <ol className="space-y-2">
              {themeRanking.map((theme, index) => {
                const category = isCategoryId(theme.category)
                  ? CATEGORIES[theme.category]
                  : null;
                const widthPct =
                  maxThemeCount > 0
                    ? Math.round((theme.recommended_count / maxThemeCount) * 100)
                    : 0;
                return (
                  <li
                    key={theme.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <span className="w-7 text-right text-sm font-bold text-muted-foreground shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium truncate">{theme.title}</span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {theme.recommended_count} 回
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                        {category && (
                          <span>
                            {category.emoji} {category.label}
                          </span>
                        )}
                        <span>·</span>
                        <span>{theme.difficulty_label}</span>
                      </div>
                      <div className="mt-1 h-1 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-600 rounded-full"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyHint />
          )}
        </section>

        <div className="text-center pt-2">
          <Link
            href="/"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← トップに戻る
          </Link>
        </div>
      </div>
    </main>
  );
}

function EmptyHint() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-muted-foreground">
      まだ集計できる結果がありません。
      <br />
      最初の診断をしてランキングを動かしましょう。
    </div>
  );
}
