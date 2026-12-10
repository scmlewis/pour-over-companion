import { useState, useEffect, useCallback } from 'react';
import { Recipe, BrewLogEntry, AppView, BeanInfo, AppliedAdjustment, RecipeStep } from './types';
import defaultRecipesData from './data/recipes.json';
import {
  getAllBrewLogs,
  getAllCustomRecipes,
  getAllCustomBeans,
  deleteBrewLog,
  saveCustomBean,
  deleteCustomBean,
} from './utils/db';
import { scaleRecipeSteps, translateGrindOffset } from './utils/recipeScaling';
import { HomeScreen } from './components/HomeScreen';
import { BeanCellarScreen } from './components/BeanCellarScreen';
import { BaristaLabScreen } from './components/BaristaLabScreen';
import { MethodSelector } from './components/MethodSelector';
import { RecipeDetailScreen } from './components/RecipeDetailScreen';
import { PrepChecklist } from './components/PrepChecklist';
import { BrewScreen } from './components/BrewScreen';
import { FinishScreen } from './components/FinishScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { BrewLogDetailModal } from './components/BrewLogDetailModal';
import { CustomRecipeModal } from './components/CustomRecipeModal';
import { OnboardingScreen } from './components/OnboardingScreen';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { pageTransitionVariants } from './utils/motion';

const VIEW_DEPTH: Record<AppView, number> = {
  home: 0,
  lab: 1,
  beans: 1,
  methods: 1,
  history: 1,
  'recipe-detail': 2,
  'custom-recipe': 2,
  prep: 3,
  brew: 4,
  finish: 5,
};

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [navDirection, setNavDirection] = useState<number>(0);

  const navigateTo = useCallback((nextView: AppView) => {
    setCurrentView((prev) => {
      const prevDepth = VIEW_DEPTH[prev] ?? 0;
      const nextDepth = VIEW_DEPTH[nextView] ?? 0;
      setNavDirection(nextDepth > prevDepth ? 1 : nextDepth < prevDepth ? -1 : 0);
      return nextView;
    });
  }, []);
  const [allRecipes, setAllRecipes] = useState<Recipe[]>(defaultRecipesData as Recipe[]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe>(defaultRecipesData[0] as Recipe);
  const [scannedBean, setScannedBean] = useState<BeanInfo | null>(null);
  const [appliedAdjustment, setAppliedAdjustment] = useState<AppliedAdjustment | null>(null);

  const [brewConfig, setBrewConfig] = useState<{
    dose: number;
    ratio: string;
    totalWater: number;
    grind: string;
    temp: number;
    scaledSteps: RecipeStep[];
    advanceMode: 'auto' | 'manual';
  }>({
    dose: 18,
    ratio: '1:15.5',
    totalWater: 280,
    grind: '中幼研磨',
    temp: (defaultRecipesData[0] as Recipe).temp,
    scaledSteps: (defaultRecipesData[0] as Recipe).steps,
    advanceMode: 'manual',
  });

  const [completedDurationSec, setCompletedDurationSec] = useState<number>(0);
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);
  const [customBeans, setCustomBeans] = useState<BeanInfo[]>([]);
  const [editingLog, setEditingLog] = useState<BrewLogEntry | null>(null);
  const [showCustomModal, setShowCustomModal] = useState<boolean>(false);

  const ONBOARDING_KEY = 'hand_drip_onboarding_complete';
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return !localStorage.getItem(ONBOARDING_KEY);
    }
    return false;
  });

  const handleOnboardingComplete = () => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setShowOnboarding(false);
  };

  const loadData = useCallback(async () => {
    const [storedLogs, customRecipes, storedBeans] = await Promise.all([
      getAllBrewLogs(),
      getAllCustomRecipes(),
      getAllCustomBeans(),
    ]);
    setLogs(storedLogs);
    setCustomBeans(storedBeans);

    const combined = [...(defaultRecipesData as Recipe[])];
    const extraCustom: Recipe[] = [];
    customRecipes.forEach(custom => {
      const existingIdx = combined.findIndex(r => r.id === custom.id);
      if (existingIdx >= 0) {
        combined[existingIdx] = custom;
      } else {
        extraCustom.push(custom);
      }
    });
    setAllRecipes([...extraCustom.reverse(), ...combined]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateBrewConfigForRecipe = (recipe: Recipe, overrides?: Partial<{
    dose: number;
    ratio: string;
    totalWater: number;
    grind: string;
    temp: number;
    bloomSecOffset: number;
  }>) => {
    const dose = overrides?.dose ?? recipe.dose;
    const ratio = overrides?.ratio ?? recipe.ratio;
    const totalWater = overrides?.totalWater ?? recipe.water;
    const grind = overrides?.grind ?? recipe.grind;
    const temp = overrides?.temp ?? recipe.temp;
    const bloomSecOffset = overrides?.bloomSecOffset ?? 0;
    setBrewConfig({
      dose,
      ratio,
      totalWater,
      grind,
      temp,
      scaledSteps: scaleRecipeSteps(recipe.steps, recipe.water, totalWater, bloomSecOffset),
      advanceMode: 'manual',
    });
  };

  const handleBeanIdentified = (bean: BeanInfo) => {
    setScannedBean(bean);
    setAppliedAdjustment(null);
    const recommended = allRecipes.find(r => r.id === bean.recommendedRecipeId) || allRecipes[0];
    setSelectedRecipe(recommended);
    updateBrewConfigForRecipe(recommended);
    navigateTo('recipe-detail');
  };

  const handleSaveBean = async (bean: BeanInfo) => {
    await saveCustomBean(bean);
    await loadData();
    setScannedBean(bean);
  };

  const handleDeleteBean = async (id: string) => {
    await deleteCustomBean(id);
    await loadData();
    if (scannedBean?.id === id) {
      setScannedBean(null);
    }
  };

  const handleBrewWithBean = (bean: BeanInfo) => {
    setScannedBean(bean);
    setAppliedAdjustment(null);
    const targetRecipe = allRecipes.find(r => r.id === bean.recommendedRecipeId) || allRecipes[0];
    setSelectedRecipe(targetRecipe);
    updateBrewConfigForRecipe(targetRecipe);
    navigateTo('recipe-detail');
  };

  const handleSelectRecipe = (recipe: Recipe) => {
    setAppliedAdjustment(null);
    setSelectedRecipe(recipe);
    updateBrewConfigForRecipe(recipe);
  };

  const handleContinueToDetail = (recipe: Recipe) => {
    setAppliedAdjustment(null);
    setSelectedRecipe(recipe);
    updateBrewConfigForRecipe(recipe);
    navigateTo('recipe-detail');
  };

  const handleDirectStartBrew = (recipe?: Recipe) => {
    const target = recipe || selectedRecipe;
    setAppliedAdjustment(null);
    setSelectedRecipe(target);
    updateBrewConfigForRecipe(target);
    navigateTo('prep');
  };

  const handleUseRecipe = (overrides?: { dose: number; ratio: string; totalWater: number }) => {
    if (overrides) {
      updateBrewConfigForRecipe(selectedRecipe, {
        ...overrides,
        grind: brewConfig.grind,
        temp: brewConfig.temp,
        bloomSecOffset: appliedAdjustment?.bloomSecOffset ?? 0,
      });
    }
    navigateTo('prep');
  };

  const handleStartBrewing = (advanceMode: 'auto' | 'manual') => {
    setBrewConfig(prev => ({
      ...prev,
      advanceMode,
    }));
    navigateTo('brew');
  };

  const handleFinishBrew = (meta: { durationSec: number; theoreticalWater: number }) => {
    setCompletedDurationSec(meta.durationSec);
    navigateTo('finish');
  };

  const handleSavedToHistory = async (newLog: BrewLogEntry) => {
    setLogs(prev => [newLog, ...prev.filter(l => l.id !== newLog.id)]);
    setAppliedAdjustment(null);
    navigateTo('history');
  };

  const handleEvaluateImmediately = async (newLog: BrewLogEntry) => {
    setLogs(prev => [newLog, ...prev.filter(l => l.id !== newLog.id)]);
    setEditingLog(newLog);
    navigateTo('history');
  };

  const handleApplyAdjustment = (adjustment: AppliedAdjustment, recipeId: string) => {
    const targetRecipe = allRecipes.find(r => r.id === recipeId) || allRecipes[0];
    setSelectedRecipe(targetRecipe);
    // Apply the dial-in suggestion to the next brew's parameters so the
    // "Apply & Prep Next Brew" action actually changes what gets brewed.
    const overrides: Parameters<typeof updateBrewConfigForRecipe>[1] = {};
    if (adjustment.doseOffset != null) overrides.dose = Math.max(5, targetRecipe.dose + adjustment.doseOffset);
    if (adjustment.ratio) {
      overrides.ratio = adjustment.ratio;
      const mult = parseFloat(adjustment.ratio.replace('1:', ''));
      if (!Number.isNaN(mult) && mult > 0) {
        overrides.totalWater = Math.round((overrides.dose ?? targetRecipe.dose) * mult);
      }
    }
    if (adjustment.waterOffset != null) {
      overrides.totalWater = Math.max(50, (overrides.totalWater ?? targetRecipe.water) + adjustment.waterOffset);
    }
    if (adjustment.tempOffset != null) overrides.temp = targetRecipe.temp + adjustment.tempOffset;
    if (adjustment.grindOffset != null) {
      overrides.grind = translateGrindOffset(targetRecipe.grind, adjustment.grindOffset);
    }
    if (adjustment.bloomSecOffset != null) {
      overrides.bloomSecOffset = adjustment.bloomSecOffset;
    }
    updateBrewConfigForRecipe(targetRecipe, overrides);
    setAppliedAdjustment(adjustment);
    setEditingLog(null);
    navigateTo('recipe-detail');
  };

  const handleDeleteLog = async (id: string) => {
    await deleteBrewLog(id);
    setLogs(prev => prev.filter(l => l.id !== id));
    if (editingLog && editingLog.id === id) {
      setEditingLog(null);
    }
  };

  const handleReBrew = (log: BrewLogEntry) => {
    const targetRecipe = allRecipes.find(r => r.id === log.recipeId) || allRecipes[0];
    setAppliedAdjustment(null);
    setSelectedRecipe(targetRecipe);
    updateBrewConfigForRecipe(targetRecipe, {
      dose: log.dose,
      ratio: log.ratio,
      totalWater: log.water,
      grind: log.grind,
      temp: log.temp,
    });
    navigateTo('prep');
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'instant' });

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-[100dvh] bg-transparent text-[#f0eeeb] flex flex-col items-center font-sans">
      <AnimatePresence>
        {showOnboarding && (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 bg-[#0a0a08] flex justify-center overflow-y-auto"
          >
            <div className="w-full max-w-md mx-auto">
              <OnboardingScreen onComplete={handleOnboardingComplete} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <main className="w-full max-w-md mx-auto px-4 flex-1 flex flex-col">
        <AnimatePresence mode="wait" custom={navDirection}>
          {currentView === 'home' && (
            <motion.div
              key="home"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
              style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
              <HomeScreen
                logs={logs}
                selectedRecipe={selectedRecipe}
                allRecipes={allRecipes}
                customBeans={customBeans}
                onSelectRecipe={handleSelectRecipe}
                onScan={() => navigateTo('beans')}
                onBrowseMethods={() => navigateTo('methods')}
                onViewHistory={() => navigateTo('history')}
                onOpenLab={() => navigateTo('lab')}
                onStartBrew={handleDirectStartBrew}
                onCreateRecipe={() => setShowCustomModal(true)}
                onSelectBeanDirectly={handleBeanIdentified}
                onRefreshBeans={loadData}
              />
            </motion.div>
          )}

          {currentView === 'lab' && (
            <motion.div
              key="lab"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <BaristaLabScreen
                onBack={() => navigateTo('home')}
                onGoToRecipes={() => navigateTo('methods')}
              />
            </motion.div>
          )}

          {(currentView === 'beans') && (
            <motion.div
              key="beans"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <BeanCellarScreen
                activeBean={scannedBean}
                customBeans={customBeans}
                onBack={() => navigateTo('home')}
                onSelectBean={(bean) => setScannedBean(bean)}
                onSaveBean={handleSaveBean}
                onDeleteBean={handleDeleteBean}
                onBrewWithBean={handleBrewWithBean}
              />
            </motion.div>
          )}

          {currentView === 'methods' && (
            <motion.div
              key="methods"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <MethodSelector
                recipes={allRecipes}
                selectedRecipe={selectedRecipe}
                onBack={() => navigateTo('home')}
                onSelectRecipe={handleSelectRecipe}
                onContinue={handleContinueToDetail}
                onCreateCustomRecipe={() => setShowCustomModal(true)}
              />
            </motion.div>
          )}

          {currentView === 'recipe-detail' && (
            <motion.div
              key="recipe-detail"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <RecipeDetailScreen
                recipe={{
                  ...selectedRecipe,
                  dose: brewConfig.dose,
                  ratio: brewConfig.ratio,
                  water: brewConfig.totalWater,
                  grind: brewConfig.grind,
                  temp: brewConfig.temp,
                }}
                beanInfo={scannedBean}
                appliedAdjustment={appliedAdjustment}
                onBack={() => navigateTo('methods')}
                onChooseOtherMethod={() => navigateTo('methods')}
                onUseRecipe={handleUseRecipe}
              />
            </motion.div>
          )}

          {currentView === 'prep' && (
            <motion.div
              key="prep"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <PrepChecklist
                recipe={{ ...selectedRecipe, temp: brewConfig.temp }}
                dose={brewConfig.dose}
                ratio={brewConfig.ratio}
                totalWater={brewConfig.totalWater}
                grind={brewConfig.grind}
                scaledSteps={brewConfig.scaledSteps}
                onBack={() => navigateTo('recipe-detail')}
                onStartBrew={handleStartBrewing}
              />
            </motion.div>
          )}

          {currentView === 'brew' && (
            <motion.div
              key="brew"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <BrewScreen
                recipe={{ ...selectedRecipe, temp: brewConfig.temp }}
                dose={brewConfig.dose}
                ratio={brewConfig.ratio}
                totalWater={brewConfig.totalWater}
                grind={brewConfig.grind}
                scaledSteps={brewConfig.scaledSteps}
                advanceMode={brewConfig.advanceMode}
                onFinishBrew={handleFinishBrew}
                onCancelBrew={() => navigateTo('prep')}
              />
            </motion.div>
          )}

          {currentView === 'finish' && (
            <motion.div
              key="finish"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
              style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
              <FinishScreen
                recipe={{ ...selectedRecipe, temp: brewConfig.temp }}
                dose={brewConfig.dose}
                ratio={brewConfig.ratio}
                totalWater={brewConfig.totalWater}
                grind={brewConfig.grind}
                durationSec={completedDurationSec}
                beanInfo={scannedBean}
                onSaved={handleSavedToHistory}
                onEvaluateNow={handleEvaluateImmediately}
              />
            </motion.div>
          )}

          {currentView === 'history' && (
            <motion.div
              key="history"
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationComplete={scrollToTop}
              className="flex-1 flex flex-col"
            >
              <HistoryScreen
                logs={logs}
                onBack={() => navigateTo('home')}
                onSelectLogForEval={(log) => setEditingLog(log)}
                onRefreshLogs={loadData}
                onDeleteLog={handleDeleteLog}
                onReBrew={handleReBrew}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {editingLog && (
          <BrewLogDetailModal
            key="log-detail-modal"
            logEntry={editingLog}
            onClose={() => setEditingLog(null)}
            onApplyToNextBrew={handleApplyAdjustment}
            onSave={(updated) => {
              setLogs(prev => prev.map(l => l.id === updated.id ? updated : l));
              setEditingLog(null);
            }}
            onDelete={handleDeleteLog}
          />
        )}

        {showCustomModal && (
          <CustomRecipeModal
            key="custom-recipe-modal"
            onClose={() => setShowCustomModal(false)}
            onSaved={(newRecipe) => {
              setAllRecipes(prev => [newRecipe, ...prev]);
              setSelectedRecipe(newRecipe);
              updateBrewConfigForRecipe(newRecipe);
              setShowCustomModal(false);
              navigateTo('recipe-detail');
            }}
          />
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
