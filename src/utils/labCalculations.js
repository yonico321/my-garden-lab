// Pure calculation helpers for water dilution, EC estimation, substrate safety checks, and mixing steps

export const WATER_SOURCES = [
  { id: 'tap', label: 'מי ברז', shortLabel: 'ברז' },
  { id: 'rain', label: 'מי גשם', shortLabel: 'גשם', fixedEc: 0.05 },
  { id: 'ac', label: 'מי מזגן (קיץ)', shortLabel: 'מזגן', fixedEc: 0.05 },
  { id: 'blend', label: 'מצב מהילה (גשם + ברז)', shortLabel: 'מהילה' },
];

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

export function getDaysSinceDate(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return Math.max(0, Math.floor((todayUtc - targetUtc) / (1000 * 60 * 60 * 24)));
}
