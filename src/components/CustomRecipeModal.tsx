import React, { useState } from 'react';
import { Recipe, BrewMethod, RecipeStep, StepType } from '../types';
import { X, Plus, Trash2, Check } from 'lucide-react';
import { saveCustomRecipe } from '../utils/db';
import { useLanguage } from '../utils/i18n';
import { useModalA11y } from '../utils/useModalA11y';
import { grindSizes } from '../data/grindSizes';

interface CustomRecipeModalProps {
  onClose: () => void;
  onSaved: (recipe: Recipe) => void;
}

const METHODS: BrewMethod[] = ['V60', 'Chemex', 'AeroPress', 'Kalita Wave', 'Origami', 'Custom'];
const STEP_TYPES: StepType[] = ['bloom', 'pour', 'drawdown', 'rinse', 'stir', 'press', 'rest'];

const STEP_TYPE_LABELS: Record<StepType, { zh: string; en: string }> = {
  bloom: { zh: '\u60b6\u84b8', en: 'Bloom' },
  pour: { zh: '\u6ce8\u6c34', en: 'Pour' },
  drawdown: { zh: '\u6ef4\u6ffe', en: 'Drawdown' },
  rinse: { zh: '\u6c96\u6d17', en: 'Rinse' },
  stir: { zh: '\u651f\u62cc', en: 'Stir' },
  press: { zh: '\u58d3\u6ffe', en: 'Press' },
  rest: { zh: '\u975c\u7f6e', en: 'Rest' },
};

const EQUIPMENT: Record<string, { zh: string[]; en: string[] }> = {
  V60: {
    zh: ['V60 \u6ffe\u676f', '\u6ffe\u7d19', '\u5206\u4eab\u58fa', '\u96fb\u5b50\u78c5', '\u624b\u6c96\u58fa'],
    en: ['V60 Dripper', 'Paper Filter', 'Carafe', 'Scale', 'Gooseneck Kettle'],
  },
  Origami: {
    zh: ['Origami \u6ffe\u676f', '\u6ffe\u7d19', '\u5206\u4eab\u58fa', '\u96fb\u5b50\u78c5', '\u624b\u6c96\u58fa'],
    en: ['Origami Dripper', 'Paper Filter', 'Carafe', 'Scale', 'Gooseneck Kettle'],
  },
  Chemex: {
    zh: ['Chemex \u58fa', 'Chemex \u6ffe\u7d19', '\u96fb\u5b50\u78c5', '\u624b\u6c96\u58fa'],
    en: ['Chemex Carafe', 'Chemex Filter', 'Scale', 'Gooseneck Kettle'],
  },
  'Kalita Wave': {
    zh: ['Kalita Wave \u6ffe\u676f', '\u86cb\u7cd5\u6ffe\u7d19', '\u5206\u4eab\u58fa', '\u96fb\u5b50\u78c5', '\u624b\u6c96\u58fa'],
    en: ['Kalita Wave Dripper', 'Wave Filter', 'Carafe', 'Scale', 'Gooseneck Kettle'],
  },
  AeroPress: {
    zh: ['AeroPress', '\u6ffe\u7d19', '\u676f\u5b50', '\u96fb\u5b50\u78c5', '\u624b\u6c96\u58fa'],
    en: ['AeroPress', 'Paper Filter', 'Mug', 'Scale', 'Gooseneck Kettle'],
  },
};

function defaultSteps(language: 'zh' | 'en'): RecipeStep[] {
  const zh = language === 'zh';
  const base: RecipeStep[] = [
    { type: 'bloom', durationSec: 35, pourDurationSec: 15, label: '\u60b6\u84b8\u6ce8\u6c34', labelEn: 'Bloom', actionText: '\u73fe\u5728\u6ce8\u6c34', actionTextEn: 'Pour Now', targetWeight: 45, waterToAdd: 45, pourStyle: '\u4e2d\u5fc3\u5411\u5916\u5747\u52fb\u7e5e\u5708 45g\u3002', pourStyleEn: 'Even spiral pour from center out, 45g.' },
    { type: 'pour', durationSec: 40, pourDurationSec: 25, label: '\u4e3b\u8981\u6ce8\u6c34', labelEn: 'Main Pour', actionText: '\u73fe\u5728\u6ce8\u6c34', actionTextEn: 'Pour Now', targetWeight: 160, waterToAdd: 115, pourStyle: '\u7a69\u5b9a\u7e5e\u5708\u6ce8\u6c34\u81f3 160g\u3002', pourStyleEn: 'Steady spiral pour to 160g.' },
    { type: 'pour', durationSec: 40, pourDurationSec: 20, label: '\u5c3e\u6bb5\u6ce8\u6c34', labelEn: 'Final Pour', actionText: '\u73fe\u5728\u6ce8\u6c34', actionTextEn: 'Pour Now', targetWeight: 270, waterToAdd: 110, pourStyle: '\u4e2d\u5fc3\u6ce8\u6c34\u81f3 270g\u3002', pourStyleEn: 'Center pour to 270g.' },
    { type: 'drawdown', durationSec: 35, pourDurationSec: 0, label: '\u6ef4\u6ffe\u5b8c\u6210', labelEn: 'Drawdown', actionText: '\u505c\u6b62\u6ce8\u6c34\uff0c\u7b49\u5f85', actionTextEn: 'Stop pouring, wait', targetWeight: 270, waterToAdd: 0, pourStyle: '\u7b49\u5f85\u6db2\u9762\u5b8c\u5168\u6ffe\u4e7e\u3002', pourStyleEn: 'Wait for full drain.' },
  ];
  return base.map(s => ({ ...s, label: zh ? s.label : s.labelEn || s.label }));
}

function formatRange(totalSec: number): string {
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const low = Math.max(30, totalSec - 15);
  return `${fmt(low)}\u2013${fmt(totalSec + 15)}`;
}

export const CustomRecipeModal: React.FC<CustomRecipeModalProps> = ({
  onClose,
  onSaved,
}) => {
  const { language } = useLanguage();
  const zh = language === 'zh';
  const dialogRef = useModalA11y(onClose);

  const [name, setName] = useState<string>(zh ? '\u81ea\u8a02\u624b\u6c96\u914d\u65b9' : 'Custom Pour Recipe');
  const [method, setMethod] = useState<BrewMethod>('V60');
  const [dose, setDose] = useState<number>(18);
  const [temp, setTemp] = useState<number>(92);
  const [grind, setGrind] = useState<string>('\u4e2d\u5e7c\u7814\u78e8');
  const [steps, setSteps] = useState<RecipeStep[]>(() => defaultSteps(language));
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const totalWater = steps.reduce((max, s) => Math.max(max, s.targetWeight ?? 0), 0);
  const computedRatio = dose > 0 && totalWater > 0 ? `1:${(totalWater / dose).toFixed(1).replace(/\.0$/, '')}` : '--';
  const totalSeconds = steps.reduce((sum, s) => sum + (s.durationSec || 0), 0);

  const addStep = () => {
    const lastTarget = steps[steps.length - 1]?.targetWeight || 200;
    setSteps(prev => [
      ...prev,
      {
        type: 'pour',
        durationSec: 30,
        pourDurationSec: 15,
        label: zh ? `\u7b2c ${prev.length + 1} \u6bb5\u6ce8\u6c34` : `Pour Stage ${prev.length + 1}`,
        labelEn: `Pour Stage ${prev.length + 1}`,
        actionText: '\u73fe\u5728\u6ce8\u6c34',
        actionTextEn: 'Pour Now',
        targetWeight: lastTarget + 50,
        waterToAdd: 50,
        pourStyle: '\u7a69\u5b9a\u7e5e\u5708\u6ce8\u6c34\u3002',
        pourStyleEn: 'Steady spiral pour.',
      },
    ]);
  };

  const removeStep = (index: number) => {
    if (steps.length <= 1) return;
    setSteps(prev => prev.filter((_, idx) => idx !== index));
  };

  const updateStep = (index: number, updates: Partial<RecipeStep>) => {
    setSteps(prev => prev.map((step, idx) => (idx === index ? { ...step, ...updates } : step)));
  };

  const validate = (): string[] => {
    const found: string[] = [];
    if (!name.trim()) found.push(zh ? '\u8acb\u8f38\u5165\u98df\u8b5c\u540d\u7a31' : 'Enter a recipe name');
    if (!(dose > 0)) found.push(zh ? '\u7c89\u91cf\u9808\u5927\u65bc 0' : 'Dose must be greater than 0');
    if (temp < 60 || temp > 100) found.push(zh ? '\u6c34\u6eab\u9808\u5728 60\u2013100\u00b0C' : 'Water temp must be 60\u2013100\u00b0C');
    if (steps.some(s => !(s.durationSec > 0))) found.push(zh ? '\u6bcf\u500b\u6b65\u9a5f\u7684\u79d2\u6578\u9808\u5927\u65bc 0' : 'Every step needs a duration above 0s');
    let prev = 0;
    for (const s of steps) {
      const target = s.targetWeight ?? prev;
      if (target < prev) {
        found.push(zh ? '\u78c5\u91cd\u76ee\u6a19\u4e0d\u53ef\u4f4e\u65bc\u524d\u4e00\u6b65' : 'Scale targets cannot go below the previous step');
        break;
      }
      prev = target;
    }
    if (!(totalWater > 0)) found.push(zh ? '\u81f3\u5c11\u9700\u8981\u4e00\u500b\u78c5\u91cd\u76ee\u6a19' : 'Add at least one scale target');
    return found;
  };

  const handleSave = async () => {
    const found = validate();
    setErrors(found);
    if (found.length > 0 || isSaving) return;
    setIsSaving(true);

    let prevTarget = 0;
    const normalizedSteps: RecipeStep[] = steps.map(step => {
      const target = Math.max(prevTarget, step.targetWeight ?? prevTarget);
      const added = Math.max(0, target - prevTarget);
      prevTarget = target;
      const pourDuration = step.type === 'drawdown' || added === 0
        ? 0
        : Math.min(step.pourDurationSec ?? Math.min(25, step.durationSec), step.durationSec);
      return { ...step, targetWeight: target, waterToAdd: added, pourDurationSec: pourDuration };
    });

    const equipment = EQUIPMENT[method] ?? EQUIPMENT.V60;

    const newRecipe: Recipe = {
      id: `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      nameEn: name.trim(),
      method,
      dose,
      water: totalWater,
      ratio: computedRatio,
      temp,
      grind,
      grindEn: grindSizes[grind]?.labelEn,
      stagesCount: normalizedSteps.filter(s => s.type === 'bloom' || s.type === 'pour').length,
      targetTimeRange: formatRange(totalSeconds),
      source: '\u81ea\u8a02\u914d\u65b9',
      sourceEn: 'Custom Recipe',
      reason: '\u81ea\u8a02\u591a\u6bb5\u6ce8\u6c34\u8403\u53d6\u6d41\u7a0b\uff0c\u63d0\u4f9b\u500b\u4eba\u5316\u98a8\u5473\u8abf\u6821\u3002',
      reasonEn: 'Custom multi-stage pour extraction for personalized flavor tuning.',
      equipment: equipment.zh,
      equipmentEn: equipment.en,
      prep: [
        `\u5c07\u6c34\u52a0\u71b1\u81f3 ${temp}\u00b0C`,
        `\u91cf\u597d ${dose}g \u5496\u5561\u8c46\u4e26\u7814\u78e8\u70ba ${grind}`,
        '\u6c96\u6d17\u6ffe\u7d19\u4e26\u9810\u71b1\u58fa\u8eab',
        '\u5012\u8d70\u6c96\u6d17\u7528\u6c34',
        '\u52a0\u5165\u5496\u5561\u7c89\u4e26\u6574\u5e73\u7c89\u5e8a',
        '\u653e\u4e0a\u96fb\u5b50\u78c5\u4e26\u6b78\u96f6',
      ],
      prepEn: [
        `Heat water to ${temp}\u00b0C`,
        `Weigh ${dose}g of coffee and grind ${grindSizes[grind]?.labelEn?.toLowerCase() ?? grind}`,
        'Rinse the filter and preheat the vessel',
        'Discard the rinse water',
        'Add grounds and level the bed',
        'Place on the scale and tare',
      ],
      steps: normalizedSteps,
      isCustom: true,
    };

    await saveCustomRecipe(newRecipe);
    setIsSaving(false);
    onSaved(newRecipe);
  };

  const inputBase = 'w-full px-3 py-2 rounded-xl bg-[#0f0e0c] border border-white/[0.04] text-xs text-[#f0eeeb]/80 focus:outline-none focus:border-amber-400';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={zh ? '\u81ea\u8a02\u624b\u6c96\u98df\u8b5c' : 'Custom Pour Recipe'}
        tabIndex={-1}
        className="outline-none bg-[#141311] border border-white/[0.06] rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in duration-150 select-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black text-white font-sans">
              {zh ? '\u81ea\u8a02\u624b\u6c96\u98df\u8b5c' : 'Custom Pour Recipe'}
            </h2>
            <p className="text-xs eyebrow">
              {zh ? '\u8a2d\u5b9a\u5c08\u5c6c\u7684\u6ce8\u6c34\u6bb5\u6578\u3001\u76ee\u6a19\u91cd\u91cf\u8207\u7bc0\u594f' : 'Set your custom pour stages, target weights & rhythm'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={zh ? '\u95dc\u9589' : 'Close'}
            className="p-1.5 rounded-xl bg-[#0f0e0c] border border-white/[0.06] text-[#f0eeeb]/40 hover:text-[#f0eeeb]/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Basic Fields */}
        <div className="space-y-3">
          <div>
            <label htmlFor="cr-name" className="text-xs font-bold text-[#f0eeeb]/40 block mb-1">{zh ? '\u98df\u8b5c\u540d\u7a31' : 'Recipe Name'}</label>
            <input
              id="cr-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={zh ? '\u4f8b\u5982\uff1a3\u6bb5\u9ad8\u751c\u611f\u624b\u6c96' : 'e.g. 3-pour sweet V60'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0f0e0c] border border-white/[0.04] text-xs text-white focus:outline-none focus:border-amber-400 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cr-method" className="text-xs font-bold text-[#f0eeeb]/40 block mb-1">{zh ? '\u6c96\u716e\u5668\u5177' : 'Brewer'}</label>
              <select
                id="cr-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as BrewMethod)}
                className={inputBase}
              >
                {METHODS.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <span className="text-xs font-bold text-[#f0eeeb]/40 block mb-1">{zh ? '\u7c89\u6c34\u6bd4 (\u81ea\u52d5\u8a08\u7b97)' : 'Ratio (auto)'}</span>
              <div className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/[0.04] text-xs text-amber-400 font-mono font-bold flex items-center justify-between">
                <span>{computedRatio}</span>
                <span className="text-[#f0eeeb]/40 font-normal">{totalWater}g</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="cr-dose" className="text-xs font-bold text-[#f0eeeb]/40 block mb-1">{zh ? '\u7c89\u91cf (g)' : 'Dose (g)'}</label>
              <input
                id="cr-dose"
                type="number"
                inputMode="decimal"
                min="1"
                value={dose}
                onChange={(e) => setDose(Number(e.target.value))}
                className={`${inputBase} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="cr-temp" className="text-xs font-bold text-[#f0eeeb]/40 block mb-1">{zh ? '\u6c34\u6eab (\u00b0C)' : 'Temp (\u00b0C)'}</label>
              <input
                id="cr-temp"
                type="number"
                inputMode="decimal"
                value={temp}
                onChange={(e) => setTemp(Number(e.target.value))}
                className={`${inputBase} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="cr-grind" className="text-xs font-bold text-[#f0eeeb]/40 block mb-1">{zh ? '\u7814\u78e8\u5ea6' : 'Grind'}</label>
              <select
                id="cr-grind"
                value={grind}
                onChange={(e) => setGrind(e.target.value)}
                className={`${inputBase} !px-2`}
              >
                {Object.entries(grindSizes).map(([key, g]) => (
                  <option key={key} value={key}>{zh ? g.label : g.labelEn}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Steps List */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#f0eeeb]/60">
              {zh ? `\u6b65\u9a5f\u6e05\u55ae (${steps.length})` : `Steps (${steps.length})`}
              <span className="ml-2 font-mono text-[10px] text-[#f0eeeb]/35">{formatRange(totalSeconds)}</span>
            </span>
            <button
              type="button"
              onClick={addStep}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{zh ? '\u65b0\u589e\u6b65\u9a5f' : 'Add Step'}</span>
            </button>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-[#0f0e0c] border border-white/[0.04] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-5 h-5 rounded-full bg-white/[0.04] text-[#f0eeeb]/60 flex items-center justify-center text-[10px] font-bold font-mono">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={step.label}
                    aria-label={zh ? '\u6b65\u9a5f\u540d\u7a31' : 'Step name'}
                    onChange={(e) => updateStep(idx, { label: e.target.value, labelEn: e.target.value })}
                    placeholder={zh ? '\u6b65\u9a5f\u540d\u7a31' : 'Step name'}
                    className="flex-1 px-2 py-1 rounded bg-[#0a0a08] border border-white/[0.04] text-xs text-white font-semibold focus:outline-none"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStep(idx)}
                      aria-label={zh ? '\u522a\u9664\u6b65\u9a5f' : 'Remove step'}
                      className="p-1 text-[#f0eeeb]/40 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#f0eeeb]/40 block text-[10px]">{zh ? '\u985e\u578b' : 'Type'}</span>
                    <select
                      value={step.type}
                      aria-label={zh ? '\u6b65\u9a5f\u985e\u578b' : 'Step type'}
                      onChange={(e) => updateStep(idx, { type: e.target.value as StepType })}
                      className="w-full px-1.5 py-1 rounded bg-[#0a0a08] border border-white/[0.04] text-[#f0eeeb]/60 text-xs"
                    >
                      {STEP_TYPES.map(st => (
                        <option key={st} value={st}>{zh ? STEP_TYPE_LABELS[st].zh : STEP_TYPE_LABELS[st].en}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="text-[#f0eeeb]/40 block text-[10px]">{zh ? '\u7e3d\u79d2\u6578' : 'Seconds'}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={step.durationSec}
                      aria-label={zh ? '\u7e3d\u79d2\u6578' : 'Seconds'}
                      onChange={(e) => updateStep(idx, { durationSec: Number(e.target.value) })}
                      className="w-full px-1.5 py-1 rounded bg-[#0a0a08] border border-white/[0.04] text-[#f0eeeb]/60 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <span className="text-[#f0eeeb]/40 block text-[10px]">{zh ? '\u78c5\u91cd\u76ee\u6a19 (g)' : 'Scale (g)'}</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={step.targetWeight ?? ''}
                      aria-label={zh ? '\u78c5\u91cd\u76ee\u6a19' : 'Scale target'}
                      onChange={(e) => updateStep(idx, { targetWeight: e.target.value === '' ? undefined : Number(e.target.value) })}
                      className="w-full px-1.5 py-1 rounded bg-[#0a0a08] border border-white/[0.04] text-amber-400 text-xs font-mono font-bold"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {errors.length > 0 && (
          <ul role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 space-y-0.5 list-disc list-inside">
            {errors.map(err => <li key={err}>{err}</li>)}
          </ul>
        )}

        {/* Save Button */}
        <div className="pt-2">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full py-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-60 text-[#0a0a08] font-black text-base tracking-wide active:scale-[0.98] transition-all duration-500 flex items-center justify-center gap-2 min-h-[54px]"
            style={{ transitionTimingFunction: 'var(--ease-spring)' }}
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{zh ? '\u5132\u5b58\u81ea\u8a02\u98df\u8b5c' : 'Save Custom Recipe'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
