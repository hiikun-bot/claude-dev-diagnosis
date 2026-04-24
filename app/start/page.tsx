'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

const NICKNAME_STORAGE_KEY = 'quiz_nickname';
const NICKNAME_MAX_LENGTH = 20;

export default function StartPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState('');
  const [navigating, setNavigating] = useState(false);

  const goToQuiz = (storedNickname: string | null) => {
    if (typeof window !== 'undefined') {
      if (storedNickname) {
        window.sessionStorage.setItem(NICKNAME_STORAGE_KEY, storedNickname);
      } else {
        window.sessionStorage.removeItem(NICKNAME_STORAGE_KEY);
      }
    }
    setNavigating(true);
    router.push('/quiz');
  };

  const handleStart = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = nickname.trim().slice(0, NICKNAME_MAX_LENGTH);
    goToQuiz(trimmed || null);
  };

  const handleSkip = () => {
    goToQuiz(null);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <form
        onSubmit={handleStart}
        className="max-w-md w-full space-y-6"
      >
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">最後にひとつだけ。</h2>
          <p className="text-sm text-muted-foreground">
            ニックネームを教えてください
            <br />
            <span className="text-xs">（任意・空欄のままでも OK）</span>
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="nickname" className="sr-only">
            ニックネーム
          </label>
          <input
            id="nickname"
            type="text"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={NICKNAME_MAX_LENGTH}
            placeholder="例: ひーくん"
            autoComplete="off"
            disabled={navigating}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-primary-600"
          />
          <p className="text-xs text-muted-foreground text-center">
            結果画像に入れると、シェアしたときに目立ちます♪
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <button
            type="submit"
            disabled={navigating}
            className="w-full px-6 py-3 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700 transition-colors disabled:opacity-60"
          >
            診断スタート
          </button>
          <button
            type="button"
            onClick={handleSkip}
            disabled={navigating}
            className="w-full px-6 py-3 rounded-xl text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-60"
          >
            ニックネームなしで進む
          </button>
        </div>
      </form>
    </main>
  );
}
