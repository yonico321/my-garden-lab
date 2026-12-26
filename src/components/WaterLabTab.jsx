import React, { useState, useMemo, useEffect } from 'react';
import {
  FlaskConical,
  Droplets,
  AlertTriangle,
  Check,
  RotateCcw,
  Save,
  ChevronDown,
  ChevronUp,
  Timer,
  Sliders,
  ShieldAlert,
  Sparkles,
  X,
  Leaf,
  Info,
} from 'lucide-react';
import {
  NUTRIENT_RECIPES,
  SPECIAL_HORMONES,
  MIXING_CATEGORIES,
  getRecipeById,
} from '../data/presets';
import {
  WATER_SOURCES,
  calculateWaterProfile,
  plantHasOsmocote,
  estimateSolutionEc,
  buildMandatoryMixingSteps,
  formatDoseAmount,
  detectSubstrateSalinity,
  computeAdjustedDoses,
  TRIPART_IDS,
} from '../utils/labCalculations';

const QUICK_LITERS = [1, 2, 5, 10, 15, 20];

export default function WaterLabTab({
  plants,
  fertilizers,
  settings,
  preselectedPlantId,
  onClearPreselectedPlant,
  onSaveToMedicalFiles,
}) {
  const [liters, setLiters] = useState(10);
  const [waterSource, setWaterSource] = useState('tap');
  const [rainPercent, setRainPercent] = useState(50);
  const [customTapEc, setCustomTapEc] = useState(settings.tapWaterEc);
  const [customTapPh, setCustomTapPh] = useState(settings.tapWaterPh);

  const [selectedRecipeId, setSelectedRecipeId] = useState('fruit-trees-spring-summer');
  // `doses` = base per-liter doses (recipe values + manual edits).
  // Smart adjustments (tap Cal-Mag offset / Osmocote) are applied on top as `effectiveDoses`.
  const [doses, setDoses] = useState(() => ({
    ...(getRecipeById('fruit-trees-spring-summer') || NUTRIENT_RECIPES[0]).doses,
  }));
  const [osmocoteActive, setOsmocoteActive] = useState(false);
  const [targetPlantIds, setTargetPlantIds] = useState([]);
  const [checkedSteps, setCheckedSteps] = useState({});
  const [showAllFertilizers, setShowAllFertilizers] = useState(false);
  const [showHormonesVault, setShowHormonesVault] = useState(false);
  const [selectedHormones, setSelectedHormones] = useState([]);

  // Built-in 5-10 min Silica stabilization countdown timer
  const [silicaTimerSec, setSilicaTimerSec] = useState(0);

  // Save to Medical File Modal state
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [measuredEcIn, setMeasuredEcIn] = useState('');
  const [measuredPhIn, setMeasuredPhIn] = useState('');
  const [measuredEcOut, setMeasuredEcOut] = useState('');
  const [measuredPhOut, setMeasuredPhOut] = useState('');
  const [litersPerPlant, setLitersPerPlant] = useState('10');
  const [saveNotes, setSaveNotes] = useState('');
  const [markWaterChanged, setMarkWaterChanged] = useState(true);

  // Sync default tap settings when updated in Tab 3
  useEffect(() => {
    setCustomTapEc(settings.tapWaterEc);
    setCustomTapPh(settings.tapWaterPh);
  }, [settings.tapWaterEc, settings.tapWaterPh]);

  // Apply preselected plant when user taps "רקיחה במעבדה" from GardenTab
  useEffect(() => {
    if (!preselectedPlantId) return;
    const plant = plants.find((p) => p.id === preselectedPlantId);
    if (plant) {
      setTargetPlantIds([plant.id]);
      const recipe =
        getRecipeById(plant.recommendedRecipeId) || NUTRIENT_RECIPES[0];
      applyRecipe(recipe);
      if (plant.zone === 'shed') {
        setLiters(2);
      } else if (plant.container?.includes('100')) {
        setLiters(15);
      } else if (plant.container?.includes('80')) {
        setLiters(10);
      } else {
        setLiters(6);
      }
    }
    if (onClearPreselectedPlant) onClearPreselectedPlant();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedPlantId]);

  // Countdown tick for Silica stabilization timer
  useEffect(() => {
    if (silicaTimerSec <= 0) return undefined;
    const interval = window.setInterval(() => {
      setSilicaTimerSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [silicaTimerSec]);

  const activeRecipe = useMemo(
    () => getRecipeById(selectedRecipeId),
    [selectedRecipeId]
  );

  const applyRecipe = (recipe) => {
    setSelectedRecipeId(recipe.id);
    setDoses({ ...recipe.doses });
    if (recipe.recommendedWater) {
      setWaterSource(recipe.recommendedWater.source);
      if (typeof recipe.recommendedWater.rainPercent === 'number') {
        setRainPercent(recipe.recommendedWater.rainPercent);
      }
    }
    setCheckedSteps({});
  };

  const waterProfile = useMemo(
    () =>
      calculateWaterProfile({
        source: waterSource,
        liters,
        rainPercent,
        tapEc: customTapEc,
        tapPh: customTapPh,
      }),
    [waterSource, liters, rainPercent, customTapEc, customTapPh]
  );

  const selectedPlants = useMemo(
    () => plants.filter((p) => targetPlantIds.includes(p.id)),
    [plants, targetPlantIds]
  );

  const osmocotePlants = useMemo(
    () => selectedPlants.filter((p) => plantHasOsmocote(p)),
    [selectedPlants]
  );

  // Auto-enable the Osmocote toggle when a selected target plant has Osmocote in its substrate
  useEffect(() => {
    if (osmocotePlants.length > 0) setOsmocoteActive(true);
  }, [osmocotePlants.length]);

  const { doses: effectiveDoses, adjustments } = useMemo(
    () =>
      computeAdjustedDoses({
        recipe: activeRecipe,
        baseDoses: doses,
        waterSource,
        osmocoteActive,
      }),
    [activeRecipe, doses, waterSource, osmocoteActive]
  );

  const estimatedEc = useMemo(
    () => estimateSolutionEc(waterProfile.baseEc, effectiveDoses, fertilizers),
    [waterProfile.baseEc, effectiveDoses, fertilizers]
  );

  const calMagDose = Number(effectiveDoses['cal-mag']) || 0;
  const needsSoftWaterCalMagAlert =
    waterSource === 'rain' ||
    waterSource === 'ac' ||
    (waterSource === 'blend' && waterProfile.isSoftWater);

  const targetEcRange = activeRecipe
    ? `${activeRecipe.ecMin}–${activeRecipe.ecMax}`
    : null;
  const targetPhRange = activeRecipe
    ? `${activeRecipe.phMin}–${activeRecipe.phMax}`
    : null;

  const mixingSteps = useMemo(
    () =>
      buildMandatoryMixingSteps({
        liters,
        waterProfile,
        doses: effectiveDoses,
        fertilizers,
        targetEcRange,
        targetPhRange,
        estimatedEc,
      }),
    [
      liters,
      waterProfile,
      effectiveDoses,
      fertilizers,
      targetEcRange,
      targetPhRange,
      estimatedEc,
    ]
  );

  const completedStepsCount = mixingSteps.filter(
    (s) => checkedSteps[s.id]
  ).length;

  const ecOutOfTarget =
    activeRecipe &&
    (estimatedEc < activeRecipe.ecMin - 0.1 ||
      estimatedEc > activeRecipe.ecMax + 0.15);

  const updateDose = (fertId, nextVal) => {
    const parsed = Math.max(0, Number(nextVal) || 0);
    setDoses((prev) => ({
      ...prev,
      [fertId]: Number(parsed.toFixed(2)),
    }));
  };

  const toggleTargetPlant = (plantId) => {
    setTargetPlantIds((prev) =>
      prev.includes(plantId)
        ? prev.filter((id) => id !== plantId)
        : [...prev, plantId]
    );
  };

  const toggleStepCheck = (stepId) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const openSaveModal = () => {
    setMeasuredEcIn(String(estimatedEc));
    setMeasuredPhIn(
      activeRecipe
        ? String(((activeRecipe.phMin + activeRecipe.phMax) / 2).toFixed(1))
        : '6.2'
    );
    setMeasuredEcOut('');
    setMeasuredPhOut('');
    const count = Math.max(1, targetPlantIds.length);
    setLitersPerPlant(formatDoseAmount(liters / count));
    const noteParts = [];
    if (activeRecipe) noteParts.push(`מתכון: ${activeRecipe.name}`);
    if (adjustments.calMag) noteParts.push('Cal-Mag קוזז (מי ברז)');
    if (adjustments.tripart.length > 0) noteParts.push('TriPart הופחת 50% (אוסמוקוט)');
    setSaveNotes(noteParts.join(' | '));
    setIsSaveModalOpen(true);
  };

  const handleConfirmSaveToMedical = (e) => {
    e.preventDefault();
    if (targetPlantIds.length === 0) return;

    const appliedFerts = fertilizers
      .filter((f) => (Number(effectiveDoses[f.id]) || 0) > 0)
      .map((f) => `${f.name} (${formatDoseAmount(effectiveDoses[f.id])} ${f.unit})`);

    const hormoneLabels = SPECIAL_HORMONES.filter((h) =>
      selectedHormones.includes(h.id)
    ).map((h) => `${h.name} [מינון מיקרו]`);

    onSaveToMedicalFiles(
      targetPlantIds,
      {
        date: new Date(
          Date.now() - new Date().getTimezoneOffset() * 60000
        )
          .toISOString()
          .slice(0, 16),
        liters: Number(litersPerPlant) || liters,
        waterSourceLabel: waterProfile.label,
        ecIn: measuredEcIn,
        phIn: measuredPhIn,
        ecOut: measuredEcOut,
        phOut: measuredPhOut,
        fertilizers: [...appliedFerts, ...hormoneLabels],
        notes: saveNotes,
      },
      markWaterChanged
    );
    setIsSaveModalOpen(false);
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <section className="space-y-5 pb-8" aria-label="מעבדת מים ודישון">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100 tracking-tight">
            מעבדת מים ודישון
          </h1>
          <p className="text-xs text-zinc-400">
            הרוקח — מהילת מים, מתכוני הזנה וסדר ערבוב מחייב
          </p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <FlaskConical className="w-5 h-5" />
        </span>
      </div>

      {/* Target Plant Selector Pill Strip (triggers Osmocote smart checks automatically) */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-zinc-200">
            צמחי יעד להשקיה זו (אופציונלי לבדיקת בטיחות מצע):
          </span>
          {targetPlantIds.length > 0 && (
            <button
              type="button"
              onClick={() => setTargetPlantIds([])}
              className="text-[11px] text-zinc-400 hover:text-zinc-200"
            >
              נקה בחירה ({targetPlantIds.length})
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {plants.map((p) => {
            const selected = targetPlantIds.includes(p.id);
            const hasOsmo = plantHasOsmocote(p);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleTargetPlant(p.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition min-h-[38px] ${
                  selected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                }`}
              >
                <span>{p.name}</span>
                {hasOsmo && (
                  <span className="rounded bg-amber-400/20 px-1 text-[10px] text-amber-300">
                    Osmocote
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SMART SAFETY ALERTS */}
      {/* v3.0 SMART DOSING: Osmocote toggle (halves TriPart automatically) */}
      <div
        className={`rounded-2xl border p-3.5 space-y-2.5 text-xs transition ${
          osmocoteActive
            ? 'bg-amber-400/10 border-amber-400/40'
            : 'bg-zinc-900 border-zinc-800'
        }`}
      >
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="flex items-center gap-2">
            <Leaf
              className={`w-4 h-4 shrink-0 ${
                osmocoteActive ? 'text-amber-400' : 'text-zinc-400'
              }`}
            />
            <span
              className={`font-bold ${
                osmocoteActive ? 'text-amber-300' : 'text-zinc-200'
              }`}
            >
              יש אוסמוקוט פעיל במצע
            </span>
          </span>
          <span className="relative inline-flex shrink-0">
            <input
              id="toggle-osmocote-active"
              type="checkbox"
              role="switch"
              aria-checked={osmocoteActive}
              checked={osmocoteActive}
              onChange={(e) => setOsmocoteActive(e.target.checked)}
              className="peer sr-only"
            />
            <span className="h-7 w-12 rounded-full bg-zinc-700 transition peer-checked:bg-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-300" />
            <span className="absolute top-1 right-1 h-5 w-5 rounded-full bg-zinc-100 transition peer-checked:-translate-x-5" />
          </span>
        </label>
        {osmocotePlants.length > 0 && (
          <p className="text-[11px] text-amber-200/80">
            זוהה Osmocote במצע של: {osmocotePlants.map((p) => p.name).join(', ')}
          </p>
        )}
        {osmocoteActive && (
          <div role="alert" className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-amber-100/90 leading-relaxed">
              {adjustments.tripart.length > 0 ? (
                <>
                  מינוני ה-TriPart הופחתו אוטומטית ב-50% (
                  <span className="lab-num">
                    {adjustments.tripart
                      .map(
                        (t) =>
                          `${t.id.replace('tripart-', '').replace(/^./, (c) => c.toUpperCase())} ${formatDoseAmount(t.adjusted)}`
                      )
                      .join(' / ')}
                  </span>{' '}
                  מ"ל/ל'). דשן בשחרור מבוקר כבר מזין את המצע — מדוד EC נגר כדי למנוע המלחה.
                </>
              ) : (
                <>אוסמוקוט פעיל: אין TriPart במתכון הנוכחי, אך מומלץ למדוד EC נגר כדי למנוע המלחה.</>
              )}
            </p>
          </div>
        )}
      </div>

      {adjustments.calMag && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl bg-sky-400/10 border border-sky-400/30 p-3 text-xs"
        >
          <Info className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
          <p className="text-sky-100/90 leading-relaxed">
            <strong className="text-sky-300">Cal-Mag קוזז אוטומטית</strong> בגלל קשיות מי
            הברז (100% ברז):{' '}
            <span className="lab-num">
              {formatDoseAmount(adjustments.calMag.original)} ←{' '}
              {formatDoseAmount(adjustments.calMag.adjusted)} מ"ל/ל'
            </span>
            {adjustments.calMag.rule === 'zero'
              ? ' (במתכון זה מי הברז מספקים מספיק סידן ומגנזיום).'
              : ' (הפחתה של 50%).'}
          </p>
        </div>
      )}

      {needsSoftWaterCalMagAlert && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-400/10 border border-amber-400/35 p-3.5 space-y-2.5 text-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-300">
                חובת הוספת Cal-Mag במים רכים ({waterProfile.label})
              </p>
              <p className="text-amber-100/85 leading-relaxed">
                מי גשם ומי מזגן הם בעלי EC אפסי (0.05) וחסרי סידן, מגנזיום וכושר
                בופר — ה-pH עלול לצנוח בחדות. חובה להוסיף Cal-Mag לפני דשני הבסיס.
              </p>
            </div>
          </div>
          {calMagDose < 0.4 && (
            <button
              type="button"
              onClick={() => updateDose('cal-mag', 1.0)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 font-bold text-slate-950 hover:bg-amber-300 transition"
            >
              <span>הוסף Cal-Mag (1.0 מ"ל/ליטר)</span>
            </button>
          )}
        </div>
      )}

      {/* STEP 1 CARD: WATER SOURCE & VOLUME */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
            <Droplets className="w-4 h-4 text-emerald-400" />
            <span>1. מקור מים ונפח תמיסה</span>
          </h2>
          <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs font-bold text-emerald-300 lab-num">
            EC {waterProfile.baseEc} ({waterProfile.microSiemens} µS/cm)
          </span>
        </div>

        {/* Volume Picker */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-300">
            כמות מים להכנה (בליטרים):
          </label>
          <div className="grid grid-cols-6 gap-1.5">
            {QUICK_LITERS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setLiters(val)}
                className={`rounded-xl py-2.5 text-xs font-bold border transition min-h-[40px] lab-num ${
                  Number(liters) === val
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {val}L
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLiters((v) => Math.max(0.5, Number((Number(v) - 0.5).toFixed(1))))}
              className="h-11 w-12 rounded-xl bg-slate-950 border border-zinc-800 text-lg font-bold text-zinc-200 active:bg-zinc-800"
            >
              -
            </button>
            <div className="relative flex-1">
              <input
                id="input-water-liters"
                type="number"
                step="0.5"
                min="0.1"
                value={liters}
                onChange={(e) => setLiters(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3.5 py-2.5 text-center text-base font-bold text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
              />
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                ליטר
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiters((v) => Number((Number(v) + 0.5).toFixed(1)))}
              className="h-11 w-12 rounded-xl bg-slate-950 border border-zinc-800 text-lg font-bold text-zinc-200 active:bg-zinc-800"
            >
              +
            </button>
          </div>
        </div>

        {/* Water Source Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-300">
            בחירת מקור מים:
          </label>
          <div className="grid grid-cols-2 gap-2">
            {WATER_SOURCES.map((src) => {
              const active = waterSource === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setWaterSource(src.id)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold border text-right transition min-h-[44px] ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <span className="block">{src.label}</span>
                  <span className="text-[11px] text-zinc-400 lab-num">
                    {src.id === 'tap' && `EC ${customTapEc} • pH ${customTapPh}`}
                    {src.id === 'rain' && 'EC 0.05 • רכים'}
                    {src.id === 'ac' && 'EC 0.05 • מזגן'}
                    {src.id === 'blend' && `${rainPercent}% גשם / ${100 - rainPercent}% ברז`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Tap Water Metrics when Tap or Blend is selected */}
        {(waterSource === 'tap' || waterSource === 'blend') && (
          <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-950/70 border border-zinc-800 p-3 text-xs">
            <div>
              <label className="block text-zinc-400 mb-1">
                EC מי ברז (mS/cm)
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="3"
                value={customTapEc}
                onChange={(e) => setCustomTapEc(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 font-semibold lab-num"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">pH מי ברז</label>
              <input
                type="number"
                step="0.1"
                min="4"
                max="10"
                value={customTapPh}
                onChange={(e) => setCustomTapPh(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 font-semibold lab-num"
              />
            </div>
          </div>
        )}

        {/* Blend Slider */}
        {waterSource === 'blend' && (
          <div className="rounded-xl bg-slate-950 border border-zinc-800 p-3.5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-emerald-400">
                יחס מהילה: מי גשם מול מי ברז
              </span>
              <span className="font-bold text-zinc-100 lab-num">
                {rainPercent}% גשם / {100 - rainPercent}% ברז
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={rainPercent}
              onChange={(e) => setRainPercent(Number(e.target.value))}
              className="w-full"
            />
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="rounded-lg bg-zinc-900 p-2 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block">מי גשם</span>
                <span className="font-bold text-sky-300 lab-num">
                  {waterProfile.rainLiters} ל'
                </span>
              </div>
              <div className="rounded-lg bg-zinc-900 p-2 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block">מי ברז</span>
                <span className="font-bold text-zinc-200 lab-num">
                  {waterProfile.tapLiters} ל'
                </span>
              </div>
              <div className="rounded-lg bg-emerald-500/10 p-2 border border-emerald-500/30">
                <span className="text-[11px] text-emerald-300 block">
                  EC התחלתי
                </span>
                <span className="font-bold text-emerald-400 lab-num">
                  {waterProfile.baseEc}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STEP 2 CARD: READY RECIPES BY STAGE */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>2. מתכון מומלץ לפי סוג צמח ושלב</span>
          </h2>
        </div>

        <div className="space-y-2">
          {NUTRIENT_RECIPES.map((recipe) => {
            const isSelected = selectedRecipeId === recipe.id;
            return (
              <button
                key={recipe.id}
                type="button"
                onClick={() => applyRecipe(recipe)}
                className={`w-full rounded-xl p-3 text-right border transition space-y-1 ${
                  isSelected
                    ? 'bg-emerald-500/12 border-emerald-500/45'
                    : 'bg-slate-950/80 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? 'text-emerald-300' : 'text-zinc-100'
                    }`}
                  >
                    {recipe.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0 text-[11px] lab-num">
                    <span className="rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-emerald-400 font-semibold">
                      EC {recipe.ecMin}–{recipe.ecMax}
                    </span>
                    <span className="rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-zinc-300 font-semibold">
                      pH {recipe.phMin}–{recipe.phMax}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">
                  {recipe.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Target vs Estimated Live Meter */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
          <div className="rounded-xl bg-slate-950 border border-zinc-800 p-2.5">
            <span className="text-[11px] text-zinc-400 block">יעד EC</span>
            <span className="font-bold text-emerald-400 lab-num text-sm">
              {targetEcRange || '—'}
            </span>
          </div>
          <div
            className={`rounded-xl border p-2.5 ${
              ecOutOfTarget
                ? 'bg-amber-400/10 border-amber-400/40'
                : 'bg-slate-950 border-zinc-800'
            }`}
          >
            <span className="text-[11px] text-zinc-400 block">EC משוער</span>
            <span
              className={`font-bold lab-num text-sm ${
                ecOutOfTarget ? 'text-amber-300' : 'text-zinc-100'
              }`}
            >
              ~{estimatedEc}
            </span>
          </div>
          <div className="rounded-xl bg-slate-950 border border-zinc-800 p-2.5">
            <span className="text-[11px] text-zinc-400 block">יעד pH</span>
            <span className="font-bold text-zinc-100 lab-num text-sm">
              {targetPhRange || '5.8–6.5'}
            </span>
          </div>
        </div>
      </div>

      {/* STEP 3 CARD: MANUAL FERTILIZER DOSE EDITOR */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>3. התאמת מינוני דשנים (לליטר)</span>
          </h2>
          <button
            type="button"
            onClick={() => setShowAllFertilizers((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-zinc-700"
          >
            <span>
              {showAllFertilizers
                ? 'הצג פעילים בלבד'
                : `כל המאגר (${fertilizers.length})`}
            </span>
            {showAllFertilizers ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="space-y-2">
          {fertilizers
            .filter(
              (f) => showAllFertilizers || (Number(doses[f.id]) || 0) > 0
            )
            .map((fert) => {
              const currentDose = Number(doses[fert.id]) || 0;
              const effectiveDose = Number(effectiveDoses[fert.id]) || 0;
              const isAdjusted = currentDose > 0 && effectiveDose !== currentDose;
              const totalBucket = effectiveDose * (Number(liters) || 0);
              const doseNote = activeRecipe?.doseNotes?.[fert.id];
              const isTripart = TRIPART_IDS.includes(fert.id);
              const catMeta = MIXING_CATEGORIES.find(
                (c) => c.id === fert.category
              );

              return (
                <div
                  key={fert.id}
                  className={`rounded-xl border p-3 space-y-2 transition ${
                    currentDose > 0
                      ? 'bg-slate-950/90 border-zinc-800'
                      : 'bg-slate-950/40 border-zinc-800/60 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-100">
                          {fert.name}
                        </span>
                        <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-400">
                          {catMeta?.label || fert.category}
                        </span>
                        {doseNote && currentDose > 0 && (
                          <span className="rounded bg-sky-400/15 border border-sky-400/30 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                            {doseNote}
                          </span>
                        )}
                      </div>
                      {isAdjusted && (
                        <p
                          className={`text-[11px] font-semibold lab-num ${
                            isTripart ? 'text-amber-300' : 'text-sky-300'
                          }`}
                        >
                          {isTripart ? 'אוסמוקוט: ' : 'קיזוז ברז: '}
                          {formatDoseAmount(currentDose)} ← {formatDoseAmount(effectiveDose)} {fert.unit}
                        </p>
                      )}
                      <p className="text-[11px] text-zinc-400 truncate">
                        {fert.note}
                      </p>
                    </div>
                    {effectiveDose > 0 && (
                      <span className="shrink-0 rounded-lg bg-emerald-500/15 px-2 py-1 text-xs font-bold text-emerald-300 lab-num">
                        סה"כ: {formatDoseAmount(totalBucket)} {fert.totalUnit}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateDose(fert.id, currentDose - 0.1)}
                        className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 font-bold text-zinc-200 active:bg-zinc-800"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        aria-label={`מינון ${fert.name}`}
                        value={currentDose}
                        onChange={(e) => updateDose(fert.id, e.target.value)}
                        className="w-20 rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-center text-xs font-bold text-zinc-100 lab-num"
                      />
                      <button
                        type="button"
                        onClick={() => updateDose(fert.id, currentDose + 0.1)}
                        className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 font-bold text-zinc-200 active:bg-zinc-800"
                      >
                        +
                      </button>
                      <span className="text-[11px] text-zinc-400">
                        {fert.unit}
                      </span>
                    </div>

                    {currentDose === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateDose(fert.id, fert.defaultDose)}
                        className="rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-400"
                      >
                        + ברירת מחדל ({fert.defaultDose})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateDose(fert.id, 0)}
                        className="rounded-lg bg-zinc-900 px-2 py-1.5 text-[11px] text-zinc-400 hover:text-red-400"
                      >
                        איפוס
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* SEPARATE SPECIAL HORMONES SECTION WITH STRICT MICRO-DOSE WARNING */}
      <div className="rounded-2xl bg-zinc-900 border border-amber-400/30 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowHormonesVault((v) => !v)}
          className="w-full flex items-center justify-between gap-3 p-4 text-right bg-amber-400/5 hover:bg-amber-400/10 transition"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="text-sm font-bold text-amber-300 block">
                הורמונים מיוחדים (ברסינוליד 90% TC / חומצה ג'יברלית GA3)
              </span>
              <span className="text-[11px] text-amber-200/75">
                מופרד מסבב הדישון הרגיל — אזהרת מינון מיקרו (ppm) מחמירה!
              </span>
            </div>
          </div>
          {showHormonesVault ? (
            <ChevronUp className="w-4 h-4 text-amber-300 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-amber-300 shrink-0" />
          )}
        </button>

        {showHormonesVault && (
          <div className="p-4 space-y-3 border-t border-amber-400/20 text-xs">
            <div
              role="alert"
              className="rounded-xl bg-amber-400/15 border border-amber-400/40 p-3 text-amber-100 leading-relaxed"
            >
              <strong className="text-amber-300 block mb-1">
                אזהרת רוקחות קריטית — סכנת מינון יתר במיליגרמים:
              </strong>
              חומרים אלו פעילים בריכוזי מיקרו (חלקיקי מיליון — ppm). אין להוסיף
              אבקה ישירות לדלי ההשקיה! יש להשתמש אך ורק בתמיסת אם מדוללת מראש
              שנשקלה במאזני מעבדה (0.001g) וליישם לפי פרוטוקול נקודתי.
            </div>

            {SPECIAL_HORMONES.map((hormone) => {
              const checked = selectedHormones.includes(hormone.id);
              return (
                <div
                  key={hormone.id}
                  className="rounded-xl bg-slate-950 border border-zinc-800 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-amber-300 text-sm">
                        {hormone.name}
                      </h3>
                      <span className="text-[11px] text-emerald-400 font-medium block mt-0.5">
                        טווח עבודה: {hormone.targetRange}
                      </span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedHormones((prev) =>
                            prev.includes(hormone.id)
                              ? prev.filter((id) => id !== hormone.id)
                              : [...prev, hormone.id]
                          )
                        }
                        className="h-3.5 w-3.5 accent-amber-400"
                      />
                      <span className="text-[11px] text-zinc-300">
                        תעד ביומן
                      </span>
                    </label>
                  </div>
                  <p className="text-zinc-300">
                    <strong>אופן יישום:</strong> {hormone.applicationMethod}
                  </p>
                  <p className="text-amber-200/85 text-[11px]">
                    {hormone.warning}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* STEP 4 CARD: MANDATORY INTERACTIVE MIXING CHECKLIST */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-zinc-100">
              4. סדר ערבוב קשיח (Checklist מחייב)
            </h2>
            <p className="text-[11px] text-zinc-400">
              סמן V לאחר כל שלב — מחושב עבור{' '}
              <span className="text-emerald-400 font-bold lab-num">
                {formatDoseAmount(liters)}
              </span>{' '}
              ליטר
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-950 border border-zinc-800 px-2.5 py-1 text-xs font-bold text-emerald-400 lab-num">
              {completedStepsCount}/7
            </span>
            <button
              type="button"
              onClick={() => setCheckedSteps({})}
              aria-label="איפוס סימוני ערבוב"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300 hover:text-zinc-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden border border-zinc-800">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${(completedStepsCount / 7) * 100}%` }}
          />
        </div>

        {/* 7 Mandatory Steps */}
        <div className="space-y-2.5">
          {mixingSteps.map((step) => {
            const isChecked = Boolean(checkedSteps[step.id]);
            return (
              <div
                key={step.id}
                className={`rounded-xl border p-3.5 transition ${
                  isChecked
                    ? 'bg-emerald-500/10 border-emerald-500/35'
                    : step.active
                    ? 'bg-slate-950 border-zinc-800'
                    : 'bg-slate-950/45 border-zinc-800/60 opacity-70'
                }`}
              >
                <div
                  role="checkbox"
                  aria-checked={isChecked}
                  tabIndex={0}
                  onClick={() => toggleStepCheck(step.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleStepCheck(step.id);
                    }
                  }}
                  className="flex items-start gap-3 cursor-pointer select-none"
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                      isChecked
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : 'bg-zinc-900 border-zinc-700 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </span>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-xs font-bold ${
                          isChecked
                            ? 'line-through text-emerald-300/80'
                            : 'text-zinc-100'
                        }`}
                      >
                        {step.title}
                      </h3>
                      {!step.active && !isChecked && (
                        <span className="text-[10px] rounded bg-zinc-900 px-1.5 py-0.5 text-zinc-500">
                          דילוג אפשרי
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-zinc-300 leading-snug">
                      {step.summary}
                    </p>

                    {/* Calculated Items for this Step */}
                    {step.items.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {step.items.map((item, idx) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900/95 border border-zinc-800 px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-zinc-100">
                              {step.id === 'step-base' && `${idx + 1}. `}
                              {item.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-zinc-400 lab-num">
                                ({item.formattedPerLiter} {item.unit})
                              </span>
                              <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300 lab-num">
                                {item.formattedTotal} {item.totalUnit}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Step Specific Warning (e.g. Silica 5-10 min wait) */}
                    {step.warning && (
                      <div className="flex items-start gap-2 rounded-lg bg-amber-400/10 border border-amber-400/30 p-2.5 text-[11px] text-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{step.warning}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Built-in 5 / 10 Minute Timer inside Step 2 (Silica) */}
                {step.hasWaitTimer && (
                  <div className="mt-3 mr-9 flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800/80 text-xs">
                    <span className="inline-flex items-center gap-1 text-zinc-400">
                      <Timer className="w-3.5 h-3.5 text-amber-400" />
                      טיימר המתנה לסיליקה:
                    </span>
                    {silicaTimerSec > 0 ? (
                      <>
                        <span className="rounded-lg bg-amber-400/20 border border-amber-400/40 px-2.5 py-1 font-bold text-amber-300 lab-num">
                          {formatTimer(silicaTimerSec)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSilicaTimerSec(0)}
                          className="rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] text-zinc-300"
                        >
                          עצור
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setSilicaTimerSec(5 * 60)}
                          className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 text-[11px] font-semibold text-amber-300"
                        >
                          הפעל 5 דק'
                        </button>
                        <button
                          type="button"
                          onClick={() => setSilicaTimerSec(10 * 60)}
                          className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 text-[11px] font-semibold text-amber-300"
                        >
                          הפעל 10 דק'
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* STEP 5 CTA: SAVE TO MEDICAL FILE */}
        <button
          id="btn-save-lab-to-medical"
          type="button"
          onClick={openSaveModal}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-sm font-bold text-slate-950 shadow-lg hover:bg-emerald-400 active:scale-[0.99] transition min-h-[52px]"
        >
          <Save className="w-4 h-4 stroke-[2.5]" />
          <span>שמור בתיק הרפואי של הצמחים</span>
        </button>
      </div>

      {/* MODAL: SAVE LAB BATCH TO PLANT MEDICAL FILES */}
      {isSaveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-lab-modal-title"
          onClick={() => setIsSaveModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
              <div>
                <span className="text-[11px] font-semibold text-emerald-400">
                  תיעוד אוטומטי מהמעבדה
                </span>
                <h2
                  id="save-lab-modal-title"
                  className="text-base font-bold text-zinc-100"
                >
                  שמירה בתיק הרפואי
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSaveModalOpen(false)}
                aria-label="סגירה"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleConfirmSaveToMedical}
              className="overflow-y-auto p-4 space-y-4 text-xs"
            >
              {/* Multi-plant selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-zinc-200">
                    בחר צמח אחד או יותר שהושקו ({targetPlantIds.length}): *
                  </label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setTargetPlantIds(
                          plants
                            .filter((p) => p.zone === 'balcony')
                            .map((p) => p.id)
                        )
                      }
                      className="rounded-md bg-zinc-800 px-2 py-1 text-[11px] text-emerald-400"
                    >
                      כל המרפסת
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTargetPlantIds(
                          plants
                            .filter((p) => p.zone === 'shed')
                            .map((p) => p.id)
                        )
                      }
                      className="rounded-md bg-zinc-800 px-2 py-1 text-[11px] text-sky-300"
                    >
                      כל המחסן
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                  {plants.map((p) => {
                    const checked = targetPlantIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 cursor-pointer transition ${
                          checked
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                            : 'bg-slate-950 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTargetPlant(p.id)}
                            className="h-4 w-4 accent-emerald-500"
                          />
                          <span className="font-semibold">{p.name}</span>
                        </div>
                        <span className="text-[11px] text-zinc-400">
                          {p.container}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Actual Measured Values */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-950 border border-zinc-800 p-3 space-y-2">
                  <span className="font-bold text-emerald-400 block">
                    נמדד בפועל — כניסה
                  </span>
                  <div>
                    <label className="block text-zinc-400 mb-0.5">
                      EC כניסה בפועל *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={measuredEcIn}
                      onChange={(e) => setMeasuredEcIn(e.target.value)}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 font-bold lab-num"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 mb-0.5">
                      pH כניסה בפועל *
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="14"
                      required
                      value={measuredPhIn}
                      onChange={(e) => setMeasuredPhIn(e.target.value)}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 font-bold lab-num"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950 border border-zinc-800 p-3 space-y-2">
                  <span className="font-bold text-zinc-300 block">
                    נגר (אופציונלי)
                  </span>
                  <div>
                    <label className="block text-zinc-400 mb-0.5">EC נגר</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="—"
                      value={measuredEcOut}
                      onChange={(e) => setMeasuredEcOut(e.target.value)}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 lab-num"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 mb-0.5">pH נגר</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="14"
                      placeholder="—"
                      value={measuredPhOut}
                      onChange={(e) => setMeasuredPhOut(e.target.value)}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 lab-num"
                    />
                  </div>
                </div>
              </div>

              {detectSubstrateSalinity(measuredEcIn, measuredEcOut).isSaline && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-amber-400/15 border border-amber-400/45 p-3 text-xs text-amber-200"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-amber-300">
                      חשד להמלחת מצע – מומלץ לבצע השקיה במים נקיים בהשקיה הבאה
                    </p>
                    <p className="text-[11px] text-amber-200/85">
                      ה-EC של הנגר גבוה ב-
                      <span className="lab-num font-bold">
                        +{detectSubstrateSalinity(measuredEcIn, measuredEcOut).delta}
                      </span>{' '}
                      מה-EC שנכנס.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">
                    ליטרים לצמח
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={litersPerPlant}
                    onChange={(e) => setLitersPerPlant(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2 text-zinc-100 lab-num"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">הערות</label>
                  <input
                    type="text"
                    placeholder="הערת השקיה..."
                    value={saveNotes}
                    onChange={(e) => setSaveNotes(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2 text-zinc-100"
                  />
                </div>
              </div>

              {selectedPlants.some((p) => p.waterChangeIntervalDays) && (
                <label className="flex items-center gap-2 rounded-xl bg-amber-400/10 border border-amber-400/30 p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={markWaterChanged}
                    onChange={(e) => setMarkWaterChanged(e.target.checked)}
                    className="h-4 w-4 accent-amber-400"
                  />
                  <span className="text-amber-200 font-medium">
                    עדכן ביצוע החלפת מים להיום (עבור ייחורים שנבחרו)
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={targetPlantIds.length === 0}
                className="w-full rounded-xl bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition min-h-[48px]"
              >
                {targetPlantIds.length === 0
                  ? 'בחר לפחות צמח אחד לשמירה'
                  : `שמור היסטוריה ב-${targetPlantIds.length} צמחים`}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
