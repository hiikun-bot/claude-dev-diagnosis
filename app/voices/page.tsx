import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { VoiceCard, type VoiceCardData } from '@/components/voices/voice-card';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

type Props = {
  searchParams: { type?: string };
};

export default async function VoicesPage({ searchParams }: Props) {
  const supabase = createClient();
  const filterTypeId = searchParams.type ?? null;

  const [typesRes, voicesRes] = await Promise.all([
    supabase.from('types').select('id, kanji, title, color_hex, sort_order').order('sort_order'),
    (() => {
      let query = supabase
        .from('voices')
        .select('id, nickname, text, satisfaction, type_id, created_at')
        .eq('is_hidden', false)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);
      if (filterTypeId) {
        query = query.eq('type_id', filterTypeId);
      }
      return query;
    })(),
  ]);

  const types = typesRes.data ?? [];
  const voices = voicesRes.data ?? [];
  const typeById = new Map(types.map((t) => [t.id, t]));

  const cards: VoiceCardData[] = voices.map((v) => ({
    id: v.id,
    nickname: v.nickname,
    text: v.text,
    satisfaction: v.satisfaction,
    created_at: v.created_at,
    type: v.type_id ? (typeById.get(v.type_id) ?? null) : null,
  }));

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl w-full space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">みんなの声</h1>
          <p className="text-sm text-muted-foreground">
            「いま一番めんどくさいこと」と、診断結果。Claude Code で何を作りたい人が多いのか覗いてみよう。
          </p>
        </header>

        <nav
          aria-label="タイプ別フィルター"
          className="flex flex-wrap gap-2 pb-2"
        >
          <FilterChip href="/voices" active={!filterTypeId}>
            すべて
          </FilterChip>
          {types.map((t) => (
            <FilterChip
              key={t.id}
              href={`/voices?type=${t.id}`}
              active={filterTypeId === t.id}
              accentHex={t.color_hex}
            >
              {t.kanji}
            </FilterChip>
          ))}
        </nav>

        {cards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              {filterTypeId
                ? 'このタイプの投稿はまだありません。'
                : 'まだ投稿がありません。最初のひとことを置いていきませんか？'}
            </p>
            <Link
              href="/start"
              className="inline-block px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              診断してみる
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {cards.map((voice) => (
              <li key={voice.id}>
                <VoiceCard voice={voice} />
              </li>
            ))}
          </ul>
        )}

        <div className="text-center pt-4">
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

type FilterChipProps = {
  href: string;
  active: boolean;
  accentHex?: string;
  children: React.ReactNode;
};

function FilterChip({ href, active, accentHex, children }: FilterChipProps) {
  return (
    <Link
      href={href}
      className={cn(
        'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
        active
          ? 'bg-primary-600 text-white'
          : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700',
      )}
      style={
        active && accentHex
          ? { backgroundColor: accentHex, color: 'white' }
          : undefined
      }
    >
      {children}
    </Link>
  );
}
