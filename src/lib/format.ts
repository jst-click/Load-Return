export const rs = (paise: number) => {
  const neg = paise < 0, a = Math.abs(paise), r = Math.floor(a / 100), p = a % 100;
  return `${neg ? '-' : ''}₹${r.toLocaleString('en-IN')}${p ? '.' + String(p).padStart(2, '0') : ''}`;
};
const loc = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN' } as const;
export type Lang = keyof typeof loc;
const TZ = 'Asia/Kolkata';
export const time = (t: number, l: Lang = 'en') => new Date(t).toLocaleTimeString(loc[l], { hour: 'numeric', minute: '2-digit', timeZone: TZ, numberingSystem: 'latn' } as any);
export const day = (t: number, l: Lang = 'en') => new Date(t).toLocaleDateString(loc[l], { day: 'numeric', month: 'short', timeZone: TZ, numberingSystem: 'latn' } as any);
export const dateFull = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ });
const dayNo = (t: number) => Math.floor((t + 19800000) / 86400000);
export const relDay = (t: number, tr: (s: string) => string, l: Lang) => {
  const d = dayNo(t) - dayNo(Date.now());
  return d === 0 ? tr('Today') : d === 1 ? tr('Tomorrow') : d === -1 ? tr('Yesterday') : day(t, l);
};
export const dur = (min: number, tr: (s: string) => string) => {
  const m = Math.max(1, Math.round(min)), h = Math.floor(m / 60);
  return h ? `${h} ${tr('hr')}${m % 60 ? ` ${m % 60} ${tr('min')}` : ''}` : `${m} ${tr('min')}`;
};
export const tons = (t: number) => (t % 1 ? t.toFixed(t * 10 % 1 ? 2 : 1) : String(t));
export const phoneFmt = (p: string) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
/** Hides phone numbers and links typed in chat before a deal is confirmed. */
export const mask = (s: string) => s
  .replace(/(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|in|net|org|me|co)\b\S*/gi, '•••••')
  .replace(/(?:\+?\d[\s.\-_]*){8,}/g, '•••••••••• ');
