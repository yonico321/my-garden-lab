import React, { useState, useEffect, useCallback } from 'react';
import {
  Sprout,
  FlaskConical,
  Settings,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useGardenStore } from './hooks/useGardenStore';
import {
  buildPlantConsultationSummary,
  copyTextToClipboard,
  detectSubstrateSalinity,
} from './utils/labCalculations';
import { getPhotoCountsByPlant } from './utils/photoDb';
import GardenTab from './components/GardenTab';
import PlantMedicalFileModal from './components/PlantMedicalFileModal';
import PlantFormModal from './components/PlantFormModal';
import QuickWaterModal from './components/QuickWaterModal';
import WaterLabTab from './components/WaterLabTab';
import SettingsTab from './components/SettingsTab';

const NAV_TABS = [
  { id: 'garden', label: 'הגינה שלי', icon: Sprout },
  { id: 'lab', label: 'מעבדת מים', icon: FlaskConical },
  { id: 'settings', label: 'הגדרות וגיבוי', icon: Settings },
];

export default function App() {
  const store = useGardenStore();

  const [activeTab, setActiveTab] = useState('garden');
  const [selectedPlantId, setSelectedPlantId] = useState(null);
  const [isPlantFormOpen, setIsPlantFormOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);
  const [quickWaterPlant, setQuickWaterPlant] = useState(null);
  const [labPreselectedPlantId, setLabPreselectedPlantId] = useState(null);
  const [toast, setToast] = useState({ message: '', tone: 'emerald' });
  const [photoCounts, setPhotoCounts] = useState({});
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const refreshPhotoCounts = useCallback(async () => {
    const counts = await getPhotoCountsByPlant();
    setPhotoCounts(counts);
  }, []);

  useEffect(() => {
    refreshPhotoCounts();
  }, [refreshPhotoCounts]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showToast = useCallback((message, tone = 'emerald', durationMs = 3400) => {
    setToast({ message, tone });
    window.clearTimeout(window.__gardenToastTimer);
    window.__gardenToastTimer = window.setTimeout(() => {
      setToast({ message: '', tone: 'emerald' });
    }, durationMs);
  }, []);

  const selectedPlant =
    store.plants.find((p) => p.id === selectedPlantId) || null;

  const handleOpenAddPlant = () => {
    setEditingPlant(null);
    setIsPlantFormOpen(true);
  };

  const handleOpenEditPlant = (plant) => {
    setEditingPlant(plant);
    setIsPlantFormOpen(true);
  };

  const handleSavePlantForm = (data) => {
    if (editingPlant) {
      store.updatePlant(editingPlant.id, data);
      showToast(`הצמח "${data.name}" עודכן.`);
    } else {
      store.addPlant(data);
      showToast(`הצמח "${data.name}" נוסף לגינה.`);
    }
  };

  const handleOpenInLab = (plant) => {
    setLabPreselectedPlantId(plant.id);
    setActiveTab('lab');
  };

  const handleSaveWaterLog = (plantIds, logData, alsoMarkWaterChanged) => {
    store.logWateringForPlants(plantIds, logData, alsoMarkWaterChanged);
    const salinity = detectSubstrateSalinity(logData.ecIn, logData.ecOut);
    if (salinity.isSaline) {
      showToast(
        'חשד להמלחת מצע – מומלץ לבצע השקיה במים נקיים בהשקיה הבאה',
        'amber',
        5500
      );
      return;
    }
    showToast(
      plantIds.length > 1
        ? `ההשקיה נשמרה בתיק הרפואי של ${plantIds.length} צמחים.`
        : 'ההשקיה תועדה בתיק הרפואי.'
    );
  };

  const handleCopyConsultationSummary = async (plant) => {
    const summaryText = buildPlantConsultationSummary(plant);
    const copied = await copyTextToClipboard(summaryText);
    if (copied) {
      showToast('הסיכום הועתק!');
    } else {
      showToast('לא ניתן היה להעתיק ללוח במכשיר זה.', 'amber');
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-dvh bg-slate-950 text-zinc-100 flex flex-col"
    >
      {/* Top Compact Mobile App Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="./icon-192.png"
              alt="סמל הגינה שלי"
              className="h-8 w-8 rounded-xl border border-zinc-800 object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-zinc-100 leading-none">
                  הבוטניקאי והרוקח
                </span>
                <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400 lab-num leading-none">
                  v2.0
                </span>
              </div>
              <span className="text-[11px] text-zinc-400 block mt-0.5">
                ניהול גינה, משימות, גלריה ומעבדת דישון
              </span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
              isOnline
                ? 'bg-zinc-900 text-zinc-300 border-zinc-800'
                : 'bg-amber-400/10 text-amber-300 border-amber-400/30'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3 h-3 text-emerald-400" />
                <span>מקומי פעיל</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-amber-400" />
                <span>מצב אופליין</span>
              </>
            )}
          </span>
        </div>
      </header>

      {/* Toast Feedback Banner */}
      {toast.message && (
        <div
          role="status"
          className={`fixed top-16 inset-x-4 z-50 mx-auto max-w-md flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-semibold shadow-2xl border ${
            toast.tone === 'amber'
              ? 'border-amber-400/45 text-amber-300'
              : 'border-emerald-500/40 text-emerald-300'
          }`}
        >
          {toast.tone === 'amber' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Active Tab View */}
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-24">
        {activeTab === 'garden' && (
          <GardenTab
            plants={store.plants}
            photoCounts={photoCounts}
            onSelectPlant={(id) => setSelectedPlantId(id)}
            onAddPlantClick={handleOpenAddPlant}
            onQuickWaterClick={(plant) => setQuickWaterPlant(plant)}
            onOpenInLab={handleOpenInLab}
            onCompleteTask={(plantId, taskId, title) => {
              store.completeRecurringTask(plantId, taskId);
              showToast(`המשימה "${title}" סומנה כבוצעה — הטיימר אופס למחזור הבא.`);
            }}
            onCopyConsultationSummary={handleCopyConsultationSummary}
          />
        )}

        {activeTab === 'lab' && (
          <WaterLabTab
            plants={store.plants}
            fertilizers={store.fertilizers}
            settings={store.settings}
            preselectedPlantId={labPreselectedPlantId}
            onClearPreselectedPlant={() => setLabPreselectedPlantId(null)}
            onSaveToMedicalFiles={handleSaveWaterLog}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            settings={store.settings}
            fertilizers={store.fertilizers}
            plants={store.plants}
            fullState={store.fullState}
            onUpdateSettings={store.updateSettings}
            onAddFertilizer={store.addFertilizer}
            onDeleteFertilizer={(id) => {
              store.deleteFertilizer(id);
              showToast('הדשן הוסר מהרשימה.');
            }}
            onRestoreDefaultFertilizers={store.restoreDefaultFertilizers}
            onImportBackup={store.importBackup}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Fixed Bottom One-Handed Navigation Bar */}
      <nav
        aria-label="ניווט ראשי"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-zinc-800/90 bg-slate-950/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3 px-2 py-1.5">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition min-h-[52px] ${
                  isActive
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <PlantMedicalFileModal
        plant={selectedPlant}
        photoCount={selectedPlant ? photoCounts[selectedPlant.id] || 0 : 0}
        onPhotosChanged={refreshPhotoCounts}
        onClose={() => setSelectedPlantId(null)}
        onEditPlant={handleOpenEditPlant}
        onDeletePlant={(id) => {
          store.deletePlant(id);
          refreshPhotoCounts();
          showToast('הצמח נמחק מהגינה.');
        }}
        onQuickWater={(plant) => setQuickWaterPlant(plant)}
        onOpenInLab={handleOpenInLab}
        onCopyConsultationSummary={handleCopyConsultationSummary}
        onAddRecurringTask={(plantId, taskData) => {
          store.addRecurringTask(plantId, taskData);
          showToast('המשימה המחזורית נוספה לצמח.');
        }}
        onCompleteRecurringTask={(plantId, taskId, title) => {
          store.completeRecurringTask(plantId, taskId);
          showToast(`המשימה "${title}" בוצעה — הטיימר אופס למחזור הבא.`);
        }}
        onDeleteRecurringTask={(plantId, taskId) => {
          store.deleteRecurringTask(plantId, taskId);
          showToast('המשימה המחזורית הוסרה.');
        }}
        onAddGraft={(plantId, graftData) => {
          store.addGraft(plantId, graftData);
          showToast('ההרכבה נוספה לתיק הצמח.');
        }}
        onUpdateGraft={store.updateGraft}
        onDeleteGraft={store.deleteGraft}
        onDeleteWateringLog={store.deleteWateringLog}
        onNotify={showToast}
      />

      <PlantFormModal
        isOpen={isPlantFormOpen}
        initialPlant={editingPlant}
        onClose={() => setIsPlantFormOpen(false)}
        onSave={handleSavePlantForm}
      />

      <QuickWaterModal
        plant={quickWaterPlant}
        fertilizers={store.fertilizers}
        defaultTapEc={store.settings.tapWaterEc}
        defaultTapPh={store.settings.tapWaterPh}
        onClose={() => setQuickWaterPlant(null)}
        onSaveLog={handleSaveWaterLog}
      />
    </div>
  );
}
