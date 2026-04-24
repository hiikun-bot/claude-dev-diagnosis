import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './types';

/**
 * ブラウザサイド用の Supabase クライアント
 *
 * 使用例:
 *   import { createClient } from '@/lib/supabase/client';
 *   const supabase = createClient();
 *   const { data } = await supabase.from('types').select('*');
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
