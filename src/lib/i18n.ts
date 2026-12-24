import { DICT } from './dict';
import type { Lang } from './format';
/** English text is the key. A new language only needs a new column in dict.ts. */
export function tr(lang: Lang, s: string, vars?: Record<string, string | number>) {
  let o = lang === 'en' ? s : (DICT[s]?.[lang === 'kn' ? 0 : 1] || s);
  if (vars) for (const k in vars) o = o.replaceAll(`{${k}}`, String(vars[k]));
  return o;
}
