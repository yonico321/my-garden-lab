import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { NUTRIENT_RECIPES } from '../data/presets';

export default function PlantFormModal({
  isOpen,
  initialPlant,
  onClose,
  onSave,
}) {
  const [name, setName] = useState('');
  const [zone, setZone] = useState('balcony');
  const [container, setContainer] = useState('מיכל 80 ליטר');
  const [substrate, setSubstrate] = useState('דשנית + 10% פרלייט');
  const [hasOsmocote, setHasOsmocote] = useState(false);
  const [stage, setStage] = useState('עץ פרי מניב');
  const [recommendedRecipeId, setRecommendedRecipeId] = useState(
    'fruit-trees-spring-summer'
  );
  const [waterChangeIntervalDays, setWaterChangeIntervalDays] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (initialPlant) {
      setName(initialPlant.name || '');
      setZone(initialPlant.zone || 'balcony');
      setContainer(initialPlant.container || '');
      setSubstrate(initialPlant.substrate || '');
      setHasOsmocote(Boolean(initialPlant.hasOsmocote));
      setStage(initialPlant.stage || '');
      setRecommendedRecipeId(
        initialPlant.recommendedRecipeId || 'fruit-trees-spring-summer'
      );
      setWaterChangeIntervalDays(
        initialPlant.waterChangeIntervalDays
          ? String(initialPlant.waterChangeIntervalDays)
          : ''
      );
      setNotes(initialPlant.notes || '');
    } else {
      setName('');
      setZone('balcony');
      setContainer('מיכל 80 ליטר');
      setSubstrate('דשנית + 10% פרלייט');
      setHasOsmocote(false);
      setStage('צמיחה');
      setRecommendedRecipeId('fruit-trees-spring-summer');
      setWaterChangeIntervalDays('');
      setNotes('');
    }
  }, [initialPlant, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name,
      zone,
      container,
      substrate,
      hasOsmocote,
      stage,
      recommendedRecipeId,
      waterChangeIntervalDays: waterChangeIntervalDays
        ? Number(waterChangeIntervalDays)
        : null,
      notes,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plant-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
          <h2 id="plant-form-title" className="text-base font-bold text-zinc-100">
            {initialPlant ? `עריכת צמח: ${initialPlant.name}` : 'הוספת צמח חדש לגינה'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-3.5 text-xs">
          <div>
            <label className="block text-zinc-300 font-semibold mb-1">
              שם הצמח / הזן *
            </label>
            <input
              type="text"
              required
              placeholder="למשל: ליים טהיטי / ייחורי תאנה"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                אזור בגינה
              </label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="balcony">מרפסת (עצים ופלפלים)</option>
                <option value="shed">מחסן (הנבטה וייחורים)</option>
              </select>
            </div>
            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                שלב גידול
              </label>
              <input
                type="text"
                placeholder="נבט / השרשה / צמיחה / פריחה"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                מיכל / נפח
              </label>
              <input
                type="text"
                placeholder="מיכל 80 ליטר"
                value={container}
                onChange={(e) => setContainer(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                הרכב מצע
              </label>
              <input
                type="text"
                placeholder="דשנית + 10% פרלייט"
                value={substrate}
                onChange={(e) => setSubstrate(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl bg-slate-950/70 border border-zinc-800 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={hasOsmocote}
              onChange={(e) => setHasOsmocote(e.target.checked)}
              className="h-4 w-4 accent-amber-400 rounded"
            />
            <div>
              <span className="font-semibold text-zinc-200 block">
                המצע מכיל דשן בשחרור מבוקר (Osmocote)
              </span>
              <span className="text-[11px] text-zinc-400">
                יפעיל התראת בטיחות אוטומטית להפחתת דשן נוזלי במעבדת המים
              </span>
            </div>
          </label>

          <div>
            <label className="block text-zinc-300 font-semibold mb-1">
              מתכון ברירת מחדל במעבדת המים
            </label>
            <select
              value={recommendedRecipeId}
              onChange={(e) => setRecommendedRecipeId(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              {NUTRIENT_RECIPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-zinc-300 font-semibold mb-1">
              תזכורת החלפת מים (בימים — אופציונלי לייחורים)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              placeholder="השאר ריק אם לא נדרש (למשל: 2 עבור כל 2–3 ימים)"
              value={waterChangeIntervalDays}
              onChange={(e) => setWaterChangeIntervalDays(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none lab-num"
            />
          </div>

          <div>
            <label className="block text-zinc-300 font-semibold mb-1">
              הערות נוספות
            </label>
            <textarea
              rows={2}
              placeholder="מיקום שמש/תאורה, רגישויות, היסטוריית שתילה..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition min-h-[46px]"
            >
              {initialPlant ? 'שמור שינויים' : 'הוסף צמח לגינה'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-300 min-h-[46px]"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
