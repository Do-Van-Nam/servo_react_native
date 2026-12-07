import type { Language, LocalizedName } from '../types/language';

/** "Nguyễn Thị Linh" → "TL" (last two words, like the design). */
export const initials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();

export const localizedName = (entity: LocalizedName, lang: Language): string =>
  lang === 'en' && entity.nameEn ? entity.nameEn : entity.nameVi;

/** The name in the *other* language, shown as a subtitle on dish cards. */
export const secondaryName = (entity: LocalizedName, lang: Language): string =>
  lang === 'en' ? entity.nameVi : entity.nameEn;
