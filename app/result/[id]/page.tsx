import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { ThemeCard } from '@/components/theme-card';
import { TypeDisplay } from '@/components/result/type-display';
import { ShareButtons } from '@/components/result/share-buttons';
import { VoiceForm } from '@/components/voices/voice-form';
import { CATEGORIES, CATEGORY_ORDER, type CategoryId } from '@/lib/constants/categories';
import type { Database, Json } from '@/lib/supabase/types';

type Props = {
  params: { id: string };
};

type ThemeRow = Database['public']['Tables']['themes']['Row'];
type ResultThemeRow = Database['public']['Tables']['result_themes']['Row'];
type MatchedItem = ResultThemeRow & { theme: ThemeRow };

export const dynamic = 'force-dynamic';

// UUID 妥当性の軽いチェック（不正な ID で notFound に倒すため）
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isCategoryId = (value: string): value is CategoryId =>
  value in CATEGORIES;

const getMatchReason = (matchReason: Json, typeId: string): string | undefined => {
  if (
    matchReason &&
    typeof matchReason === 'object' &&
    !Array.isArray(matchReason)
  ) {
    const value = (matchReason as Record<string, Json>)[typeId];
    return typeof value === 'string' ? value : undefined;
  }
  return undefined;
};

function buildOgImagePath(params: {
  kanji: string;
  title: string;
  color: string;
  nickname: string | null;
}) {
  const sp = new URLSearchParams({
    kanji: params.kanji,
    title: params.title,
    color: params.color,
  });
  if (params.nickname) sp.set('nickname', params.nickname);
  return `/api/og?${sp.toString()}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const supabase = createClient();
  const { data } = await supabase
    .from('results')
    .select('type_id, nickname')
    .eq('id', params.id)
    .single();

  if (!data) return { title: '診断結果' };

  const { data: type } = await supabase
    .from('types')
    .select('kanji, title, color_hex')
    .eq('id', data.type_id)
    .single();

  if (!type) return { title: '診断結果' };

  const headline = data.nickname
    ? `${data.nickname} さんは「${type.kanji} ${type.title}」タイプ`
    : `あなたは「${type.kanji} ${type.title}」タイプ`;

  const ogImage = buildOgImagePath({
    kanji: type.kanji,
    title: type.title,
    color: type.color_hex,
    nickname: data.nickname,
  });

  return {
    title: `${type.kanji} ${type.title} | 診断結果`,
    description: `${headline}でした。あなたに合った開発テーマと、Claude Code に投げられるスタータープロンプトを見てみよう。`,
    openGraph: {
      title: `${type.kanji} ${type.title}`,
      description: headline,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${type.kanji} ${type.title}`,
      description: headline,
      images: [ogImage],
    },
  };
}

export default async function ResultPage({ params }: Props) {
  const { id: resultId } = params;

  if (!UUID_RE.test(resultId)) notFound();

  const supabase = createClient();

  const { data: result, error: resultErr } = await supabase
    .from('results')
    .select('*')
    .eq('id', resultId)
    .single();

  if (resultErr || !result) notFound();

  const { data: type, error: typeErr } = await supabase
    .from('types')
    .select('*')
    .eq('id', result.type_id)
    .single();

  if (typeErr || !type) notFound();

  const { data: resultThemesRaw } = await supabase
    .from('result_themes')
    .select('*')
    .eq('result_id', resultId)
    .order('rank', { ascending: true });

  const resultThemes = resultThemesRaw ?? [];
  const themeIds = resultThemes.map((rt) => rt.theme_id);

  let themes: ThemeRow[] = [];
  if (themeIds.length > 0) {
    const { data: themesData } = await supabase
      .from('themes')
      .select('*')
      .in('id', themeIds);
    themes = themesData ?? [];
  }

  const themeById = new Map(themes.map((t) => [t.id, t]));
  const matched: MatchedItem[] = resultThemes
    .map((rt) => {
      const theme = themeById.get(rt.theme_id);
      return theme ? { ...rt, theme } : null;
    })
    .filter((x): x is MatchedItem => x !== null);

  const step1 = matched.find((m) => m.is_step1) ?? matched[0];
  const others = matched.filter((m) => m !== step1);

  const themesByCategory = new Map<CategoryId, MatchedItem[]>();
  for (const m of others) {
    if (!isCategoryId(m.category)) continue;
    const list = themesByCategory.get(m.category);
    if (list) list.push(m);
    else themesByCategory.set(m.category, [m]);
  }

  // 希少性パーセンテージの算出（参考表示）
  const [totalRes, typeCountRes] = await Promise.all([
    supabase.from('results').select('*', { count: 'exact', head: true }),
    supabase
      .from('results')
      .select('*', { count: 'exact', head: true })
      .eq('type_id', result.type_id),
  ]);
  const totalDiagnoses = totalRes.count ?? 0;
  const typeCount = typeCountRes.count ?? 0;
  const rarityPercent =
    totalDiagnoses > 0
      ? Math.round((typeCount / totalDiagnoses) * 1000) / 10
      : null;

  const ogImagePath = buildOgImagePath({
    kanji: type.kanji,
    title: type.title,
    color: type.color_hex,
    nickname: result.nickname,
  });

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl w-full space-y-12">
        <TypeDisplay
          type={type}
          nickname={result.nickname}
          rarityPercent={rarityPercent}
          totalDiagnoses={totalDiagnoses}
        />

        <ShareButtons
          kanji={type.kanji}
          title={type.title}
          nickname={result.nickname}
          ogImagePath={ogImagePath}
        />

        {step1 && (
          <section className="space-y-4">
            <ThemeCard
              theme={step1.theme}
              matchReason={getMatchReason(step1.theme.match_reason, type.id)}
              isStep1
            />
            <p className="text-xs text-muted-foreground text-center">
              👆 まずはここから。プロンプトをコピーして Claude Code に投げてみてください。
            </p>
          </section>
        )}

        {others.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-xl font-bold">ほかのおすすめテーマ</h2>
            {CATEGORY_ORDER.map((categoryId) => {
              const list = themesByCategory.get(categoryId);
              if (!list || list.length === 0) return null;
              const category = CATEGORIES[categoryId];
              return (
                <div key={categoryId} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg" aria-hidden>
                      {category.emoji}
                    </span>
                    <h3 className="text-base font-bold">{category.label}</h3>
                    <span className="text-xs text-muted-foreground">
                      {category.description}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {list.map((m) => (
                      <ThemeCard
                        key={m.id}
                        theme={m.theme}
                        matchReason={getMatchReason(m.theme.match_reason, type.id)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <section className="border-t pt-8 space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold">ひとこと、教えてください</h2>
            <p className="text-sm text-muted-foreground">
              いま一番めんどくさいこと、または Claude Code でやってみたいこと（任意・匿名）
            </p>
          </div>
          <VoiceForm
            resultId={result.id}
            typeId={type.id}
            nickname={result.nickname}
          />
        </section>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium text-center hover:border-primary-500 transition-colors"
          >
            トップに戻る
          </Link>
          <Link
            href="/start"
            className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium text-center hover:bg-primary-700 transition-colors"
          >
            もう一度診断する
          </Link>
        </div>
      </div>
    </main>
  );
}
