import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  Legend,
} from 'recharts';
import { Activity, AlertTriangle, CheckCircle2, Info, TrendingUp } from 'lucide-react';
import {
  buildChartSeries,
  analyzeTrendInsight,
  getPlantTargetRanges,
} from '../utils/labCalculations';

const RANGE_OPTIONS = [
  { id: 14, label: '14 יום' },
  { id: 30, label: '30 יום' },
  { id: 'all', label: 'הכול' },
];

const METRIC_CONFIG = {
  ec: {
    label: 'EC',
    unit: 'mS/cm',
    inKey: 'ecIn',
    outKey: 'ecOut',
    inName: 'EC כניסה',
    outName: 'EC נגר',
    inColor: '#10b981',
    outColor: '#f59e0b',
  },
  ph: {
    label: 'pH',
    unit: '',
    inKey: 'phIn',
    outKey: 'phOut',
    inName: 'pH כניסה',
    outName: 'pH נגר',
    inColor: '#38bdf8',
    outColor: '#a855f7',
  },
};

const INSIGHT_STYLES = {
  good: {
    box: 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200',
    icon: CheckCircle2,
    iconClass: 'text-emerald-400',
  },
  warn: {
    box: 'bg-amber-400/10 border-amber-400/40 text-amber-100',
    icon: AlertTriangle,
    iconClass: 'text-amber-400',
  },
  danger: {
    box: 'bg-red-500/10 border-red-500/40 text-red-200',
    icon: AlertTriangle,
    iconClass: 'text-red-400',
  },
  neutral: {
    box: 'bg-zinc-900 border-zinc-800 text-zinc-300',
    icon: Info,
    iconClass: 'text-zinc-400',
  },
};

function HebrewTooltip({ active, payload, metric }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  const cfg = METRIC_CONFIG[metric];
  const inVal = point[cfg.inKey];
  const outVal = point[cfg.outKey];
  const delta =
    metric === 'ec' && inVal !== null && outVal !== null
      ? Number((outVal - inVal).toFixed(2))
      : null;

  return (
    <div
      dir="rtl"
      className="rounded-xl border border-zinc-700 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl space-y-1 min-w-[140px]"
    >
      <p className="font-bold text-zinc-100 lab-num">{point.fullDate}</p>
      <p className="flex items-center justify-between gap-3">
        <span style={{ color: cfg.inColor }}>{cfg.inName}:</span>
        <span className="font-bold text-zinc-100 lab-num">{inVal ?? '—'}</span>
      </p>
      <p className="flex items-center justify-between gap-3">
        <span style={{ color: cfg.outColor }}>{cfg.outName}:</span>
        <span className="font-bold text-zinc-100 lab-num">{outVal ?? 'לא הוזן'}</span>
      </p>
      {delta !== null && (
        <p
          className={`flex items-center justify-between gap-3 ${
            delta >= 0.5 ? 'text-red-300' : 'text-zinc-400'
          }`}
        >
          <span>פער נגר:</span>
          <span className="font-bold lab-num">
            {delta > 0 ? '+' : ''}
            {delta}
          </span>
        </p>
      )}
      {point.liters !== null && (
        <p className="flex items-center justify-between gap-3 text-zinc-400">
          <span>כמות מים:</span>
          <span className="lab-num">{point.liters} ל'</span>
        </p>
      )}
    </div>
  );
}

export default function PlantChartsSection({ plant }) {
  const [metric, setMetric] = useState('ec');
  const [range, setRange] = useState(30);

  const targets = useMemo(() => getPlantTargetRanges(plant), [plant]);
  const series = useMemo(
    () => buildChartSeries(plant?.wateringLogs || [], range),
    [plant?.wateringLogs, range]
  );
  const insight = useMemo(
    () => analyzeTrendInsight(series, metric, targets),
    [series, metric, targets]
  );

  const cfg = METRIC_CONFIG[metric];
  const targetMin = metric === 'ph' ? targets.phMin : targets.ecMin;
  const targetMax = metric === 'ph' ? targets.phMax : targets.ecMax;
  const hasRunoff = series.some((p) => p[cfg.outKey] !== null);
  const hasInflow = series.some((p) => p[cfg.inKey] !== null);

  const yDomain = useMemo(() => {
    const vals = series
      .flatMap((p) => [p[cfg.inKey], p[cfg.outKey]])
      .filter((v) => v !== null);
    vals.push(targetMin, targetMax);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = metric === 'ph' ? 0.3 : 0.2;
    return [
      Math.max(0, Number((min - pad).toFixed(1))),
      Number((max + pad).toFixed(1)),
    ];
  }, [series, cfg, targetMin, targetMax, metric]);

  const insightStyle = INSIGHT_STYLES[insight.tone] || INSIGHT_STYLES.neutral;
  const InsightIcon = insightStyle.icon;

  return (
    <section className="space-y-4" aria-label="גרפים ומגמות">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-100">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span>גרפים ומגמות</span>
        </h3>
        <span className="rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400">
          {series.length} השקיות בטווח
        </span>
      </div>

      {/* Metric switch */}
      <div
        role="tablist"
        aria-label="בחירת מדד"
        className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 border border-zinc-800 p-1"
      >
        {Object.entries(METRIC_CONFIG).map(([key, m]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={metric === key}
            onClick={() => setMetric(key)}
            className={`rounded-lg py-2 text-xs font-bold transition min-h-[40px] ${
              metric === key
                ? 'bg-emerald-500 text-slate-950'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            גרף {m.label}
          </button>
        ))}
      </div>

      {/* Range filter */}
      <div className="flex items-center gap-1.5" aria-label="טווח זמן">
        {RANGE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={range === opt.id}
            onClick={() => setRange(opt.id)}
            className={`flex-1 rounded-lg border py-1.5 text-[11px] font-semibold transition min-h-[36px] ${
              range === opt.id
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Target band legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-sm bg-emerald-500/20 border border-emerald-500/40" />
          <span>
            טווח יעד {cfg.label}:{' '}
            <span className="lab-num text-emerald-300 font-semibold">
              {targetMin}–{targetMax}
            </span>
          </span>
        </span>
        {targets.recipe && (
          <span className="text-zinc-500">({targets.recipe.name})</span>
        )}
      </div>

      {/* Chart */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-2 pt-3">
        {series.length === 0 || (!hasInflow && !hasRunoff) ? (
          <div className="flex h-56 flex-col items-center justify-center gap-2 text-center text-xs text-zinc-400">
            <Activity className="w-6 h-6 text-zinc-600" />
            <p>אין נתוני {cfg.label} בטווח הזמן שנבחר.</p>
            <p className="text-zinc-500">תעד השקיה עם ערכי {cfg.label} כדי לראות גרף.</p>
          </div>
        ) : (
          <div dir="ltr" className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                <ReferenceArea
                  y1={targetMin}
                  y2={targetMax}
                  fill="#10b981"
                  fillOpacity={0.12}
                  stroke="#10b981"
                  strokeOpacity={0.25}
                  ifOverflow="extendDomain"
                />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  stroke="#3f3f46"
                  tickMargin={6}
                  minTickGap={12}
                />
                <YAxis
                  domain={yDomain}
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  stroke="#3f3f46"
                  width={44}
                  allowDecimals
                  tickFormatter={(v) => Number(v).toFixed(1)}
                />
                <Tooltip
                  content={<HebrewTooltip metric={metric} />}
                  cursor={{ stroke: '#52525b', strokeDasharray: '4 4' }}
                />
                <Legend
                  verticalAlign="top"
                  height={26}
                  iconType="plainline"
                  wrapperStyle={{ fontSize: 11, color: '#d4d4d8' }}
                />
                <Line
                  type="monotone"
                  dataKey={cfg.inKey}
                  name={cfg.inName}
                  stroke={cfg.inColor}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: cfg.inColor, strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                  connectNulls
                  isAnimationActive={false}
                />
                {hasRunoff && (
                  <Line
                    type="monotone"
                    dataKey={cfg.outKey}
                    name={cfg.outName}
                    stroke={cfg.outColor}
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3.5, fill: cfg.outColor, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Automatic insight based on the last 3 waterings */}
      <div
        role="status"
        className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${insightStyle.box}`}
      >
        <InsightIcon className={`w-4 h-4 shrink-0 mt-0.5 ${insightStyle.iconClass}`} />
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wide opacity-70">
            תובנה אוטומטית (3 השקיות אחרונות)
          </span>
          <span className="font-bold">{insight.text}</span>
        </div>
      </div>
    </section>
  );
}
