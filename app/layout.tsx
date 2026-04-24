import type { Metadata } from 'next';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: '初めの一歩！Claude Code 開発診断',
    template: '%s | 初めの一歩！Claude Code 開発診断',
  },
  description:
    'Claude Code で何を作ればいいか、10問の質問で見つけよう。あなたに合った開発テーマと、そのまま投げられるスタータープロンプトを提案します。',
  openGraph: {
    title: '初めの一歩！Claude Code 開発診断',
    description: 'Claude Code で何を作ればいいか、10問の質問で見つけよう。',
    type: 'website',
    locale: 'ja_JP',
    siteName: '初めの一歩！Claude Code 開発診断',
  },
  twitter: {
    card: 'summary_large_image',
    title: '初めの一歩！Claude Code 開発診断',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="min-h-screen font-sans">
        {children}
      </body>
    </html>
  );
}
