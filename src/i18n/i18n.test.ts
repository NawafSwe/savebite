import { describe, expect, it } from 'vitest';
import { en } from './en';
import { ar } from './ar';

const params = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('i18n', () => {
  it('Arabic has exactly the English keys', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });
  it('every translation keeps the same {params}', () => {
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(params(ar[k]), k).toBe(params(en[k]));
    }
  });
  it('no empty strings', () => {
    for (const [k, v] of Object.entries(ar)) expect(v.trim(), k).not.toBe('');
  });
});
