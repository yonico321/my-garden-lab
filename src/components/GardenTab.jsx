import React, { useState, useMemo } from 'react';
import {
  Sprout,
  Plus,
  Droplets,
  GitBranch,
  AlertTriangle,
  Sun,
  Lightbulb,
  ChevronLeft,
  FlaskConical,
  CheckCircle2,
  Container,
  Layers,
} from 'lucide-react';
import { ZONES, GRAFT_STATUSES } from '../data/presets';
import { getDaysSinceDate, plantHasOsmocote } from '../utils/labCalculations';

export default function GardenTab({
  plants,
  onSelectPlant,
  onAddPlantClick,
  onQuickWaterClick,
  onOpenInLab,
  onMarkWaterChanged,
}) {
  const [activeZone, setActiveZone] = useState('all');

  const filteredPlants = useMemo(() => {
    if (activeZone === 'all') return plants;
    return plants.filter((p) => p.zone === activeZone);
  }, [plants, activeZone]);

  const dueReminders = useMemo(() => {
    return plants
      .filter((p) => p.waterChangeIntervalDays)
      .map((p) => {
        const days = getDaysSinceDate(p.lastWaterChangeDate);
        const isDue = days === null || days >= p.waterChangeIntervalDays;
        return { plant: p, days, isDue };
      })
      .filter((item) => item.isDue);
  }, [plants]);

  const graftStatusMap = useMemo(() => {
    return Object.fromEntries(GRAFT_STATUSES.map((s) => [s.id, s]));
  }, []);

  return (
    <section className="space-y-4 pb-6" aria-label="הגינה שלי">
      {/* Top Action & Filter Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100 tracking-tight">
            הגינה שלי
          </h1>
          <p className="text-xs text-zinc-400">
            תיק רפואי, מעקב הרכבות והיסטוריית השקיות ({plants.length} צמחים)
          </p>
        </div>
        <button
          id="btn-add-new-plant"
          type="button"
          onClick={onAddPlantClick}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm active:scale-[0.98] transition hover:bg-emerald-400 min-h-[44px]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>צמח חדש</span>
        </button>
      </div>

      {/* Fast Zone Filter Pills */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
        role="tablist"
        aria-label="סינון לפי אזור גידול"
      >
        {ZONES.map((zone) => {
          const isActive = activeZone === zone.id;
          const count =
            zone.id === 'all'
              ? plants.length
              : plants.filter((p) => p.zone === zone.id).length;

          return (
            <button
              key={zone.id}
              id={`filter-zone-${zone.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveZone(zone.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition min-h-[42px] border ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
              }`}
            >
              {zone.id === 'balcony' && <Sun className="w-3.5 h-3.5" />}
              {zone.id === 'shed' && <Lightbulb className="w-3.5 h-3.5" />}
              {zone.id === 'all' && <Sprout className="w-3.5 h-3.5" />}
              <span>{zone.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] lab-num ${
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Shed Environment Info Banner */}
      {(activeZone === 'shed' || activeZone === 'all') && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-zinc-900/90 border border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <Lightbulb className="w-4 h-4" />
            </span>
            <div>
              <span className="font-semibold text-zinc-100">פרוטוקול מחסן פעיל: </span>
              <span>תאורת LED 240W (טיימר 16/8) + פלטת חימום להנבטה והשרשה</span>
            </div>
          </div>
        </div>
      )}

      {/* Smart Water Change Reminders (e.g. Kissabel Apple Cuttings every 2-3 days) */}
      {dueReminders.map(({ plant, days }) => (
        <div
          key={plant.id}
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-400/10 border border-amber-400/30 p-3.5 text-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-amber-300">
                תזכורת החלפת מים: {plant.name}
              </p>
              <p className="text-amber-200/85">
                נדרשת החלפת מים כל {plant.waterChangeIntervalDays}–
                {plant.waterChangeIntervalDays + 1} ימים
                {days !== null ? ` (עברו ${days} ימים מההחלפה האחרונה)` : ''}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onMarkWaterChanged(plant.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 active:scale-[0.98] transition min-h-[38px]"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>סמן הוחלפו היום</span>
          </button>
        </div>
      ))}

      {/* Plant Cards Grid */}
      {filteredPlants.length === 0 ? (
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-8 text-center space-y-3">
          <Sprout className="w-10 h-10 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">
            אין צמחים באזור זה כרגע.
          </p>
          <button
            type="button"
            onClick={onAddPlantClick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950"
          >
            <Plus className="w-4 h-4" />
            <span>הוסף צמח ראשון</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredPlants.map((plant) => {
            const lastLog = plant.wateringLogs?.[0] || null;
            const hasOsmocote = plantHasOsmocote(plant);
            const daysSinceWaterChange = plant.waterChangeIntervalDays
              ? getDaysSinceDate(plant.lastWaterChangeDate)
              : null;

            return (
              <article
                key={plant.id}
                className="rounded-2xl bg-zinc-900 border border-zinc-800/90 overflow-hidden transition hover:border-zinc-700"
              >
                {/* Clickable Main Card Body -> Opens Medical File */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectPlant(plant.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPlant(plant.id);
                    }
                  }}
                  className="p-4 space-y-3 cursor-pointer active:bg-zinc-800/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            plant.zone === 'balcony'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-sky-500/10 text-sky-300 border border-sky-500/20'
                          }`}
                        >
                          {plant.zone === 'balcony' ? 'מרפסת' : 'מחסן'}
                        </span>
                        <span className="inline-flex items-center rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                          שלב: {plant.stage}
                        </span>
                        {hasOsmocote && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                            Osmocote במצע
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-bold text-zinc-100 leading-snug">
                        {plant.name}
                      </h2>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800/80 text-zinc-400">
                      <ChevronLeft className="w-4 h-4" />
                    </span>
                  </div>

                  {/* Container & Substrate */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-zinc-300">
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/60 px-2.5 py-2 border border-zinc-800/80">
                      <Container className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{plant.container}</span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/60 px-2.5 py-2 border border-zinc-800/80">
                      <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{plant.substrate}</span>
                    </div>
                  </div>

                  {/* Grafts Pill Strip */}
                  {plant.grafts && plant.grafts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400">
                        <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                        הרכבות:
                      </span>
                      {plant.grafts.map((g) => {
                        const statusMeta =
                          graftStatusMap[g.status] || GRAFT_STATUSES[0];
                        return (
                          <span
                            key={g.id}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                          >
                            <span>{g.variety}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Water Change Reminder Badge on Card */}
                  {plant.waterChangeIntervalDays && (
                    <div className="flex items-center justify-between rounded-lg bg-amber-400/10 border border-amber-400/25 px-2.5 py-1.5 text-xs text-amber-300">
                      <span className="flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>
                          החלפת מים כל {plant.waterChangeIntervalDays}–
                          {plant.waterChangeIntervalDays + 1} ימים
                        </span>
                      </span>
                      {daysSinceWaterChange !== null && (
                        <span className="text-[11px] text-amber-200/80">
                          לפני {daysSinceWaterChange} ימים
                        </span>
                      )}
                    </div>
                  )}

                  {/* Last Watering Readout */}
                  {lastLog ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/80 px-3 py-2 text-xs border border-zinc-800/70">
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <Droplets className="w-3.5 h-3.5 text-emerald-400" />
                        <span>השקיה אחרונה:</span>
                        <span className="text-zinc-200 font-medium lab-num">
                          {lastLog.date.slice(0, 10)}
                        </span>
                        <span className="text-zinc-500">•</span>
                        <span className="text-zinc-200 font-medium">
                          <span className="lab-num">{lastLog.liters}</span> ל'
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        {lastLog.ecIn !== null && (
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300 font-medium lab-num">
                            EC {lastLog.ecIn}
                          </span>
                        )}
                        {lastLog.phIn !== null && (
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300 font-medium lab-num">
                            pH {lastLog.phIn}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">טרם תועדה השקיה לצמח זה</p>
                  )}
                </div>

                {/* Card Bottom Quick Actions Bar */}
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-zinc-800 border-t border-zinc-800 bg-zinc-900/60">
                  <button
                    type="button"
                    onClick={() => onQuickWaterClick(plant)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-emerald-400 hover:bg-zinc-800/70 active:bg-zinc-800 transition min-h-[42px]"
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    <span>השקיה מהירה</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInLab(plant)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800/70 active:bg-zinc-800 transition min-h-[42px]"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
                    <span>רקיחה במעבדה</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
