export const CATEGORIES = {
  efficiency: {
    id: 'efficiency',
    label: '業務効率化',
    emoji: '⚡',
    description: '毎日の繰り返し作業を自動化',
  },
  sns: {
    id: 'sns',
    label: 'SNS 発信',
    emoji: '✨',
    description: 'コンテンツ作成・発信を楽に',
  },
  learning: {
    id: 'learning',
    label: '学習・生活',
    emoji: '📚',
    description: '自分の学びや生活を支えるツール',
  },
  team: {
    id: 'team',
    label: 'チーム・コラボ',
    emoji: '🤝',
    description: 'チームの働き方を変える仕組み',
  },
} as const;

export type CategoryId = keyof typeof CATEGORIES;

export const CATEGORY_ORDER: CategoryId[] = [
  'efficiency',
  'sns',
  'learning',
  'team',
];
