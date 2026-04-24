import type { ChoiceWeights } from '@/lib/supabase/types';

export type AnswerForScoring = {
  question_id: number;
  weights: ChoiceWeights;
};

/**
 * 回答一覧から 4 軸スコアの合計を計算する
 *
 * @param answers 各回答（選択した選択肢の weights を含む）
 * @returns 4 軸それぞれのスコア合計
 */
export function calcAxisScores(answers: AnswerForScoring[]): ChoiceWeights {
  return answers.reduce<ChoiceWeights>(
    (acc, ans) => ({
      A_C: acc.A_C + (ans.weights.A_C ?? 0),
      S_O: acc.S_O + (ans.weights.S_O ?? 0),
      M_R: acc.M_R + (ans.weights.M_R ?? 0),
      F_L: acc.F_L + (ans.weights.F_L ?? 0),
    }),
    { A_C: 0, S_O: 0, M_R: 0, F_L: 0 }
  );
}

/**
 * 4 軸スコアから 4 文字コードを生成する
 * 正（0 含む）→ A/S/M/F、負 → C/O/R/L
 *
 * @param scores 4 軸スコア
 * @returns 4 文字コード (例: "ASMF")
 */
export function makeTypeCode(scores: ChoiceWeights): string {
  const ac = scores.A_C >= 0 ? 'A' : 'C';
  const so = scores.S_O >= 0 ? 'S' : 'O';
  const mr = scores.M_R >= 0 ? 'M' : 'R';
  const fl = scores.F_L >= 0 ? 'F' : 'L';
  return ac + so + mr + fl;
}

/**
 * 回答から一気に type_id を判定する便利関数
 *
 * @param answers 回答一覧
 * @param types types テーブルのデータ (code と id を含む)
 * @returns type_id（見つからなければ null）
 */
export function judgeTypeId(
  answers: AnswerForScoring[],
  types: { id: string; code: string }[]
): { typeId: string | null; scores: ChoiceWeights; code: string } {
  const scores = calcAxisScores(answers);
  const code = makeTypeCode(scores);
  const match = types.find((t) => t.code === code);
  return {
    typeId: match ? match.id : null,
    scores,
    code,
  };
}

/**
 * スコアベクトル（マッチング用のタグスコア）を計算する
 * 各選択肢の tags キーにスコアを割り当てる（今後拡張で使用）
 */
export function calcScoreVector(
  answers: AnswerForScoring[]
): Record<string, number> {
  // MVP では 4 軸スコアをそのまま score_vector として使う
  const scores = calcAxisScores(answers);
  return {
    A_C: scores.A_C,
    S_O: scores.S_O,
    M_R: scores.M_R,
    F_L: scores.F_L,
  };
}
