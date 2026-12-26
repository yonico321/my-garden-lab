import { useState, useEffect, useCallback } from 'react';
import {
  INITIAL_PLANTS,
  INITIAL_FERTILIZERS,
  DEFAULT_SETTINGS,
} from '../data/presets';

export const STORAGE_KEY = 'garden_water_lab_pwa_v1';

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        version: 1,
        plants: INITIAL_PLANTS,
        fertilizers: INITIAL_FERTILIZERS,
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      plants: Array.isArray(parsed.plants) ? parsed.plants : INITIAL_PLANTS,
      fertilizers: Array.isArray(parsed.fertilizers)
        ? parsed.fertilizers
        : INITIAL_FERTILIZERS,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return {
      version: 1,
      plants: INITIAL_PLANTS,
      fertilizers: INITIAL_FERTILIZERS,
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function validateBackupPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'קובץ הגיבוי אינו אובייקט JSON תקין.' };
  }
  if (!Array.isArray(payload.plants)) {
    return { valid: false, error: 'קובץ הגיבוי חסר רשימת צמחים (plants).' };
  }
  if (!Array.isArray(payload.fertilizers)) {
    return { valid: false, error: 'קובץ הגיבוי חסר רשימת דשנים (fertilizers).' };
  }
  return { valid: true };
}

export function useGardenStore() {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed saving garden state to localStorage:', err);
    }
  }, [state]);

  const addPlant = useCallback((plantData) => {
    const newPlant = {
      id: `plant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: plantData.name.trim(),
      zone: plantData.zone || 'balcony',
      container: plantData.container?.trim() || 'מיכל רגיל',
      substrate: plantData.substrate?.trim() || 'דשנית + 10% פרלייט',
      hasOsmocote: Boolean(plantData.hasOsmocote),
      stage: plantData.stage?.trim() || 'צמיחה',
      recommendedRecipeId: plantData.recommendedRecipeId || 'fruit-trees-spring-summer',
      notes: plantData.notes?.trim() || '',
      waterChangeIntervalDays: plantData.waterChangeIntervalDays
        ? Number(plantData.waterChangeIntervalDays)
        : null,
      lastWaterChangeDate: plantData.waterChangeIntervalDays
        ? plantData.lastWaterChangeDate || new Date().toISOString().slice(0, 10)
        : null,
      grafts: Array.isArray(plantData.grafts) ? plantData.grafts : [],
      wateringLogs: [],
    };
    setState((prev) => ({
      ...prev,
      plants: [newPlant, ...prev.plants],
    }));
    return newPlant;
  }, []);

  const updatePlant = useCallback((plantId, updates) => {
    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) => (p.id === plantId ? { ...p, ...updates } : p)),
    }));
  }, []);

  const deletePlant = useCallback((plantId) => {
    setState((prev) => ({
      ...prev,
      plants: prev.plants.filter((p) => p.id !== plantId),
    }));
  }, []);

  const markWaterChangedToday = useCallback((plantId) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) =>
        p.id === plantId ? { ...p, lastWaterChangeDate: today } : p
      ),
    }));
  }, []);

  const addGraft = useCallback((plantId, graftData) => {
    const newGraft = {
      id: `graft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      variety: graftData.variety.trim(),
      date: graftData.date || new Date().toISOString().slice(0, 10),
      status: graftData.status || 'healing',
      notes: graftData.notes?.trim() || '',
    };
    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) =>
        p.id === plantId ? { ...p, grafts: [...(p.grafts || []), newGraft] } : p
      ),
    }));
  }, []);

  const updateGraft = useCallback((plantId, graftId, updates) => {
    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) =>
        p.id === plantId
          ? {
              ...p,
              grafts: (p.grafts || []).map((g) =>
                g.id === graftId ? { ...g, ...updates } : g
              ),
            }
          : p
      ),
    }));
  }, []);

  const deleteGraft = useCallback((plantId, graftId) => {
    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) =>
        p.id === plantId
          ? {
              ...p,
              grafts: (p.grafts || []).filter((g) => g.id !== graftId),
            }
          : p
      ),
    }));
  }, []);

  const logWateringForPlants = useCallback((plantIds, logData, alsoMarkWaterChanged = false) => {
    const timestamp = logData.date || new Date().toISOString().slice(0, 16);
    const dateOnly = timestamp.slice(0, 10);

    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) => {
        if (!plantIds.includes(p.id)) return p;
        const entry = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          date: timestamp,
          liters: Number(logData.liters) || 0,
          waterSourceLabel: logData.waterSourceLabel || 'מי ברז',
          ecIn:
            logData.ecIn !== '' && logData.ecIn !== null && logData.ecIn !== undefined
              ? Number(logData.ecIn)
              : null,
          phIn:
            logData.phIn !== '' && logData.phIn !== null && logData.phIn !== undefined
              ? Number(logData.phIn)
              : null,
          ecOut:
            logData.ecOut !== '' && logData.ecOut !== null && logData.ecOut !== undefined
              ? Number(logData.ecOut)
              : null,
          phOut:
            logData.phOut !== '' && logData.phOut !== null && logData.phOut !== undefined
              ? Number(logData.phOut)
              : null,
          fertilizers: Array.isArray(logData.fertilizers) ? logData.fertilizers : [],
          notes: logData.notes?.trim() || '',
        };
        return {
          ...p,
          lastWaterChangeDate:
            alsoMarkWaterChanged && p.waterChangeIntervalDays
              ? dateOnly
              : p.lastWaterChangeDate,
          wateringLogs: [entry, ...(p.wateringLogs || [])],
        };
      }),
    }));
  }, []);

  const deleteWateringLog = useCallback((plantId, logId) => {
    setState((prev) => ({
      ...prev,
      plants: prev.plants.map((p) =>
        p.id === plantId
          ? {
              ...p,
              wateringLogs: (p.wateringLogs || []).filter((l) => l.id !== logId),
            }
          : p
      ),
    }));
  }, []);

  const updateSettings = useCallback((updates) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...updates,
      },
    }));
  }, []);

  const addFertilizer = useCallback((fertData) => {
    const unit = fertData.unit || 'מ"ל/ל\'';
    const totalUnit = unit.includes('גרם') ? 'גרם' : 'מ"ל';
    const newFert = {
      id: `fert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: fertData.name.trim(),
      category: fertData.category || 'additive',
      subOrder: 50,
      unit,
      totalUnit,
      defaultDose: Number(fertData.defaultDose) || 1.0,
      ecPerUnit: Number(fertData.ecPerUnit) || 0.1,
      note: fertData.note?.trim() || 'דשן מותאם אישית',
      builtIn: false,
    };
    setState((prev) => ({
      ...prev,
      fertilizers: [...prev.fertilizers, newFert],
    }));
  }, []);

  const deleteFertilizer = useCallback((fertId) => {
    setState((prev) => ({
      ...prev,
      fertilizers: prev.fertilizers.filter((f) => f.id !== fertId),
    }));
  }, []);

  const restoreDefaultFertilizers = useCallback(() => {
    setState((prev) => {
      const customOnly = prev.fertilizers.filter((f) => !f.builtIn);
      return {
        ...prev,
        fertilizers: [...INITIAL_FERTILIZERS, ...customOnly],
      };
    });
  }, []);

  const importBackup = useCallback((payload) => {
    const check = validateBackupPayload(payload);
    if (!check.valid) return check;
    setState({
      version: 1,
      plants: payload.plants,
      fertilizers: payload.fertilizers,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(payload.settings || {}),
      },
    });
    return { valid: true };
  }, []);

  const resetAllToFactory = useCallback(() => {
    setState({
      version: 1,
      plants: INITIAL_PLANTS,
      fertilizers: INITIAL_FERTILIZERS,
      settings: DEFAULT_SETTINGS,
    });
  }, []);

  return {
    plants: state.plants,
    fertilizers: state.fertilizers,
    settings: state.settings,
    fullState: state,
    addPlant,
    updatePlant,
    deletePlant,
    markWaterChangedToday,
    addGraft,
    updateGraft,
    deleteGraft,
    logWateringForPlants,
    deleteWateringLog,
    updateSettings,
    addFertilizer,
    deleteFertilizer,
    restoreDefaultFertilizers,
    importBackup,
    resetAllToFactory,
  };
}
