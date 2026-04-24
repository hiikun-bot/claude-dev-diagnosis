'use client';

import { useState } from 'react';

type ShareButtonsProps = {
  kanji: string;
  title: string;
  nickname: string | null;
  /** OG 画像エンドポイントへの相対パス（例: /api/og?...） */
  ogImagePath: string;
};

export function ShareButtons({
  kanji,
  title,
  nickname,
  ogImagePath,
}: ShareButtonsProps) {
  const [urlCopied, setUrlCopied] = useState(false);

  const buildShareText = () => {
    const subject = nickname ? `${nickname} さん` : '私';
    return `${subject}は「${kanji} ${title}」タイプでした！\n初めの一歩！Claude Code 開発診断で、自分にぴったりの開発テーマを見つけよう👇`;
  };

  const handleX = () => {
    if (typeof window === 'undefined') return;
    const text = buildShareText();
    const url = window.location.href;
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(intent, '_blank', 'noopener,noreferrer');
  };

  const handleCopyUrl = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setUrlCopied(true);
      setTimeout(() => setUrlCopied(false), 2000);
    } catch {
      // クリップボード利用不可の環境（古いブラウザ・iframe 等）はそのまま
    }
  };

  const handleOpenImage = () => {
    if (typeof window === 'undefined') return;
    window.open(ogImagePath, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex flex-wrap justify-center gap-3">
      <button
        type="button"
        onClick={handleX}
        className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity"
      >
        𝕏 でシェア
      </button>
      <button
        type="button"
        onClick={handleCopyUrl}
        className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium hover:border-primary-500 transition-colors"
      >
        {urlCopied ? '✓ URL をコピーしました' : '🔗 URL をコピー'}
      </button>
      <button
        type="button"
        onClick={handleOpenImage}
        className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium hover:border-primary-500 transition-colors"
        title="長押し / 右クリックで画像を保存できます"
      >
        🖼 結果の画像を表示
      </button>
    </div>
  );
}
