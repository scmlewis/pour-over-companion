import React, { useState } from 'react';
import { ChevronRight, Coffee, Leaf, Timer, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { onboardingSlides } from '../data/onboardingSlides';
import { useLanguage } from '../utils/i18n';
import { SPRING_SNAPPY, SPRING_BOUNCY, EASE_OUT_EXPO } from '../utils/motion';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Coffee,
  Leaf,
  Timer,
  TrendingUp,
};

interface OnboardingScreenProps {
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const { language } = useLanguage();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(1);

  const slide = onboardingSlides[currentSlide];
  const IconComponent = iconMap[slide.icon] || Coffee;
  const isLastSlide = currentSlide === onboardingSlides.length - 1;

  const goToSlide = (next: number) => {
    setDirection(next >= currentSlide ? 1 : -1);
    setCurrentSlide(next);
  };

  const handleNext = () => {
    if (isLastSlide) {
      onComplete();
    } else {
      goToSlide(currentSlide + 1);
    }
  };

  return (
    <div className="w-full min-h-dvh flex flex-col justify-between pb-8 pt-4 select-none font-sans text-[#f0eeeb] relative overflow-hidden">
      {/* Subtle ambient radial halo */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.16, 0.24, 0.16] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-amber-500/20 blur-3xl"
      />

      <div className="flex items-center justify-between px-4 relative z-10">
        <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-amber-400/70 font-bold">
          0{currentSlide + 1} / 0{onboardingSlides.length}
        </span>
        <button
          onClick={onComplete}
          className="px-4 py-2 rounded-full text-xs font-bold text-[#f0eeeb]/45 hover:text-white hover:bg-white/[0.04] transition-all duration-200"
        >
          {language === 'zh' ? '略過' : 'Skip'}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 relative z-10">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={slide.id}
            custom={direction}
            initial={{ opacity: 0, x: direction * 36, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction * -36, scale: 0.96 }}
            transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
            className="text-center space-y-6"
          >
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              {/* Outer orbital ring */}
              <svg viewBox="0 0 112 112" className="absolute inset-0 w-full h-full" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r="52"
                  fill="none"
                  stroke="rgba(251,191,36,0.16)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                  className="animate-burr-spin"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="44"
                  fill="none"
                  stroke="rgba(255,248,235,0.06)"
                  strokeWidth="1"
                />
              </svg>

              <motion.div
                initial={{ scale: 0.8, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={SPRING_BOUNCY}
                className="w-20 h-20 rounded-3xl bg-gradient-to-b from-amber-500/18 to-amber-500/5 border border-amber-400/30 flex items-center justify-center relative"
                style={{ boxShadow: '0 0 0 6px rgba(245, 158, 11, 0.06), 0 12px 32px rgba(245, 158, 11, 0.2)' }}
              >
                <IconComponent className="w-9 h-9 text-amber-300" />
              </motion.div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight text-balance" style={{ fontFamily: 'var(--font-display)' }}>
              {language === 'zh' ? slide.title : slide.titleEn}
            </h2>

            <p className="text-sm text-[#f0eeeb]/65 leading-relaxed max-w-xs mx-auto text-pretty">
              {language === 'zh' ? slide.description : slide.descriptionEn}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="px-6 space-y-6 relative z-10">
        <div className="flex items-center justify-center gap-2">
          {onboardingSlides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className="py-2 px-0.5"
            >
              <motion.div
                layout
                transition={SPRING_SNAPPY}
                className={`h-1.5 rounded-full ${
                  idx === currentSlide ? 'w-8 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]' : 'w-1.5 bg-white/20 hover:bg-white/35'
                }`}
              />
            </button>
          ))}
        </div>

        <button onClick={handleNext} className="btn-primary">
          <span>{isLastSlide ? (language === 'zh' ? '開始使用' : 'Get Started') : (language === 'zh' ? '下一步' : 'Next')}</span>
          <span className="btn-icon-nest">
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </span>
        </button>
      </div>
    </div>
  );
};
