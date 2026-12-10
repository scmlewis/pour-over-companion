import React, { useState } from 'react';
import { Sparkles, RefreshCw, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { COFFEE_TIPS, CoffeeTip } from '../data/coffeeTips';
import { useLanguage } from '../utils/i18n';
import { SPRING_SNAPPY, EASE_OUT_EXPO } from '../utils/motion';

export const BrewingTipCard: React.FC = () => {
  const { language } = useLanguage();
  const [tipIndex, setTipIndex] = useState<number>(() => {
    const day = new Date().getDate();
    return (day - 1) % COFFEE_TIPS.length;
  });

  const [isRotating, setIsRotating] = useState<boolean>(false);
  const currentTip: CoffeeTip = COFFEE_TIPS[tipIndex] || COFFEE_TIPS[0];

  const handleNextTip = () => {
    setIsRotating(true);
    setTipIndex(prev => (prev + 1) % COFFEE_TIPS.length);
    setTimeout(() => setIsRotating(false), 320);
  };

  return (
    <div className="bezel-card">
      <div className="relative p-4 overflow-hidden group">
        {/* Background Subtle Radial Accent */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-amber-500/8 rounded-full blur-2xl pointer-events-none" />

        {/* Header Bar */}
        <div className="flex items-center justify-between mb-3 relative z-10">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-400">
            <div className="w-5 h-5 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Lightbulb className="w-3 h-3 stroke-[2.5]" />
            </div>
            <span className="tracking-wider">{language === 'zh' ? '每日手沖心法 · TIP OF THE DAY' : 'BARISTA BREWING TIP'}</span>
          </div>

          {/* Shuffle / Next Tip Button */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            transition={SPRING_SNAPPY}
            onClick={handleNextTip}
            title={language === 'zh' ? '換下一個心法' : 'Next Tip'}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[10px] font-mono font-bold text-[#f0eeeb]/70 hover:text-amber-300 transition-colors duration-200 tabular-nums"
          >
            <RefreshCw className={`w-3 h-3 text-amber-400 transition-transform duration-300 ${isRotating ? 'rotate-180' : ''}`} />
            <span>{tipIndex + 1}/{COFFEE_TIPS.length}</span>
          </motion.button>
        </div>

        {/* Main Content Area with AnimatePresence */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tipIndex}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="space-y-2.5 relative z-10"
          >
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 uppercase">
                {language === 'zh' ? currentTip.categoryLabelZh : currentTip.categoryLabelEn}
              </span>
              <span className="text-[10px] text-[#f0eeeb]/45 font-medium font-sans">
                {language === 'zh' ? currentTip.tagZh : currentTip.tagEn}
              </span>
            </div>

            <h3 className="text-base font-black text-white font-sans tracking-tight leading-snug" style={{ fontFamily: 'var(--font-display)' }}>
              {language === 'zh' ? currentTip.titleZh : currentTip.titleEn}
            </h3>

            <p className="text-xs text-[#f0eeeb]/75 leading-relaxed font-medium">
              {language === 'zh' ? currentTip.insightZh : currentTip.insightEn}
            </p>

            <div className="p-2.5 rounded-2xl bg-black/40 border border-white/[0.05] flex items-start gap-2 text-[11px] text-amber-300 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
              <span className="leading-tight">{language === 'zh' ? currentTip.baristaRuleZh : currentTip.baristaRuleEn}</span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Pagination Progress Dots */}
        <div className="flex items-center justify-center gap-1 pt-3 relative z-10">
          {COFFEE_TIPS.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setTipIndex(idx)}
              aria-label={`Tip ${idx + 1}`}
              className="py-1"
            >
              <motion.div
                layout
                transition={SPRING_SNAPPY}
                className={`h-1 rounded-full ${
                  idx === tipIndex ? 'w-4 bg-amber-400' : 'w-1.5 bg-white/20 hover:bg-white/40'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
