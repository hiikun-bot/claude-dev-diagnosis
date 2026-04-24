import { formatRelativeJa } from '@/lib/utils';

export type VoiceCardData = {
  id: number;
  nickname: string | null;
  text: string;
  satisfaction: number | null;
  created_at: string;
  type: { kanji: string; title: string; color_hex: string } | null;
};

type VoiceCardProps = {
  voice: VoiceCardData;
};

export function VoiceCard({ voice }: VoiceCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 bg-white dark:bg-slate-900">
      <header className="flex items-center gap-2 text-xs text-muted-foreground">
        {voice.type && (
          <span
            className="font-bold text-foreground px-2 py-0.5 rounded-full text-xs"
            style={{
              color: voice.type.color_hex,
              backgroundColor: `${voice.type.color_hex}1A`,
            }}
            title={voice.type.title}
          >
            {voice.type.kanji}
          </span>
        )}
        <span>{voice.nickname ?? '匿名'}</span>
        <span aria-hidden>·</span>
        <time dateTime={voice.created_at}>
          {formatRelativeJa(voice.created_at)}
        </time>
      </header>

      <p className="text-sm leading-relaxed whitespace-pre-wrap">{voice.text}</p>

      {voice.satisfaction !== null && (
        <p className="text-xs">
          <span className="text-yellow-500">{'★'.repeat(voice.satisfaction)}</span>
          <span className="text-slate-300 dark:text-slate-700">
            {'★'.repeat(5 - voice.satisfaction)}
          </span>
        </p>
      )}
    </article>
  );
}
