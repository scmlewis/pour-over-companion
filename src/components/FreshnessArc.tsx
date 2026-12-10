import React from 'react';
import { motion } from 'motion/react';
import { BeanInfo } from '../types';
import { useLanguage } from '../utils/i18n';
import { EASE_OUT_EXPO } from '../utils/motion';

export interface BeanVisualTheme {
  accentHex: string;
  badgeClass: string;
  glowStyle: string;
  stampLabelZh: string;
  stampLabelEn: string;
}

export function getBeanVisualTheme(bean: BeanInfo): BeanVisualTheme {
  const notes = [...(bean.flavorNotes || []), ...(bean.flavorNotesEn || []), bean.process || '']
    .join(' ')
    .toLowerCase();

  if (
    notes.includes('莓') ||
    notes.includes('berry') ||
    notes.includes('花') ||
    notes.includes('jasmine') ||
    notes.includes('floral') ||
    notes.includes('紅酒') ||
    notes.includes('wine')
  ) {
    return {
      accentHex: '#f472b6',
      badgeClass: 'bg-rose-500/12 text-rose-300 border-rose-500/25',
      glowStyle: 'radial-gradient(circle at 90% 10%, rgba(244, 114, 182, 0.14), transparent 62%)',
      stampLabelZh: '花果調',
      stampLabelEn: 'FLORAL',
    };
  }

  if (
    notes.includes('柑橘') ||
    notes.includes('檸檬') ||
    notes.includes('佛手柑') ||
    notes.includes('citrus') ||
    notes.includes('bergamot') ||
    notes.includes('lemon')
  ) {
    return {
      accentHex: '#fbbf24',
      badgeClass: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
      glowStyle: 'radial-gradient(circle at 90% 10%, rgba(251, 191, 36, 0.14), transparent 62%)',
      stampLabelZh: '柑橘酸',
      stampLabelEn: 'BRIGHT',
    };
  }

  if (
    notes.includes('桃') ||
    notes.includes('芒') ||
    notes.includes('蜜') ||
    notes.includes('peach') ||
    notes.includes('honey') ||
    notes.includes('tropical')
  ) {
    return {
      accentHex: '#fb923c',
      badgeClass: 'bg-orange-500/12 text-orange-300 border-orange-500/25',
      glowStyle: 'radial-gradient(circle at 90% 10%, rgba(251, 146, 60, 0.15), transparent 62%)',
      stampLabelZh: '蜜甜調',
      stampLabelEn: 'SWEET',
    };
  }

  return {
    accentHex: '#d99b52',
    badgeClass: 'bg-amber-700/15 text-amber-200 border-amber-600/25',
    glowStyle: 'radial-gradient(circle at 90% 10%, rgba(217, 155, 82, 0.15), transparent 62%)',
    stampLabelZh: '醇厚調',
    stampLabelEn: 'ROASTY',
  };
}

export function getRestingDays(roastDate?: string): number | null {
  if (!roastDate) return null;
  const parsed = new Date(roastDate).getTime();
  if (Number.isNaN(parsed)) return null;
  const days = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
  return days >= 0 ? days : 0;
}

interface FreshnessArcProps {
  roastDate?: string;
  compact?: boolean;
}

export const FreshnessArc: React.FC<FreshnessArcProps> = ({ roastDate, compact = false }) => {
  const { language } = useLanguage();
  const days = getRestingDays(roastDate);
  if (days === null) return null;

  const stage: 'degassing' | 'peak' | 'mellow' =
    days < 5 ? 'degassing' : days <= 21 ? 'peak' : 'mellow';

  const progress = Math.min(1, days / 28);
  const arcLen = 44;
  const dashOffset = arcLen * (1 - progress);

  const stageColor =
    stage === 'peak' ? '#34d399' : stage === 'degassing' ? '#fbbf24' : '#a8a29e';

  const stageText =
    stage === 'peak'
      ? language === 'zh' ? '賞味巔峰' : 'Peak Aroma'
      : stage === 'degassing'
      ? language === 'zh' ? '排氣養豆' : 'Degassing'
      : language === 'zh' ? '醇化熟成' : 'Mellow';

  return (
    <div className={`inline-flex items-center gap-1.5 ${compact ? 'text-[9px]' : 'text-[10px]'} font-mono`}>
      <svg viewBox="0 0 36 20" className={compact ? 'w-6 h-3.5 shrink-0' : 'w-8 h-4.5 shrink-0'} aria-hidden="true">
        <path
          d="M 4,17 A 14,14 0 0,1 32,17"
          fill="none"
          stroke="rgba(255,248,235,0.1)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <motion.path
          d="M 4,17 A 14,14 0 0,1 32,17"
          fill="none"
          stroke={stageColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={arcLen}
          initial={{ strokeDashoffset: arcLen }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
          style={stage === 'peak' ? { filter: 'drop-shadow(0 0 3px rgba(52, 211, 153, 0.55))' } : undefined}
        />
      </svg>
      <span className="font-bold inline-flex items-center gap-1 tabular-nums" style={{ color: stageColor }}>
        {stage === 'peak' && (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        )}
        <span>D{days} · {stageText}</span>
      </span>
    </div>
  );
};
