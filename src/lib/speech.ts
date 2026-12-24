import type { Lang } from './format';
const code = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN' };
/** Reads text aloud with the phone's own voice. Returns false if there is no voice for the language. */
export function speak(text: string, lang: Lang, onEnd?: () => void): boolean {
  if (!('speechSynthesis' in window)) { onEnd?.(); return false; }
  speechSynthesis.cancel();
  const vs = speechSynthesis.getVoices(), v = vs.find(v => v.lang.replace('_', '-') === code[lang]) ?? vs.find(v => v.lang.startsWith(lang));
  if (vs.length && !v && lang !== 'en') { onEnd?.(); return false; }
  const u = new SpeechSynthesisUtterance(text.replace(/₹/g, lang === 'hi' ? 'रुपये ' : lang === 'kn' ? 'ರೂಪಾಯಿ ' : 'rupees ')); u.lang = code[lang]; if (v) u.voice = v; u.rate = .92; u.onend = u.onerror = () => onEnd?.();
  speechSynthesis.speak(u); return true;
}
export const hush = () => window.speechSynthesis?.cancel();
if ('speechSynthesis' in window) speechSynthesis.getVoices();
