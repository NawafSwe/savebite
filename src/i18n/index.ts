import { en, type TKey } from './en';
import { ar } from './ar';
import type { Lang } from '../domain/types';
import { useApp } from '../store/store';
import { formatSAR } from '../domain/pricing';

export const DICTS = { en, ar };
export type { TKey };

export function translate(lang: Lang, key: TKey, params?: Record<string, string | number>): string {
  let s: string = DICTS[lang][key] ?? en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function fmtTime(d: Date | string, lang: Lang): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return x.toLocaleTimeString(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function fmtDate(d: Date | string, lang: Lang): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return x.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', { day: 'numeric', month: 'short' });
}

export function fmtDuration(msLeft: number, lang: Lang): string {
  const mins = Math.max(1, Math.round(msLeft / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return translate(lang, 'time.hm', { h, m });
  if (h) return translate(lang, 'time.h', { h });
  return translate(lang, 'time.m', { m });
}

export function useT() {
  const lang = useApp((s) => s.lang);
  return {
    lang,
    t: (key: TKey, params?: Record<string, string | number>) => translate(lang, key, params),
    sar: (n: number) => formatSAR(n, lang),
    time: (d: Date | string) => fmtTime(d, lang),
    date: (d: Date | string) => fmtDate(d, lang),
    dur: (ms: number) => fmtDuration(ms, lang),
    /** Pick the localised field: pick(listing, 'title') -> titleAr in Arabic when present. */
    loc: <T extends object>(obj: T, field: string): string => {
      const o = obj as Record<string, unknown>;
      const v = lang === 'ar' ? (o[`${field}Ar`] as string) || (o[field] as string) : (o[field] as string);
      return v ?? '';
    },
  };
}
