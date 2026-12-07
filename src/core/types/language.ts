export const LANGUAGES = ['vi', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'vi';

export const isLanguage = (v: unknown): v is Language =>
  typeof v === 'string' && (LANGUAGES as readonly string[]).includes(v);

/** Entity name carried in both languages by the backend (dish, category…). */
export interface LocalizedName {
  readonly nameVi: string;
  readonly nameEn: string;
}
