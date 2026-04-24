import type { Database } from '@/lib/supabase/types';

type TypeRow = Database['public']['Tables']['types']['Row'];

type TypeDisplayProps = {
  type: TypeRow;
  nickname: string | null;
  /** 全診断のうち、このタイプの割合 (%)。データが少ないときは null */
  rarityPercent: number | null;
  totalDiagnoses: number;
};

const RARITY_MIN_TOTAL = 10;

export function TypeDisplay({
  type,
  nickname,
  rarityPercent,
  totalDiagnoses,
}: TypeDisplayProps) {
  const showRarity = rarityPercent !== null && totalDiagnoses >= RARITY_MIN_TOTAL;

  return (
    <section className="text-center space-y-5">
      <p className="text-sm text-muted-foreground tracking-wider">診断結果</p>

      <div className="flex justify-center">
        <div
          className="w-40 h-40 sm:w-48 sm:h-48 rounded-3xl flex items-center justify-center shadow-lg"
          style={{
            backgroundColor: `${type.color_hex}1A`,
            border: `3px solid ${type.color_hex}`,
          }}
        >
          <span
            className="font-serif font-bold text-7xl sm:text-8xl leading-none"
            style={{ color: type.color_hex }}
          >
            {type.kanji}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">{type.title}</h1>
        {nickname && (
          <p className="text-sm text-muted-foreground">
            {nickname} さんは「{type.kanji} {type.title}」タイプ
          </p>
        )}
      </div>

      <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
        {type.description}
      </p>

      {showRarity ? (
        <p className="text-xs text-muted-foreground pt-2">
          ━━ 全体の {rarityPercent}% のタイプ（累計 {totalDiagnoses} 人中） ━━
        </p>
      ) : (
        <p className="text-xs text-muted-foreground pt-2">
          ━━ あなたは 16 タイプの 1 つにマッチしました ━━
        </p>
      )}
    </section>
  );
}
