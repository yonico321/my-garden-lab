import React, { useState, useRef } from 'react';
import {
  Settings,
  Droplets,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  WifiOff,
} from 'lucide-react';
import { MIXING_CATEGORIES } from '../data/presets';

export default function SettingsTab({
  settings,
  fertilizers,
  plants,
  fullState,
  onUpdateSettings,
  onAddFertilizer,
  onDeleteFertilizer,
  onRestoreDefaultFertilizers,
  onImportBackup,
  onNotify,
}) {
  const [tapEc, setTapEc] = useState(String(settings.tapWaterEc));
  const [tapPh, setTapPh] = useState(String(settings.tapWaterPh));

  // New fertilizer form
  const [fertName, setFertName] = useState('');
  const [fertCategory, setFertCategory] = useState('additive');
  const [fertUnit, setFertUnit] = useState('מ"ל/ל\'');
  const [fertDefaultDose, setFertDefaultDose] = useState('1.0');
  const [fertNote, setFertNote] = useState('');

  const [importError, setImportError] = useState('');
  const fileInputRef = useRef(null);

  const handleSaveWaterDefaults = (e) => {
    e.preventDefault();
    const parsedEc = Math.max(0, Number(tapEc) || 0);
    const parsedPh = Math.min(14, Math.max(0, Number(tapPh) || 7.2));
    onUpdateSettings({
      tapWaterEc: Number(parsedEc.toFixed(2)),
      tapWaterPh: Number(parsedPh.toFixed(1)),
    });
    onNotify('ערכי ברירת המחדל של מי הברז נשמרו בהצלחה.');
  };

  const handleAddFert = (e) => {
    e.preventDefault();
    if (!fertName.trim()) return;
    onAddFertilizer({
      name: fertName,
      category: fertCategory,
      unit: fertUnit,
      defaultDose: Number(fertDefaultDose) || 1.0,
      note: fertNote,
    });
    setFertName('');
    setFertNote('');
    onNotify(`הדשן "${fertName.trim()}" נוסף למאגר המעבדה.`);
  };

  const handleExportJson = () => {
    const dateSlug = new Date().toISOString().slice(0, 10);
    const exportPayload = {
      ...fullState,
      exportedAt: new Date().toISOString(),
      app: 'garden-water-lab-pwa',
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `garden-lab-backup-${dateSlug}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify('קובץ הגיבוי (JSON) הורד למכשיר.');
  };

  const handleImportFile = (e) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = onImportBackup(parsed);
        if (!res.valid) {
          setImportError(res.error || 'קובץ הגיבוי אינו תקין.');
        } else {
          setTapEc(String(parsed.settings?.tapWaterEc ?? 0.5));
          setTapPh(String(parsed.settings?.tapWaterPh ?? 7.2));
          onNotify('הנתונים שוחזרו בהצלחה מקובץ הגיבוי!');
        }
      } catch {
        setImportError('שגיאה בקריאת הקובץ — ודא שזהו קובץ JSON תקין.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const totalWaterings = plants.reduce(
    (sum, p) => sum + (p.wateringLogs?.length || 0),
    0
  );

  return (
    <section className="space-y-5 pb-8" aria-label="הגדרות וגיבוי">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100 tracking-tight">
            הגדרות וגיבוי
          </h1>
          <p className="text-xs text-zinc-400">
            ערכי מי ברז, ניהול מאגר הדשנים וגיבוי מלא לקובץ JSON
          </p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400">
          <Settings className="w-5 h-5" />
        </span>
      </div>

      {/* 1. TAP WATER DEFAULTS */}
      <form
        onSubmit={handleSaveWaterDefaults}
        className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3.5"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
          <Droplets className="w-4 h-4 text-emerald-400" />
          <span>ערכי ברירת מחדל — מי ברז</span>
        </h2>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-zinc-400 mb-1">
              EC מי ברז (mS/cm)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="4"
              value={tapEc}
              onChange={(e) => setTapEc(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-sm font-bold text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
            />
            <span className="text-[11px] text-zinc-500 mt-1 block lab-num">
              שווה ערך ל-{Math.round((Number(tapEc) || 0) * 1000)} µS/cm
            </span>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">pH מי ברז</label>
            <input
              type="number"
              step="0.1"
              min="4"
              max="10"
              value={tapPh}
              onChange={(e) => setTapPh(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-zinc-800 px-3 py-2.5 text-sm font-bold text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
            />
            <span className="text-[11px] text-zinc-500 mt-1 block">
              ברירת מחדל מומלצת: 7.2
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition min-h-[44px]"
        >
          שמור ערכי מי ברז
        </button>
      </form>

      {/* 2. BACKUP & RESTORE (JSON) */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>גיבוי ושחזור נתונים (JSON)</span>
          </h2>
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[11px] text-emerald-300">
            <WifiOff className="w-3 h-3" />
            עובד אופליין
          </span>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          כל הנתונים נשמרים מקומית במכשיר ({plants.length} צמחים,{' '}
          {totalWaterings} השקיות מתועדות, {fertilizers.length} דשנים). מומלץ
          לייצא קובץ גיבוי תקופתי.
        </p>

        {importError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-amber-400/10 border border-amber-400/35 p-3 text-xs text-amber-300"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            id="btn-export-backup-json"
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition min-h-[46px]"
          >
            <Download className="w-4 h-4" />
            <span>ייצוא גיבוי (JSON)</span>
          </button>

          <label className="flex items-center justify-center gap-2 rounded-xl bg-slate-950 border border-zinc-700 py-3.5 text-xs font-bold text-zinc-100 hover:bg-zinc-800 transition cursor-pointer min-h-[46px]">
            <Upload className="w-4 h-4 text-emerald-400" />
            <span>שחזור מגיבוי</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* 3. FERTILIZER CATALOG MANAGEMENT */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
            <FlaskConical className="w-4 h-4 text-emerald-400" />
            <span>ניהול מאגר הדשנים ({fertilizers.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              onRestoreDefaultFertilizers();
              onNotify('רשימת דשני ברירת המחדל שוחזרה.');
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-zinc-100"
          >
            <RotateCcw className="w-3 h-3" />
            <span>שחזר מובנים</span>
          </button>
        </div>

        {/* Add New Fertilizer Form */}
        <form
          onSubmit={handleAddFert}
          className="rounded-xl bg-slate-950 border border-zinc-800 p-3.5 space-y-3 text-xs"
        >
          <span className="font-bold text-emerald-400 block">
            הוספת דשן / תוסף חדש למאגר
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-zinc-400 mb-1">שם הדשן *</label>
              <input
                type="text"
                required
                placeholder="למשל: PK 13/14 או מיקוריזה"
                value={fertName}
                onChange={(e) => setFertName(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">
                מיקום בסדר הערבוב
              </label>
              <select
                value={fertCategory}
                onChange={(e) => setFertCategory(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                {MIXING_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-zinc-400 mb-1">יחידת מינון</label>
              <select
                value={fertUnit}
                onChange={(e) => setFertUnit(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100"
              >
                <option value={'מ"ל/ל\''}>מ"ל לליטר</option>
                <option value={'גרם/ל\''}>גרם לליטר</option>
              </select>
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">
                מינון ברירת מחדל
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={fertDefaultDose}
                onChange={(e) => setFertDefaultDose(e.target.value)}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100 lab-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">הערת שימוש</label>
            <input
              type="text"
              placeholder="הנחיות מהילה או מטרת התוסף..."
              value={fertNote}
              onChange={(e) => setFertNote(e.target.value)}
              className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>הוסף דשן למאגר</span>
          </button>
        </form>

        {/* Existing Fertilizers List */}
        <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
          {fertilizers.map((fert) => {
            const catMeta = MIXING_CATEGORIES.find(
              (c) => c.id === fert.category
            );
            return (
              <div
                key={fert.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/80 border border-zinc-800 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-zinc-100">{fert.name}</span>
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      {catMeta?.label || fert.category}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400 block truncate">
                    ברירת מחדל: <span className="lab-num">{fert.defaultDose}</span>{' '}
                    {fert.unit}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteFertilizer(fert.id)}
                  aria-label={`מחק ${fert.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
