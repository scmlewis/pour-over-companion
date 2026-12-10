import React, { useState, useEffect } from 'react';
import { MessageCircle, RefreshCw, Sparkles, Droplets, Coffee, Info, Lightbulb, ChevronDown, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { recipeInsights, defaultInsight } from '../data/recipeInsights';
import { Recipe, BeanInfo, AppliedAdjustment } from '../types';
import { useLanguage } from '../utils/i18n';
import { grindSizes } from '../data/grindSizes';
import { ScreenHeader } from './ScreenHeader';
import { SPRING_SNAPPY, EASE_OUT_EXPO, staggerContainer, staggerItem } from '../utils/motion';

interface RecipeDetailScreenProps {
  recipe: Recipe;
  beanInfo?: BeanInfo | null;
  appliedAdjustment?: AppliedAdjustment | null;
  onBack: () => void;
  onChooseOtherMethod: () => void;
  onUseRecipe: (overrides?: { dose: number; ratio: string; totalWater: number }) => void;
}

export const RecipeDetailScreen: React.FC<RecipeDetailScreenProps> = ({
  recipe,
  beanInfo,
  appliedAdjustment,
  onBack,
  onChooseOtherMethod,
  onUseRecipe,
}) => {
  const { t, language } = useLanguage();

  const ratioPresets = [
    { ratio: '1:14', label: language === 'zh' ? '濃厚飽滿 (1:14)' : 'Rich & Bold (1:14)', multiplier: 14 },
    { ratio: '1:15', label: language === 'zh' ? '金杯黃金 (1:15)' : 'Golden Cup (1:15)', multiplier: 15 },
    { ratio: '1:15.5', label: language === 'zh' ? '細緻平衡 (1:15.5)' : 'Balanced & Sweet (1:15.5)', multiplier: 15.5 },
    { ratio: '1:16', label: language === 'zh' ? '明亮花香 (1:16)' : 'Floral & Bright (1:16)', multiplier: 16 },
    { ratio: '1:16.5', label: language === 'zh' ? '極致清爽 (1:16.5)' : 'Light & Clean (1:16.5)', multiplier: 16.5 },
  ];

  const [selectedRatio, setSelectedRatio] = useState<string>(recipe.ratio);
  const [dose, setDose] = useState<number>(recipe.dose);
  const [showInsights, setShowInsights] = useState(false);

  useEffect(() => {
    setSelectedRatio(recipe.ratio);
    setDose(recipe.dose);
  }, [recipe.id, recipe.ratio, recipe.dose]);

  const insight = recipeInsights[recipe.id] || defaultInsight;

  const activeRatioConfig = ratioPresets.find(p => p.ratio === selectedRatio) || {
    ratio: recipe.ratio,
    label: recipe.ratio,
    multiplier: parseFloat(recipe.ratio.replace('1:', '')) || 15.5,
  };

  const calculatedWater = Math.round(dose * activeRatioConfig.multiplier);

  // Dynamic temperature gauge geometry (maps 80°C–98°C onto a 180° semicircular arc)
  const tempRatio = Math.max(0.08, Math.min(1, (recipe.temp - 80) / 18));
  const gaugeRadius = 19;
  const gaugeArcLen = Math.PI * gaugeRadius;
  const tempAngleRad = Math.PI * (1 - tempRatio);
  const tempDotX = 25 + gaugeRadius * Math.cos(tempAngleRad);
  const tempDotY = 26 - gaugeRadius * Math.sin(tempAngleRad);

  const handleShareWhatsApp = () => {
    const recipeName = language === 'zh' ? recipe.name : (recipe.nameEn || recipe.name);
    const recipeGrind = language === 'zh' ? recipe.grind : (recipe.grindEn || recipe.grind);
    const text = language === 'zh'
      ? `☕️ 【精品手沖咖啡食譜】\n沖煮方法：${recipeName}\n${beanInfo ? `咖啡豆：${beanInfo.name} (${beanInfo.roastLevel})\n風味：${beanInfo.flavorNotes.join(' · ')}\n` : ''}萃取參數：粉量 ${dose}g | 總注水 ${calculatedWater}g (比例 ${selectedRatio})\n萃取水溫：${recipe.temp}°C | 研磨度：${recipeGrind}\n段數：${recipe.stagesCount} 段 | 目標時間：${recipe.targetTimeRange}`
      : `☕️ [Specialty Pour-Over Recipe]\nMethod: ${recipeName}\n${beanInfo ? `Bean: ${beanInfo.name} (${beanInfo.roastLevel})\nNotes: ${beanInfo.flavorNotes.join(' · ')}\n` : ''}Parameters: Dose ${dose}g | Water ${calculatedWater}g (Ratio ${selectedRatio})\nWater Temp: ${recipe.temp}°C | Grind: ${recipeGrind}\nStages: ${recipe.stagesCount} | Target Time: ${recipe.targetTimeRange}`;
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="w-full flex-1 flex flex-col justify-between pb-6 pt-1 select-none space-y-5 font-sans text-[#f0eeeb]"
    >
      <div>
        {/* Top Header */}
        <ScreenHeader
          onBack={onBack}
          title={t('recipe.details')}
        />

        {/* Selected Method Label & Title */}
        <div className="mb-4 px-1">
          <div className="eyebrow mb-2">
            <span>{language === 'zh' ? recipe.source : (recipe.sourceEn || recipe.source)} · {recipe.method}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            {language === 'zh' ? recipe.name : (recipe.nameEn || recipe.name)}
          </h1>
          {beanInfo && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/8 px-3 py-1 rounded-full border border-amber-500/15 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{beanInfo.name} ({beanInfo.roastLevel.split(' ')[0]})</span>
            </div>
          )}
          {appliedAdjustment && (
            <div className="mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-1">
              <div className="font-mono text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                {language === 'zh' ? '已套用調校建議' : 'DIAL-IN ADJUSTMENT APPLIED'}
              </div>
              <p className="leading-relaxed text-[#f0eeeb]/80">{appliedAdjustment.textSummary}</p>
            </div>
          )}
        </div>

        {/* Ratio & Weight Card — Double-Bezel */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 divide-x divide-white/[0.06] text-center tabular-nums">
              <div className="px-2">
                <div className="text-[11px] text-[#f0eeeb]/45 font-medium">{t('prep.coffeeGround')}</div>
                <div className="text-2xl font-extrabold text-white font-mono tracking-tight mt-0.5">
                  {dose} <span className="text-xs font-normal text-[#f0eeeb]/45">g</span>
                </div>
              </div>
              <div className="px-2">
                <div className="text-[11px] text-[#f0eeeb]/45 font-medium">{t('prep.totalWater')}</div>
                <div className="text-2xl font-extrabold text-amber-400 font-mono tracking-tight mt-0.5">
                  {calculatedWater} <span className="text-xs font-normal text-[#f0eeeb]/45">g</span>
                </div>
              </div>
              <div className="px-2">
                <div className="text-[11px] text-[#f0eeeb]/45 font-medium">{t('prep.ratio')}</div>
                <div className="text-2xl font-extrabold text-white font-mono tracking-tight mt-0.5">
                  {selectedRatio}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.05]">
              <div className="text-[10px] font-mono text-[#f0eeeb]/45 mb-1.5 flex items-center justify-between">
                <span>{language === 'zh' ? '風味濃度比調校：' : 'Ratio Calibration:'}</span>
                <span className="text-amber-400 font-semibold">{activeRatioConfig.label}</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {ratioPresets.map((preset) => {
                  const isActive = selectedRatio === preset.ratio;
                  return (
                    <button
                      key={preset.ratio}
                      onClick={() => setSelectedRatio(preset.ratio)}
                      className={`relative px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold whitespace-nowrap transition-colors duration-200 ${
                        isActive
                          ? 'text-[#0a0a08]'
                          : 'bg-white/[0.03] text-[#f0eeeb]/45 hover:text-[#f0eeeb]/75 border border-white/[0.05]'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="recipe-ratio-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 shadow-[0_2px_10px_rgba(245,158,11,0.3)]"
                        />
                      )}
                      <span className="relative z-10">{preset.ratio}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* 4 Animated Parameter Cards — Double-Bezel */}
        <motion.div variants={staggerItem} className="grid grid-cols-2 gap-3 mb-4">
          {/* Water Temp — Dynamic Arc Gauge */}
          <div className="bezel-card group">
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#f0eeeb]/45">
                <span className="font-semibold">{t('methods.temp')}</span>
                <span className="text-[10px] text-amber-500 font-mono font-bold">OPTIMAL</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
                  {recipe.temp} <span className="text-sm font-normal text-[#f0eeeb]/45">°C</span>
                </div>
                <div className="w-12 h-10 relative flex items-center justify-center">
                  <svg viewBox="0 0 50 32" className="w-full h-full overflow-visible" aria-hidden="true">
                    <path d="M 6,26 A 19,19 0 0,1 44,26" className="stroke-white/[0.08] fill-none stroke-[3.5]" strokeLinecap="round" />
                    <motion.path
                      d="M 6,26 A 19,19 0 0,1 44,26"
                      className="stroke-amber-400 fill-none stroke-[3.5] animate-gauge-glow"
                      strokeLinecap="round"
                      strokeDasharray={gaugeArcLen}
                      initial={{ strokeDashoffset: gaugeArcLen }}
                      animate={{ strokeDashoffset: gaugeArcLen * (1 - tempRatio) }}
                      transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
                    />
                    <circle cx="25" cy="26" r="2" className="fill-[#f0eeeb]/25" />
                    <circle cx={tempDotX} cy={tempDotY} r="3.2" className="fill-amber-300/35" />
                    <circle cx={tempDotX} cy={tempDotY} r="2" className="fill-amber-300" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Grind Size */}
          <div className="bezel-card group">
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#f0eeeb]/45">
                <span className="font-semibold">{t('recipe.grind')}</span>
                <span className="text-[10px] text-amber-500 font-mono font-bold">BURR</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-base font-extrabold text-white font-sans truncate">
                  {language === 'zh' ? recipe.grind : (grindSizes[recipe.grind]?.labelEn || recipe.grindEn || recipe.grind)}
                </div>
                <div className="w-10 h-10 relative flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
                    <circle cx="20" cy="20" r="17" className="stroke-white/[0.08] fill-none stroke-[1.4]" />
                    <g className="animate-burr-spin">
                      <circle cx="20" cy="20" r="12" className="stroke-amber-400 fill-none stroke-[2]" strokeDasharray="3.5 2.8" />
                    </g>
                    <g className="animate-burr-spin-reverse">
                      <circle cx="20" cy="20" r="6.5" className="stroke-[#f0eeeb]/30 fill-none stroke-[1.4]" strokeDasharray="2.5 2" />
                    </g>
                    <circle cx="20" cy="20" r="2.2" className="fill-amber-400" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Pour Stages */}
          <div className="bezel-card group">
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#f0eeeb]/45">
                <span className="font-semibold">{t('recipe.stages')}</span>
                <span className="text-[10px] text-amber-500 font-mono font-bold">PULSES</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
                  {recipe.stagesCount} <span className="text-xs font-normal text-[#f0eeeb]/45">{language === 'zh' ? '段' : 'stages'}</span>
                </div>
                <div className="w-10 h-10 relative flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
                    <circle cx="20" cy="20" r="16" className="stroke-amber-400/45 fill-none stroke-[1.2] animate-radar-wave" />
                    <circle cx="20" cy="20" r="15" className="stroke-white/[0.08] fill-none stroke-[1.2]" />
                    <circle cx="20" cy="20" r="9.5" className="stroke-amber-500/80 fill-none stroke-[1.5]" />
                    <circle cx="20" cy="20" r="3" className="fill-amber-400 animate-pulse" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Target Time */}
          <div className="bezel-card group">
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#f0eeeb]/45">
                <span className="font-semibold">{t('recipe.targetTime')}</span>
                <span className="text-[10px] text-amber-500 font-mono font-bold">TIME</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-sm font-extrabold font-mono text-white tabular-nums">
                  {recipe.targetTimeRange}
                </div>
                <div className="w-10 h-10 relative flex items-center justify-center overflow-hidden shrink-0">
                  <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
                    <polygon points="9,6 31,6 23,20 17,20" className="stroke-[#f0eeeb]/35 fill-white/[0.02] stroke-[1.5]" strokeLinejoin="round" />
                    <line x1="13" y1="11" x2="27" y2="11" className="stroke-amber-600/60 stroke-[1.2]" strokeDasharray="2 1" />
                    <g className="animate-coffee-drip">
                      <circle cx="20" cy="22" r="1.7" className="fill-amber-400" />
                    </g>
                    <line x1="15" y1="36" x2="25" y2="36" className="stroke-[#f0eeeb]/20 stroke-[1.4]" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {grindSizes[recipe.grind] && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-500/5 border border-amber-500/10">
            <div className="flex items-center gap-2 mb-1">
              <Info className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                {language === 'zh' ? '研磨度參考' : 'Grind Reference'}
              </span>
            </div>
            <p className="text-xs text-[#f0eeeb]/60">
              {language === 'zh' ? grindSizes[recipe.grind].description : grindSizes[recipe.grind].descriptionEn}
            </p>
          </div>
        )}

        {/* Extraction Insight Card — Double-Bezel */}
        <div className="bezel-card mb-4">
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === 'zh' ? '風味萃取心法與流速建議' : 'Extraction Insight & Flow Guidance'}</span>
            </div>
            <p className="text-xs text-[#f0eeeb]/60 leading-relaxed font-medium">
              {language === 'zh' ? recipe.reason : (recipe.reasonEn || recipe.reason)}
            </p>
            <div className="text-[11px] text-[#f0eeeb]/40 pt-1 border-t border-white/[0.04] flex items-center gap-2">
              <Droplets className="w-3 h-3 text-amber-400" />
              <span>{language === 'zh' ? '建議注水流速：4–5 g/秒 垂直柔和水柱 · 離粉面約 8–10 cm' : 'Recommended flow: 4–5 g/s gentle stream ~8–10cm above bed'}</span>
            </div>
          </div>
        </div>

        {/* Why This Recipe — Expandable with Smooth Motion */}
        <motion.div variants={staggerItem} className="bezel-card mb-4">
          <div className="overflow-hidden">
            <button
              onClick={() => setShowInsights(!showInsights)}
              className="w-full p-4 flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-amber-400">{language === 'zh' ? '為什麼選這道食譜' : 'Why This Recipe'}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-[#f0eeeb]/45 transition-transform duration-300 ${showInsights ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {showInsights && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-3 border-t border-white/[0.04]">
                    <p className="text-xs text-[#f0eeeb]/65 leading-relaxed pt-3">
                      {language === 'zh' ? insight.whyThisRecipe : insight.whyThisRecipeEn}
                    </p>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                          {language === 'zh' ? '關鍵技巧' : 'Key Techniques'}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {(language === 'zh' ? insight.keyTechniques : insight.keyTechniquesEn).map((item, i) => (
                          <li key={i} className="text-xs text-[#f0eeeb]/55 flex items-start gap-2">
                            <span className="text-emerald-400 mt-0.5 shrink-0">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <AlertCircle className="w-3 h-3 text-rose-400" />
                        <span className="text-[10px] font-mono font-bold text-rose-400 uppercase tracking-wider">
                          {language === 'zh' ? '常見失誤' : 'Common Mistakes'}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {(language === 'zh' ? insight.commonMistakes : insight.commonMistakesEn).map((item, i) => (
                          <li key={i} className="text-xs text-[#f0eeeb]/55 flex items-start gap-2">
                            <span className="text-rose-400 mt-0.5 shrink-0">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <div className="space-y-2.5 mb-4">
          <button
            onClick={handleShareWhatsApp}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#141311] hover:bg-[#1a1816] border border-white/[0.04] text-xs font-semibold text-[#f0eeeb]/70 flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-500"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <span>{language === 'zh' ? '傳送豆資料及沖法到 WhatsApp' : 'Share Recipe to WhatsApp'}</span>
          </button>

          <button
            onClick={onChooseOtherMethod}
            className="w-full py-3 px-4 rounded-2xl bg-[#141311] hover:bg-[#1a1816] border border-white/[0.04] text-xs font-semibold text-[#f0eeeb]/40 hover:text-[#f0eeeb]/70 flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-500"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('recipe.chooseOther')}</span>
          </button>
        </div>
      </div>

      {/* Primary CTA — Button-in-Button */}
      <div className="pt-2">
        <button onClick={() => onUseRecipe({ dose, ratio: selectedRatio, totalWater: calculatedWater })} className="btn-primary">
          <span>{t('recipe.useThis')}</span>
          <span className="btn-icon-nest">
            <Coffee className="w-4 h-4 stroke-[2.5]" />
          </span>
        </button>
      </div>
    </motion.div>
  );
};
