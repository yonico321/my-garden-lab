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
  ChevronDown,
  ChevronUp,
  FlaskConical,
  CheckCircle2,
  Container,
  Layers,
  ClipboardCopy,
  BellRing,
  Camera,
} from 'lucide-react';
import { ZONES, GRAFT_STATUSES } from '../data/presets';
import {
  plantHasOsmocote,
  collectAllPlantTasks,
  detectSubstrateSalinity,
} from '../utils/labCalculations';

export default function GardenTab({
  plants,
  photoCounts = {},
  onSelectPlant,
  onAddPlantClick,
  onQuickWaterClick,
  onOpenInLab,
  onCompleteTask,
  onCopyConsultationSummary,
}) {
  const [activeZone, setActiveZone] = useState('all');
  const [tasksCollapsed, setTasksCollapsed] = useState(false);
  const [showUpcomingTasks, setShowUpcomingTasks] = useState(false);

  const filteredPlants = useMemo(() => {
    if (activeZone === 'all') return plants;
    return plants.filter((p) => p.zone === activeZone);
  }, [plants, activeZone]);

  const allTasks = useMemo(() => collectAllPlantTasks(plants), [plants]);
  const actionableTasks = useMemo(
    () => allTasks.filter((t) => t.isActionable),
    [allTasks]
  );
  const overdueCount = useMemo(
    () => actionableTasks.filter((t) => t.status === 'overdue').length,
    [actionableTasks]
  );

  const displayedTasks = showUpcomingTasks ? allTasks : actionableTasks;

  const graftStatusMap = useMemo(() => {
    return Object.fromEntries(GRAFT_STATUSES.map((s) => [s.id, s]));
  }, []);

  const actionableByPlant = useMemo(() => {
    const map = {};
    for (const item of actionableTasks) {
      if (!map[item.plantId]) map[item.plantId] = [];
      map[item.plantId].push(item);
    }
    return map;
  }, [actionableTasks]);

  return (
    <section className="space-y-4 pb-6" aria-label="הגינה שלי">
      {/* Top Action & Filter Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100 tracking-tight">
            הגינה שלי
          </h1>
          <p className="text-xs text-zinc-400">
            תיק רפואי, משימות מחזוריות, גלריה והשקיות ({plants.length} צמחים)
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

      {/* UPGRADE 1: COMPACT COLLAPSIBLE "משימות להיום" ("המוח התפעולי") */}
      <div
        className={`rounded-2xl border overflow-hidden transition ${
          overdueCount > 0
            ? 'bg-zinc-900 border-red-500/35'
            : actionableTasks.length > 0
            ? 'bg-zinc-900 border-amber-400/35'
            : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <button
          id="btn-toggle-today-tasks"
          type="button"
          onClick={() => setTasksCollapsed((v) => !v)}
          className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-right hover:bg-zinc-800/40 transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                overdueCount > 0
                  ? 'bg-red-500/15 text-red-400'
                  : actionableTasks.length > 0
                  ? 'bg-amber-400/15 text-amber-400'
                  : 'bg-emerald-500/15 text-emerald-400'
              }`}
            >
              <BellRing className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-zinc-100">
                  משימות להיום
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold border lab-num ${
                    overdueCount > 0
                      ? 'bg-red-500/15 text-red-300 border-red-500/35'
                      : actionableTasks.length > 0
                      ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  {actionableTasks.length === 0
                    ? 'הכול בוצע ✓'
                    : `${actionableTasks.length} לביצוע`}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                {actionableTasks.length > 0
                  ? 'המוח התפעולי — לחץ "בוצע" לאיפוס המחזור הבא'
                  : 'אין משימות שממתינות להיום. ניתן לצפות במשימות הבאות.'}
              </p>
            </div>
          </div>

          <span className="text-zinc-400 shrink-0">
            {tasksCollapsed ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </span>
        </button>

        {!tasksCollapsed && (
          <div className="border-t border-zinc-800/80 px-3.5 py-3 space-y-2.5 text-xs">
            {displayedTasks.length === 0 ? (
              <div className="flex items-center justify-between gap-2 text-zinc-400 py-1">
                <span>כל המשימות המחזוריות מעודכנות להיום!</span>
                {allTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowUpcomingTasks(true)}
                    className="text-emerald-400 font-semibold hover:underline"
                  >
                    הצג מחזורים קרובים ({allTasks.length})
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                  {displayedTasks.map((item) => (
                    <div
                      key={`${item.plantId}-${item.task.id}`}
                      className="flex items-center justify-between gap-2.5 rounded-xl bg-slate-950/85 border border-zinc-800 px-3 py-2.5"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectPlant(item.plantId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectPlant(item.plantId);
                          }
                        }}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-zinc-100">
                            {item.task.title}
                          </span>
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${item.badgeClass}`}
                          >
                            {item.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                          <span className="text-zinc-300 font-medium">
                            {item.plantName}
                          </span>{' '}
                          • כל{' '}
                          <span className="lab-num">
                            {item.task.intervalDays}
                          </span>{' '}
                          ימים
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onCompleteTask(item.plantId, item.task.id, item.task.title)
                        }
                        className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition min-h-[38px] ${
                          item.status === 'overdue'
                            ? 'bg-red-500 text-slate-950 hover:bg-red-400'
                            : item.status === 'due'
                            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            : 'bg-zinc-800 text-emerald-400 hover:bg-zinc-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>בוצע</span>
                      </button>
                    </div>
                  ))}
                </div>

                {allTasks.length > actionableTasks.length && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => setShowUpcomingTasks((v) => !v)}
                      className="text-[11px] font-semibold text-zinc-400 hover:text-emerald-400"
                    >
                      {showUpcomingTasks
                        ? 'הסתר משימות עתידיות'
                        : `הצג גם משימות עתידיות (${
                            allTasks.length - actionableTasks.length
                          })`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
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
              <span className="font-semibold text-zinc-100">
                פרוטוקול מחסן פעיל:{' '}
              </span>
              <span>תאורת LED 240W (טיימר 16/8) + פלטת חימום להנבטה והשרשה</span>
            </div>
          </div>
        </div>
      )}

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
            const plantDueTasks = actionableByPlant[plant.id] || [];
            const photoCount = photoCounts[plant.id] || 0;
            const lastSalinity = lastLog
              ? detectSubstrateSalinity(lastLog.ecIn, lastLog.ecOut)
              : { isSaline: false };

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
                      <div className="flex flex-wrap items-center gap-1.5">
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
                        {photoCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-emerald-300 lab-num">
                            <Camera className="w-3 h-3" />
                            {photoCount}
                          </span>
                        )}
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

                  {/* Due Recurring Tasks Badges on Card */}
                  {plantDueTasks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {plantDueTasks.map((t) => (
                        <span
                          key={t.task.id}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${t.badgeClass}`}
                        >
                          <BellRing className="w-3 h-3 shrink-0" />
                          <span>
                            {t.task.title} ({t.label})
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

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

                  {/* Last Watering Readout */}
                  {lastLog ? (
                    <div className="space-y-1.5">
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

                      {lastSalinity.isSaline && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 px-2.5 py-1.5 text-[11px] font-medium text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>
                            חשד להמלחת מצע (+
                            <span className="lab-num">{lastSalinity.delta}</span>{' '}
                            EC בנגר) – מומלץ להשקות במים נקיים בהשקיה הבאה
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      טרם תועדה השקיה לצמח זה
                    </p>
                  )}
                </div>

                {/* Card Bottom Quick Actions Bar (3 actions including Upgrade 3 Copy Summary) */}
                <div className="grid grid-cols-3 divide-x divide-x-reverse divide-zinc-800 border-t border-zinc-800 bg-zinc-900/60">
                  <button
                    type="button"
                    onClick={() => onQuickWaterClick(plant)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-1 text-xs font-semibold text-emerald-400 hover:bg-zinc-800/70 active:bg-zinc-800 transition min-h-[44px]"
                  >
                    <Droplets className="w-3.5 h-3.5 shrink-0" />
                    <span>השקיה מהירה</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInLab(plant)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-1 text-xs font-semibold text-zinc-300 hover:bg-zinc-800/70 active:bg-zinc-800 transition min-h-[44px]"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>רקיחה במעבדה</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyConsultationSummary(plant)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-1 text-xs font-semibold text-amber-300 hover:bg-zinc-800/70 active:bg-zinc-800 transition min-h-[44px]"
                    title="העתק סיכום להתייעצות"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
                    <span>העתק סיכום</span>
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
