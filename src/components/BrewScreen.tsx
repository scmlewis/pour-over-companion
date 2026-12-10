import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, Volume2, VolumeX, ChevronRight, Pause, Play, Sparkles, Droplets, Clock, RotateCcw, Activity } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'motion/react';
import { Recipe, RecipeStep } from '../types';
import { playStepChime, playFinishChime, playCountdownBeep } from '../utils/audio';
import { triggerHaptic } from '../utils/haptics';
import { requestWakeLock, releaseWakeLock } from '../utils/wakeLock';
import { saveBrewProgress, getBrewProgress, clearBrewProgress, BrewProgress } from '../utils/db';
import { BrewFlowChart } from './BrewFlowChart';
import { IllustratedDripper } from './IllustratedDripper';
import { useLanguage } from '../utils/i18n';
import { SPRING_SNAPPY, EASE_OUT_EXPO } from '../utils/motion';

interface BrewScreenProps {
  recipe: Recipe;
  dose: number;
  ratio: string;
  totalWater: number;
  grind: string;
  scaledSteps: RecipeStep[];
  advanceMode: 'auto' | 'manual';
  onFinishBrew: (meta: { durationSec: number; theoreticalWater: number }) => void;
  onCancelBrew: () => void;
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.03,
    },
  },
};

const headerVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

// Gentle scaling for step indicator capsule and segment bar
const stepIndicatorVariants: Variants = {
  hidden: { opacity: 0, scale: 0.93, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

// Gentle scaling for the hero step countdown timer display
const timerCardVariants: Variants = {
  hidden: { opacity: 0, scale: 0.90, y: 14 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.56,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

// Telemetry & flow chart cards
const telemetryVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.48,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

// Bottom controls variants
const bottomControlsVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 14 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.52,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

export const BrewScreen: React.FC<BrewScreenProps> = ({
  recipe,
  dose,
  ratio,
  totalWater,
  grind,
  scaledSteps,
  advanceMode,
  onFinishBrew,
  onCancelBrew,
}) => {
  const { t, language } = useLanguage();
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [elapsedTotalSec, setElapsedTotalSec] = useState<number>(0);
  const [stepElapsedSec, setStepElapsedSec] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showFlowChart, setShowFlowChart] = useState<boolean>(false);
  const [progressReady, setProgressReady] = useState<boolean>(false);


  const timerRef = useRef<number | null>(null);
  const lastTickAtRef = useRef<number>(Date.now());
  const lastBeepKeyRef = useRef<string>('');
  const elapsedTotalRef = useRef<number>(0);
  elapsedTotalRef.current = elapsedTotalSec;

  // Keep screen awake while brewing
  useEffect(() => {
    requestWakeLock();
    return () => {
      releaseWakeLock();
    };
  }, []);

  const currentStep = scaledSteps[currentStepIndex] || scaledSteps[0];
  const nextStep = scaledSteps[currentStepIndex + 1];

  const stepTotalSec = currentStep.durationSec || 30;
  const pourTargetSec = currentStep.pourDurationSec ?? (
    currentStep.type === 'bloom'
      ? Math.min(15, stepTotalSec)
      : currentStep.type === 'drawdown'
      ? 0
      : Math.min(25, stepTotalSec)
  );

  // State phases within current step:
  const isPouring = pourTargetSec > 0 && stepElapsedSec < pourTargetSec;
  const isWaiting = !isPouring && stepElapsedSec < stepTotalSec;
  const isOvertime = stepElapsedSec >= stepTotalSec;

  const pourRemainingSec = Math.max(0, pourTargetSec - stepElapsedSec);
  const waitRemainingSec = Math.max(0, stepTotalSec - stepElapsedSec);
  const overtimeSec = stepElapsedSec - stepTotalSec;

  // Format MM:SS
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Wall-clock Timer Tick Engine — resists mobile tab throttling/drift
  useEffect(() => {
    if (!isRunning) return;

    lastTickAtRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const now = Date.now();
      const deltaSec = Math.floor((now - lastTickAtRef.current) / 1000);
      if (deltaSec > 0) {
        lastTickAtRef.current += deltaSec * 1000;
        setElapsedTotalSec(prev => prev + deltaSec);
        setStepElapsedSec(prev => prev + deltaSec);
      }
    }, 250);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  // Persist brew progress on step change, pause, or every 5s so user can resume
  // if they close the app mid-brew without hammering IndexedDB every second.
  useEffect(() => {
    if (!progressReady) return;
    const shouldSave = !isRunning || stepElapsedSec === 0 || elapsedTotalSec % 5 === 0;
    if (!shouldSave) return;

    const progress: BrewProgress = {
      recipeId: recipe.id,
      currentStepIndex,
      elapsedTotalSec,
      stepElapsedSec,
      dose,
      ratio,
      totalWater,
      grind,
      timestamp: new Date().toISOString(),
    };
    saveBrewProgress(progress);
  }, [currentStepIndex, elapsedTotalSec, stepElapsedSec, isRunning, progressReady, recipe.id, dose, ratio, totalWater, grind]);

  // Restore saved progress on mount if same recipe and recent (< 2 hours old)
  useEffect(() => {
    let cancelled = false;
    const MAX_RESUME_AGE_MS = 2 * 60 * 60 * 1000;
    getBrewProgress()
      .then((saved) => {
        if (cancelled) return;
        const savedAgeMs = saved?.timestamp ? Date.now() - new Date(saved.timestamp).getTime() : Infinity;
        if (
          saved &&
          saved.recipeId === recipe.id &&
          saved.dose === dose &&
          saved.ratio === ratio &&
          saved.totalWater === totalWater &&
          savedAgeMs >= 0 &&
          savedAgeMs < MAX_RESUME_AGE_MS &&
          saved.currentStepIndex >= 0 &&
          saved.currentStepIndex < scaledSteps.length
        ) {
          setCurrentStepIndex(saved.currentStepIndex);
          setElapsedTotalSec(saved.elapsedTotalSec);
          setStepElapsedSec(saved.stepElapsedSec);
        } else if (saved && savedAgeMs >= MAX_RESUME_AGE_MS) {
          clearBrewProgress();
        }
        setProgressReady(true);
      })
      .catch(() => {
        if (!cancelled) setProgressReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [recipe.id, dose, ratio, totalWater, scaledSteps.length]);

  const handleCompleteBrew = useCallback(() => {
    if (soundEnabled) playFinishChime();
    triggerHaptic('heavy');
    if (timerRef.current) clearInterval(timerRef.current);
    clearBrewProgress();
    onFinishBrew({
      durationSec: elapsedTotalRef.current,
      theoreticalWater: totalWater,
    });
  }, [soundEnabled, onFinishBrew, totalWater]);

  const goToNextStep = useCallback(() => {
    if (soundEnabled) playStepChime();
    triggerHaptic('medium');

    if (currentStepIndex < scaledSteps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
      setStepElapsedSec(0);
    } else {
      handleCompleteBrew();
    }
  }, [soundEnabled, currentStepIndex, scaledSteps.length, handleCompleteBrew]);

  const goToPrevStep = () => {
    if (currentStepIndex > 0) {
      triggerHaptic('light');
      setCurrentStepIndex(prev => prev - 1);
      setStepElapsedSec(0);
    }
  };

  const handleCancelBrew = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    clearBrewProgress();
    onCancelBrew();
  };

  // Step-boundary logic lives OUTSIDE the state updater on purpose:
  // React StrictMode double-invokes state updaters in dev, which would
  // otherwise call goToNextStep() / handleCompleteBrew() twice and jump
  // the Finish screen twice. An effect keyed on stepElapsedSec fires once
  // per committed state change, so the side effects run exactly once.
  useEffect(() => {
    if (!isRunning) return;
    if (advanceMode === 'auto' && stepElapsedSec >= stepTotalSec) {
      if (currentStepIndex < scaledSteps.length - 1) {
        goToNextStep();
      } else {
        handleCompleteBrew();
      }
      return;
    }
    // Countdown Beep Audio Cues (last 3 seconds of pour, once per step-second)
    if (pourTargetSec > 3 && stepElapsedSec >= pourTargetSec - 3 && stepElapsedSec < pourTargetSec) {
      const beepKey = `${currentStepIndex}:${stepElapsedSec}`;
      if (lastBeepKeyRef.current !== beepKey) {
        lastBeepKeyRef.current = beepKey;
        if (soundEnabled) playCountdownBeep();
        triggerHaptic('light');
      }
    }
  }, [stepElapsedSec, isRunning, advanceMode, stepTotalSec, pourTargetSec, soundEnabled, currentStepIndex, scaledSteps.length, goToNextStep, handleCompleteBrew]);
  const previousStepTargetWeight = currentStepIndex > 0
    ? (scaledSteps[currentStepIndex - 1]?.targetWeight || 0)
    : 0;
  const currentTargetWeight = currentStep.targetWeight || totalWater;
  const currentWaterToAdd = Math.max(0, currentTargetWeight - previousStepTargetWeight);
  const stepPourRatio = pourTargetSec > 0 ? Math.min(1, stepElapsedSec / pourTargetSec) : 1;
  const liveEstimatedWeight = previousStepTargetWeight + currentWaterToAdd * stepPourRatio;
  const serverFillProgress = totalWater > 0 ? Math.min(1, liveEstimatedWeight / totalWater) : 0;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="w-full min-h-dvh h-full flex flex-col pb-3 pt-0 select-none font-sans text-[#f0eeeb] relative"
    >
      {/* Unified header + step indicator — single opaque block */}
      <motion.div variants={headerVariants} className="shrink-0 -mx-4 px-4 bg-[#0a0a08]">
        <div className="flex items-center justify-between py-2">
          <button
            onClick={handleCancelBrew}
            className="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center text-[#f0eeeb]/40 hover:text-white hover:bg-white/5 active:scale-90 transition-all duration-500"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
            title={t('brew.cancel')}
            aria-label={t('brew.cancel')}
          >
            <ChevronLeft className="w-6 h-6 stroke-[2]" />
          </button>

          <div className="text-center">
            <h2 className="text-sm font-extrabold text-[#f0eeeb] tracking-tight flex items-center gap-1.5 justify-center" style={{ fontFamily: 'var(--font-display)' }}>
              <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.7)]' : 'bg-amber-400 ring-4 ring-amber-400/30'}`} />
              <span>{language === 'zh' ? recipe.name : (recipe.nameEn || recipe.name)}</span>
            </h2>
            <div className="text-[10px] font-mono tracking-wider font-semibold">
              {isRunning ? (
                <span className="text-[#f0eeeb]/45">
                  {recipe.method} · {recipe.temp}°C
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold animate-pulse">
                  <Pause className="w-2.5 h-2.5 fill-amber-300" />
                  <span>{language === 'zh' ? '計時暫停中' : 'TIMER PAUSED'}</span>
                </span>
              )}
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.88 }}
            transition={SPRING_SNAPPY}
            onClick={() => setSoundEnabled(s => !s)}
            className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-[#f0eeeb]/50 hover:text-white transition-colors duration-200"
            title={soundEnabled ? t('brew.soundOn') : t('brew.soundMuted')}
            aria-label={soundEnabled ? t('brew.soundOn') : t('brew.soundMuted')}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-[#f0eeeb]/30" />}
          </motion.button>
        </div>

        <div className="border-t border-white/[0.04] pt-2 pb-2">
          <div className="flex gap-2">
            {scaledSteps.map((step, idx) => {
              const isCompleted = idx < currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              const stepProgressPercent = isCurrent
                ? Math.min(100, Math.round((stepElapsedSec / (step.durationSec || 30)) * 100))
                : isCompleted ? 100 : 0;
              const sLabel = language === 'zh' ? step.label : (step.labelEn || step.label);
              return (
                <div key={idx} className="flex-1 min-w-0">
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompleted ? 'bg-emerald-500'
                          : isCurrent ? isRunning
                            ? (step.type === 'drawdown' ? 'bg-gradient-to-r from-sky-500 to-sky-300 shadow-[0_0_6px_rgba(56,189,248,0.5)]' : 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-[0_0_6px_rgba(245,158,11,0.5)]')
                            : (step.type === 'drawdown' ? 'bg-sky-400' : 'bg-amber-400')
                          : 'bg-transparent'
                      }`}
                      style={{ width: `${stepProgressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono px-0.5 mt-1">
                    <span className={`truncate ${isCurrent ? (step.type === 'drawdown' ? 'text-sky-300 font-bold' : 'text-amber-300 font-bold') : isCompleted ? 'text-[#f0eeeb]/50' : 'text-[#f0eeeb]/30'}`}>{sLabel}</span>
                    <span className={`${isCurrent ? 'text-amber-400 font-bold' : 'text-[#f0eeeb]/30'}`}>{step.durationSec}s</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden -mx-4 px-4 pt-3 pb-2 space-y-3">
        {/* Step pill — inside scroll so it can never be covered by header */}
        <motion.div variants={stepIndicatorVariants} className="flex items-center justify-between px-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStepIndex}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-xs font-mono font-bold text-amber-300"
            >
              <span>{t('brew.step')} {(currentStepIndex + 1).toString().padStart(2, '0')} / {scaledSteps.length.toString().padStart(2, '0')}</span>
              <span className="text-amber-500/40">·</span>
              <span className="text-[#f0eeeb]/95">{language === 'zh' ? currentStep.label : (currentStep.labelEn || currentStep.label)}</span>
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center gap-1.5 text-xs font-mono text-[#f0eeeb]/70">
            <span>{language === 'zh' ? '累計' : 'Total'}</span>
            <span className={`font-bold tabular-nums ${isRunning ? 'text-amber-400' : 'text-amber-300'}`}>{formatTime(elapsedTotalSec)}</span>
          </div>
        </motion.div>
        <motion.div
          variants={timerCardVariants}
          onClick={() => !isRunning && setIsRunning(true)}
          className={`p-3.5 rounded-2xl transition-all duration-500 relative overflow-hidden ${
            !isRunning
              ? 'bg-gradient-to-b from-[#1e1914] to-[#12100d] border-2 border-amber-400/70 ring-4 ring-amber-500/15 cursor-pointer'
              : 'bg-gradient-to-b from-[#161411] to-[#100f0d] border border-white/[0.06]'
          }`}
          style={{
            transitionTimingFunction: 'var(--ease-spring)',
            boxShadow: !isRunning
              ? '0 8px 28px rgba(245, 158, 11, 0.16), inset 0 1px 0 rgba(255,248,235,0.08)'
              : '0 6px 20px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,248,235,0.05)',
          }}
        >
          {/* Paused Badge */}
          {!isRunning && (
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-[#0a0a08] font-mono text-[10px] font-black z-20">
              <Pause className="w-2.5 h-2.5 fill-[#0a0a08]" />
              <span>PAUSED · TAP TO RESUME</span>
            </div>
          )}

          <div className="flex items-center gap-3 relative z-10">
            {/* Left: Big Timer */}
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-mono font-medium flex items-center gap-1 mb-1">
                <Clock className={`w-3 h-3 ${!isRunning ? 'text-amber-300' : 'text-amber-400'}`} />
                <span className={!isRunning ? 'text-amber-300 font-bold' : 'text-[#f0eeeb]/45'}>
                  {!isRunning ? (language === 'zh' ? '已凍結' : 'FROZEN') : isPouring ? (language === 'zh' ? '注水計時' : 'POUR TIMER') : (language === 'zh' ? '步驟計時' : 'STEP TIMER')}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <div
                  className={`text-5xl sm:text-6xl font-black font-mono tracking-tighter tabular-nums leading-none transition-colors duration-300 ${
                    !isRunning ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  <span>{Math.floor(stepElapsedSec / 60)}</span>
                  <span className={`inline-block mx-0.5 ${isRunning ? 'animate-pulse text-amber-400/90' : 'text-amber-300/60'}`}>:</span>
                  <span>{(stepElapsedSec % 60).toString().padStart(2, '0')}</span>
                </div>
                {!isRunning && (
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded bg-amber-400 text-[#0a0a08] uppercase">PAUSE</span>
                )}
              </div>
            </div>

            {/* Right: Scale Target */}
            <div className="text-right shrink-0 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2 shadow-[inset_0_1px_0_rgba(255,248,235,0.06)]">
              <div className="text-[10px] text-amber-400/85 font-mono font-bold uppercase tracking-wider">{t('brew.scaleTarget')}</div>
              <div className="text-3xl font-black font-mono text-amber-300 leading-none mt-1 tabular-nums">
                {currentTargetWeight}<span className="text-sm font-bold text-amber-400/60 ml-0.5">g</span>
              </div>
              <div className="text-[11px] font-mono text-amber-400 font-bold mt-1 tabular-nums">
                +{currentWaterToAdd}g
              </div>
              <div className="text-[9px] text-[#f0eeeb]/35 font-mono mt-0.5">{recipe.targetTimeRange}</div>
            </div>
          </div>

          {/* Inline Action Line */}
          <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between relative z-10">
            <span className="text-xs font-bold flex items-center gap-1.5">
              {!isRunning ? (
                <span className="text-amber-300">{language === 'zh' ? '暫停中' : 'PAUSED'}</span>
              ) : isPouring ? (
                <span className="text-amber-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span>{language === 'zh' ? '注水' : 'POURING'} · {currentWaterToAdd}g → {currentTargetWeight}g · {formatTime(pourRemainingSec)}</span>
                </span>
              ) : isWaiting ? (
                <span className="text-sky-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                  <span>{language === 'zh' ? '滴濾中' : 'DRAWDOWN'} · {formatTime(waitRemainingSec)}</span>
                </span>
              ) : (
                <span className="text-emerald-400">
                  ✓ {language === 'zh' ? '本段完成' : 'STEP DONE'}
                  {isOvertime && overtimeSec > 0 ? ` · ${t('brew.overtime').replace('{time}', formatTime(overtimeSec))}` : ''}
                </span>
              )}
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-[#f0eeeb]/50 border border-white/[0.06]">
              {advanceMode === 'auto' ? 'AUTO' : 'MANUAL'}
            </span>
          </div>

          {/* Live bottom-edge progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/[0.04]">
            <div
              className={`h-full transition-all duration-500 ease-out ${
                !isRunning
                  ? 'bg-amber-400/60'
                  : isPouring
                  ? 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                  : isWaiting
                  ? 'bg-gradient-to-r from-sky-500 to-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.6)]'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, Math.round((stepElapsedSec / stepTotalSec) * 100))}%` }}
            />
          </div>
        </motion.div>

        {/* Live Illustrated Dripper & Pour Pattern Guide */}
        <motion.div variants={telemetryVariants}>
          <IllustratedDripper
            method={recipe.method}
            stepType={currentStep.type}
            pourStyle={language === 'zh' ? (currentStep.pourStyle || '輕柔同心圓注水') : (currentStep.pourStyleEn || 'Gentle concentric pour')}
            isRunning={isRunning}
            isPouring={isPouring}
            isWaiting={isWaiting}
            fillProgress={serverFillProgress}
          />
        </motion.div>

        {/* Up Next preview */}
        {nextStep && (
          <motion.div variants={telemetryVariants}>
            <div className="py-2 px-3 rounded-xl bg-[#0f0e0c] border border-white/[0.04] flex items-center gap-2 text-xs font-medium">
              <ChevronRight className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-[#f0eeeb]/50 shrink-0">{t('brew.upNext')}</span>
              <span className="text-[#f0eeeb]/85 font-semibold truncate">{language === 'zh' ? nextStep.label : (nextStep.labelEn || nextStep.label)}</span>
              {typeof nextStep.targetWeight === 'number' && (
                <span className="ml-auto font-mono text-amber-400 font-bold shrink-0">→ {nextStep.targetWeight}g</span>
              )}
            </div>
          </motion.div>
        )}

        {/* Flow Rate Telemetry — Collapsed by default, reference data */}
        <motion.div variants={telemetryVariants}>
          <button
            onClick={() => setShowFlowChart(f => !f)}
            className="w-full py-2 px-3 rounded-xl bg-[#0f0e0c] hover:bg-[#141311] border border-white/[0.04] flex items-center justify-between text-[11px] text-[#f0eeeb]/40 font-medium active:scale-[0.98] transition-all duration-500 mb-1.5"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>{language === 'zh' ? '流速遙測' : 'Flow Rate Telemetry'}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono font-bold border border-amber-500/20">
                {isRunning ? (isPouring ? (language === 'zh' ? '注水中' : 'Pouring') : (language === 'zh' ? '等待中' : 'Ready')) : (language === 'zh' ? '暫停' : 'Paused')}
              </span>
            </div>
            <ChevronRight className={`w-3.5 h-3.5 text-[#f0eeeb]/30 transition-transform duration-500 ${showFlowChart ? 'rotate-90' : ''}`} />
          </button>
          <AnimatePresence>
            {showFlowChart && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <BrewFlowChart
                  stepElapsedSec={stepElapsedSec}
                  stepTotalSec={stepTotalSec}
                  pourTargetSec={pourTargetSec}
                  waterToAdd={currentWaterToAdd}
                  isPouring={isPouring}
                  isWaiting={isWaiting}
                  isRunning={isRunning}
                  stepIndex={currentStepIndex}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

      </div>

      {/* Viewport Anchored Bottom Controls — Fixed at bottom, never scrolls */}
      <motion.div variants={bottomControlsVariants} className="space-y-2 pt-2 shrink-0">
        {/* Large Primary Action Button */}
          <button
            onClick={() => {
              if (!isRunning) {
                setIsRunning(true);
              } else {
                goToNextStep();
              }
            }}
            className={`w-full py-3.5 rounded-full font-black text-base tracking-wide active:scale-[0.98] transition-all duration-500 flex items-center justify-center gap-2 min-h-[50px] ${
              !isRunning
                ? 'bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-[#0a0a08] ring-4 ring-amber-400/30 animate-pulse'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-[#0a0a08]'
            }`}
            style={{ transitionTimingFunction: 'var(--ease-spring)', boxShadow: !isRunning ? '0 4px 24px rgba(245, 158, 11, 0.3)' : '0 4px 16px rgba(245, 158, 11, 0.25)' }}
          >
          {!isRunning ? (
            <>
              <Play className="w-5 h-5 fill-[#0a0a08] stroke-none" />
              <span>{language === 'zh' ? `繼續 · ${formatTime(isPouring ? pourRemainingSec : waitRemainingSec)}` : `Resume · ${formatTime(isPouring ? pourRemainingSec : waitRemainingSec)}`}</span>
            </>
          ) : isPouring ? (
            <>
              <Droplets className="w-4 h-4 fill-current stroke-[2.5]" />
              <span>{t('brew.pourCapsule').replace('{time}', formatTime(pourRemainingSec))}</span>
            </>
          ) : isWaiting ? (
            <>
              <Clock className="w-4 h-4 stroke-[2.5]" />
              <span>{t('brew.waitCapsule').replace('{time}', formatTime(waitRemainingSec))}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 stroke-[2.5]" />
              <span>{currentStepIndex === scaledSteps.length - 1 ? t('brew.finishCapsule') : t('brew.nextCapsule')}</span>
            </>
          )}
        </button>

        {/* 3 Compact Secondary Controls */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={goToPrevStep}
            disabled={currentStepIndex === 0}
            className="py-2.5 px-2 rounded-xl bg-[#0f0e0c] hover:bg-[#141311] border border-white/[0.04] text-[#f0eeeb]/70 disabled:opacity-30 text-xs font-bold tracking-wide active:scale-95 transition-all duration-500 flex items-center justify-center"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            {t('brew.prevStep')}
          </button>

          <button
            onClick={() => setIsRunning(r => !r)}
            className={`py-2.5 px-2 rounded-xl border text-xs font-bold tracking-wide active:scale-95 transition-all duration-500 flex items-center justify-center gap-1.5 ${
              !isRunning
                ? 'bg-amber-400 text-[#0a0a08] border-amber-300 ring-2 ring-amber-400/40 font-black'
                : 'bg-[#0f0e0c] hover:bg-[#141311] border-white/[0.04] text-[#f0eeeb]/80'
            }`}
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#f0eeeb]/80 fill-[#f0eeeb]/80" />
                <span>{t('brew.pause')}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-[#0a0a08] stroke-none" />
                <span>{t('brew.resume')}</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              setStepElapsedSec(0);
              setIsRunning(true);
            }}
            className="py-2.5 px-2 rounded-xl bg-[#0f0e0c] hover:bg-[#141311] border border-white/[0.04] text-[#f0eeeb]/70 text-xs font-bold tracking-wide active:scale-95 transition-all duration-500 flex items-center justify-center gap-1"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#f0eeeb]/40" />
            <span>{t('brew.restartStep')}</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
