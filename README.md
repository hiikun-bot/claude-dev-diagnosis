# 初めの一歩！Claude Code 開発診断

Claude Code で「何を作ればいいかわからない」を解消する、16 タイプ診断型の開発テーマ提案 Web アプリ。

## プロジェクトの意図

Claude Code を触り始めた初心者の最大の壁は「**何を作ればいいか**」です。このアプリでは 10 問の質問に答えると、自分の「開発者タイプ」が 16 種類のいずれかに診断され、そのタイプに合わせた具体的な開発テーマと、**Claude Code に気軽に投げられるスタータープロンプト＋ワンポイントアドバイス**が提示されます。

重たい仕様書は敢えて出さず、「こんなの作ってみるのはどうですか？」と**軽く背中を押す**設計。気に入ったら、後で Claude Code に CLAUDE.md を作ってもらって本格化できる導線を用意しています。

## 3 つのコア価値

1. **16 タイプ診断で自分の "開発者キャラ" が分かる** - 漢字 1 文字＋肩書きフレーズで、シェアしたくなるキャラ立ち
2. **カテゴリ別に複数の推奨テーマが即座に出る** - 業務効率 / SNS 発信 / 学習生活 / チーム の 4 カテゴリ
3. **気軽に投げられるスタータープロンプトと 3 つのワンポイントアドバイスがついてくる** - 詳細な仕様書ではなく、軽い導入メッセージで最初のハードルを徹底的に下げる

## 主要機能

- **16 タイプ診断** - 4 軸 (A/C, S/O, M/R, F/L) の組み合わせで 16 分類
- **タイプ 3 層表示** - 漢字 1 文字 ＋ 肩書きフレーズ ＋ 強みの言語化
- **カテゴリ別テーマ提案** - 4 カテゴリから合計 10 件程度を提示
- **スタータープロンプト + ワンポイントアドバイス** - Claude Code に気軽に投げられる軽い初動メッセージと、3 つのコツ
- **シェア画像自動生成 (OG Image)** - ニックネーム＋タイプ名入りの画像を動的生成
- **統計ダッシュボード (全件リアルタイム)** - タイプ分布・人気テーマ・今週のトレンド
- **匿名ひとこと投稿** - 「今めんどくさいこと」を満足度付きで投稿、フィード公開
- **ランキング** - 人気テーマ・タイプ分布・今週の悩みを集計

## 技術スタック

| 層 | 採用技術 | 理由 |
|---|---|---|
| フロント | Next.js 14 (App Router) + TypeScript | SSR で OG 画像生成が容易、Vercel と相性◎ |
| スタイル | Tailwind CSS + shadcn/ui | 開発速度とデザイン統一 |
| DB | Supabase (PostgreSQL) | 無料枠 500MB、RLS で匿名書き込みを安全に |
| ホスティング | Vercel | 無料枠、自動デプロイ、OG 画像 API 対応 |
| 状態管理 | React Context + URL Query | サーバーレス前提でシンプルに |
| 型安全 | Zod + supabase-js の型生成 | API 境界で型を固める |

**想定月額コスト: 0 円**（月 1 万診断まで無料枠内）

## ディレクトリ構成

```
.
├── app/                       # Next.js App Router
│   ├── layout.tsx            # 共通レイアウト
│   ├── page.tsx              # トップ（統計ダッシュボード兼用）
│   ├── globals.css
│   ├── start/page.tsx        # ニックネーム入力（スタブ）
│   ├── quiz/page.tsx         # 診断フロー（スタブ）
│   ├── result/[id]/page.tsx  # 結果画面（スタブ）
│   ├── voices/page.tsx       # ひとこと投稿フィード（スタブ）
│   ├── rankings/page.tsx     # ランキング（スタブ）
│   └── api/og/route.tsx      # OG 画像生成 API
├── components/
│   ├── ui/                   # shadcn/ui（必要に応じて追加）
│   └── theme-card.tsx        # テーマカード実装サンプル
├── lib/
│   ├── supabase/
│   │   ├── client.ts         # ブラウザ用クライアント
│   │   ├── server.ts         # サーバー用クライアント
│   │   └── types.ts          # Database 型定義
│   ├── scoring/
│   │   ├── judge-type.ts     # 4 軸判定ロジック
│   │   └── match-themes.ts   # テーママッチング
│   ├── constants/
│   │   ├── types.ts          # 16 タイプの定数
│   │   └── categories.ts     # カテゴリ定数
│   └── utils.ts              # cn 関数など
├── scripts/
│   └── seed.ts               # seed データ投入スクリプト
├── supabase/
│   └── schema.sql            # DB スキーマ定義
├── seed-data/                # マスターデータ (Git 管理)
│   ├── types.json
│   ├── questions.json
│   └── themes.json
├── docs/                     # 設計ドキュメント
│   ├── 01_PRD.md
│   ├── 02_database-design.md
│   ├── 03_scoring-logic.md
│   └── 04_screen-design.md
├── CLAUDE.md                 # Claude Code 用の開発指針
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── .env.example
└── .gitignore
```

## セットアップ手順

### 前提条件

- Node.js 20 以上（公式サイトからインストール: https://nodejs.org）
- pnpm または npm（pnpm 推奨: `npm install -g pnpm`）
- Supabase アカウント（無料: https://supabase.com）

### 手順

1. **依存関係のインストール**
   ```bash
   pnpm install
   ```

2. **Supabase プロジェクトを作成**
   - https://supabase.com/dashboard で新規プロジェクト作成
   - プロジェクト設定 → API から以下を取得:
     - Project URL
     - `anon public` key
     - `service_role` key

3. **DB スキーマを構築**
   - Supabase ダッシュボード → SQL Editor を開く
   - `supabase/schema.sql` の中身を全文コピペして実行

4. **環境変数の設定**
   ```bash
   cp .env.example .env.local
   ```
   `.env.local` を開いて、取得した値を設定:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
   ```

5. **seed データを投入**
   ```bash
   pnpm seed
   ```
   16 タイプ・10 問・30 テーマが一気に登録されます。

6. **開発サーバーを起動**
   ```bash
   pnpm dev
   ```
   http://localhost:3000 で表示されます。

7. **Vercel にデプロイ**（任意）
   - GitHub にリポジトリを push
   - Vercel で「New Project」→ GitHub リポジトリを選択
   - 環境変数（`NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY`）を設定
   - Deploy ボタンを押すだけ

詳細は `docs/` 配下の各ドキュメントと `CLAUDE.md` を参照してください。

## 推奨される開発順序

Claude Code にはこの順で実装を依頼するとスムーズです：

1. **DB 構築** (schema.sql 実行、seed 投入)
2. **診断フロー** (質問画面・結果計算ロジック)
3. **結果画面** (タイプ表示・テーマ提示・引き継ぎ書の表示)
4. **ひとこと投稿** (結果画面からの導線)
5. **統計ダッシュボード・ランキング**
6. **OG 画像生成** (シェア機能)
7. **みんなの声フィード**

## 初心者フレンドリー 6 つの施策

このアプリ全体に織り込んでいる設計思想：

1. **専門用語に日常語の補足** - 「Node.js（JavaScript を動かすソフト）」など
2. **つまずきポイントを先回り** - ワンポイントアドバイスとして短く伝える
3. **「まず投げてみる」を最初の行動に** - 詳細仕様書を見せず、軽いプロンプトで対話を始める
4. **「本格化したくなったら」の導線** - CLAUDE.md 生成の提案で段階的に深められる設計
5. **「最初の 1 件」を明確にハイライト** - 迷いを徹底的に減らす
6. **超入門レベル 5 件を用意** - 前提知識ゼロでも始められるテーマ

## ドキュメント一覧

- `docs/01_PRD.md` - 要件定義書
- `docs/02_database-design.md` - テーブル設計・RLS 方針
- `docs/03_scoring-logic.md` - タイプ判定・テーママッチングロジック
- `docs/04_screen-design.md` - 画面遷移・ワイヤーフレーム
- `CLAUDE.md` - Claude Code 用の開発規約・指針
- `supabase/schema.sql` - DB 初期構築 SQL
- `seed-data/types.json` - 16 タイプ定義
- `seed-data/questions.json` - 診断質問 10 問
- `seed-data/themes.json` - 開発テーマ 30 件（全てスタータープロンプト＋ワンポイントアドバイス付き）

## ライセンス

このプロジェクトは MIT ライセンスの下で公開される想定です。
