'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { ISTRIA_NORTH as BASE } from '@/lib/maps/istria';
import { PARENZANA as P, type ParenzanaLevel } from '@/lib/maps/parenzana';
import { tNs } from '@/lib/packages';

// The Parenzana on a hand-drawn-style map of northern Istria: real geometry from
// OpenStreetMap (coast, borders, the Mirna, the old railway), no map tiles, no
// library. Pick a level and its stretch of the line lights up, with distance,
// climbing and a height profile measured on the route.
const INK = '#0d120c';
const IVORY = '#f6f3ec';
const BRASS = '#b08d57';
const BRASS_LIGHT = '#d3b787';
const EASE = [0.22, 1, 0.36, 1] as const;

interface LevelText {
  badge: string;
  name: string;
  from: string;
  to: string;
  text: string;
}

const PROFILE_W = 520;
const PROFILE_H = 120;

function profilePath(fromKm: number, toKm: number, maxM: number, close: boolean) {
  const n = P.profile.length - 1;
  const x = (km: number) => (km / n) * PROFILE_W;
  const y = (m: number) => PROFILE_H - 8 - (m / maxM) * (PROFILE_H - 22);
  const pts: string[] = [];
  for (let km = Math.max(0, Math.floor(fromKm)); km <= Math.min(n, Math.ceil(toKm)); km++) {
    pts.push(`${x(km).toFixed(1)} ${y(P.profile[km]).toFixed(1)}`);
  }
  const d = 'M' + pts.join('L');
  return close ? `${d}L${x(Math.min(n, Math.ceil(toKm))).toFixed(1)} ${PROFILE_H}L${x(Math.max(0, Math.floor(fromKm))).toFixed(1)} ${PROFILE_H}Z` : d;
}

export default function RouteMapV2({ ns }: { ns: string }) {
  const t = useTranslations(tNs(ns, 'routeMap'));
  const [level, setLevel] = useState<ParenzanaLevel>('relaxed');
  const lv = P.levels.find((l) => l.key === level)!;
  const text = t.raw(`levels.${level}`) as LevelText;
  const maxM = Math.max(...P.profile);
  const highest = useMemo(() => {
    const slice = P.profile.slice(lv.fromKm, lv.toKm + 1);
    return Math.round(Math.max(...slice) / 10) * 10;
  }, [lv]);
  const inLevel = (km: number) => km >= lv.fromKm - 0.5 && km <= lv.toKm + 0.5;
  const ends = P.towns.filter((tw) => tw.km === lv.fromKm || tw.km === lv.toKm);
  // first and last point of the highlighted stretch (it can start where there is no town, e.g. the border)
  const tips = useMemo(() => {
    const pts = lv.d.match(/-?[\d.]+ -?[\d.]+/g) ?? [];
    return [pts[0], pts[pts.length - 1]].filter(Boolean).map((p) => p!.split(' ').map(Number));
  }, [lv]);
  const scaleKm = 10;

  const choose = () => {
    window.dispatchEvent(new CustomEvent('kotli:choose-package', { detail: t('packageName') }));
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="route" className="relative overflow-hidden scroll-mt-16" style={{ backgroundColor: INK }}>
      <div
        className="absolute -left-40 top-0 w-[70vw] h-[70vh] pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at top left, rgba(176,141,87,0.12), transparent 60%)' }}
      />
      <div className="relative px-5 md:px-[6vw] pt-16 md:pt-24 pb-16 md:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-x-14 gap-y-8 lg:gap-y-0">
        {/* Header + level tabs (first on mobile, above the map) */}
        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:self-end">
          <div className="flex items-center gap-4 mb-5">
            <span className="w-10 h-px" style={{ backgroundColor: BRASS }} />
            <span className="text-[10px] uppercase tracking-[4px] font-semibold" style={{ color: BRASS_LIGHT }}>
              {t('label')}
            </span>
          </div>
          <h2 className="font-display font-light text-[clamp(30px,3.6vw,50px)] leading-[1.04]" style={{ color: IVORY }}>
            {t('title')}
          </h2>
          <p className="font-serif italic text-[16px] md:text-[17px] leading-relaxed mt-4 max-w-[520px]" style={{ color: 'rgba(246,243,236,0.62)' }}>
            {t('intro', { km: P.totalKm })}
          </p>

          {/* Level tabs */}
          <div className="grid grid-cols-3 gap-2 mt-8" role="tablist">
            {P.levels.map((l) => {
              const on = l.key === level;
              const lt = t.raw(`levels.${l.key}`) as LevelText;
              return (
                <button
                  key={l.key}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setLevel(l.key)}
                  className="text-left px-3.5 py-3 rounded-[4px] cursor-pointer transition-colors duration-300"
                  style={{
                    backgroundColor: on ? BRASS_LIGHT : 'rgba(246,243,236,0.04)',
                    border: `1px solid ${on ? BRASS_LIGHT : 'rgba(246,243,236,0.12)'}`,
                  }}
                >
                  <span className="block text-[9px] uppercase tracking-[2.5px] font-bold" style={{ color: on ? 'rgba(20,26,18,0.65)' : BRASS_LIGHT }}>
                    {lt.badge}
                  </span>
                  <span className="block font-display text-[17px] md:text-[19px] leading-tight mt-1" style={{ color: on ? '#141a12' : IVORY }}>
                    {lt.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Map */}
        <motion.div
          className="lg:col-span-7 lg:row-span-2 lg:row-start-1 lg:col-start-1 lg:self-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <div
            // Capped by the viewport height so the whole line, Trieste to Poreč, is visible at once.
            className="relative rounded-[8px] overflow-hidden mx-auto w-full max-w-[calc(84vh*0.84)]"
            style={{ backgroundColor: '#101a1c', boxShadow: '0 40px 90px rgba(0,0,0,0.45)', border: '1px solid rgba(246,243,236,0.08)' }}
          >
            <svg
              viewBox={`110 40 ${BASE.width - 130} ${BASE.height - 60}`}
              className="block w-full h-auto"
              role="img"
              aria-label={t('mapAlt')}
            >
              <defs>
                <radialGradient id="pz-sea" cx="20%" cy="45%" r="80%">
                  <stop offset="0%" stopColor="#173036" />
                  <stop offset="100%" stopColor="#0d1a1d" />
                </radialGradient>
                <linearGradient id="pz-land" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1c231a" />
                  <stop offset="100%" stopColor="#151b13" />
                </linearGradient>
                <pattern id="pz-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                  <line x1="0" y1="0" x2="0" y2="9" stroke="rgba(246,243,236,0.035)" strokeWidth="1" />
                </pattern>
                <filter id="pz-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="5" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect x="0" y="0" width={BASE.width} height={BASE.height} fill="url(#pz-sea)" />
              {/* Sea contour lines: the coast repeated, fading out */}
              {[14, 30, 50].map((w, i) => (
                <g key={w} opacity={0.09 - i * 0.025}>
                  {BASE.land.map((d, j) => (
                    <path key={j} d={d} fill="none" stroke={BRASS_LIGHT} strokeWidth={w} strokeLinejoin="round" />
                  ))}
                </g>
              ))}
              {BASE.land.map((d, i) => (
                <g key={i}>
                  <path d={d} fill="url(#pz-land)" />
                  <path d={d} fill="url(#pz-hatch)" />
                  <path d={d} fill="none" stroke="rgba(211,183,135,0.45)" strokeWidth="1.3" strokeLinejoin="round" />
                </g>
              ))}
              {BASE.borders.map((d, i) => (
                <path key={i} d={d} fill="none" stroke="rgba(246,243,236,0.28)" strokeWidth="1.2" strokeDasharray="5 6" />
              ))}
              <path d={BASE.river} fill="none" stroke="rgba(126,178,196,0.55)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

              {BASE.labels.map((l) => (
                <text
                  key={l.text}
                  x={l.x}
                  y={l.y}
                  textAnchor="middle"
                  className={l.kind === 'country' ? 'uppercase' : 'font-serif italic'}
                  style={{
                    fontSize: l.kind === 'country' ? 15 : l.kind === 'river' ? 15 : 19,
                    letterSpacing: l.kind === 'country' ? 7 : 1,
                    fill: l.kind === 'river' ? 'rgba(126,178,196,0.75)' : 'rgba(246,243,236,0.26)',
                    fontWeight: l.kind === 'country' ? 600 : 400,
                  }}
                >
                  {t.has(`labels.${l.text}`) ? t(`labels.${l.text}`) : l.text}
                </text>
              ))}

              {/* The whole line, then the chosen level on top */}
              <path d={P.route} fill="none" stroke="rgba(211,183,135,0.3)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <AnimatePresence mode="wait">
                <motion.path
                  key={level}
                  d={lv.d}
                  fill="none"
                  stroke={BRASS_LIGHT}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#pz-glow)"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  transition={{ pathLength: { duration: 1.6, ease: EASE }, opacity: { duration: 0.3 } }}
                />
              </AnimatePresence>

              {tips.map(([x, y], i) => (
                <motion.circle
                  key={`${level}-${i}`}
                  cx={x}
                  cy={y}
                  r="7"
                  fill={BRASS_LIGHT}
                  stroke={INK}
                  strokeWidth="2.5"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i ? 1.4 : 0.1, duration: 0.35 }}
                />
              ))}

              {/* Kotli and the transfer to the trail */}
              <motion.path
                d={P.transfer}
                fill="none"
                stroke={BRASS}
                strokeWidth="1.8"
                strokeDasharray="3 7"
                strokeLinecap="round"
                animate={{ strokeDashoffset: [0, -20] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              />
              <g transform={`translate(${P.kotli.x} ${P.kotli.y})`}>
                <circle r="20" fill="rgba(211,183,135,0.12)">
                  <animate attributeName="r" values="12;24;12" dur="3s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.9;0.2;0.9" dur="3s" repeatCount="indefinite" />
                </circle>
                <rect x="-8" y="-8" width="16" height="16" transform="rotate(45)" fill={BRASS_LIGHT} stroke={INK} strokeWidth="2" />
                <text x="0" y="-22" textAnchor="middle" className="font-display" style={{ fontSize: 26, fill: IVORY }}>
                  Kotli
                </text>
                <text x="0" y="34" textAnchor="middle" className="uppercase" style={{ fontSize: 11, letterSpacing: 3, fill: BRASS_LIGHT, fontWeight: 600 }}>
                  {t('legend.base')}
                </text>
              </g>

              {/* Towns */}
              {P.towns.map((tw) => {
                const on = inLevel(tw.km);
                const isEnd = ends.includes(tw);
                return (
                  <g key={tw.name} transform={`translate(${tw.x} ${tw.y})`}>
                    <motion.circle
                      animate={{ r: isEnd ? 8 : on ? 5.5 : 4 }}
                      transition={{ duration: 0.4 }}
                      fill={isEnd ? BRASS_LIGHT : on ? IVORY : 'rgba(246,243,236,0.45)'}
                      stroke={INK}
                      strokeWidth="2"
                    />
                    <text
                      x={tw.anchor === 'end' ? -14 : 14}
                      y="5"
                      textAnchor={tw.anchor}
                      style={{
                        fontSize: isEnd ? 19 : 16,
                        fill: isEnd ? BRASS_LIGHT : IVORY,
                        fontWeight: isEnd ? 600 : 400,
                        opacity: on ? 1 : 0.42,
                        transition: 'opacity 0.4s, fill 0.4s',
                      }}
                    >
                      {tw.name}
                    </text>
                  </g>
                );
              })}

              {/* Scale + north */}
              <g transform={`translate(150 ${BASE.height - 60})`}>
                <line x1="0" y1="0" x2={BASE.pxPerKm * scaleKm} y2="0" stroke="rgba(246,243,236,0.5)" strokeWidth="2" />
                <line x1="0" y1="-6" x2="0" y2="6" stroke="rgba(246,243,236,0.5)" strokeWidth="2" />
                <line x1={BASE.pxPerKm * scaleKm} y1="-6" x2={BASE.pxPerKm * scaleKm} y2="6" stroke="rgba(246,243,236,0.5)" strokeWidth="2" />
                <text x={(BASE.pxPerKm * scaleKm) / 2} y="-12" textAnchor="middle" style={{ fontSize: 13, fill: 'rgba(246,243,236,0.55)', letterSpacing: 2 }}>
                  {scaleKm} KM
                </text>
              </g>
              <g transform={`translate(${BASE.width - 70} 100)`}>
                <path d="M0 -26 L9 6 L0 0 L-9 6 Z" fill={BRASS_LIGHT} />
                <text x="0" y="28" textAnchor="middle" style={{ fontSize: 14, fill: 'rgba(246,243,236,0.6)', fontWeight: 600 }}>
                  N
                </text>
              </g>
            </svg>
            <span
              className="absolute bottom-2 right-3 text-[9px] tracking-[0.5px]"
              style={{ color: 'rgba(246,243,236,0.35)' }}
            >
              {t('credit')}
            </span>
          </div>
        </motion.div>


        {/* Level details (below the map on mobile) */}
        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:self-start">
          <AnimatePresence mode="wait">
            <motion.div
              key={level}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <div className="flex items-baseline gap-3 mt-7 font-display text-[22px]" style={{ color: IVORY }}>
                {text.from}
                <span style={{ color: BRASS_LIGHT }}>→</span>
                {text.to}
              </div>
              <p className="text-[14.5px] leading-relaxed mt-2" style={{ color: 'rgba(246,243,236,0.7)' }}>
                {text.text}
              </p>

              <div className="grid grid-cols-3 gap-4 mt-6 pt-6" style={{ borderTop: '1px solid rgba(246,243,236,0.1)' }}>
                {[
                  { k: t('stats.distance'), v: `${lv.km}`, u: 'km' },
                  { k: t('stats.climb'), v: `≈ ${lv.climb}`, u: 'm' },
                  { k: t('stats.highest'), v: `≈ ${highest}`, u: 'm' },
                ].map((s) => (
                  <div key={s.k}>
                    <div className="font-display text-[30px] md:text-[34px] leading-none" style={{ color: BRASS_LIGHT }}>
                      {s.v}
                      <span className="text-[15px] ml-1" style={{ color: 'rgba(246,243,236,0.5)' }}>
                        {s.u}
                      </span>
                    </div>
                    <div className="text-[9.5px] uppercase tracking-[2px] mt-2" style={{ color: 'rgba(246,243,236,0.45)' }}>
                      {s.k}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Height profile */}
          <div className="mt-7">
            <div className="flex justify-between text-[9.5px] uppercase tracking-[2px] mb-2" style={{ color: 'rgba(246,243,236,0.45)' }}>
              <span>{t('profile')}</span>
              <span>Trieste → Poreč</span>
            </div>
            <svg viewBox={`0 0 ${PROFILE_W} ${PROFILE_H}`} className="block w-full h-auto" aria-hidden>
              <defs>
                <linearGradient id="pz-prof" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BRASS_LIGHT} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={BRASS_LIGHT} stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <path d={profilePath(0, P.profile.length - 1, maxM, true)} fill="rgba(246,243,236,0.06)" />
              <path d={profilePath(0, P.profile.length - 1, maxM, false)} fill="none" stroke="rgba(246,243,236,0.25)" strokeWidth="1.2" />
              <AnimatePresence mode="wait">
                <motion.g key={level} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                  <path d={profilePath(lv.fromKm, lv.toKm, maxM, true)} fill="url(#pz-prof)" />
                  <path d={profilePath(lv.fromKm, lv.toKm, maxM, false)} fill="none" stroke={BRASS_LIGHT} strokeWidth="2" />
                </motion.g>
              </AnimatePresence>
              <line x1="0" y1={PROFILE_H - 0.5} x2={PROFILE_W} y2={PROFILE_H - 0.5} stroke="rgba(246,243,236,0.15)" />
            </svg>
          </div>

          {/* Legend + CTA */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-6 text-[11px]" style={{ color: 'rgba(246,243,236,0.6)' }}>
            <span className="flex items-center gap-2">
              <span className="w-6 h-[3px] rounded-full" style={{ backgroundColor: BRASS_LIGHT }} />
              {t('legend.trail')}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-6 border-t-2 border-dashed" style={{ borderColor: BRASS }} />
              {t('legend.transfer')}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rotate-45" style={{ backgroundColor: BRASS_LIGHT }} />
              {t('legend.base')}
            </span>
          </div>

          <button
            onClick={choose}
            className="mt-8 px-7 py-4 text-[11px] font-semibold uppercase tracking-[2.5px] cursor-pointer border-none rounded-[3px] transition-colors duration-300"
            style={{ backgroundColor: BRASS_LIGHT, color: '#141a12' }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = IVORY)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = BRASS_LIGHT)}
          >
            {t('cta', { level: text.name })} →
          </button>
          <p className="text-[11px] leading-relaxed mt-4 max-w-[480px]" style={{ color: 'rgba(246,243,236,0.4)' }}>
            {t('note')}
          </p>
        </div>
      </div>
    </section>
  );
}
