import type { SupportedLocale } from '@/constants/i18n';

const trToEn: Record<string, string> = {
  'Macera': 'Adventure',
  'Aile': 'Family',
  'Diğer': 'Other',
  'Gizem': 'Mystery',
  'Korku': 'Horror',
  'Romantik': 'Romance',
  'Doğa': 'Nature',
};

const enToTr: Record<string, string> = Object.entries(trToEn).reduce((acc, [tr, en]) => {
  acc[en] = tr;
  return acc;
}, {} as Record<string, string>);

export function localizeCategory(name: string, locale: SupportedLocale): string {
  if (!name) return '';
  if (locale === 'en') return trToEn[name] ?? name;
  return enToTr[name] ?? name;
}
