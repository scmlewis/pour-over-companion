import React, { useState } from 'react';
import { Recipe, BrewLogEntry, BeanInfo } from '../types';
import { Star, Compass, Image as ImageIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { saveBrewLog } from '../utils/db';
import { useLanguage } from '../utils/i18n';
import { BrewPostcardModal } from './BrewPostcardModal';
import { SPRING_BOUNCY, SPRING_SNAPPY, EASE_OUT_EXPO, staggerContainer, staggerItem } from '../utils/motion';

interface FinishScreenProps {
  recipe: Recipe;
  dose: number;
  ratio: string;
  totalWater: number;
  grind: string;
  durationSec: number;
  beanInfo?: BeanInfo | null;
  onSaved: (log: BrewLogEntry) => void;
  onEvaluateNow: (log: BrewLogEntry) => void;
}

export const FinishScreen: React.FC<FinishScreenProps> = ({
  recipe, dose, ratio, totalWater, grind, durationSec, beanInfo, onSaved, onEvaluateNow,
}) => {
  const { t, language } = useLanguage();
  const [rating, setRating] = useState<number>(5);
  const [actualWeight, setActualWeight] = useState<number>(totalWater);
  const [notes, setNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showPostcard, setShowPostcard] = useState<boolean>(false);

  const deviation = actualWeight - totalWater;

  const handleSave = async (evaluateImmediately = false) => {
    setIsSaving(true);
    const newEntry: BrewLogEntry = {
      id: `log-${crypto.randomUUID()}`,
      timestamp: new Date().toISOString(),
      recipeId: recipe.id,
      recipeName: recipe.name,
      method: recipe.method,
      beanName: beanInfo?.name,
      dose, water: totalWater, ratio, grind,
      temp: recipe.temp,
      rating, actualWeight, deviation,
      descriptors: null, suggestion: null,
      notes: notes.trim() || null,
      durationSec,
    };
    await saveBrewLog(newEntry);
    setIsSaving(false);
    if (evaluateImmediately) onEvaluateNow(newEntry);
    else onSaved(newEntry);
  };

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="w-full flex-1 flex flex-col justify-between pb-6 pt-1 select-none space-y-5 font-sans text-[#f0eeeb]"
      style={{ paddingBottom: 'calc(var(--sab, env(safe-area-inset-bottom)) + 1.5rem)' }}
    >
      <div>
        {/* Celebratory Header with Animated Check Draw-in */}
        <motion.div variants={staggerItem} className="text-center py-4 relative">
          <div className="relative w-20 h-20 mx-auto mb-3 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.9, 1.25, 1.1], opacity: [0, 0.35, 0] }}
              transition={{ duration: 1.4, ease: EASE_OUT_EXPO }}
              className="absolute inset-0 rounded-full border-2 border-emerald-400"
            />
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING_BOUNCY}
              className="w-16 h-16 rounded-full bg-emerald-500/14 border border-emerald-400/35 text-emerald-400 flex items-center justify-center"
              style={{ boxShadow: '0 0 0 6px rgba(16, 185, 129, 0.08), 0 8px 28px rgba(16, 185, 129, 0.22)' }}
            >
              <svg viewBox="0 0 28 28" className="w-8 h-8" fill="none" aria-hidden="true">
                <motion.path
                  d="M 6,14.5 L 11.5,20 L 22,9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.18, ease: EASE_OUT_EXPO }}
                />
              </svg>
            </motion.div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            {t('finish.completeTitle')}
          </h1>
          <p className="text-xs text-[#f0eeeb]/45 mt-1 font-mono tabular-nums">
            {t('finish.totalDuration').replace('{time}', formatTime(durationSec))}
          </p>
        </motion.div>

        {/* Summary + Rating — Combined */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-3">
            <div className="text-xs text-amber-400 font-mono font-bold">{t('finish.summaryTitle')}</div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[11px] text-[#f0eeeb]/45">{t('prep.coffeeGround')}</div>
                <div className="text-base font-extrabold text-white">{dose}g</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[11px] text-[#f0eeeb]/45">{t('prep.totalWater')}</div>
                <div className="text-base font-extrabold text-amber-400">{totalWater}g</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[11px] text-[#f0eeeb]/45">{t('methods.temp')}</div>
                <div className="text-base font-extrabold text-white">{recipe.temp}°C</div>
              </div>
            </div>
            <div className="pt-2 border-t border-white/[0.05]">
              <div className="text-xs text-[#f0eeeb]/65 font-bold mb-2">{t('finish.cuppingScore')}</div>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <motion.button
                    key={star}
                    type="button"
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.85 }}
                    transition={SPRING_BOUNCY}
                    onClick={() => setRating(star)}
                    className="p-2 rounded-2xl"
                  >
                    <Star
                      className={`w-7 h-7 transition-all duration-200 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                          : 'text-[#f0eeeb]/15 hover:text-[#f0eeeb]/35'
                      }`}
                    />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Weight Deviation — Double-Bezel */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#f0eeeb]/65 font-bold">{t('finish.actualScale')}</span>
              <span className={`text-xs font-mono font-bold tabular-nums ${deviation === 0 ? 'text-[#f0eeeb]/45' : deviation > 0 ? 'text-amber-400' : 'text-sky-400'}`}>
                {deviation === 0 ? t('finish.exactMatch') : deviation > 0 ? `+${deviation}g` : `${deviation}g`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                transition={SPRING_SNAPPY}
                onClick={() => setActualWeight(w => Math.max(50, w - 5))}
                className="w-10 h-10 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-[#f0eeeb]/80 font-bold text-base flex items-center justify-center transition-colors duration-200"
              >
                -
              </motion.button>
              <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
                {actualWeight} <span className="text-sm font-normal text-[#f0eeeb]/45 font-sans">g</span>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                transition={SPRING_SNAPPY}
                onClick={() => setActualWeight(w => w + 5)}
                className="w-10 h-10 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-[#f0eeeb]/80 font-bold text-base flex items-center justify-center transition-colors duration-200"
              >
                +
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Tasting Notes — Double-Bezel */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-2">
            <label className="text-xs text-[#f0eeeb]/65 font-bold block">{t('finish.tastingNotes')}</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('finish.tastingPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-black/35 border border-white/[0.06] text-xs text-[#f0eeeb] focus:outline-none focus:border-amber-500/50 font-medium placeholder-[#f0eeeb]/25 transition-colors duration-300"
            />
          </div>
        </motion.div>
      </div>

      {/* CTAs */}
      <motion.div variants={staggerItem} className="space-y-2.5 pt-1">
        <button onClick={() => handleSave(true)} disabled={isSaving} className="btn-primary">
          <span>{t('finish.diagnoseBtn')}</span>
          <span className="btn-icon-nest">
            <Compass className="w-4 h-4" />
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowPostcard(true)}
            className="py-3.5 px-3 rounded-full bg-amber-500/12 hover:bg-amber-500/18 border border-amber-500/25 text-amber-300 font-bold text-xs active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-1.5"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{language === 'zh' ? '手沖明信片' : 'Brew Postcard'}</span>
          </button>

          <button
            onClick={() => handleSave(false)}
            disabled={isSaving}
            className="py-3.5 px-3 rounded-full bg-[#151310] hover:bg-[#1c1a17] border border-white/[0.06] text-[#f0eeeb]/75 font-bold text-xs active:scale-[0.98] transition-all duration-300"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            {t('finish.saveToHistory')}
          </button>
        </div>
      </motion.div>

      {showPostcard && (
        <BrewPostcardModal
          data={{
            recipeName: language === 'zh' ? recipe.name : (recipe.nameEn || recipe.name),
            method: recipe.method,
            beanName: beanInfo ? (language === 'zh' ? beanInfo.name : (beanInfo.nameEn || beanInfo.name)) : undefined,
            beanOrigin: beanInfo ? (language === 'zh' ? beanInfo.origin : (beanInfo.originEn || beanInfo.origin)) : undefined,
            flavorNotes: beanInfo ? (language === 'zh' ? beanInfo.flavorNotes : (beanInfo.flavorNotesEn || beanInfo.flavorNotes)) : undefined,
            dose,
            water: actualWeight,
            ratio,
            temp: recipe.temp,
            durationSec,
            rating,
            notes: notes.trim() || undefined,
          }}
          onClose={() => setShowPostcard(false)}
        />
      )}
    </motion.div>
  );
};
