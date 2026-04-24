import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';

export const runtime = 'edge';

const SIZE = { width: 1200, height: 630 } as const;
const FALLBACK_COLOR = '#2563eb';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const clamp = (input: string | null, max: number, fallback: string) => {
  if (!input) return fallback;
  const s = input.replace(/\s+/g, ' ').trim();
  if (!s) return fallback;
  return s.length > max ? s.slice(0, max) : s;
};

/**
 * Google Fonts から Noto Sans JP の TTF を取得する。
 * モバイル UA を装うことで TTF (woff2 ではない) が返るので、Satori で読める。
 * 文字数を絞ることでサイズも軽くなる。
 */
async function loadJpFont(text: string, weight: 700): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await fetch(cssUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36',
      },
    }).then((r) => r.text());

    const fontUrl = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"]?(?:opentype|truetype)['"]?\)/)?.[1];
    if (!fontUrl) return null;

    const buffer = await fetch(fontUrl).then((r) => r.arrayBuffer());
    return buffer;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const kanji = clamp(searchParams.get('kanji'), 4, '匠');
  const title = clamp(searchParams.get('title'), 30, '時短を設計する人');
  const nickname = clamp(searchParams.get('nickname'), 20, '');

  const colorParam = searchParams.get('color');
  const color = colorParam && HEX_COLOR_RE.test(colorParam) ? colorParam : FALLBACK_COLOR;

  // フォント読み込みは漢字 + 肩書き + ニックネーム + 固定文字を含めて 1 回で
  const allText = `${kanji}${title}${nickname}初めの一歩！Claude Code 開発診断さんの結果`;

  const jpBold = await loadJpFont(allText, 700);

  const fonts = jpBold
    ? [
        {
          name: 'Noto Sans JP',
          data: jpBold,
          style: 'normal' as const,
          weight: 700 as const,
        },
      ]
    : undefined;

  const fontFamily = jpBold ? 'Noto Sans JP, system-ui, sans-serif' : 'system-ui, sans-serif';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          fontFamily,
          position: 'relative',
        }}
      >
        {/* 上部のアクセントバー（タイプカラー） */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 14,
            backgroundColor: color,
          }}
        />

        {/* サイト名 */}
        <div
          style={{
            position: 'absolute',
            top: 50,
            left: 64,
            right: 64,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 24,
            color: '#64748b',
          }}
        >
          <span style={{ display: 'flex' }}>初めの一歩！Claude Code 開発診断</span>
          <span style={{ display: 'flex', color }}>16 タイプ診断</span>
        </div>

        {/* 漢字バッジ */}
        <div
          style={{
            width: 320,
            height: 320,
            borderRadius: 32,
            backgroundColor: `${color}1A`,
            border: `8px solid ${color}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontSize: 220,
              fontWeight: 700,
              color,
              lineHeight: 1,
              display: 'flex',
            }}
          >
            {kanji}
          </span>
        </div>

        {/* 肩書き */}
        <div
          style={{
            marginTop: 36,
            fontSize: 56,
            fontWeight: 700,
            color: '#0f172a',
            display: 'flex',
          }}
        >
          {title}
        </div>

        {/* ニックネーム */}
        {nickname && (
          <div
            style={{
              marginTop: 16,
              fontSize: 28,
              color: '#64748b',
              display: 'flex',
            }}
          >
            診断結果: {nickname} さん
          </div>
        )}
      </div>
    ),
    {
      ...SIZE,
      fonts,
      headers: {
        // Vercel CDN で 1 時間キャッシュ
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    },
  );
}
