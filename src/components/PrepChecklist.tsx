import React, { useState } from 'react';
import { Check, Coffee, Droplet } from 'lucide-react';
import { motion } from 'motion/react';
import { Recipe, RecipeStep } from '../types';
import { useLanguage } from '../utils/i18n';
import { ScreenHeader } from './ScreenHeader';
import { SPRING_SNAPPY, SPRING_BOUNCY, staggerContainer, staggerItem } from '../utils/motion';

interface PrepChecklistProps {
  recipe: Recipe;
  dose: number;
  ratio: string;
  totalWater: number;
  grind: string;
  scaledSteps: RecipeStep[];
  onBack: () => void;
  onStartBrew: (advanceMode: 'auto' | 'manual') => void;
}

const formatClock = (totalSec: number) =>
  `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;

export const PrepChecklist: React.FC<PrepChecklistProps> = ({
  recipe, dose, ratio, totalWater, grind, scaledSteps, onBack, onStartBrew,
}) => {
  const { t, language } = useLanguage();
  const [advanceMode, setAdvanceMode] = useState<'manual' | 'auto'>('manual');
  const displayGrind = language === 'zh' ? grind : (recipe.grindEn || grind);

  const checklistItems = language === 'zh' ? [
    `將手沖水加熱至指定水溫 (${recipe.temp}°C)`,
    `量取精品咖啡豆並研磨 (${dose}g · ${grind})`,
    '放妥濾紙並以熱水完全潤濕洗去紙漿味',
    '徹底預熱濾杯與玻璃分享壺，提升萃取溫控',
    '倒乾分享壺內的洗紙預熱用水',
    '倒入研磨咖啡粉，輕拍濾杯整平粉床表面',
    '放上電子磅並將重量與計時器歸零 (Tare)',
  ] : [
    `Heat brew water to specified temp (${recipe.temp}°C)`,
    `Weigh and grind specialty beans (${dose}g · ${displayGrind})`,
    'Rinse paper filter thoroughly with hot water',
    'Pre-heat dripper and glass decanter for thermal stability',
    'Discard rinse water from decanter',
    'Add coffee grounds and gently tap to level the bed',
    'Place dripper on scale and Tare to zero (0.0g)',
  ];

  const [checkedState, setCheckedState] = useState<boolean[]>(new Array(checklistItems.length).fill(false));

  const toggleCheck = (index: number) => {
    setCheckedState(prev => prev.map((val, i) => (i === index ? !val : val)));
  };

  const handleToggleAll = () => {
    const areAllChecked = checkedState.every(Boolean);
    setCheckedState(new Array(checklistItems.length).fill(!areAllChecked));
  };

  const checkedCount = checkedState.filter(Boolean).length;
  const isAllChecked = checkedCount === checklistItems.length;
  const checkProgress = Math.round((checkedCount / checklistItems.length) * 100);

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="w-full flex-1 flex flex-col justify-between pb-6 select-none space-y-5 font-sans text-[#f0eeeb]"
      style={{ paddingBottom: 'calc(var(--sab, env(safe-area-inset-bottom)) + 1.5rem)' }}
    >
      <div>
        <ScreenHeader
          onBack={onBack}
          title={language === 'zh' ? '沖煮前準備' : 'PRE-BREW SETUP'}
        />

        {/* Parameters Grid — Double-Bezel */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-3">
            <div className="text-xs text-[#f0eeeb]/45 font-medium flex items-center justify-between">
              <span className="text-amber-400 font-mono font-bold">{t('prep.specs')}</span>
              <span className="text-[#f0eeeb]/70 truncate ml-2">{language === 'zh' ? recipe.name : (recipe.nameEn || recipe.name)}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center font-mono tabular-nums">
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[10px] text-[#f0eeeb]/45">{t('prep.coffeeGround')}</div>
                <div className="text-base font-extrabold text-white mt-0.5">{dose}g</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[10px] text-[#f0eeeb]/45">{t('prep.totalWater')}</div>
                <div className="text-base font-extrabold text-amber-400 mt-0.5">{totalWater}g</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[10px] text-[#f0eeeb]/45">{t('prep.ratio')}</div>
                <div className="text-base font-extrabold text-white mt-0.5">{ratio}</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/35 border border-white/[0.03]">
                <div className="text-[10px] text-[#f0eeeb]/45">{t('prep.waterTemp')}</div>
                <div className="text-base font-extrabold text-amber-400 mt-0.5">{recipe.temp}°C</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Advance Mode — Spring Segmented Control */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-3">
            <div className="text-xs text-[#f0eeeb]/65 font-bold">
              {t('prep.advanceMode')}
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/45 border border-white/[0.04]">
              {(['manual', 'auto'] as const).map((mode) => {
                const isSelected = advanceMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAdvanceMode(mode)}
                    className={`relative py-2.5 px-3 rounded-xl text-xs font-bold transition-colors duration-200 ${
                      isSelected ? 'text-[#0a0a08]' : 'text-[#f0eeeb]/45 hover:text-[#f0eeeb]/75'
                    }`}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="prep-advance-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 shadow-[0_2px_10px_rgba(245,158,11,0.3)]"
                      />
                    )}
                    <span className="relative z-10">
                      {mode === 'manual' ? t('prep.manualMode') : t('prep.autoMode')}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#f0eeeb]/45 leading-relaxed">
              {advanceMode === 'manual' ? t('prep.manualDesc') : t('prep.autoDesc')}
            </p>
          </div>
        </motion.div>

        {/* Pour Timeline Preview — Double-Bezel */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#f0eeeb]/65">{language === 'zh' ? '注水節奏預覽' : 'Pour Timeline'}</span>
              <span className="font-mono text-[10px] text-[#f0eeeb]/45 tabular-nums">
                {formatClock(scaledSteps.reduce((sum, s) => sum + (s.durationSec || 0), 0))}
              </span>
            </div>
            <ol className="space-y-1.5">
              {(() => {
                let elapsed = 0;
                return scaledSteps.map((step, idx) => {
                  const startAt = elapsed;
                  elapsed += step.durationSec || 0;
                  return (
                    <li key={idx} className="flex items-center gap-2.5 text-xs">
                      <span className="w-12 shrink-0 font-mono text-[10px] text-[#f0eeeb]/40 tabular-nums">{formatClock(startAt)}</span>
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${step.type === 'drawdown' ? 'bg-sky-400' : 'bg-amber-400'}`} />
                      <span className="flex-1 truncate text-[#f0eeeb]/85 font-medium">
                        {language === 'zh' ? step.label : (step.labelEn || step.label)}
                      </span>
                      {typeof step.targetWeight === 'number' && (
                        <span className="font-mono font-bold text-amber-400 shrink-0 tabular-nums">{step.targetWeight}g</span>
                      )}
                    </li>
                  );
                });
              })()}
            </ol>
          </div>
        </motion.div>

        {/* Checklist — Double-Bezel with animated progress bar */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[#f0eeeb]/65 flex items-center gap-1.5">
                  <span>{t('prep.checklist')}</span>
                  <span className={`font-mono tabular-nums transition-colors duration-300 ${isAllChecked ? 'text-emerald-400' : 'text-amber-400'}`}>
                    ({checkedCount.toString().padStart(2, '0')} / {checklistItems.length.toString().padStart(2, '0')})
                  </span>
                </div>
                <button
                  onClick={handleToggleAll}
                  className="text-[11px] font-bold text-amber-400 hover:text-amber-300 transition-colors duration-200"
                >
                  {isAllChecked ? t('prep.uncheckAll') : t('prep.checkAll')}
                </button>
              </div>
              <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <motion.div
                  animate={{ width: `${checkProgress}%` }}
                  transition={SPRING_SNAPPY}
                  className={`h-full rounded-full ${
                    isAllChecked
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
                      : 'bg-gradient-to-r from-amber-500 to-amber-300'
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              {checklistItems.map((item, idx) => {
                const isChecked = checkedState[idx];
                return (
                  <motion.button
                    type="button"
                    key={idx}
                    whileTap={{ scale: 0.985 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => toggleCheck(idx)}
                    className={`w-full text-left p-3 rounded-2xl cursor-pointer transition-colors duration-300 flex items-center gap-3 ${
                      isChecked
                        ? 'bg-amber-500/10 text-amber-200 border border-amber-500/25'
                        : 'bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.04] text-[#f0eeeb]/75'
                    }`}
                  >
                    <motion.div
                      animate={{ scale: isChecked ? [0.8, 1.15, 1] : 1 }}
                      transition={SPRING_BOUNCY}
                      className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-200 ${
                        isChecked
                          ? 'bg-amber-400 text-[#0a0a08] shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                          : 'border border-[#f0eeeb]/25'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </motion.div>
                    <span className={`text-xs font-medium leading-relaxed transition-opacity duration-200 ${isChecked ? 'line-through opacity-55' : ''}`}>
                      {item}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {!isAllChecked && (
          <div className="text-center text-[11px] text-amber-400/65 font-mono pt-1 pb-2 tabular-nums">
            {language === 'zh'
              ? `請完成所有準備項目 (${checkedCount}/${checklistItems.length})`
              : `Complete all items to proceed (${checkedCount}/${checklistItems.length})`}
          </div>
        )}

        {/* Equipment Tips */}
        <motion.div variants={staggerItem} className="p-3.5 rounded-2xl bg-[#12100d] border border-white/[0.05] text-[11px] text-[#f0eeeb]/45 space-y-1.5">
          <div className="font-bold text-[#f0eeeb]/70 flex items-center gap-1.5">
            <Droplet className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('prep.waterQuality')}</span>
          </div>
          <p>{t('prep.requiredEquipment')}：{language === 'zh' ? (recipe.equipment?.join(' · ') || 'V60 濾杯 · 濾紙 · 分享壺 · 手沖壺 · 電子秤') : (recipe.equipmentEn?.join(' · ') || 'V60 Dripper · Filter Paper · Carafe · Gooseneck Kettle · Scale')}</p>
        </motion.div>
      </div>

      {/* CTA — Button-in-Button */}
      <motion.div variants={staggerItem} className="pt-2">
        <button
          id="prep-start-brew-button"
          onClick={() => onStartBrew(advanceMode)}
          disabled={!isAllChecked}
          className={`btn-primary ${!isAllChecked ? 'opacity-40 cursor-not-allowed' : ''}`}
        >
          <span>{t('prep.startBrew')}</span>
          <span className="btn-icon-nest">
            <Coffee className="w-4 h-4 stroke-[2.5]" />
          </span>
        </button>
      </motion.div>
    </motion.div>
  );
};
