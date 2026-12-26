import React, { useState } from 'react';
import {
  X,
  Edit3,
  Trash2,
  GitBranch,
  Droplets,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  FlaskConical,
  ClipboardCopy,
  BellRing,
  Camera,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { GRAFT_STATUSES } from '../data/presets';
import {
  plantHasOsmocote,
  evaluateRecurringTask,
  detectSubstrateSalinity,
} from '../utils/labCalculations';
import PlantGallerySection from './PlantGallerySection';
import PlantChartsSection from './PlantChartsSection';

const TASK_PRESETS = [
  { title: 'החלפת מים לייחורים', intervalDays: 2 },
  { title: 'בדיקת לחות מצע', intervalDays: 3 },
  { title: 'דישון', intervalDays: 14 },
  { title: 'שטיפת מצע במים נקיים', intervalDays: 30 },
];

export default function PlantMedicalFileModal({
  plant,
  photoCount = 0,
  onPhotosChanged,
  onClose,
  onEditPlant,
  onDeletePlant,
  onQuickWater,
  onOpenInLab,
  onCopyConsultationSummary,
  onAddRecurringTask,
  onCompleteRecurringTask,
  onDeleteRecurringTask,
  onAddGraft,
  onUpdateGraft,
  onDeleteGraft,
  onDeleteWateringLog,
  onNotify,
}) {
  const [activeSubTab, setActiveSubTab] = useState('medical'); // 'medical' | 'gallery' | 'charts'
  const [showAddGraft, setShowAddGraft] = useState(false);
  const [graftVariety, setGraftVariety] = useState('');
  const [graftDate, setGraftDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [graftStatus, setGraftStatus] = useState('healing');
  const [graftNotes, setGraftNotes] = useState('');
  const [confirmDeletePlant, setConfirmDeletePlant] = useState(false);

  // Recurring task form state
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskInterval, setTaskInterval] = useState('7');
  const [taskStartDueNow, setTaskStartDueNow] = useState(false);

  if (!plant) return null;

  const hasOsmocote = plantHasOsmocote(plant);

  const handleCreateGraft = (e) => {
    e.preventDefault();
    if (!graftVariety.trim()) return;
    onAddGraft(plant.id, {
      variety: graftVariety,
      date: graftDate,
      status: graftStatus,
      notes: graftNotes,
    });
    setGraftVariety('');
    setGraftNotes('');
    setShowAddGraft(false);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddRecurringTask(plant.id, {
      title: taskTitle,
      intervalDays: Number(taskInterval) || 7,
      startDueNow: taskStartDueNow,
      isWaterChange: taskTitle.includes('החלפת מים'),
    });
    setTaskTitle('');
    setTaskInterval('7');
    setTaskStartDueNow(false);
    setShowAddTask(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="medical-file-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3.5 bg-zinc-900">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-emerald-400">
              התיק הרפואי של הצמח
            </span>
            <h2
              id="medical-file-title"
              className="text-lg font-bold text-zinc-100 truncate"
            >
              {plant.name}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditPlant(plant)}
              aria-label="עריכת פרטי צמח"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-700 transition"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeletePlant((v) => !v)}
              aria-label="מחיקת צמח"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-red-400 hover:bg-red-500/15 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגירה"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300 hover:text-zinc-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs Switcher: Medical File vs Photo Tracking Gallery */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-zinc-800 bg-slate-950/60 px-3 py-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('medical')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition min-h-[40px] ${
              activeSubTab === 'medical'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>תיק והשקיות</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('gallery')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition min-h-[40px] ${
              activeSubTab === 'gallery'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>גלריה ({photoCount})</span>
          </button>
          <button
            id="btn-subtab-charts"
            type="button"
            onClick={() => setActiveSubTab('charts')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition min-h-[40px] ${
              activeSubTab === 'charts'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>גרפים ומגמות</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 space-y-5">
          {/* Delete Confirmation Inline Alert */}
          {confirmDeletePlant && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 space-y-2.5 text-xs">
              <p className="font-bold text-red-300">
                למחוק את "{plant.name}", היסטוריית ההשקיות והתמונות שלו?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeletePlant(plant.id);
                    onClose();
                  }}
                  className="rounded-lg bg-red-500 px-3 py-2 font-bold text-slate-950"
                >
                  כן, מחק צמח
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeletePlant(false)}
                  className="rounded-lg bg-zinc-800 px-3 py-2 font-semibold text-zinc-200"
                >
                  ביטול
                </button>
              </div>
            </div>
          )}

          {activeSubTab === 'charts' ? (
            <PlantChartsSection plant={plant} />
          ) : activeSubTab === 'gallery' ? (
            <PlantGallerySection
              plant={plant}
              onPhotosChanged={onPhotosChanged}
              onNotify={onNotify}
            />
          ) : (
            <>
              {/* UPGRADE 3: PROMINENT COPY CONSULTATION SUMMARY BUTTON */}
              <button
                id="btn-copy-consultation-summary"
                type="button"
                onClick={() => onCopyConsultationSummary(plant)}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400/15 border border-amber-400/40 py-3 px-4 text-xs font-bold text-amber-300 hover:bg-amber-400/25 active:scale-[0.99] transition min-h-[44px]"
              >
                <ClipboardCopy className="w-4 h-4 text-amber-400" />
                <span>העתק סיכום להתייעצות (פרטי צמח + הרכבות + 3 השקיות אחרונות)</span>
              </button>

              {/* Base Clinical Specs */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block mb-0.5">אזור גידול</span>
                  <span className="font-semibold text-zinc-100">
                    {plant.zone === 'balcony'
                      ? 'מרפסת (עצים ופלפלים)'
                      : 'מחסן (LED 240W + חימום)'}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block mb-0.5">
                    שלב התפתחות
                  </span>
                  <span className="font-semibold text-emerald-400">
                    {plant.stage}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block mb-0.5">
                    נפח / סוג מיכל
                  </span>
                  <span className="font-semibold text-zinc-100">
                    {plant.container}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3">
                  <span className="text-zinc-400 block mb-0.5">הרכב מצע</span>
                  <span className="font-semibold text-zinc-100">
                    {plant.substrate}
                  </span>
                </div>
              </div>

              {hasOsmocote && (
                <div className="flex items-start gap-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30 p-3 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    במצע קיים דשן שחרור מבוקר (Osmocote) — יש להפחית מינון דשן
                    נוזלי ולעקוב אחרי EC נגר.
                  </span>
                </div>
              )}

              {plant.notes && (
                <div className="rounded-xl bg-slate-950/60 border border-zinc-800 p-3 text-xs text-zinc-300 leading-relaxed">
                  <span className="font-semibold text-zinc-200 block mb-1">
                    הערות תיק רפואי:
                  </span>
                  {plant.notes}
                </div>
              )}

              {/* Quick Actions inside Medical File */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onQuickWater(plant)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition min-h-[44px]"
                >
                  <Droplets className="w-4 h-4" />
                  <span>תיעוד השקיה מהירה</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInLab(plant);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl bg-zinc-800 border border-zinc-700 py-3 text-xs font-bold text-zinc-100 hover:bg-zinc-700 active:scale-[0.99] transition min-h-[44px]"
                >
                  <FlaskConical className="w-4 h-4 text-emerald-400" />
                  <span>טען במעבדת מים</span>
                </button>
              </div>

              {/* UPGRADE 1: RECURRING TASKS SECTION PER PLANT */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                    <BellRing className="w-4 h-4 text-emerald-400" />
                    <span>
                      משימות מחזוריות ({plant.recurringTasks?.length || 0})
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddTask((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-zinc-700 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>משימה חדשה</span>
                  </button>
                </div>

                {showAddTask && (
                  <form
                    onSubmit={handleCreateTask}
                    className="rounded-xl bg-slate-950 border border-zinc-800 p-3.5 space-y-3 text-xs"
                  >
                    <div>
                      <span className="text-[11px] text-zinc-400 block mb-1.5">
                        בחירה מהירה:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {TASK_PRESETS.map((preset) => (
                          <button
                            key={preset.title}
                            type="button"
                            onClick={() => {
                              setTaskTitle(preset.title);
                              setTaskInterval(String(preset.intervalDays));
                            }}
                            className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300"
                          >
                            {preset.title} ({preset.intervalDays} ימים)
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-zinc-400 mb-1">
                          שם המשימה *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="למשל: בדיקת לחות מצע / דישון"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 mb-1">
                          תדירות (בימים) *
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="365"
                          required
                          value={taskInterval}
                          onChange={(e) => setTaskInterval(e.target.value)}
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-100 lab-num focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={taskStartDueNow}
                        onChange={(e) => setTaskStartDueNow(e.target.checked)}
                        className="h-4 w-4 accent-amber-400"
                      />
                      <span>סמן כמשימה לביצוע כבר היום</span>
                    </label>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-500 px-3.5 py-2 font-bold text-slate-950"
                      >
                        שמור משימה מחזורית
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddTask(false)}
                        className="rounded-lg bg-zinc-800 px-3 py-2 text-zinc-300"
                      >
                        ביטול
                      </button>
                    </div>
                  </form>
                )}

                {(!plant.recurringTasks || plant.recurringTasks.length === 0) &&
                !showAddTask ? (
                  <p className="rounded-xl bg-slate-950/50 border border-zinc-800/80 p-3 text-xs text-zinc-500">
                    לא הוגדרו משימות מחזוריות לצמח זה.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(plant.recurringTasks || []).map((task) => {
                      const ev = evaluateRecurringTask(task);
                      return (
                        <div
                          key={task.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/75 border border-zinc-800 p-3 text-xs"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-zinc-100">
                                {task.title}
                              </span>
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${ev.badgeClass}`}
                              >
                                {ev.label}
                              </span>
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              מחזור: כל{' '}
                              <span className="lab-num font-semibold text-zinc-300">
                                {task.intervalDays}
                              </span>{' '}
                              ימים • בוצע לאחרונה:{' '}
                              <span className="lab-num">
                                {task.lastCompletedDate || 'טרם בוצע'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onCompleteRecurringTask(
                                  plant.id,
                                  task.id,
                                  task.title
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition min-h-[34px] ${
                                ev.status === 'overdue'
                                  ? 'bg-red-500 text-slate-950'
                                  : ev.status === 'due'
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-zinc-800 text-emerald-400 hover:bg-zinc-700'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>בוצע</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteRecurringTask(plant.id, task.id)
                              }
                              aria-label="מחק משימה מחזורית"
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* GRAFTS TRACKING SECTION */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                    <GitBranch className="w-4 h-4 text-emerald-400" />
                    <span>מעקב הרכבות ({plant.grafts?.length || 0})</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddGraft((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-zinc-700 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>הרכבה חדשה</span>
                  </button>
                </div>

                {showAddGraft && (
                  <form
                    onSubmit={handleCreateGraft}
                    className="rounded-xl bg-slate-950 border border-zinc-800 p-3.5 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-zinc-400 mb-1">
                          זן הרוכב *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="למשל: תפוז דם / שלי"
                          value={graftVariety}
                          onChange={(e) => setGraftVariety(e.target.value)}
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 mb-1">
                          תאריך הרכבה
                        </label>
                        <input
                          type="date"
                          value={graftDate}
                          onChange={(e) => setGraftDate(e.target.value)}
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none lab-num"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-zinc-400 mb-1">
                        סטטוס קליטה
                      </label>
                      <select
                        value={graftStatus}
                        onChange={(e) => setGraftStatus(e.target.value)}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      >
                        {GRAFT_STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-zinc-400 mb-1">הערות</label>
                      <input
                        type="text"
                        placeholder="שיטת הרכבה, מיקום ענף, מצב ניצנים..."
                        value={graftNotes}
                        onChange={(e) => setGraftNotes(e.target.value)}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-zinc-100 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-500 px-3.5 py-2 font-bold text-slate-950"
                      >
                        שמור הרכבה
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddGraft(false)}
                        className="rounded-lg bg-zinc-800 px-3 py-2 text-zinc-300"
                      >
                        ביטול
                      </button>
                    </div>
                  </form>
                )}

                {(!plant.grafts || plant.grafts.length === 0) &&
                !showAddGraft ? (
                  <p className="rounded-xl bg-slate-950/50 border border-zinc-800/80 p-3 text-xs text-zinc-500">
                    אין הרכבות רשומות על צמח זה.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(plant.grafts || []).map((graft) => {
                      const currentStatus =
                        GRAFT_STATUSES.find((s) => s.id === graft.status) ||
                        GRAFT_STATUSES[0];
                      return (
                        <div
                          key={graft.id}
                          className="rounded-xl bg-slate-950/70 border border-zinc-800 p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold text-zinc-100 text-sm">
                              {graft.variety}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <select
                                aria-label={`סטטוס הרכבה ${graft.variety}`}
                                value={graft.status}
                                onChange={(e) =>
                                  onUpdateGraft(plant.id, graft.id, {
                                    status: e.target.value,
                                  })
                                }
                                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none ${currentStatus.badgeClass} bg-zinc-900`}
                              >
                                {GRAFT_STATUSES.map((s) => (
                                  <option
                                    key={s.id}
                                    value={s.id}
                                    className="bg-zinc-900 text-zinc-100"
                                  >
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteGraft(plant.id, graft.id)
                                }
                                aria-label="מחק הרכבה"
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>תאריך הרכבה:</span>
                            <span className="lab-num text-zinc-300">
                              {graft.date}
                            </span>
                          </div>
                          {graft.notes && (
                            <p className="text-zinc-300">{graft.notes}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* WATERING TIMELINE SECTION */}
              <div className="space-y-3 pt-1">
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                  <Droplets className="w-4 h-4 text-emerald-400" />
                  <span>
                    ציר זמן השקיות ודישון ({plant.wateringLogs?.length || 0})
                  </span>
                </h3>

                {!plant.wateringLogs || plant.wateringLogs.length === 0 ? (
                  <p className="rounded-xl bg-slate-950/50 border border-zinc-800/80 p-4 text-xs text-zinc-500 text-center">
                    טרם נרשמו השקיות בתיק הרפואי של צמח זה.
                  </p>
                ) : (
                  <div className="relative border-r-2 border-zinc-800 pr-4 space-y-3 mr-1.5">
                    {plant.wateringLogs.map((log) => {
                      const salinity = detectSubstrateSalinity(
                        log.ecIn,
                        log.ecOut
                      );

                      return (
                        <div
                          key={log.id}
                          className="relative rounded-xl bg-slate-950/80 border border-zinc-800 p-3.5 space-y-2.5 text-xs"
                        >
                          <span className="absolute -right-[23px] top-4 h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-zinc-900" />

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-zinc-100 lab-num">
                                {log.date.replace('T', ' ')}
                              </span>
                              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                <span className="lab-num">{log.liters}</span>{' '}
                                ליטר
                              </span>
                              {log.waterSourceLabel && (
                                <span className="text-[11px] text-zinc-400">
                                  ({log.waterSourceLabel})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteWateringLog(plant.id, log.id)
                              }
                              aria-label="מחיקת רשומת השקיה"
                              className="p-1 text-zinc-500 hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Inflow vs Runoff Metrics */}
                          <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-lg bg-zinc-900 px-2.5 py-2 border border-zinc-800/80">
                              <span className="text-[11px] text-zinc-400 block">
                                כניסה (Inflow)
                              </span>
                              <div className="font-semibold text-emerald-300 lab-num mt-0.5">
                                EC {log.ecIn ?? '—'} | pH {log.phIn ?? '—'}
                              </div>
                            </div>
                            <div className="rounded-lg bg-zinc-900 px-2.5 py-2 border border-zinc-800/80">
                              <span className="text-[11px] text-zinc-400 block">
                                נגר (Runoff)
                              </span>
                              <div
                                className={`font-semibold lab-num mt-0.5 ${
                                  salinity.isSaline
                                    ? 'text-amber-300'
                                    : 'text-zinc-200'
                                }`}
                              >
                                EC {log.ecOut ?? '—'} | pH {log.phOut ?? '—'}
                              </div>
                            </div>
                          </div>

                          {salinity.isSaline && (
                            <div
                              role="alert"
                              className="flex items-start gap-2 rounded-lg bg-amber-400/10 border border-amber-400/35 px-2.5 py-2 text-[11px] font-semibold text-amber-300"
                            >
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              <span>
                                חשד להמלחת מצע – מומלץ לבצע השקיה במים נקיים
                                בהשקיה הבאה (פער EC נגר:{' '}
                                <span className="lab-num">
                                  +{salinity.delta}
                                </span>
                                )
                              </span>
                            </div>
                          )}

                          {log.fertilizers && log.fertilizers.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {log.fertilizers.map((f, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300"
                                >
                                  {f}
                                </span>
                              ))}
                            </div>
                          )}

                          {log.notes && (
                            <p className="text-zinc-300 leading-relaxed">
                              {log.notes}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
