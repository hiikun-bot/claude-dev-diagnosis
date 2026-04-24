# DB 設計書

## 概要

Supabase (PostgreSQL) を使用。匿名アクセスを基本とし、RLS (Row Level Security) で書き込み可能な範囲を制限する。

## ER 概略

```
types(マスタ) ←── results.type_id
themes(マスタ) ←── result_themes.theme_id
questions(マスタ) ──<── choices(マスタ)
                                 ↓
sessions ──<── answers ──>── choices
   ↓
results ──<── result_themes
   ↓
voices(ひとこと投稿)
```

## テーブル定義

### `types` - 16 タイプ定義マスタ

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | text | PK | タイプ ID (例: "takumi", "honoo") |
| code | text | NOT NULL UNIQUE | 内部コード 4 文字 (例: "ASMF") |
| kanji | text | NOT NULL | 漢字 1 文字 (例: "匠") |
| title | text | NOT NULL | 肩書きフレーズ (例: "時短を設計する人") |
| description | text | NOT NULL | 強みの言語化 (200-300 字) |
| axis_ac | int | NOT NULL | A/C 軸の符号 (-1 or 1) |
| axis_so | int | NOT NULL | S/O 軸の符号 (-1 or 1) |
| axis_mr | int | NOT NULL | M/R 軸の符号 (-1 or 1) |
| axis_fl | int | NOT NULL | F/L 軸の符号 (-1 or 1) |
| color_hex | text | NOT NULL | UI で使う色 (#RRGGBB) |
| sort_order | int | NOT NULL | 表示順 |

### `themes` - 開発テーマ マスタ

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | text | PK | テーマ ID (例: "theme_001") |
| title | text | NOT NULL | タイトル |
| category | text | NOT NULL | "efficiency" \| "sns" \| "learning" \| "team" |
| description | text | NOT NULL | 1 文説明 |
| tags | text[] | NOT NULL | タグ配列 |
| difficulty | int | NOT NULL | 1(超入門) / 2(初級) / 3(中級) |
| difficulty_label | text | NOT NULL | "超入門" / "初級" / "中級" |
| estimated_hours | int | NOT NULL | 想定所要時間 |
| tech_stack_summary | text | NOT NULL | 技術スタック要約 (例: "Node.js + Gmail API") |
| best_for_types | text[] | NOT NULL | 適したタイプ ID 配列 |
| match_reason | jsonb | NOT NULL | タイプ別のマッチ理由 {"takumi": "...", "ken": "..."} |
| initial_prompt | jsonb | NOT NULL | 完全な引き継ぎ書 (後述) |
| is_active | boolean | DEFAULT true | 無効化フラグ |
| created_at | timestamptz | DEFAULT now() | |

#### `themes.initial_prompt` JSONB 構造（軽量版）

初心者が圧倒されないよう、最小限の情報のみを持つ。本格的な引き継ぎ書はユーザーが Claude Code 側で生成してもらう設計。

```json
{
  "pitch": "毎朝の受信箱チェックで消耗していませんか？件名やアドレスで自動仕分けする小さなツールを作れば、朝の 30 分が戻ってきます。",
  "starter_prompt": "Gmail の未読メールを、件名や送信元アドレスで自動的にラベル分類する小さなツールを作りたいです。Node.js で、最小構成の動くコードから教えてもらえますか？未経験なので、1 ステップずつ進めてもらえるとうれしいです。",
  "tips": [
    "最初に『未経験なのでゆっくり教えて』と伝えると、丁寧なガイドをしてもらえます",
    "動くものができたら『このプロジェクトの CLAUDE.md を作って』と頼むと、次に触るときに Claude Code がすぐ思い出してくれます",
    "Google Cloud の認証は最初の関門。焦らず 1 回設定すれば他 API でも使えるようになります"
  ]
}
```

- `pitch`: このテーマの魅力を伝える 1〜2 文
- `starter_prompt`: Claude Code に投げる最初の一言（2〜3 文、コピペで即使用可能）
- `tips`: 3 つのワンポイントアドバイス（うち 1 つは必ず「CLAUDE.md を作ってもらう」系のアイデアを含める）

### `questions` - 診断質問 マスタ

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | int | PK | 質問番号 (1-10) |
| text | text | NOT NULL | 質問文 |
| hint | text | | 質問下に表示する補足（初心者向け） |
| question_type | text | NOT NULL | "single_choice" \| "free_text" |
| is_required | boolean | DEFAULT true | 必須フラグ |
| axis_focus | text[] | | この質問が主に判定する軸 (例: ["A_C", "M_R"]) |

### `choices` - 選択肢 マスタ

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | text | PK | 選択肢 ID (例: "q1_a") |
| question_id | int | FK questions.id | 親質問 |
| label | text | NOT NULL | 選択肢ラベル |
| example | text | | 具体例（初心者の理解を助ける） |
| weights | jsonb | NOT NULL | 軸スコア重み {"A_C": 3, "S_O": -1, ...} |
| sort_order | int | NOT NULL | 表示順 |

#### `choices.weights` JSONB 構造

4 軸それぞれの重み。**正の値は A/S/M/F 側**、**負の値は C/O/R/L 側**。

```json
{
  "A_C": 3,    // A 側に強く寄る
  "S_O": -2,   // O 側にやや寄る
  "M_R": 0,    // 中立
  "F_L": 1     // F 側に少し寄る
}
```

### `sessions` - 診断セッション

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK DEFAULT gen_random_uuid() | セッション ID |
| nickname | text | | ニックネーム（NULL 可） |
| fingerprint | text | | 重複抑制用（任意） |
| user_agent | text | | 簡易統計用 |
| started_at | timestamptz | DEFAULT now() | |
| completed_at | timestamptz | | 完了時刻 |

### `answers` - 各質問への回答

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | bigserial | PK | |
| session_id | uuid | FK sessions.id ON DELETE CASCADE | |
| question_id | int | FK questions.id | |
| choice_id | text | FK choices.id | 選択した選択肢 |
| free_text | text | | Q10 の自由記述 |
| answered_at | timestamptz | DEFAULT now() | |

UNIQUE(session_id, question_id)

### `results` - 診断結果

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK DEFAULT gen_random_uuid() | 結果 ID（URL に使う） |
| session_id | uuid | FK sessions.id UNIQUE | |
| type_id | text | FK types.id | 判定されたタイプ |
| nickname | text | | セッションから複製（集計用） |
| axis_scores | jsonb | NOT NULL | 4 軸合計 {"A_C": 5, "S_O": -3, ...} |
| score_vector | jsonb | NOT NULL | 全タグスコア（テーママッチング用） |
| created_at | timestamptz | DEFAULT now() | |

### `result_themes` - 結果に紐づく推奨テーマ

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | bigserial | PK | |
| result_id | uuid | FK results.id ON DELETE CASCADE | |
| theme_id | text | FK themes.id | |
| category | text | NOT NULL | 提示カテゴリ |
| rank | int | NOT NULL | カテゴリ内順位 |
| is_step1 | boolean | DEFAULT false | STEP 1 として強調するか |
| score | real | NOT NULL | マッチングスコア |

### `voices` - ひとこと投稿

| カラム | 型 | 制約 | 説明 |
|---|---|---|---|
| id | bigserial | PK | |
| result_id | uuid | FK results.id | 紐づく診断結果 |
| nickname | text | | |
| type_id | text | FK types.id | 集計用に複製 |
| text | text | NOT NULL CHECK (length(text) <= 140) | 投稿本文 |
| satisfaction | int | CHECK (satisfaction BETWEEN 1 AND 5) | 満足度 |
| is_hidden | boolean | DEFAULT false | モデレーション用 |
| created_at | timestamptz | DEFAULT now() | |

## RLS ポリシー方針

### マスタ系（types, themes, questions, choices）

```sql
-- 誰でも読める
CREATE POLICY "public read" ON types FOR SELECT USING (true);
-- 書き込みは service_role のみ（anon ポリシーを作らないことで実現）
```

### セッション・回答・結果系

```sql
-- 誰でも insert OK（匿名診断のため）
CREATE POLICY "public insert" ON sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "public read" ON sessions FOR SELECT USING (true);

-- 同様に answers, results, result_themes にもルール適用
-- 削除・更新は anon に許可しない
```

### voices

```sql
-- is_hidden = false のみ公開
CREATE POLICY "public read active" ON voices
  FOR SELECT USING (is_hidden = false);
CREATE POLICY "public insert" ON voices FOR INSERT WITH CHECK (true);
```

## インデックス

```sql
CREATE INDEX idx_results_type ON results(type_id);
CREATE INDEX idx_results_created ON results(created_at DESC);
CREATE INDEX idx_voices_created ON voices(created_at DESC);
CREATE INDEX idx_voices_type ON voices(type_id);
CREATE INDEX idx_result_themes_result ON result_themes(result_id);
CREATE INDEX idx_answers_session ON answers(session_id);
```

## View: 統計用

```sql
-- タイプ別分布
CREATE VIEW v_type_distribution AS
SELECT
  t.id, t.kanji, t.title,
  COUNT(r.id) AS count,
  ROUND(100.0 * COUNT(r.id) / NULLIF(SUM(COUNT(r.id)) OVER (), 0), 1) AS percentage
FROM types t
LEFT JOIN results r ON r.type_id = t.id
GROUP BY t.id, t.kanji, t.title;

-- 人気テーマランキング（全期間）
CREATE VIEW v_theme_rankings AS
SELECT
  th.id, th.title, th.category,
  COUNT(rt.id) AS recommended_count
FROM themes th
LEFT JOIN result_themes rt ON rt.theme_id = th.id
GROUP BY th.id, th.title, th.category
ORDER BY recommended_count DESC;
```

## データ保持ポリシー

- `answers`: 6 ヶ月経過で集計後、削除可（サイズ圧縮のため）
- `voices`: 永続保持（コンテンツ資産）
- `results`: 永続保持（統計の根幹）
- `sessions`: 未完了セッションは 30 日で削除

## 初期データ投入手順

1. `schema.sql` を Supabase SQL Editor で実行
2. `seed-data/questions.json` → questions + choices に分解して INSERT
3. `seed-data/types.json` → types に INSERT
4. `seed-data/themes.json` → themes に INSERT
5. View の作成は schema.sql 末尾で実施済み
