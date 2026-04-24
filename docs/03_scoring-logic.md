# スコアリングロジック

## 概要

診断の判定は次の 2 段階で行う：

1. **タイプ判定**: 4 軸それぞれのスコアで 2 値判定し、組み合わせで 16 タイプのどれかに振り分ける
2. **テーママッチング**: そのタイプに合うテーマを、さらに詳細なタグベクトルで順位付け

すべてクライアント側で計算可能。サーバー側は結果の保存のみ（Supabase 無料枠最適化）。

## タグシステム

### 4 軸タグ（タイプ判定に使用）

| 軸 | 正方向 | 負方向 | 意味 |
|---|---|---|---|
| `A_C` | A (Automator) | C (Creator) | 自動化志向 vs 創造志向 |
| `S_O` | S (Self) | O (Others) | 自分向け vs 他者向け |
| `M_R` | M (Methodical) | R (Rapid) | 計画的 vs 即興的 |
| `F_L` | F (Finisher) | L (Learner) | 完成志向 vs 学び志向 |

### サブタグ（テーママッチングの精度向上に使用）

軸判定には使わないが、選択肢に付与されて `score_vector` に蓄積される：

- **技術レベル**: `beginner`, `intermediate`, `advanced`
- **データ種類**: `gmail`, `slack`, `sheets`, `sns`, `web`, `local_file`
- **出力形態**: `cli`, `web_app`, `notification`, `automation`, `dashboard`
- **モチベーション**: `time_saving`, `expression`, `learning`, `helping_others`

## ステップ 1: 4 軸スコアの算出

各選択肢には `weights` (JSONB) で 4 軸の重みが設定されている。全回答の重みを軸ごとに合計する。

```typescript
interface ChoiceWeights {
  A_C: number;  // -3 to +3
  S_O: number;
  M_R: number;
  F_L: number;
}

function calcAxisScores(answers: Answer[]): ChoiceWeights {
  const scores = { A_C: 0, S_O: 0, M_R: 0, F_L: 0 };
  for (const ans of answers) {
    const w = ans.choice.weights;
    scores.A_C += w.A_C || 0;
    scores.S_O += w.S_O || 0;
    scores.M_R += w.M_R || 0;
    scores.F_L += w.F_L || 0;
  }
  return scores;
}
```

## ステップ 2: 4 文字略号を生成

各軸のスコアが正なら第 1 文字（A/S/M/F）、負なら第 2 文字（C/O/R/L）：

```typescript
function makeTypeCode(scores: ChoiceWeights): string {
  const ac = scores.A_C >= 0 ? 'A' : 'C';
  const so = scores.S_O >= 0 ? 'S' : 'O';
  const mr = scores.M_R >= 0 ? 'M' : 'R';
  const fl = scores.F_L >= 0 ? 'F' : 'L';
  return ac + so + mr + fl;  // 例: "ASMF"
}
```

### スコア = 0 の扱い

スコアがちょうど 0 の場合は第 1 文字（A/S/M/F）側に倒す。これは「業務効率化系の方が初心者にとっつきやすいテーマが多い」というコンテンツ配分を踏まえた設計判断。

## ステップ 3: タイプ ID への変換

`types` テーブルの `code` カラムと照合して、対応する `id` を取得：

| Code | Type ID | 漢字 | 肩書き |
|---|---|---|---|
| ASMF | takumi | 匠 | 時短を設計する人 |
| ASML | ken | 研 | 効率化を学び続ける人 |
| ASRF | shitsu | 疾 | 爆速で自動化する人 |
| ASRL | shi | 試 | 試行錯誤で道を見つける人 |
| AOMF | ka | 架 | 組織の架け橋になる人 |
| AOML | shi2 | 師 | 組織に知恵を伝える人 |
| AORF | kyu | 救 | チームの救世主 |
| AORL | dou | 動 | 組織を動かす実験家 |
| CSMF | sou | 創 | 黙々と作品を生む人 |
| CSML | zen | 禅 | 独学で深く探求する人 |
| CSRF | sen | 閃 | ひらめきを形にする人 |
| CSRL | yuu | 遊 | 遊び心で表現を探す人 |
| COMF | tou | 灯 | コミュニティを照らす人 |
| COML | kan | 観 | 発信を研究し観察する人 |
| CORF | honoo | 炎 | バズを生む熱量の人 |
| CORL | kyou | 共 | みんなと共に創る人 |

## ステップ 4: テーマのマッチング

### 第 1 フィルター: タイプ直結

各テーマには `best_for_types` (text[]) が設定されている。まず、そこに診断されたタイプ ID が含まれるテーマを優先的に抽出。

```typescript
function filterByType(themes: Theme[], typeId: string): Theme[] {
  return themes.filter(t => t.best_for_types.includes(typeId));
}
```

### 第 2 フィルター: カテゴリ配分

以下の数でテーマを出す。第 1 フィルターで数が足りないカテゴリは、後述のスコアリングで補充：

- 業務効率化 (efficiency): 2〜3 件
- SNS 発信 (sns): 2 件
- 学習・生活 (learning): 2 件
- チーム・コラボ (team): 2 件

### 第 3: タグベクトルによる順位付け

各テーマの `tags` とユーザーの `score_vector` でコサイン類似度を計算：

```typescript
function cosineSimilarity(themeTags: string[], scoreVector: Record<string, number>): number {
  // themeTags を {tag: 1} のベクトル化して計算
  const themeVec = Object.fromEntries(themeTags.map(t => [t, 1]));
  const keys = [...new Set([...Object.keys(themeVec), ...Object.keys(scoreVector)])];
  
  let dot = 0, magA = 0, magB = 0;
  for (const k of keys) {
    const a = themeVec[k] || 0;
    const b = scoreVector[k] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) || 1);
}
```

### 第 4: STEP 1 テーマの決定

最も合うテーマ 1 件を `is_step1: true` としてマーク。判定は以下の優先順位：

1. `best_for_types` にヒットしているテーマ
2. かつ、難易度がユーザーのレベルに合う（超入門は `beginner` タグが多い人に）
3. かつ、タグベクトルのコサイン類似度が最高

## ステップ 5: 保存

結果は以下のように保存：

```typescript
await supabase.from('results').insert({
  session_id: sessionId,
  type_id: typeId,
  nickname: nickname,
  axis_scores: scores,       // {A_C: 5, S_O: -3, M_R: 2, F_L: -1}
  score_vector: scoreVector, // 全タグのスコア
});

await supabase.from('result_themes').insert(
  matchedThemes.map((theme, i) => ({
    result_id: resultId,
    theme_id: theme.id,
    category: theme.category,
    rank: i + 1,
    is_step1: theme.id === step1Theme.id,
    score: theme.matchScore,
  }))
);
```

## 考慮事項

### 同一セッションでの重複回答

同じ `session_id` で `/quiz` を再訪した場合、`answers` の UPSERT で上書き。`results` も UPSERT で対応。

### スコアが完全にフラットな人

全軸が 0 に近い場合、すべての選択肢が「どちらでもない」だった人。このケースでは `ASMF`（匠型）にデフォルト振り分けし、診断画面の下部に「**もう一度、もっと直感で答えてみませんか？**」のメッセージを出す。

### タイプ別分布の偏り対策

ローンチ 2 週間後にタイプ別分布を確認。もし特定タイプに 25% 以上集中している場合、該当軸に関わる質問の重みを調整する。

## 性能特性

- 全計算はクライアントサイド（10 問の回答 + 30 テーマの順位付け）
- 計算量は O(質問数 × タグ数) で十分軽い（数ミリ秒で完了）
- Supabase への書き込みは `results` と `result_themes` の 2 テーブルのみ
