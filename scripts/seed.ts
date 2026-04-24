/**
 * Supabase に seed データを投入するスクリプト
 *
 * 実行:
 *   pnpm seed
 *   (内部的に npx tsx scripts/seed.ts が走ります)
 *
 * 事前準備:
 * 1. Supabase プロジェクトを作成
 * 2. supabase/schema.sql を SQL Editor で実行
 * 3. .env.local に NEXT_PUBLIC_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を設定
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';

// .env.local を読み込む
config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    '❌ 環境変数が不足しています。.env.local に以下を設定してください:'
  );
  console.error('   NEXT_PUBLIC_SUPABASE_URL');
  console.error('   SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

function loadJson<T>(filename: string): T {
  const file = path.join(process.cwd(), 'seed-data', filename);
  return JSON.parse(fs.readFileSync(file, 'utf-8')) as T;
}

async function seed() {
  console.log('📦 seed データを投入しています...');
  console.log('');

  try {
    // 1. types
    console.log('▶ types を投入中...');
    const types = loadJson<Array<Record<string, unknown>>>('types.json');
    const { error: typesError } = await supabase
      .from('types')
      .upsert(types, { onConflict: 'id' });
    if (typesError) throw typesError;
    console.log(`  ✅ ${types.length} 件の types を投入しました`);

    // 2. questions & choices
    console.log('▶ questions & choices を投入中...');
    const questionsData = loadJson<{
      questions: Array<Record<string, unknown>>;
      choices: Array<Record<string, unknown>>;
    }>('questions.json');

    const { error: qError } = await supabase
      .from('questions')
      .upsert(questionsData.questions, { onConflict: 'id' });
    if (qError) throw qError;
    console.log(`  ✅ ${questionsData.questions.length} 件の questions を投入しました`);

    const { error: cError } = await supabase
      .from('choices')
      .upsert(questionsData.choices, { onConflict: 'id' });
    if (cError) throw cError;
    console.log(`  ✅ ${questionsData.choices.length} 件の choices を投入しました`);

    // 3. themes
    console.log('▶ themes を投入中...');
    const themes = loadJson<Array<Record<string, unknown>>>('themes.json');
    const { error: themesError } = await supabase
      .from('themes')
      .upsert(themes, { onConflict: 'id' });
    if (themesError) throw themesError;
    console.log(`  ✅ ${themes.length} 件の themes を投入しました`);

    console.log('');
    console.log('🎉 seed データの投入が完了しました！');
    console.log('');
    console.log('次のステップ: pnpm dev で開発サーバーを起動してください');
  } catch (err) {
    console.error('');
    console.error('❌ seed 失敗:', err);
    process.exit(1);
  }
}

seed();
