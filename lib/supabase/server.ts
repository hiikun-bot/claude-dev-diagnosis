import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './types';

/**
 * Server Component / Route Handler 用の Supabase クライアント
 *
 * 使用例:
 *   import { createClient } from '@/lib/supabase/server';
 *   const supabase = createClient();
 *   const { data } = await supabase.from('types').select('*');
 */
export function createClient() {
  const cookieStore = cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component からの呼び出しでは set できない
            // middleware でリフレッシュする前提で握りつぶす
          }
        },
      },
    }
  );
}
