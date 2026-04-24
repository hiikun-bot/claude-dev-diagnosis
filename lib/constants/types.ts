/**
 * 16 タイプの内部コード定義（UI には基本的に漢字のみを表示する）
 * 詳細情報は Supabase の types テーブルから取得するのが基本。
 * ここでは code との対応表と、タイプ ID の型定義のみ持つ。
 */

export const TYPE_CODES = [
  'ASMF',
  'ASML',
  'ASRF',
  'ASRL',
  'AOMF',
  'AOML',
  'AORF',
  'AORL',
  'CSMF',
  'CSML',
  'CSRF',
  'CSRL',
  'COMF',
  'COML',
  'CORF',
  'CORL',
] as const;

export type TypeCode = (typeof TYPE_CODES)[number];

export const TYPE_CODE_TO_ID: Record<TypeCode, string> = {
  ASMF: 'takumi',
  ASML: 'ken',
  ASRF: 'shitsu',
  ASRL: 'shi_try',
  AOMF: 'ka',
  AOML: 'shi_master',
  AORF: 'kyu',
  AORL: 'dou',
  CSMF: 'sou',
  CSML: 'zen',
  CSRF: 'sen',
  CSRL: 'yuu',
  COMF: 'tou',
  COML: 'kan',
  CORF: 'honoo',
  CORL: 'kyou',
};

export const TYPE_IDS = Object.values(TYPE_CODE_TO_ID);

export type TypeId = string;

/**
 * 4 軸のラベル（UI 表示用、内部コードは大文字のアルファベット）
 */
export const AXIS_LABELS = {
  A_C: { positive: 'Automator / 自動化', negative: 'Creator / 創造' },
  S_O: { positive: 'Self / 自分', negative: 'Others / 他者' },
  M_R: { positive: 'Methodical / 計画', negative: 'Rapid / 即興' },
  F_L: { positive: 'Finisher / 完成', negative: 'Learner / 学び' },
} as const;
