import React, { useState, useEffect, useMemo } from 'react';
import { X, Droplets, AlertTriangle } from 'lucide-react';
import { detectSubstrateSalinity } from '../utils/labCalculations';

export default function QuickWaterModal({
  plant,
  fertilizers,
  defaultTapEc,
  defaultTapPh,
  onClose,
  onSaveLog,
}) {
  const [date, setDate] = useState('');
  const [liters, setLiters] = useState('5');
  const [waterSourceLabel, setWaterSourceLabel] = useState('מי ברז');
  const [ecIn, setEcIn] = useState('');
  const [phIn, setPhIn] = useState('');
  const [ecOut, setEcOut] = useState('');
  const [phOut, setPhOut] = useState('');
  const [selectedFerts, setSelectedFerts] = useState([]);
  const [notes, setNotes] = useState('');
  const [markWaterChanged, setMarkWaterChanged] = useState(true);

  useEffect(() => {
    if (plant) {
      const now = new Date();
      const tzOffset = now.getTimezoneOffset() * 60000;
      const localIso = new Date(now.getTime() - tzOffset)
        .toISOString()
        .slice(0, 16);
      setDate(localIso);
      const last = plant.wateringLogs?.[0];
      setLiters(last ? String(last.liters) : plant.zone === 'shed' ? '1.5' : '10');
      setWaterSourceLabel(last?.waterSourceLabel || 'מי ברז');
      setEcIn(last?.ecIn != null ? String(last.ecIn) : String(defaultTapEc));
      setPhIn(last?.phIn != null ? String(last.phIn) : String(defaultTapPh));
      setEcOut('');
      setPhOut('');
      setSelectedFerts([]);
      setNotes('');
      setMarkWaterChanged(Boolean(plant.waterChangeIntervalDays));
    }
  }, [plant, defaultTapEc, defaultTapPh]);

  const salinityCheck = useMemo(
    () => detectSubstrateSalinity(ecIn, ecOut),
    [ecIn, ecOut]
  );

  if (!plant) return null;

  const toggleFert = (name) => {
    setSelectedFerts((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveLog(
      [plant.id],
      {
        date,
        liters,
        waterSourceLabel,
        ecIn,
        phIn,
        ecOut,
        phOut,
        fertilizers: selectedFerts,
        notes,
      },
      markWaterChanged
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-water-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
          <div>
            <span className="text-[11px] font-semibold text-emerald-400">
              תיעוד השקיה מהירה
            </span>
            <h2 id="quick-water-title" className="text-base font-bold text-zinc-100">
              {plant.name}
            </h2>
          </div>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-400 mb-1">תאריך ושעה</label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">כמות מים (ליטר) *</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={liters}
                onChange={(e) => setLiters(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">מקור מים</label>
            <select
              value={waterSourceLabel}
              onChange={(e) => setWaterSourceLabel(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="מי ברז">מי ברז</option>
              <option value="מי גשם">מי גשם</option>
              <option value="מי מזגן">מי מזגן</option>
              <option value="מהילה (גשם + ברז)">מהילה (גשם + ברז)</option>
            </select>
          </div>

          {/* EC & pH Inflow / Runoff */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3 space-y-2">
              <span className="font-semibold text-emerald-400 block">
                כניסה (Inflow)
              </span>
              <div>
                <label className="block text-zinc-400 mb-0.5">EC כניסה</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="1.20"
                  value={ecIn}
                  onChange={(e) => setEcIn(e.target.value)}
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 lab-num"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-0.5">pH כניסה</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="14"
                  placeholder="6.2"
                  value={phIn}
                  onChange={(e) => setPhIn(e.target.value)}
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 lab-num"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3 space-y-2">
              <span className="font-semibold text-zinc-300 block">
                נגר (Runoff - אופציונלי)
              </span>
              <div>
                <label className="block text-zinc-400 mb-0.5">EC נגר</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="—"
                  value={ecOut}
                  onChange={(e) => setEcOut(e.target.value)}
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
                  value={phOut}
                  onChange={(e) => setPhOut(e.target.value)}
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-zinc-100 lab-num"
                />
              </div>
            </div>
          </div>

          {/* LIVE SUBSTRATE SALINITY DETECTION ALERT */}
          {salinityCheck.isSaline && (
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
                    +{salinityCheck.delta}
                  </span>{' '}
                  מה-EC שנכנס (סף התראה: 0.5+).
                </p>
              </div>
            </div>
          )}

          {/* Quick Fertilizer Chips */}
          <div>
            <label className="block text-zinc-400 mb-1.5">
              דשנים ותוספים שניתנו (סימון מהיר)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
              {fertilizers.map((f) => {
                const active = selectedFerts.includes(f.name);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFert(f.name)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition ${
                      active
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>
          </div>

          {plant.waterChangeIntervalDays && (
            <label className="flex items-center gap-2 rounded-xl bg-amber-400/10 border border-amber-400/25 p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={markWaterChanged}
                onChange={(e) => setMarkWaterChanged(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
              <span className="text-amber-200 font-medium">
                עדכן גם ביצוע החלפת מים להיום
              </span>
            </label>
          )}

          <div>
            <label className="block text-zinc-400 mb-1">הערות תצפית</label>
            <input
              type="text"
              placeholder="מצב עלווה, אחוז נגר, לחות מצע..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition min-h-[48px]"
          >
            <Droplets className="w-4 h-4" />
            <span>שמור השקיה בתיק הרפואי</span>
          </button>
        </form>
      </div>
    </div>
  );
}
