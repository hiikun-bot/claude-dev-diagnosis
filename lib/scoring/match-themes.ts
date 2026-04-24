import type { Database } from '@/lib/supabase/types';

type ThemeRow = Database['public']['Tables']['themes']['Row'];
type Category = 'efficiency' | 'sns' | 'learning' | 'team';

export type ScoredTheme = ThemeRow & { score: number };
export type MatchedTheme = ScoredTheme & { is_step1: boolean; rank: number };

const DEFAULT_CATEGORY_COUNTS: Record<Category, number> = {
  efficiency: 3,
  sns: 2,
  learning: 2,
  team: 2,
};

/**
 * ユーザーのタイプとスコアベクトルから、全テーマをスコアリング
 *
 * @param themes 全テーマ
 * @param typeId 判定されたタイプ ID
 * @param scoreVector ユーザーのタグスコア
 * @returns スコアが計算された全テーマ（降順ソート済み）
 */
export function scoreThemes(
  themes: ThemeRow[],
  typeId: string,
  scoreVector: Record<string, number>
): ScoredTheme[] {
  return themes
    .map((theme) => {
      // タイプ直結ボーナス
      const typeBonus = theme.best_for_types.includes(typeId) ? 100 : 0;

      // タグスコア（選択肢から蓄積された score_vector との類似度）
      const tagScore = theme.tags.reduce(
        (sum, tag) => sum + (scoreVector[tag] ?? 0),
        0
      );

      // 難易度ペナルティ（将来拡張: 経験レベルに応じて調整）
      const difficultyWeight = 1;

      const score = (typeBonus + tagScore) * difficultyWeight;
      return { ...theme, score };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * カテゴリ別に上位 N 件ずつ抽出して、結果画面に出すテーマを決定する
 *
 * @param scored スコア付きテーマ（降順ソート済み）
 * @param categoryCounts カテゴリごとの抽出数
 * @returns 結果画面に表示するテーマ（STEP 1 マーク付き）
 */
export function selectThemesForResult(
  scored: ScoredTheme[],
  categoryCounts: Partial<Record<Category, number>> = {}
): MatchedTheme[] {
  const counts = { ...DEFAULT_CATEGORY_COUNTS, ...categoryCounts };
  const selected: MatchedTheme[] = [];

  // 全体の最高スコア = STEP 1 テーマ
  const step1Id = scored[0]?.id;

  for (const category of Object.keys(counts) as Category[]) {
    const n = counts[category] ?? 0;
    const topN = scored
      .filter((t) => t.category === category)
      .slice(0, n)
      .map((theme, idx) => ({
        ...theme,
        is_step1: theme.id === step1Id,
        rank: idx + 1,
      }));
    selected.push(...topN);
  }

  return selected;
}

/**
 * 回答からテーマ抽出までを一気にやる便利関数
 */
export function matchThemes(
  themes: ThemeRow[],
  typeId: string,
  scoreVector: Record<string, number>,
  categoryCounts?: Partial<Record<Category, number>>
): MatchedTheme[] {
  const scored = scoreThemes(themes, typeId, scoreVector);
  return selectThemesForResult(scored, categoryCounts);
}
