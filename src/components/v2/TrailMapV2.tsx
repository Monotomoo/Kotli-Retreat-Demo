'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion, AnimatePresence, animate } from 'framer-motion';
import { ISTRIA_NORTH as BASE } from '@/lib/maps/istria';
import { PARENZANA } from '@/lib/maps/parenzana';
import type { TrailMap, View } from '@/lib/maps/types';
import { tNs } from '@/lib/packages';

// A package's active days on one map of inland Istria. Each day is a tab; picking it moves
// the "camera" (an animated viewBox) to that day's route and lights it up, with distance,
// climbing and a height profile. Geometry is real OpenStreetMap data (src/lib/maps).
const INK = '#0d120c';
const IVORY = '#f6f3ec';
const BRASS = '#b08d57';
const BRASS_LIGHT = '#d3b787';
const WATER = 'rgba(126,178,196,';
const EASE = [0.22, 1, 0.36, 1] as const;
/** label sizes are given in screen px for a map this wide; phones use a smaller design width so labels stay readable */
const DESIGN_PX = 700;
const DESIGN_PX_PHONE = 430;

interface StageText {
  badge: string;
  name: string;
  from: string;
  to: string;
  text: string;
}

const PROFILE_W = 520;
const PROFILE_H = 110;

function profilePaths(profile: [number, number][]) {
  const maxKm = profile[profile.length - 1][0] || 1;
  const ms = profile.map((p) => p[1]);
  const lo = Math.min(...ms), hi = Math.max(...ms);
  const x = (km: number) => (km / maxKm) * PROFILE_W;
  const y = (m: number) => PROFILE_H - 8 - ((m - lo) / Math.max(1, hi - lo)) * (PROFILE_H - 26);
  const line = 'M' + profile.map(([k, m]) => `${x(k).toFixed(1)} ${y(m).toFixed(1)}`).join('L');
  return { line, area: `${line}L${PROFILE_W} ${PROFILE_H}L0 ${PROFILE_H}Z`, lo, hi };
}

export default function TrailMapV2({ ns, map }: { ns: string; map: TrailMap }) {
  const t = useTranslations(tNs(ns, 'routeMap'));
  const locale = useLocale();
  const [stageKey, setStageKey] = useState(map.stages[0].key);
  const stage = map.stages.find((s) => s.key === stageKey)!;
  const text = t.raw(`stages.${stageKey}`) as StageText;
  const prof = profilePaths(stage.profile);

  // Camera: tween the viewBox between stage views.
  const [vb, setVb] = useState<View>(map.views[stageKey]);
  const vbRef = useRef<View>(vb);
  useEffect(() => {
    const from = vbRef.current;
    const to = map.views[stageKey];
    const controls = animate(0, 1, {
      duration: 1.3,
      ease: EASE,
      onUpdate: (p) => {
        const v = from.map((f, i) => f + (to[i] - f) * p) as View;
        vbRef.current = v;
        setVb(v);
      },
    });
    return () => controls.stop();
  }, [stageKey, map.views]);

  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const u = vb[2] / (phone ? DESIGN_PX_PHONE : DESIGN_PX); // map units per label px
  const zoomed = vb[2] < 300;
  const scaleKm = zoomed ? 1 : 5;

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
        {/* Header + day tabs */}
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
            {t('intro')}
          </p>
          <div className="grid grid-cols-2 gap-2 mt-8" role="tablist">
            {map.stages.map((s) => {
              const on = s.key === stageKey;
              const st = t.raw(`stages.${s.key}`) as StageText;
              return (
                <button
                  key={s.key}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setStageKey(s.key)}
                  className="text-left px-4 py-3.5 rounded-[4px] cursor-pointer transition-colors duration-300"
                  style={{
                    backgroundColor: on ? BRASS_LIGHT : 'rgba(246,243,236,0.04)',
                    border: `1px solid ${on ? BRASS_LIGHT : 'rgba(246,243,236,0.12)'}`,
                  }}
                >
                  <span className="block text-[9px] uppercase tracking-[2.5px] font-bold" style={{ color: on ? 'rgba(20,26,18,0.65)' : BRASS_LIGHT }}>
                    {st.badge}
                  </span>
                  <span className="block font-display text-[18px] md:text-[20px] leading-tight mt-1" style={{ color: on ? '#141a12' : IVORY }}>
                    {st.name}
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
            className="relative rounded-[8px] overflow-hidden"
            style={{ backgroundColor: '#101a1c', boxShadow: '0 40px 90px rgba(0,0,0,0.45)', border: '1px solid rgba(246,243,236,0.08)' }}
          >
            <svg viewBox={vb.join(' ')} className="block w-full h-auto" style={{ aspectRatio: '1.25' }} role="img" aria-label={t('mapAlt')}>
              <defs>
                <linearGradient id="tm-land" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1c231a" />
                  <stop offset="100%" stopColor="#151b13" />
                </linearGradient>
                <filter id="tm-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation={4 * u} result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect x="0" y="0" width={BASE.width} height={BASE.height} fill="#132529" />
              {BASE.land.map((d, i) => (
                <g key={i}>
                  <path d={d} fill="url(#tm-land)" />
                  <path d={d} fill="none" stroke="rgba(211,183,135,0.45)" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
                </g>
              ))}
              {BASE.borders.map((d, i) => (
                <path key={i} d={d} fill="none" stroke="rgba(246,243,236,0.25)" strokeWidth="1.2" strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />
              ))}
              <path d={map.streams} fill="none" stroke={`${WATER}${zoomed ? 0.45 : 0.18})`} strokeWidth="1" vectorEffect="non-scaling-stroke" />
              <path d={BASE.river} fill="none" stroke={`${WATER}0.6)`} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />

              {/* All of the Parenzana, faint, for context */}
              <path d={PARENZANA.route} fill="none" stroke="rgba(211,183,135,0.22)" strokeWidth="2" vectorEffect="non-scaling-stroke" />

              {/* The van's road from Kotli to the start of the ride: dark casing so it reads next to the river */}
              <motion.g initial={false} animate={{ opacity: stageKey === 'bike' ? 1 : 0 }} transition={{ duration: 0.5 }}>
                <path d={map.van.d} fill="none" stroke={INK} strokeWidth={6 * u} strokeLinejoin="round" opacity="0.85" />
                <motion.path
                  d={map.van.d}
                  fill="none"
                  stroke={IVORY}
                  strokeWidth={2.2 * u}
                  strokeLinejoin="round"
                  strokeDasharray={`${7 * u} ${5 * u}`}
                  animate={{ strokeDashoffset: [0, -24 * u] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                />
              </motion.g>

              {/* Stages: the inactive one stays visible but quiet */}
              {map.stages.map((s) =>
                s.key === stageKey ? null : (
                  <path key={s.key} d={s.d} fill="none" stroke="rgba(211,183,135,0.45)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                )
              )}
              <motion.path
                key={stageKey}
                d={stage.d}
                fill="none"
                stroke={BRASS_LIGHT}
                strokeWidth={4.5 * u}
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#tm-glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.8, delay: 0.5, ease: EASE }}
              />

              {/* Waterfalls */}
              {map.waterfalls.map((w, i) => (
                <g key={i} transform={`translate(${w.x} ${w.y})`}>
                  <circle r={(zoomed ? 5 : 2.5) * u} fill={`${WATER}0.95)`} stroke={INK} strokeWidth={1.5 * u} />
                  {zoomed && w.name && (
                    <text x={9 * u} y={4 * u} style={{ fontSize: 12.5 * u, fill: `${WATER}0.95)`, fontStyle: 'italic' }} className="font-serif">
                      {w.name}
                    </text>
                  )}
                </g>
              ))}

              {/* Places */}
              {map.places.map((p) => (
                <g key={p.name} transform={`translate(${p.x} ${p.y})`}>
                  <circle r={3.5 * u} fill="rgba(246,243,236,0.7)" stroke={INK} strokeWidth={1.5 * u} />
                  <text
                    x={(p.anchor === 'top' ? -16 : 8) * u}
                    y={(p.anchor === 'top' ? -11 : 4.5) * u}
                    style={{ fontSize: 14 * u, fill: 'rgba(246,243,236,0.75)' }}
                  >
                    {p.name}
                  </text>
                </g>
              ))}

              {/* Van label on the road */}
              <motion.g
                initial={false}
                animate={{ opacity: stageKey === 'bike' ? 1 : 0 }}
                transition={{ duration: 0.5 }}
              >
                <g transform={`translate(${map.van.label.x} ${map.van.label.y}) scale(${u})`}>
                  <line x1="0" y1="-3" x2="0" y2="-30" stroke={IVORY} strokeWidth="1.2" opacity="0.7" />
                  <rect x="-146" y="-60" width="160" height="30" rx="15" fill={IVORY} />
                  <g transform="translate(-134 -53)" fill={INK}>
                    <path d="M1 2h13l5 6v6H1z" />
                    <path d="M14.5 4v4h3.2z" fill={IVORY} />
                    <circle cx="5.5" cy="14" r="2.6" stroke={IVORY} />
                    <circle cx="14.5" cy="14" r="2.6" stroke={IVORY} />
                  </g>
                  <text x="-55" y="-40.5" textAnchor="middle" style={{ fontSize: 12.5, fill: INK, fontWeight: 600 }}>
                    {t('van', { km: map.van.km })}
                  </text>
                </g>
              </motion.g>

              {/* Kotli */}
              <g transform={`translate(${map.kotli.x} ${map.kotli.y})`}>
                <circle r={16 * u} fill="rgba(211,183,135,0.14)" />
                <rect x={-7 * u} y={-7 * u} width={14 * u} height={14 * u} transform="rotate(45)" fill={BRASS_LIGHT} stroke={INK} strokeWidth={2 * u} />
                <text x="0" y={-17 * u} textAnchor="middle" className="font-display" style={{ fontSize: 24 * u, fill: IVORY }}>
                  Kotli
                </text>
                <text x="0" y={30 * u} textAnchor="middle" className="uppercase" style={{ fontSize: 10 * u, letterSpacing: 3 * u, fill: BRASS_LIGHT, fontWeight: 600 }}>
                  {t('legend.base')}
                </text>
              </g>

              {/* Scale + north, pinned to the current view */}
              <g transform={`translate(${vb[0] + 22 * u} ${vb[1] + vb[3] - 24 * u})`}>
                <line x1="0" y1="0" x2={BASE.pxPerKm * scaleKm} y2="0" stroke="rgba(246,243,236,0.55)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                <text x={(BASE.pxPerKm * scaleKm) / 2} y={-8 * u} textAnchor="middle" style={{ fontSize: 11 * u, fill: 'rgba(246,243,236,0.6)', letterSpacing: 2 * u }}>
                  {scaleKm} KM
                </text>
              </g>
              <g transform={`translate(${vb[0] + vb[2] - 30 * u} ${vb[1] + 40 * u})`}>
                <path d={`M0 ${-20 * u} L${7 * u} ${5 * u} L0 0 L${-7 * u} ${5 * u} Z`} fill={BRASS_LIGHT} />
                <text x="0" y={22 * u} textAnchor="middle" style={{ fontSize: 12 * u, fill: 'rgba(246,243,236,0.6)', fontWeight: 600 }}>
                  N
                </text>
              </g>
            </svg>
            <span className="absolute bottom-2 right-3 text-[9px]" style={{ color: 'rgba(246,243,236,0.35)' }}>
              {t('credit')}
            </span>
          </div>
        </motion.div>

        {/* Stage details */}
        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:self-start">
          <AnimatePresence mode="wait">
            <motion.div
              key={stageKey}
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
                  { k: t('stats.distance'), v: stage.km.toLocaleString(locale), unit: 'km' },
                  { k: t('stats.climb'), v: `≈ ${stage.climb}`, unit: 'm' },
                  { k: t('stats.highest'), v: `≈ ${stage.highest}`, unit: 'm' },
                ].map((s) => (
                  <div key={s.k}>
                    <div className="font-display text-[30px] md:text-[34px] leading-none" style={{ color: BRASS_LIGHT }}>
                      {s.v}
                      <span className="text-[15px] ml-1" style={{ color: 'rgba(246,243,236,0.5)' }}>
                        {s.unit}
                      </span>
                    </div>
                    <div className="text-[9.5px] uppercase tracking-[2px] mt-2" style={{ color: 'rgba(246,243,236,0.45)' }}>
                      {s.k}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <div className="flex justify-between text-[9.5px] uppercase tracking-[2px] mb-2" style={{ color: 'rgba(246,243,236,0.45)' }}>
                  <span>{t('profile')}</span>
                  <span>
                    {prof.lo}–{prof.hi} m
                  </span>
                </div>
                <svg viewBox={`0 0 ${PROFILE_W} ${PROFILE_H}`} className="block w-full h-auto" aria-hidden>
                  <defs>
                    <linearGradient id="tm-prof" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={BRASS_LIGHT} stopOpacity="0.5" />
                      <stop offset="100%" stopColor={BRASS_LIGHT} stopOpacity="0.04" />
                    </linearGradient>
                  </defs>
                  <path d={prof.area} fill="url(#tm-prof)" />
                  <path d={prof.line} fill="none" stroke={BRASS_LIGHT} strokeWidth="2" />
                  <line x1="0" y1={PROFILE_H - 0.5} x2={PROFILE_W} y2={PROFILE_H - 0.5} stroke="rgba(246,243,236,0.15)" />
                </svg>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-6 text-[11px]" style={{ color: 'rgba(246,243,236,0.6)' }}>
            <span className="flex items-center gap-2">
              <span className="w-6 h-[3px] rounded-full" style={{ backgroundColor: BRASS_LIGHT }} />
              {t('legend.route')}
            </span>
            {stageKey === 'bike' && (
              <span className="flex items-center gap-2">
                <span className="w-6 border-t-2 border-dashed" style={{ borderColor: IVORY }} />
                {t('legend.transfer')}
              </span>
            )}
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: `${WATER}0.95)` }} />
              {t('legend.waterfall')}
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
            {t('cta')} →
          </button>
          <p className="text-[11px] leading-relaxed mt-4 max-w-[480px]" style={{ color: 'rgba(246,243,236,0.4)' }}>
            {t('note')}
          </p>
        </div>
      </div>
    </section>
  );
}
