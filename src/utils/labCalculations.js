import { GRAFT_STATUSES, getRecipeById, resolveRecipeId } from '../data/presets';

export function buildDefaultRecurringTasksForPlant(plant) {
  const lastLogDate =
    plant.wateringLogs?.[0]?.date?.slice(0, 10) || getLocalTodayIso();
  const tasks = [];

  if (plant.waterChangeIntervalDays) {
    tasks.push({
      id: `task-wc-${plant.id}`,
      title: 'החלפת מים לייחורים',
      intervalDays: Number(plant.waterChangeIntervalDays) || 2,
      lastCompletedDate: plant.lastWaterChangeDate || lastLogDate,
      isWaterChange: true,
    });
    return tasks;
  }

  const stageText = `${plant.stage || ''} ${plant.name || ''}`;
  if (stageText.includes('נבט')) {
    tasks.push({
      id: `task-moist-${plant.id}`,
      title: 'בדיקת לחות מצע לנבטים',
      intervalDays: 3,
      lastCompletedDate: lastLogDate,
    });
    return tasks;
  }

  if (stageText.includes('פלפל')) {
    tasks.push({
      id: `task-pepper-check-${plant.id}`,
      title: 'בדיקת לחות מצע והשקיה',
      intervalDays: 3,
      lastCompletedDate: lastLogDate,
    });
    tasks.push({
      id: `task-pepper-feed-${plant.id}`,
      title: 'דישון מלא + Cal-Mag',
      intervalDays: 7,
      lastCompletedDate: lastLogDate,
    });
    return tasks;
  }

  if (plant.zone === 'balcony') {
    tasks.push({
      id: `task-tree-feed-${plant.id}`,
      title: 'דישון עצי פרי במיכל',
      intervalDays: 14,
      lastCompletedDate: lastLogDate,
    });
  }

  return tasks;
}

export function migratePlantToV2(plant) {
  if (!plant || typeof plant !== 'object') return plant;
  const hasTasks = Array.isArray(plant.recurringTasks);
  return {
    ...plant,
    recommendedRecipeId: plant.recommendedRecipeId
      ? resolveRecipeId(plant.recommendedRecipeId)
      : plant.recommendedRecipeId,
    grafts: Array.isArray(plant.grafts) ? plant.grafts : [],
    wateringLogs: Array.isArray(plant.wateringLogs) ? plant.wateringLogs : [],
    recurringTasks: hasTasks
      ? plant.recurringTasks
      : buildDefaultRecurringTasksForPlant(plant),
  };
}

export const WATER_SOURCES = [
  { id: 'tap', label: 'מי ברז', shortLabel: 'ברז' },
  { id: 'rain', label: 'מי גשם', shortLabel: 'גשם', fixedEc: 0.05 },
  { id: 'ac', label: 'מי מזגן (קיץ)', shortLabel: 'מזגן', fixedEc: 0.05 },
  { id: 'blend', label: 'מצב מהילה (גשם + ברז)', shortLabel: 'מהילה' },
];

export const SALINITY_DELTA_THRESHOLD = 0.5;

export function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function detectSubstrateSalinity(ecIn, ecOut) {
  if (
    ecIn === '' ||
    ecIn === null ||
    ecIn === undefined ||
    ecOut === '' ||
    ecOut === null ||
    ecOut === undefined
  ) {
    return { isSaline: false, delta: null };
  }
  const inNum = Number(ecIn);
  const outNum = Number(ecOut);
  if (Number.isNaN(inNum) || Number.isNaN(outNum)) {
    return { isSaline: false, delta: null };
  }
  const delta = Number((outNum - inNum).toFixed(2));
  return {
    isSaline: delta >= SALINITY_DELTA_THRESHOLD,
    delta,
  };
}

export function calculateWaterProfile({
  source,
  liters,
  rainPercent = 50,
  tapEc = 0.5,
  tapPh = 7.2,
  rainEc = 0.05,
  acEc = 0.05,
}) {
  const safeLiters = Math.max(0.1, Number(liters) || 0);
  const safeTapEc = Math.max(0, Number(tapEc) || 0);
  const safeTapPh = Number(tapPh) || 7.2;
  const clampedRainPct = Math.min(100, Math.max(0, Number(rainPercent) || 0));
  const tapPct = 100 - clampedRainPct;

  if (source === 'rain') {
    return {
      source,
      label: 'מי גשם (100%)',
      baseEc: Number(rainEc.toFixed(2)),
      microSiemens: Math.round(rainEc * 1000),
      estimatedPh: 6.2,
      rainLiters: Number(safeLiters.toFixed(2)),
      tapLiters: 0,
      isSoftWater: true,
    };
  }

  if (source === 'ac') {
    return {
      source,
      label: 'מי מזגן (100%)',
      baseEc: Number(acEc.toFixed(2)),
      microSiemens: Math.round(acEc * 1000),
      estimatedPh: 6.4,
      rainLiters: 0,
      tapLiters: 0,
      acLiters: Number(safeLiters.toFixed(2)),
      isSoftWater: true,
    };
  }

  if (source === 'blend') {
    const rainRatio = clampedRainPct / 100;
    const tapRatio = tapPct / 100;
    const blendedEc = rainRatio * rainEc + tapRatio * safeTapEc;
    const blendedPh = rainRatio * 6.3 + tapRatio * safeTapPh;
    return {
      source,
      label: `מהילה (${clampedRainPct}% גשם / ${tapPct}% ברז)`,
      baseEc: Number(blendedEc.toFixed(2)),
      microSiemens: Math.round(blendedEc * 1000),
      estimatedPh: Number(blendedPh.toFixed(1)),
      rainLiters: Number((safeLiters * rainRatio).toFixed(2)),
      tapLiters: Number((safeLiters * tapRatio).toFixed(2)),
      rainPercent: clampedRainPct,
      tapPercent: tapPct,
      isSoftWater: clampedRainPct >= 50 || blendedEc < 0.25,
    };
  }

  return {
    source: 'tap',
    label: 'מי ברז (100%)',
    baseEc: Number(safeTapEc.toFixed(2)),
    microSiemens: Math.round(safeTapEc * 1000),
    estimatedPh: Number(safeTapPh.toFixed(1)),
    rainLiters: 0,
    tapLiters: Number(safeLiters.toFixed(2)),
    isSoftWater: safeTapEc < 0.2,
  };
}

export function plantHasOsmocote(plant) {
  if (!plant) return false;
  if (plant.hasOsmocote) return true;
  const text = `${plant.substrate || ''} ${plant.notes || ''}`.toLowerCase();
  return text.includes('osmocote') || text.includes('אוסמוקוט');
}

export function estimateSolutionEc(baseEc, doses, fertilizers) {
  let addedEc = 0;
  for (const fert of fertilizers) {
    const dose = Number(doses[fert.id]) || 0;
    if (dose > 0 && fert.category !== 'ph') {
      addedEc += dose * (Number(fert.ecPerUnit) || 0.12);
    }
  }
  return Number((Number(baseEc || 0) + addedEc).toFixed(2));
}

export function formatDoseAmount(value) {
  const num = Number(value) || 0;
  if (num === 0) return '0';
  if (Number.isInteger(num)) return String(num);
  if (num < 1) return num.toFixed(2).replace(/0$/, '');
  return num.toFixed(2).replace(/\.?0+$/, '');
}

export function buildMandatoryMixingSteps({
  liters,
  waterProfile,
  doses,
  fertilizers,
  targetEcRange,
  targetPhRange,
  estimatedEc,
}) {
  const safeLiters = Math.max(0.1, Number(liters) || 0);

  const activeByCat = (category) =>
    fertilizers
      .filter((f) => f.category === category && (Number(doses[f.id]) || 0) > 0)
      .sort((a, b) => (a.subOrder || 99) - (b.subOrder || 99))
      .map((f) => {
        const perLiter = Number(doses[f.id]) || 0;
        const total = perLiter * safeLiters;
        return {
          ...f,
          perLiter,
          total,
          formattedPerLiter: formatDoseAmount(perLiter),
          formattedTotal: formatDoseAmount(total),
        };
      });

  const silicaItems = activeByCat('silica');
  const calMagItems = activeByCat('calmag');
  const baseItems = activeByCat('base');
  const additiveItems = activeByCat('additive');
  const phItems = activeByCat('ph');

  let waterDetail = `${formatDoseAmount(safeLiters)} ליטר (${waterProfile.label})`;
  if (waterProfile.source === 'blend') {
    waterDetail = `${formatDoseAmount(waterProfile.rainLiters)} ליטר מי גשם + ${formatDoseAmount(
      waterProfile.tapLiters
    )} ליטר מי ברז (סה"כ ${formatDoseAmount(safeLiters)} ל', EC התחלתי ${waterProfile.baseEc})`;
  } else {
    waterDetail = `${formatDoseAmount(safeLiters)} ליטר ${waterProfile.label} — EC התחלתי ${waterProfile.baseEc} (${waterProfile.microSiemens} µS/cm)`;
  }

  return [
    {
      stepNumber: 1,
      id: 'step-water',
      title: '1. מים (הכנת נפח ומהילה)',
      required: true,
      active: true,
      summary: waterDetail,
      items: [],
      warning: null,
    },
    {
      stepNumber: 2,
      id: 'step-silica',
      title: '2. סיליקה נוזלית',
      required: silicaItems.length > 0,
      active: silicaItems.length > 0,
      summary:
        silicaItems.length > 0
          ? 'להוסיף למים הנקיים לפני כל דשן אחר!'
          : 'לא נבחרה סיליקה במתכון הנוכחי (ניתן לדלג)',
      items: silicaItems,
      warning:
        silicaItems.length > 0
          ? 'חובה לערבב היטב ולהמתין 5–10 דקות להתייצבות מלאה לפני הוספת Cal-Mag או דשני בסיס (למניעת נעילת משקעים ועכירות).'
          : null,
      hasWaitTimer: silicaItems.length > 0,
    },
    {
      stepNumber: 3,
      id: 'step-calmag',
      title: '3. Cal-Mag (סידן ומגנזיום)',
      required: calMagItems.length > 0 || waterProfile.isSoftWater,
      active: calMagItems.length > 0,
      summary:
        calMagItems.length > 0
          ? 'מייצב את כושר הבופר של המים לפני דשני הבסיס.'
          : waterProfile.isSoftWater
          ? 'שים לב: נבחרו מים רכים אך טרם הוגדר מינון Cal-Mag!'
          : 'אין צורך בתוספת Cal-Mag בסבב זה (ניתן לדלג)',
      items: calMagItems,
      warning:
        waterProfile.isSoftWater && calMagItems.length === 0
          ? 'מומלץ מאוד להוסיף Cal-Mag במי גשם / מזגן / מהילה גבוהה!'
          : null,
    },
    {
      stepNumber: 4,
      id: 'step-base',
      title: '4. דשני בסיס (Micro ← Grow ← Bloom)',
      required: baseItems.length > 0,
      active: baseItems.length > 0,
      summary:
        baseItems.length > 0
          ? 'להוסיף לפי הסדר המחייב ולערבב במים בין בקבוק לבקבוק (לעולם לא לערבב תרכיזים נקיים יחד).'
          : 'ללא דשני בסיס בסבב זה',
      items: baseItems,
      warning: null,
    },
    {
      stepNumber: 5,
      id: 'step-additives',
      title: '5. תוספים (שורשים, אצות, פולבית, ברזל, אנזימים)',
      required: additiveItems.length > 0,
      active: additiveItems.length > 0,
      summary:
        additiveItems.length > 0
          ? 'הוספת ביו-סטימולנטים, מאיצי השרשה ומיקרו-אלמנטים.'
          : 'ללא תוספים נוספים בסבב זה',
      items: additiveItems,
      warning: null,
    },
    {
      stepNumber: 6,
      id: 'step-ec-check',
      title: '6. בדיקת EC במד הדיגיטלי',
      required: true,
      active: true,
      summary: targetEcRange
        ? `יעד המתכון: ${targetEcRange} mS/cm | צפי משוער לתמיסה: ~${estimatedEc} mS/cm`
        : `צפי משוער לתמיסה: ~${estimatedEc} mS/cm — מדוד במד EC מכויל.`,
      items: [],
      warning: null,
    },
    {
      stepNumber: 7,
      id: 'step-ph-balance',
      title: '7. איזון pH סופי',
      required: true,
      active: true,
      summary: targetPhRange
        ? `יעד pH סופי: ${targetPhRange} — אזן בטיפות עם Hesi pH Down / Up, ערבב היטב ומדוד שנית.`
        : 'אזן ל-pH המתאים (לרוב 5.8–6.5), ערבב היטב ומדוד שנית לפני ההשקיה.',
      items: phItems,
      warning: null,
    },
  ];
}

export function getDaysSinceDate(dateStr, referenceDate = new Date()) {
  if (!dateStr) return null;
  const parts = String(dateStr).slice(0, 10).split('-').map(Number);
  let targetUtc;
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    targetUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  } else {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return null;
    targetUtc = Date.UTC(
      parsed.getFullYear(),
      parsed.getMonth(),
      parsed.getDate()
    );
  }
  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return Math.floor((todayUtc - targetUtc) / (1000 * 60 * 60 * 24));
}

export function evaluateRecurringTask(task, referenceDate = new Date()) {
  const interval = Math.max(1, Number(task.intervalDays) || 1);
  const elapsed = getDaysSinceDate(task.lastCompletedDate, referenceDate);

  if (elapsed === null) {
    return {
      status: 'due',
      isActionable: true,
      daysElapsed: null,
      daysOverdue: 0,
      daysRemaining: 0,
      label: 'הגיע הזמן היום',
      badgeClass: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
    };
  }

  const diff = elapsed - interval;
  if (diff > 0) {
    return {
      status: 'overdue',
      isActionable: true,
      daysElapsed: elapsed,
      daysOverdue: diff,
      daysRemaining: 0,
      label: diff === 1 ? 'באיחור של יום 1' : `באיחור של ${diff} ימים`,
      badgeClass: 'bg-red-500/15 text-red-400 border-red-500/35',
    };
  }

  if (diff === 0) {
    return {
      status: 'due',
      isActionable: true,
      daysElapsed: elapsed,
      daysOverdue: 0,
      daysRemaining: 0,
      label: 'הגיע הזמן היום',
      badgeClass: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
    };
  }

  const remaining = Math.abs(diff);
  return {
    status: 'upcoming',
    isActionable: false,
    daysElapsed: elapsed,
    daysOverdue: 0,
    daysRemaining: remaining,
    label: remaining === 1 ? 'בעוד יום 1' : `בעוד ${remaining} ימים`,
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  };
}

export function collectAllPlantTasks(plants, referenceDate = new Date()) {
  const items = [];
  for (const plant of plants || []) {
    for (const task of plant.recurringTasks || []) {
      const evaluation = evaluateRecurringTask(task, referenceDate);
      items.push({
        plantId: plant.id,
        plantName: plant.name,
        plantZone: plant.zone,
        task,
        ...evaluation,
      });
    }
  }

  // Sort overdue first (most overdue at top), then due today, then soonest upcoming
  items.sort((a, b) => {
    if (a.isActionable !== b.isActionable) return a.isActionable ? -1 : 1;
    if (a.status === 'overdue' && b.status !== 'overdue') return -1;
    if (b.status === 'overdue' && a.status !== 'overdue') return 1;
    if (a.daysOverdue !== b.daysOverdue) return b.daysOverdue - a.daysOverdue;
    return a.daysRemaining - b.daysRemaining;
  });

  return items;
}

export function buildPlantConsultationSummary(plant) {
  if (!plant) return '';
  const zoneLabel =
    plant.zone === 'balcony'
      ? 'מרפסת (עצים ופלפלים)'
      : 'מחסן (LED 240W טיימר 16/8 + פלטת חימום)';
  const hasOsmo = plantHasOsmocote(plant);

  const lines = [
    `📋 סיכום תיק צמח להתייעצות: ${plant.name}`,
    `• אזור גידול: ${zoneLabel}`,
    `• נפח מיכל: ${plant.container || 'לא צוין'}`,
    `• מצע: ${plant.substrate || 'לא צוין'}${hasOsmo ? ' (כולל Osmocote)' : ''}`,
    `• שלב גידול: ${plant.stage || 'לא צוין'}`,
  ];

  if (plant.notes) {
    lines.push(`• הערות בסיס: ${plant.notes}`);
  }

  const activeGrafts = (plant.grafts || []).filter(
    (g) => g.status !== 'failed'
  );
  if (activeGrafts.length > 0) {
    const statusMap = Object.fromEntries(
      GRAFT_STATUSES.map((s) => [s.id, s.label])
    );
    lines.push('');
    lines.push('🌿 הרכבות פעילות:');
    for (const g of activeGrafts) {
      const st = statusMap[g.status] || g.status;
      lines.push(
        `  - ${g.variety} (תאריך: ${g.date || '—'}, סטטוס: ${st}${
          g.notes ? `, הערה: ${g.notes}` : ''
        })`
      );
    }
  }

  const recentLogs = (plant.wateringLogs || []).slice(0, 3);
  lines.push('');
  if (recentLogs.length === 0) {
    lines.push('💧 השקיות אחרונות: טרם תועדו השקיות.');
  } else {
    lines.push(`💧 ${recentLogs.length} השקיות / טיפולים אחרונים:`);
    recentLogs.forEach((log, index) => {
      const dateFormatted = (log.date || '').replace('T', ' ');
      const ecInStr = log.ecIn != null ? log.ecIn : '—';
      const phInStr = log.phIn != null ? log.phIn : '—';
      const ecOutStr = log.ecOut != null ? log.ecOut : '—';
      const phOutStr = log.phOut != null ? log.phOut : '—';
      const salinity = detectSubstrateSalinity(log.ecIn, log.ecOut);
      const fertsStr =
        Array.isArray(log.fertilizers) && log.fertilizers.length > 0
          ? log.fertilizers.join(', ')
          : 'מים בלבד (ללא דשנים)';

      lines.push(
        `${index + 1}. ${dateFormatted} | ${log.liters} ליטר (${
          log.waterSourceLabel || 'מי ברז'
        })`
      );
      lines.push(
        `   כניסה: EC ${ecInStr}, pH ${phInStr} | נגר: EC ${ecOutStr}, pH ${phOutStr}${
          salinity.isSaline
            ? ` ⚠️ [חשד להמלחת מצע: +${salinity.delta}]`
            : ''
        }`
      );
      lines.push(`   דשנים: ${fertsStr}`);
      if (log.notes) {
        lines.push(`   הערות: ${log.notes}`);
      }
    });
  }

  return lines.join('\n');
}

export async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

// ---------------------------------------------------------------------------
// v3.0 — Smart dosing adjustments (tap-water Cal-Mag offset + Osmocote TriPart)
// ---------------------------------------------------------------------------

export const TRIPART_IDS = ['tripart-micro', 'tripart-grow', 'tripart-bloom'];

const roundDose = (value) => Number((Number(value) || 0).toFixed(3));

/**
 * Applies automatic smart adjustments on top of the user's base per-liter doses.
 * - 100% tap water: Cal-Mag is reduced by 50% (or to 0 for recipes with calMagTapRule 'zero').
 * - Active Osmocote in substrate: all TriPart doses are halved.
 * Returns the effective doses plus a description of every adjustment made.
 */
export function computeAdjustedDoses({
  recipe = null,
  baseDoses = {},
  waterSource = 'tap',
  osmocoteActive = false,
}) {
  const doses = { ...baseDoses };
  let calMag = null;
  const tripart = [];

  const baseCalMag = Number(baseDoses['cal-mag']) || 0;
  if (waterSource === 'tap' && baseCalMag > 0) {
    const rule = recipe?.calMagTapRule === 'zero' ? 'zero' : 'half';
    const adjusted = rule === 'zero' ? 0 : roundDose(baseCalMag * 0.5);
    doses['cal-mag'] = adjusted;
    calMag = { original: baseCalMag, adjusted, rule };
  }

  if (osmocoteActive) {
    for (const id of TRIPART_IDS) {
      const original = Number(baseDoses[id]) || 0;
      if (original > 0) {
        const adjusted = roundDose(original * 0.5);
        doses[id] = adjusted;
        tripart.push({ id, original, adjusted });
      }
    }
  }

  return {
    doses,
    adjustments: {
      calMag,
      tripart,
      hasAny: Boolean(calMag) || tripart.length > 0,
    },
  };
}

// ---------------------------------------------------------------------------
// v3.0 — Charts & trends
// ---------------------------------------------------------------------------

export const PH_TARGETS = {
  seedling: { min: 5.8, max: 6.2 },
  mature: { min: 6.0, max: 6.5 },
};

function inferPhGroupFromPlant(plant) {
  const text = `${plant?.stage || ''} ${plant?.name || ''}`;
  if (/נבט|ייחור|השרש/.test(text) || plant?.zone === 'shed') return 'seedling';
  return 'mature';
}

/** Returns the EC and pH target bands for a plant, based on its recommended recipe. */
export function getPlantTargetRanges(plant) {
  const recipe = getRecipeById(plant?.recommendedRecipeId);
  const group = recipe?.phTargetGroup || inferPhGroupFromPlant(plant);
  const ph = PH_TARGETS[group] || PH_TARGETS.mature;
  return {
    recipe,
    phGroup: group,
    ecMin: recipe ? recipe.ecMin : group === 'seedling' ? 0.4 : 1.2,
    ecMax: recipe ? recipe.ecMax : group === 'seedling' ? 0.6 : 2.0,
    phMin: ph.min,
    phMax: ph.max,
  };
}

const toNumOrNull = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

function parseLogDate(dateStr) {
  if (!dateStr) return null;
  const ts = new Date(dateStr).getTime();
  return Number.isNaN(ts) ? null : ts;
}

/**
 * Builds a date-ascending series of watering points for charts.
 * rangeDays: number of days back from referenceDate (null/'all' = everything).
 */
export function buildChartSeries(logs, rangeDays = null, referenceDate = new Date()) {
  const list = Array.isArray(logs) ? logs : [];
  const cutoff =
    rangeDays && rangeDays !== 'all'
      ? referenceDate.getTime() - Number(rangeDays) * 24 * 60 * 60 * 1000
      : null;

  return list
    .map((log) => ({ log, ts: parseLogDate(log?.date) }))
    .filter(({ ts }) => ts !== null && (cutoff === null || ts >= cutoff))
    .sort((a, b) => a.ts - b.ts)
    .map(({ log, ts }) => {
      const d = new Date(ts);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return {
        id: log.id || String(ts),
        ts,
        dateLabel: `${dd}/${mm}`,
        fullDate: `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`,
        ecIn: toNumOrNull(log.ecIn),
        ecOut: toNumOrNull(log.ecOut),
        phIn: toNumOrNull(log.phIn),
        phOut: toNumOrNull(log.phOut),
        liters: toNumOrNull(log.liters),
        notes: log.notes || '',
      };
    });
}

/**
 * Generates a short Hebrew insight line based on the last 3 waterings.
 * metric: 'ec' | 'ph'. Returns { tone: 'neutral'|'good'|'warn'|'danger', text }.
 */
export function analyzeTrendInsight(series, metric, targets) {
  const inKey = metric === 'ph' ? 'phIn' : 'ecIn';
  const outKey = metric === 'ph' ? 'phOut' : 'ecOut';
  const min = metric === 'ph' ? targets?.phMin : targets?.ecMin;
  const max = metric === 'ph' ? targets?.phMax : targets?.ecMax;

  const withData = (series || []).filter(
    (p) => p[inKey] !== null || p[outKey] !== null
  );
  if (withData.length < 2) {
    return { tone: 'neutral', text: 'הזן לפחות 2 השקיות כדי לראות מגמה' };
  }

  const last3 = withData.slice(-3);
  const inVals = last3.map((p) => p[inKey]).filter((v) => v !== null);
  const outVals = last3.map((p) => p[outKey]).filter((v) => v !== null);
  const lastPoint = last3[last3.length - 1];

  const isStrictlyRising = (vals) =>
    vals.length >= 2 && vals.every((v, i) => i === 0 || v > vals[i - 1]);
  const isStrictlyFalling = (vals) =>
    vals.length >= 2 && vals.every((v, i) => i === 0 || v < vals[i - 1]);

  if (metric === 'ec') {
    if (
      lastPoint.ecIn !== null &&
      lastPoint.ecOut !== null &&
      lastPoint.ecOut - lastPoint.ecIn >= SALINITY_DELTA_THRESHOLD
    ) {
      return {
        tone: 'danger',
        text: 'EC נגר גבוה ב-0.5 ומעלה מהכניסה – חשד להמלחת מצע, מומלץ השקיה במים נקיים',
      };
    }
    if (isStrictlyRising(outVals) && outVals[outVals.length - 1] - outVals[0] >= 0.15) {
      return { tone: 'warn', text: 'מגמת EC נגר בעלייה – שים לב להמלחה' };
    }
  } else if (outVals.length >= 2) {
    const diff = outVals[outVals.length - 1] - outVals[0];
    if (isStrictlyRising(outVals) && diff >= 0.3) {
      return { tone: 'warn', text: 'pH נגר במגמת עלייה – בדוק איזון pH ונעילת ברזל' };
    }
    if (isStrictlyFalling(outVals) && diff <= -0.3) {
      return { tone: 'warn', text: 'pH נגר במגמת ירידה – המצע מחמיץ, בדוק את איזון ה-pH' };
    }
  }

  const label = metric === 'ph' ? 'pH' : 'EC';
  if (inVals.length === 0) {
    return { tone: 'neutral', text: `לא הוזנו ערכי ${label} כניסה בהשקיות האחרונות` };
  }

  const lastIn = inVals[inVals.length - 1];
  const allInRange =
    min !== undefined && max !== undefined && inVals.every((v) => v >= min && v <= max);
  const spread = Math.max(...inVals) - Math.min(...inVals);
  const stableLimit = 0.3;

  if (allInRange) {
    return spread <= stableLimit
      ? { tone: 'good', text: `ערכי ${label} יציבים בטווח היעד` }
      : { tone: 'good', text: `ערכי ${label} בטווח היעד, אך עם תנודתיות בין השקיות` };
  }

  if (max !== undefined && lastIn > max) {
    return metric === 'ph'
      ? { tone: 'warn', text: 'pH כניסה מעל טווח היעד – הוסף מעט pH Down בהכנת התמיסה' }
      : { tone: 'warn', text: 'EC כניסה מעל טווח היעד – שקול להפחית מינונים' };
  }
  if (min !== undefined && lastIn < min) {
    return metric === 'ph'
      ? { tone: 'warn', text: 'pH כניסה מתחת לטווח היעד – הוסף מעט pH Up או הפחת pH Down' }
      : { tone: 'warn', text: 'EC כניסה מתחת לטווח היעד – ניתן להגביר מעט את המינון' };
  }

  return { tone: 'neutral', text: `${label} כניסה חזר לטווח היעד – המשך מעקב` };
}
