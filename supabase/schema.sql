-- ============================================================
-- 初めの一歩！Claude Code 開発診断 - Supabase Schema
-- ============================================================
-- このファイルを Supabase SQL Editor に貼り付けて実行してください。
-- 実行順: テーブル作成 → RLS 有効化 → ポリシー作成 → インデックス → View
-- ============================================================

-- ============================================================
-- 1. マスターテーブル
-- ============================================================

-- 16 タイプ定義マスタ
CREATE TABLE types (
  id           text PRIMARY KEY,
  code         text NOT NULL UNIQUE,
  kanji        text NOT NULL,
  title        text NOT NULL,
  description  text NOT NULL,
  axis_ac      int  NOT NULL,
  axis_so      int  NOT NULL,
  axis_mr      int  NOT NULL,
  axis_fl      int  NOT NULL,
  color_hex    text NOT NULL,
  sort_order   int  NOT NULL
);

-- 開発テーマ マスタ
CREATE TABLE themes (
  id                  text PRIMARY KEY,
  title               text NOT NULL,
  category            text NOT NULL CHECK (category IN ('efficiency','sns','learning','team')),
  description         text NOT NULL,
  tags                text[] NOT NULL,
  difficulty          int  NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  difficulty_label    text NOT NULL,
  estimated_hours     int  NOT NULL,
  tech_stack_summary  text NOT NULL,
  best_for_types      text[] NOT NULL,
  match_reason        jsonb NOT NULL,
  initial_prompt      jsonb NOT NULL,
  is_active           boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- 診断質問 マスタ
CREATE TABLE questions (
  id             int PRIMARY KEY,
  text           text NOT NULL,
  hint           text,
  question_type  text NOT NULL DEFAULT 'single_choice' CHECK (question_type IN ('single_choice','free_text')),
  is_required    boolean NOT NULL DEFAULT true,
  axis_focus     text[]
);

-- 選択肢 マスタ
CREATE TABLE choices (
  id           text PRIMARY KEY,
  question_id  int  NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  label        text NOT NULL,
  example      text,
  weights      jsonb NOT NULL,
  sort_order   int  NOT NULL
);

-- ============================================================
-- 2. セッション・回答・結果テーブル
-- ============================================================

-- 診断セッション
CREATE TABLE sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname      text,
  fingerprint   text,
  user_agent    text,
  started_at    timestamptz NOT NULL DEFAULT now(),
  completed_at  timestamptz
);

-- 各質問への回答
CREATE TABLE answers (
  id           bigserial PRIMARY KEY,
  session_id   uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  question_id  int  NOT NULL REFERENCES questions(id),
  choice_id    text REFERENCES choices(id),
  free_text    text,
  answered_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, question_id)
);

-- 診断結果
CREATE TABLE results (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    uuid NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
  type_id       text NOT NULL REFERENCES types(id),
  nickname      text,
  axis_scores   jsonb NOT NULL,
  score_vector  jsonb NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- 結果に紐づく推奨テーマ
CREATE TABLE result_themes (
  id          bigserial PRIMARY KEY,
  result_id   uuid NOT NULL REFERENCES results(id) ON DELETE CASCADE,
  theme_id    text NOT NULL REFERENCES themes(id),
  category    text NOT NULL,
  rank        int  NOT NULL,
  is_step1    boolean NOT NULL DEFAULT false,
  score       real NOT NULL
);

-- ひとこと投稿
CREATE TABLE voices (
  id            bigserial PRIMARY KEY,
  result_id     uuid REFERENCES results(id),
  nickname      text,
  type_id       text REFERENCES types(id),
  text          text NOT NULL CHECK (length(text) <= 140),
  satisfaction  int  CHECK (satisfaction BETWEEN 1 AND 5),
  is_hidden     boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. RLS 有効化
-- ============================================================

ALTER TABLE types          ENABLE ROW LEVEL SECURITY;
ALTER TABLE themes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE choices        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE answers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE results        ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_themes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE voices         ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 4. RLS ポリシー
-- ============================================================

-- マスタ系: 全員が読み取り可、書き込みは service_role のみ
CREATE POLICY "public read types"     ON types     FOR SELECT USING (true);
CREATE POLICY "public read themes"    ON themes    FOR SELECT USING (is_active = true);
CREATE POLICY "public read questions" ON questions FOR SELECT USING (true);
CREATE POLICY "public read choices"   ON choices   FOR SELECT USING (true);

-- セッション: 誰でも作成・読み取り可（匿名診断のため）
CREATE POLICY "public insert sessions" ON sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "public read sessions"   ON sessions FOR SELECT USING (true);
CREATE POLICY "public update sessions" ON sessions FOR UPDATE USING (true) WITH CHECK (true);

-- 回答: 誰でも作成可
CREATE POLICY "public insert answers" ON answers FOR INSERT WITH CHECK (true);
CREATE POLICY "public read answers"   ON answers FOR SELECT USING (true);

-- 結果: 誰でも作成・読み取り可
CREATE POLICY "public insert results" ON results FOR INSERT WITH CHECK (true);
CREATE POLICY "public read results"   ON results FOR SELECT USING (true);

-- 結果テーマ: 誰でも作成・読み取り可
CREATE POLICY "public insert result_themes" ON result_themes FOR INSERT WITH CHECK (true);
CREATE POLICY "public read result_themes"   ON result_themes FOR SELECT USING (true);

-- 投稿: 誰でも作成可、読み取りは is_hidden = false のみ
CREATE POLICY "public insert voices"     ON voices FOR INSERT WITH CHECK (true);
CREATE POLICY "public read active voices" ON voices FOR SELECT USING (is_hidden = false);

-- ============================================================
-- 5. インデックス
-- ============================================================

CREATE INDEX idx_results_type         ON results(type_id);
CREATE INDEX idx_results_created      ON results(created_at DESC);
CREATE INDEX idx_voices_created       ON voices(created_at DESC) WHERE is_hidden = false;
CREATE INDEX idx_voices_type          ON voices(type_id) WHERE is_hidden = false;
CREATE INDEX idx_result_themes_result ON result_themes(result_id);
CREATE INDEX idx_answers_session      ON answers(session_id);
CREATE INDEX idx_choices_question     ON choices(question_id);
CREATE INDEX idx_themes_category      ON themes(category) WHERE is_active = true;
CREATE INDEX idx_themes_difficulty    ON themes(difficulty) WHERE is_active = true;

-- ============================================================
-- 6. View: 統計用
-- ============================================================

-- タイプ別分布
CREATE OR REPLACE VIEW v_type_distribution AS
SELECT
  t.id,
  t.kanji,
  t.title,
  t.sort_order,
  COUNT(r.id) AS count,
  ROUND(100.0 * COUNT(r.id) / NULLIF(SUM(COUNT(r.id)) OVER (), 0), 1) AS percentage
FROM types t
LEFT JOIN results r ON r.type_id = t.id
GROUP BY t.id, t.kanji, t.title, t.sort_order
ORDER BY t.sort_order;

-- 人気テーマランキング（全期間）
CREATE OR REPLACE VIEW v_theme_rankings AS
SELECT
  th.id,
  th.title,
  th.category,
  th.difficulty_label,
  COUNT(rt.id) AS recommended_count,
  COUNT(DISTINCT rt.result_id) AS unique_users
FROM themes th
LEFT JOIN result_themes rt ON rt.theme_id = th.id
WHERE th.is_active = true
GROUP BY th.id, th.title, th.category, th.difficulty_label
ORDER BY recommended_count DESC;

-- 今週のひとこと投稿
CREATE OR REPLACE VIEW v_weekly_voices AS
SELECT
  v.id,
  v.nickname,
  v.text,
  v.satisfaction,
  v.created_at,
  t.kanji,
  t.title AS type_title
FROM voices v
LEFT JOIN types t ON v.type_id = t.id
WHERE v.is_hidden = false
  AND v.created_at > NOW() - INTERVAL '7 days'
ORDER BY v.created_at DESC;

-- 累計診断数カウンター
CREATE OR REPLACE VIEW v_total_count AS
SELECT COUNT(*) AS total FROM results;

-- ============================================================
-- 7. 関数: タイプコードからタイプIDへの変換（参考用）
-- ============================================================

-- タイプコード (ASMF 等) から type_id を取得するヘルパー関数
CREATE OR REPLACE FUNCTION get_type_id_by_code(type_code text)
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT id FROM types WHERE code = type_code LIMIT 1;
$$;

-- ============================================================
-- スキーマ作成完了
-- ============================================================
-- 次のステップ:
-- 1. seed-data/questions.json から questions, choices を INSERT
-- 2. seed-data/types.json から types を INSERT
-- 3. seed-data/themes.json から themes を INSERT
-- ============================================================
