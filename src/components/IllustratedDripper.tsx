import React, { useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrewMethod, StepType } from '../types';
import { useLanguage } from '../utils/i18n';
import { EASE_OUT_EXPO } from '../utils/motion';

interface IllustratedDripperProps {
  method: BrewMethod;
  stepType: StepType;
  pourStyle?: string;
  isRunning: boolean;
  isPouring: boolean;
  isWaiting: boolean;
  /** 0..1 fill ratio of the glass server */
  fillProgress: number;
}

type PourPattern = 'spiral' | 'center' | 'wave' | 'rest';

function inferPourPattern(stepType: StepType, pourStyle = '', isPouring: boolean): PourPattern {
  if (!isPouring || stepType === 'drawdown' || stepType === 'rest') return 'rest';
  const text = pourStyle.toLowerCase();
  if (text.includes('中心') || text.includes('center') || text.includes('pulse')) return 'center';
  if (text.includes('波') || text.includes('wave') || text.includes('攪') || text.includes('stir')) return 'wave';
  return 'spiral';
}

export const IllustratedDripper: React.FC<IllustratedDripperProps> = ({
  method,
  stepType,
  pourStyle,
  isRunning,
  isPouring,
  isWaiting,
  fillProgress,
}) => {
  const { language } = useLanguage();
  const uid = useId().replace(/:/g, '');
  const clampedFill = Math.max(0.06, Math.min(1, fillProgress));
  const pattern = inferPourPattern(stepType, pourStyle, isPouring);

  const liquidHeight = Math.round(clampedFill * 36);
  const liquidY = 130 - liquidHeight;

  const isBloom = stepType === 'bloom' && isRunning;
  const activePour = isRunning && isPouring;
  const activeDrip = isRunning && (isPouring || isWaiting);

  const patternLabel =
    pattern === 'spiral'
      ? language === 'zh' ? '同心圓繞圈' : 'Concentric Spiral'
      : pattern === 'center'
      ? language === 'zh' ? '中心定點注水' : 'Center Pulse'
      : pattern === 'wave'
      ? language === 'zh' ? '輕柔波浪注水' : 'Gentle Wave'
      : language === 'zh' ? '靜置滴濾' : 'Steady Drawdown';

  const phaseBadge = !isRunning
    ? language === 'zh' ? '已暫停' : 'PAUSED'
    : isBloom
    ? language === 'zh' ? '悶蒸排氣' : 'BLOOMING'
    : activePour
    ? language === 'zh' ? '注水萃取' : 'POURING'
    : isWaiting
    ? language === 'zh' ? '均勻滴濾' : 'DRAWDOWN'
    : language === 'zh' ? '階段完成' : 'COMPLETE';

  const liquidGradId = `coffeeLiquidGrad-${uid}`;
  const waterGradId = `waterStreamGrad-${uid}`;
  const glassSheenId = `glassSheen-${uid}`;
  const slurryGradId = `slurryGrad-${uid}`;
  const serverClipId = `serverClip-${uid}`;
  const glowFilterId = `amberGlow-${uid}`;

  return (
    <div className="bezel-card">
      <div className="px-3.5 py-3 flex items-center gap-3.5 relative overflow-hidden">
        {/* Ambient phase-reactive glow */}
        <motion.div
          animate={{
            opacity: !isRunning ? 0.14 : activePour ? 0.34 : 0.2,
            scale: activePour ? [1, 1.06, 1] : 1,
          }}
          transition={{ duration: 3, repeat: activePour ? Infinity : 0, ease: 'easeInOut' }}
          className={`absolute -inset-6 blur-2xl pointer-events-none transition-colors duration-700 ${
            !isRunning
              ? 'bg-amber-400/20'
              : isPouring
              ? 'bg-amber-500/35'
              : isWaiting
              ? 'bg-sky-400/25'
              : 'bg-emerald-400/25'
          }`}
        />

        {/* Left: Cutaway Pour-Over Vessel Illustration */}
        <div className="relative z-10 w-[104px] h-[118px] shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 120 142" className="w-full h-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id={liquidGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e5a14d" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#9a4412" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#3c1504" stopOpacity="0.98" />
              </linearGradient>
              <linearGradient id={waterGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.98" />
                <stop offset="60%" stopColor="#fbbf24" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.65" />
              </linearGradient>
              <linearGradient id={glassSheenId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff8eb" stopOpacity="0.16" />
                <stop offset="40%" stopColor="#fff8eb" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#fff8eb" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id={slurryGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c3d1e" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#3d1a0a" stopOpacity="0.95" />
              </linearGradient>
              <filter id={glowFilterId} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="1.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <clipPath id={serverClipId}>
                {method === 'Chemex' ? (
                  <path d="M 46,74 L 74,74 L 92,126 C 93,130 89,132 85,132 L 35,132 C 31,132 27,130 28,126 Z" />
                ) : (
                  <path d="M 38,84 L 82,84 L 90,124 C 91,129 87,132 82,132 L 38,132 C 33,132 29,129 30,124 Z" />
                )}
              </clipPath>
            </defs>

            {/* Subtle rising steam wisps */}
            {isRunning && (
              <g className="opacity-60">
                <path
                  d="M 46,30 Q 42,20 47,11"
                  fill="none"
                  stroke="#f5e6d3"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  className="animate-steam-rise"
                />
                <path
                  d="M 60,25 Q 64,16 59,7"
                  fill="none"
                  stroke="#fde68a"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  className="animate-steam-rise-delayed"
                />
                <path
                  d="M 74,30 Q 78,21 73,12"
                  fill="none"
                  stroke="#f5e6d3"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  className="animate-steam-rise"
                />
              </g>
            )}

            {/* Gooseneck kettle spout + live water stream when pouring */}
            <AnimatePresence>
              {activePour && (
                <motion.g
                  initial={{ opacity: 0, x: 8, y: -4 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, x: 6, y: -4 }}
                  transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                >
                  <g className="animate-kettle-tilt">
                    <path
                      d="M 110,7 C 96,7 88,16 75,18 L 63,19"
                      fill="none"
                      stroke="#e7e0d6"
                      strokeWidth="3.4"
                      strokeLinecap="round"
                      opacity="0.8"
                    />
                    <path
                      d="M 110,6 C 96,6 88,15 75,17 L 64,18"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="0.9"
                      strokeLinecap="round"
                      opacity="0.35"
                    />
                  </g>
                  {/* Continuous core stream */}
                  <path
                    d="M 61,20 Q 59,36 60,52"
                    fill="none"
                    stroke="url(#${waterGradId})"
                    style={{ stroke: `url(#${waterGradId})` }}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                  {/* Animated flowing water pulses */}
                  <path
                    d="M 61,20 Q 59,36 60,52"
                    fill="none"
                    stroke="#fef3c7"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeDasharray="4 4"
                    filter={`url(#${glowFilterId})`}
                    className="animate-pour-stream"
                  />
                  {/* Splash ripple on coffee bed */}
                  <ellipse
                    cx="60"
                    cy="51"
                    rx="7"
                    ry="1.8"
                    fill="none"
                    stroke="#fde68a"
                    strokeWidth="1"
                    opacity="0.65"
                    className="animate-bloom-bubble"
                  />
                </motion.g>
              )}
            </AnimatePresence>

            {/* Dripper Silhouette by Method */}
            {method === 'Chemex' ? (
              <g>
                <path
                  d="M 30,32 L 90,32 L 68,72 L 52,72 Z"
                  fill={`url(#${glassSheenId})`}
                  stroke="rgba(244,239,230,0.48)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <rect x="49" y="68" width="22" height="10" rx="2.5" fill="#7c3a16" stroke="#d99b52" strokeWidth="1" />
                <circle cx="60" cy="73" r="1.6" fill="#fef3c7" />
              </g>
            ) : method === 'AeroPress' ? (
              <g>
                <rect
                  x="42"
                  y="26"
                  width="36"
                  height="48"
                  rx="3.5"
                  fill={`url(#${glassSheenId})`}
                  stroke="rgba(244,239,230,0.48)"
                  strokeWidth="1.6"
                />
                <line x1="46" y1="36" x2="50" y2="36" stroke="rgba(244,239,230,0.28)" strokeWidth="1" />
                <line x1="46" y1="44" x2="50" y2="44" stroke="rgba(244,239,230,0.28)" strokeWidth="1" />
                <line x1="46" y1="52" x2="50" y2="52" stroke="rgba(244,239,230,0.28)" strokeWidth="1" />
                <line x1="36" y1="74" x2="84" y2="74" stroke="#d99b52" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            ) : method === 'Kalita Wave' ? (
              <g>
                <path
                  d="M 34,36 L 86,36 L 76,72 L 44,72 Z"
                  fill={`url(#${glassSheenId})`}
                  stroke="rgba(244,239,230,0.48)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M 42,36 L 48,70 M 54,36 L 56,70 M 66,36 L 64,70 M 78,36 L 72,70" stroke="rgba(255,248,235,0.14)" strokeWidth="1" />
                <line x1="38" y1="74" x2="82" y2="74" stroke="rgba(244,239,230,0.4)" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                {/* V60 / Origami / Custom conical dripper */}
                <path
                  d="M 28,34 L 92,34 L 68,74 L 52,74 Z"
                  fill={`url(#${glassSheenId})`}
                  stroke="rgba(244,239,230,0.5)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Spiral rib lines */}
                <path d="M 41,37 Q 49,52 55,69" fill="none" stroke="rgba(217,155,82,0.34)" strokeWidth="1.1" />
                <path d="M 60,37 Q 62,53 60,70" fill="none" stroke="rgba(217,155,82,0.34)" strokeWidth="1.1" />
                <path d="M 79,37 Q 71,52 65,69" fill="none" stroke="rgba(217,155,82,0.34)" strokeWidth="1.1" />
                <line x1="36" y1="76" x2="84" y2="76" stroke="rgba(244,239,230,0.4)" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            )}

            {/* Coffee grounds slurry inside dripper (swells subtly during bloom) */}
            <motion.path
              animate={{
                d:
                  method === 'Kalita Wave' || method === 'AeroPress'
                    ? isBloom
                      ? 'M 43,53 Q 60,46 77,53 L 74,70 L 46,70 Z'
                      : 'M 43,54 Q 60,50 77,54 L 74,70 L 46,70 Z'
                    : isBloom
                    ? 'M 40,51 Q 60,43 80,51 L 66,72 L 54,72 Z'
                    : 'M 41,52 Q 60,48 79,52 L 66,72 L 54,72 Z',
              }}
              transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
              fill={`url(#${slurryGradId})`}
            />

            {/* Bloom CO2 dome bubbles */}
            {isBloom && (
              <g filter={`url(#${glowFilterId})`}>
                <circle cx="51" cy="49" r="2.2" fill="#fbbf24" opacity="0.7" className="animate-bloom-bubble" />
                <circle cx="60" cy="46" r="2.9" fill="#fde68a" opacity="0.8" className="animate-bloom-bubble-delayed" />
                <circle cx="70" cy="49" r="2" fill="#f59e0b" opacity="0.65" className="animate-bloom-bubble" />
              </g>
            )}

            {/* Dripping coffee drops */}
            {activeDrip && (
              <g className="animate-coffee-drip" filter={`url(#${glowFilterId})`}>
                <path d="M 60,77 C 62.2,81 62.2,84.2 60,84.2 C 57.8,84.2 57.8,81 60,77 Z" fill="#fbbf24" />
              </g>
            )}

            {/* Glass Server + animated rising coffee liquid with wave meniscus */}
            <g clipPath={`url(#${serverClipId})`}>
              <g
                style={{
                  transform: `translateY(${liquidY}px)`,
                  transition: 'transform 700ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <rect x="20" y="2" width="84" height="54" fill={`url(#${liquidGradId})`} />
                {/* Waving meniscus */}
                <path
                  d="M 12,3 Q 19,0 26,3 T 40,3 T 54,3 T 68,3 T 82,3 T 96,3 T 110,3 T 124,3 L 124,10 L 12,10 Z"
                  fill="#e5a14d"
                  opacity="0.55"
                  className={isRunning ? 'animate-liquid-wave' : ''}
                />
                <ellipse cx="60" cy="3" rx="28" ry="2.2" fill="#fde68a" opacity="0.32" />
                {/* Drip impact ripple on liquid surface */}
                {activeDrip && (
                  <ellipse
                    cx="60"
                    cy="3"
                    rx="4"
                    ry="1"
                    fill="none"
                    stroke="#fef3c7"
                    strokeWidth="1"
                    className="animate-drip-ripple"
                  />
                )}
              </g>
            </g>

            {/* Server outline & glass specular highlight */}
            {method === 'Chemex' ? (
              <g>
                <path
                  d="M 46,74 L 74,74 L 92,126 C 93,130 89,132 85,132 L 35,132 C 31,132 27,130 28,126 Z"
                  fill="none"
                  stroke="rgba(244,239,230,0.42)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M 44,86 L 36,122" stroke="rgba(255,248,235,0.18)" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <path
                  d="M 38,84 L 82,84 L 90,124 C 91,129 87,132 82,132 L 38,132 C 33,132 29,129 30,124 Z"
                  fill="none"
                  stroke="rgba(244,239,230,0.42)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Left glass specular highlight */}
                <path d="M 41,90 L 36,122" stroke="rgba(255,248,235,0.18)" strokeWidth="1.5" strokeLinecap="round" />
                {/* Server handle */}
                <path
                  d="M 84,92 C 97,92 98,118 88,120"
                  fill="none"
                  stroke="rgba(244,239,230,0.34)"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </g>
            )}
          </svg>
        </div>

        {/* Right: Top-Down Pour Pattern Guide + Status */}
        <div className="relative z-10 flex-1 min-w-0 flex items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-amber-400/85 font-bold">
                {language === 'zh' ? '手沖軌跡' : 'POUR GUIDE'}
              </span>
              <span
                className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md border ${
                  !isRunning
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : isPouring
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                    : isWaiting
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/25'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                }`}
              >
                {phaseBadge}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={patternLabel}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                className="text-sm font-black text-white truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {patternLabel}
              </motion.div>
            </AnimatePresence>

            <p className="text-[11px] text-[#f0eeeb]/55 leading-snug line-clamp-2">
              {pourStyle || (language === 'zh' ? '保持柔和水柱，均勻萃取粉床。' : 'Keep a gentle, steady stream over the bed.')}
            </p>
          </div>

          {/* Top-down animated kettle trace reticle */}
          <div className="w-[70px] h-[70px] shrink-0 rounded-full bg-[#0a0907]/90 border border-white/[0.08] flex items-center justify-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)]">
            <svg viewBox="0 0 68 68" className="w-[62px] h-[62px]" aria-hidden="true">
              {/* Coffee bed base */}
              <circle cx="34" cy="34" r="28" fill="#29160d" stroke="rgba(244,239,230,0.18)" strokeWidth="1.2" />
              {/* Concentric measurement rings */}
              <circle cx="34" cy="34" r="20" fill="none" stroke="rgba(217,155,82,0.16)" strokeWidth="0.9" strokeDasharray="2 3" />
              <circle cx="34" cy="34" r="11" fill="none" stroke="rgba(217,155,82,0.14)" strokeWidth="0.9" />
              {/* Crosshair ticks */}
              <path d="M 34,5 L 34,9 M 34,59 L 34,63 M 5,34 L 9,34 M 59,34 L 63,34" stroke="rgba(244,239,230,0.2)" strokeWidth="1" />

              {pattern === 'spiral' && (
                <g>
                  <path
                    d="M 34,34 m 0,-4 a 4,4 0 1,1 -3,6.5 a 8,8 0 1,1 10,-10 a 13,13 0 1,1 -16,14 a 18,18 0 0,1 22,-18"
                    fill="none"
                    stroke="rgba(251,191,36,0.22)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 34,34 m 0,-4 a 4,4 0 1,1 -3,6.5 a 8,8 0 1,1 10,-10 a 13,13 0 1,1 -16,14 a 18,18 0 0,1 22,-18"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className={activePour ? 'animate-spiral-trace' : 'opacity-40'}
                  />
                </g>
              )}
              {pattern === 'center' && (
                <g>
                  <circle
                    cx="34"
                    cy="34"
                    r="10"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                    className={activePour ? 'animate-radar-wave' : 'opacity-35'}
                  />
                  <circle cx="34" cy="34" r="4.5" fill="#fbbf24" opacity={activePour ? 0.95 : 0.45} />
                  <circle cx="34" cy="34" r="2" fill="#fef3c7" opacity={activePour ? 1 : 0.4} />
                </g>
              )}
              {pattern === 'wave' && (
                <path
                  d="M 14,34 Q 20,23 27,34 T 40,34 T 54,34"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray="6 3"
                  className={activePour ? 'animate-pour-stream' : 'opacity-40'}
                />
              )}
              {pattern === 'rest' && (
                <g>
                  <circle
                    cx="34"
                    cy="34"
                    r="13"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.3"
                    strokeDasharray="3 3"
                    opacity="0.65"
                    className={isRunning ? 'animate-burr-spin' : ''}
                  />
                  <circle cx="34" cy="34" r="3.2" fill="#38bdf8" opacity="0.85" />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
