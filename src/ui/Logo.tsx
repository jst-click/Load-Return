import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import P from '../data/logo.json';
/* Shapes follow the client's logo artwork (2400 x 1222). */
const ARROW = 'M1060 136 1206 63V110H1637A306 306 0 0 1 1637 722L519 713 1637 670.500A254 254 0 0 0 1637 162H1206V210Z';
const LINES = 'M543 330H896L889 356H536ZM465 416H810L803 442H458ZM573 502H646L638 528H565Z';
const LAMP = 'M1602 505H1626V527H1602Q1587 527 1587 516T1602 505Z';
const PLATE = 'M1393 771H2310Q2336 771 2332 797L2288 1025Q2282 1051 2256 1051H1340Q1316 1051 1319 1027L1363 797Q1369 771 1393 771Z';
const RULES = 'M72 1127H674L666 1135H64ZM1742 1127H2337L2329 1135H1734Z';
const Grad = ({ id }: { id: string }) => <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFC820" /><stop offset="1" stopColor="#FF9F0A" /></linearGradient>;

export function Logo({ dark, className, mark }: { dark?: boolean; className?: string; mark?: boolean }) {
  const g = useId(), c = dark ? '#fff' : '#0A1F48';
  return (
    <svg viewBox={mark ? '440 50 1520 690' : '50 50 2300 1125'} className={className} role="img" aria-label="Return Load, No Empty Returns">
      <defs><Grad id={g} /></defs>
      <path d={ARROW} fill={`url(#${g})`} /><path d={LINES} fill="#FFBE1C" /><path d={P.truck} fill={c} fillRule="evenodd" /><path d={LAMP} fill="#FF9F0A" />
      {!mark && <><path d={PLATE} fill={`url(#${g})`} /><path d={P.ret} fill={c} fillRule="evenodd" /><path d={P.load} fill="#0A1F48" fillRule="evenodd" /><path d={P.tag} fill={c} fillRule="evenodd" /><path d={RULES} fill="#FFB31A" /></>}
    </svg>);
}
/** Wide wordmark for small headers. */
export function Wordmark({ dark, onAmber, className }: { dark?: boolean; onAmber?: boolean; className?: string }) {
  const g = useId();
  return <svg viewBox="50 760 2300 300" className={className} role="img" aria-label="Return Load"><defs><Grad id={g} /></defs><path d={PLATE} fill={onAmber ? '#0A1F48' : `url(#${g})`} /><path d={P.ret} fill={dark ? '#fff' : '#0A1F48'} fillRule="evenodd" /><path d={P.load} fill={onAmber ? '#FFC21D' : '#0A1F48'} fillRule="evenodd" /></svg>;
}
/** Splash: truck drives in, the return arrow sweeps around it, then the name lands. */
export function SplashLogo({ className }: { className?: string }) {
  const still = useReducedMotion(), d = (n: number) => (still ? 0 : n);
  return (
    <svg viewBox="50 50 2300 1125" className={className} role="img" aria-label="Return Load, No Empty Returns">
      <defs><Grad id="sg" />
        <mask id="sweep" maskUnits="userSpaceOnUse" x="0" y="0" width="2400" height="1222"><motion.path d="M500 712 1637 696A280 280 0 0 0 1637 136H1040" fill="none" stroke="#fff" strokeWidth="170" initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ delay: d(.75), duration: d(.95), ease: [.6, 0, .2, 1] }} /></mask></defs>
      <g mask="url(#sweep)"><path d={ARROW} fill="url(#sg)" /></g>
      <motion.g initial={{ x: still ? 0 : -1700 }} animate={{ x: 0 }} transition={{ duration: d(.95), ease: [.16, 1, .3, 1] }}><path d={P.truck} fill="#fff" fillRule="evenodd" /><path d={LAMP} fill="#FF9F0A" /></motion.g>
      <motion.path d={LINES} fill="#FFBE1C" initial={{ opacity: 0, x: 220 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: d(.7), duration: d(.4) }} />
      <motion.path d={P.ret} fill="#fff" fillRule="evenodd" initial={{ opacity: 0, x: -140 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: d(1.35), duration: d(.4), ease: 'easeOut' }} />
      <motion.g initial={{ opacity: 0, x: 200 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: d(1.5), duration: d(.4), ease: 'easeOut' }}><path d={PLATE} fill="url(#sg)" /><path d={P.load} fill="#0A1F48" fillRule="evenodd" /></motion.g>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d(1.85), duration: d(.4) }}><path d={P.tag} fill="#fff" fillRule="evenodd" /><path d={RULES} fill="#FFB31A" /></motion.g>
    </svg>);
}
