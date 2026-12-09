import React from 'react';
import { BrewMethod, StepType } from '../types';
import { useLanguage } from '../utils/i18n';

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
  const clampedFill = Math.max(0.06, Math.min(1, fillProgress));
  const pattern = inferPourPattern(stepType, pourStyle, isPouring);

  const liquidHeight = Math.round(clampedFill * 34);
  const liquidY = 128 - liquidHeight;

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

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#151310] to-[#0d0c0a] border border-white/[0.05] px-3 py-2.5 flex items-center gap-3 relative overflow-hidden">
      {/* Ambient phase glow */}
      <div
        className={`absolute -inset-6 opacity-25 blur-2xl pointer-events-none transition-colors duration-700 ${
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
      <div className="relative z-10 w-[96px] h-[112px] shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 120 140" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="coffeeLiquidGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d99b52" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#92400e" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#451a03" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="waterStreamGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.7" />
            </linearGradient>
            <clipPath id="serverClip">
              {method === 'Chemex' ? (
                <path d="M 46,74 L 74,74 L 92,126 C 93,130 89,132 85,132 L 35,132 C 31,132 27,130 28,126 Z" />
              ) : (
                <path d="M 38,84 L 82,84 L 90,124 C 91,129 87,132 82,132 L 38,132 C 33,132 29,129 30,124 Z" />
              )}
            </clipPath>
          </defs>

          {/* Subtle rising steam wisps */}
          {isRunning && (
            <g className="opacity-55">
              <path
                d="M 48,30 Q 44,21 49,13"
                fill="none"
                stroke="#f5e6d3"
                strokeWidth="1.2"
                strokeLinecap="round"
                className="animate-steam-rise"
              />
              <path
                d="M 60,26 Q 64,17 59,8"
                fill="none"
                stroke="#f5e6d3"
                strokeWidth="1.2"
                strokeLinecap="round"
                className="animate-steam-rise-delayed"
              />
              <path
                d="M 72,30 Q 76,22 71,14"
                fill="none"
                stroke="#f5e6d3"
                strokeWidth="1.1"
                strokeLinecap="round"
                className="animate-steam-rise"
              />
            </g>
          )}

          {/* Gooseneck kettle spout + live water stream when pouring */}
          {activePour && (
            <g>
              <path
                d="M 108,8 C 94,8 86,16 74,18 L 63,19"
                fill="none"
                stroke="#d6cfc7"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M 61,20 Q 59,36 60,52"
                fill="none"
                stroke="url(#waterStreamGrad)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="5 3"
                className="animate-pour-stream"
              />
            </g>
          )}

          {/* Dripper Silhouette by Method */}
          {method === 'Chemex' ? (
            <g>
              {/* Chemex hourglass upper cone */}
              <path
                d="M 30,32 L 90,32 L 68,72 L 52,72 Z"
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(244,239,230,0.42)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Wood collar */}
              <rect x="49" y="68" width="22" height="10" rx="2" fill="#78350f" stroke="#d99b52" strokeWidth="1" />
              <circle cx="60" cy="73" r="1.5" fill="#f5e6d3" />
            </g>
          ) : method === 'AeroPress' ? (
            <g>
              <rect
                x="42"
                y="26"
                width="36"
                height="48"
                rx="3"
                fill="rgba(255,255,255,0.04)"
                stroke="rgba(244,239,230,0.45)"
                strokeWidth="1.6"
              />
              <line x1="36" y1="74" x2="84" y2="74" stroke="#d99b52" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ) : method === 'Kalita Wave' ? (
            <g>
              <path
                d="M 34,36 L 86,36 L 76,72 L 44,72 Z"
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(244,239,230,0.45)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <line x1="38" y1="74" x2="82" y2="74" stroke="rgba(244,239,230,0.35)" strokeWidth="2" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              {/* V60 / Origami / Custom conical dripper */}
              <path
                d="M 28,34 L 92,34 L 68,74 L 52,74 Z"
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(244,239,230,0.45)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Iconic spiral/rib lines */}
              <path d="M 42,38 L 55,68" stroke="rgba(217,155,82,0.28)" strokeWidth="1" />
              <path d="M 60,38 L 60,70" stroke="rgba(217,155,82,0.28)" strokeWidth="1" />
              <path d="M 78,38 L 65,68" stroke="rgba(217,155,82,0.28)" strokeWidth="1" />
              <line x1="36" y1="76" x2="84" y2="76" stroke="rgba(244,239,230,0.35)" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {/* Coffee grounds slurry inside dripper */}
          <path
            d={
              method === 'Kalita Wave' || method === 'AeroPress'
                ? 'M 43,54 Q 60,50 77,54 L 74,70 L 46,70 Z'
                : 'M 41,52 Q 60,47 79,52 L 66,72 L 54,72 Z'
            }
            fill="#5c2d16"
            opacity="0.88"
          />

          {/* Bloom CO2 dome bubbles */}
          {isBloom && (
            <g>
              <circle cx="52" cy="50" r="2.2" fill="#fbbf24" opacity="0.65" className="animate-bloom-bubble" />
              <circle cx="61" cy="48" r="2.8" fill="#fcd34d" opacity="0.7" className="animate-bloom-bubble-delayed" />
              <circle cx="69" cy="50" r="2" fill="#f59e0b" opacity="0.6" className="animate-bloom-bubble" />
            </g>
          )}

          {/* Dripping coffee drops */}
          {activeDrip && (
            <g className="animate-coffee-drip">
              <path d="M 60,77 C 62,81 62,84 60,84 C 58,84 58,81 60,77 Z" fill="#f59e0b" />
            </g>
          )}

          {/* Glass Server + rising coffee liquid */}
          <g clipPath="url(#serverClip)">
            <rect
              x="24"
              y={liquidY}
              width="72"
              height={liquidHeight + 8}
              fill="url(#coffeeLiquidGrad)"
              style={{ transition: 'y 700ms ease-out, height 700ms ease-out' }}
            />
            <ellipse
              cx="60"
              cy={liquidY}
              rx="28"
              ry="2.5"
              fill="#fbbf24"
              opacity="0.35"
              style={{ transition: 'cy 700ms ease-out' }}
            />
          </g>

          {/* Server outline */}
          {method === 'Chemex' ? (
            <path
              d="M 46,74 L 74,74 L 92,126 C 93,130 89,132 85,132 L 35,132 C 31,132 27,130 28,126 Z"
              fill="none"
              stroke="rgba(244,239,230,0.35)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          ) : (
            <g>
              <path
                d="M 38,84 L 82,84 L 90,124 C 91,129 87,132 82,132 L 38,132 C 33,132 29,129 30,124 Z"
                fill="none"
                stroke="rgba(244,239,230,0.35)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Server handle */}
              <path
                d="M 84,92 C 97,92 98,118 88,120"
                fill="none"
                stroke="rgba(244,239,230,0.28)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Right: Top-Down Pour Pattern Guide + Status */}
      <div className="relative z-10 flex-1 min-w-0 flex items-center justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400/80 font-bold">
            {language === 'zh' ? '手沖軌跡指引' : 'POUR PATTERN'}
          </div>
          <div className="text-sm font-black text-white truncate">
            {patternLabel}
          </div>
          <p className="text-[11px] text-[#f0eeeb]/55 leading-snug line-clamp-2">
            {pourStyle || (language === 'zh' ? '保持柔和水柱，均勻萃取粉床。' : 'Keep a gentle, steady stream over the bed.')}
          </p>
        </div>

        {/* Top-down animated kettle trace */}
        <div className="w-16 h-16 shrink-0 rounded-full bg-black/40 border border-white/[0.06] flex items-center justify-center">
          <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
            <circle cx="32" cy="32" r="26" fill="#2c1810" stroke="rgba(244,239,230,0.16)" strokeWidth="1.2" />
            <circle cx="32" cy="32" r="18" fill="none" stroke="rgba(217,155,82,0.14)" strokeWidth="1" strokeDasharray="2 2" />
            {pattern === 'spiral' && (
              <path
                d="M 32,32 m 0,-4 a 4,4 0 1,1 -3,6.5 a 8,8 0 1,1 10,-10 a 13,13 0 1,1 -16,14 a 18,18 0 0,1 22,-18"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.8"
                strokeLinecap="round"
                className={activePour ? 'animate-spiral-trace' : 'opacity-40'}
              />
            )}
            {pattern === 'center' && (
              <g>
                <circle
                  cx="32"
                  cy="32"
                  r="10"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                  className={activePour ? 'animate-radar-wave' : 'opacity-35'}
                />
                <circle cx="32" cy="32" r="4.5" fill="#fbbf24" opacity={activePour ? 0.95 : 0.4} />
              </g>
            )}
            {pattern === 'wave' && (
              <path
                d="M 14,32 Q 20,22 26,32 T 38,32 T 50,32"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2"
                strokeLinecap="round"
                className={activePour ? 'animate-pour-stream' : 'opacity-40'}
              />
            )}
            {pattern === 'rest' && (
              <g>
                <circle cx="32" cy="32" r="12" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.6" />
                <circle cx="32" cy="32" r="3" fill="#38bdf8" opacity="0.8" />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
