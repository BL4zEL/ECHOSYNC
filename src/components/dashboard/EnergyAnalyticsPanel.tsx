import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { AnalyticsPeriod, DashboardMode } from '../../types/ecosync';
import { TARIFF_INR_PER_KWH } from '../../state/ecosyncStore';

interface EnergyAnalyticsPanelProps {
  mode: DashboardMode;
  totalWatts: number;
  cumulativeKwh: number;
  baselineKwh: number;
}

interface DataPoint {
  label: string;
  ecosyncKwh: number;
  baselineKwh: number;
  previousKwh: number;
  peakWatts: number;
}

const PERIOD_LABELS: { id: AnalyticsPeriod; label: string }[] = [
  { id: 'hourly', label: 'Hourly' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export const EnergyAnalyticsPanel: React.FC<EnergyAnalyticsPanelProps> = ({
  mode,
  totalWatts,
  cumulativeKwh,
  baselineKwh,
}) => {
  const [period, setPeriod] = useState<AnalyticsPeriod>('daily');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series: DataPoint[] = useMemo(() => {
    const liveKwScale = Math.max(0.15, totalWatts / 300);
    if (period === 'hourly') {
      const hours = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];
      const base = [0.22, 0.18, 0.34, 0.72, 0.68, 0.58, 0.94, 0.64];
      return hours.map((label, idx) => {
        const val =
          idx === hours.length - 1
            ? Number((0.45 * liveKwScale).toFixed(2))
            : Number((base[idx] * (0.9 + (idx % 2) * 0.08)).toFixed(2));
        const baseline = Number((val * 1.38).toFixed(2));
        const previous = Number((val * 1.12).toFixed(2));
        return {
          label,
          ecosyncKwh: val,
          baselineKwh: baseline,
          previousKwh: previous,
          peakWatts: idx === hours.length - 1 ? totalWatts : Math.round(val * 340),
        };
      });
    }

    if (period === 'daily') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const vals = [11.4, 10.8, 12.1, 11.6, 12.9, 13.4, Number(cumulativeKwh.toFixed(2))];
      return days.map((label, idx) => {
        const val = vals[idx];
        const baseline =
          idx === days.length - 1
            ? Number(baselineKwh.toFixed(2))
            : Number((val * 1.41).toFixed(2));
        return {
          label,
          ecosyncKwh: val,
          baselineKwh: baseline,
          previousKwh: Number((val * 1.09).toFixed(2)),
          peakWatts: idx === days.length - 1 ? Math.max(totalWatts, 370) : Math.round(val * 36),
        };
      });
    }

    if (period === 'weekly') {
      const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      const vals = [79.4, 76.8, 74.2, Number((71.5 + cumulativeKwh * 0.4).toFixed(1))];
      return weeks.map((label, idx) => {
        const val = vals[idx];
        return {
          label,
          ecosyncKwh: val,
          baselineKwh: Number((val * 1.42).toFixed(1)),
          previousKwh: Number((val * 1.08).toFixed(1)),
          peakWatts: Math.round(410 + idx * 14),
        };
      });
    }

    const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
    const vals = [348, 362, 339, 318, 304, Math.round(288 + cumulativeKwh)];
    return months.map((label, idx) => {
      const val = vals[idx];
      return {
        label,
        ecosyncKwh: val,
        baselineKwh: Math.round(val * 1.39),
        previousKwh: Math.round(val * 1.07),
        peakWatts: Math.round(440 + (idx % 3) * 28),
      };
    });
  }, [period, totalWatts, cumulativeKwh, baselineKwh]);

  const summary = useMemo(() => {
    const total = series.reduce((acc, d) => acc + d.ecosyncKwh, 0);
    const baseline = series.reduce((acc, d) => acc + d.baselineKwh, 0);
    const prev = series.reduce((acc, d) => acc + d.previousKwh, 0);
    const peak = Math.max(...series.map((d) => d.peakWatts), totalWatts);
    const daysCount =
      period === 'hourly' ? 1 : period === 'daily' ? 7 : period === 'weekly' ? 28 : 180;
    const avgDaily = total / daysCount;
    const cost = total * TARIFF_INR_PER_KWH;
    const savingsPct = baseline > 0 ? Math.round(((baseline - total) / baseline) * 100) : 0;
    const vsPrevPct = prev > 0 ? Math.round(((total - prev) / prev) * 100) : 0;

    return {
      total: Number(total.toFixed(2)),
      avgDaily: Number(avgDaily.toFixed(2)),
      peak,
      cost: Number(cost.toFixed(2)),
      savingsPct,
      savedKwh: Number((baseline - total).toFixed(2)),
      vsPrevPct,
    };
  }, [series, period, totalWatts]);

  // SVG Geometry
  const svgW = 680;
  const svgH = 220;
  const padL = 46;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxY = useMemo(() => {
    const m = Math.max(...series.map((d) => Math.max(d.baselineKwh, d.ecosyncKwh)));
    return Math.ceil(m * 1.15 * 10) / 10 || 1;
  }, [series]);

  const coords = useMemo(() => {
    return series.map((d, i) => {
      const x =
        series.length === 1
          ? padL + plotW / 2
          : padL + (i / (series.length - 1)) * plotW;
      const yEco = padT + plotH - (d.ecosyncKwh / maxY) * plotH;
      const yBase = padT + plotH - (d.baselineKwh / maxY) * plotH;
      return { ...d, x, yEco, yBase };
    });
  }, [series, maxY, plotW, plotH]);

  const ecoPath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yEco.toFixed(1)}`)
    .join(' ');
  const ecoArea = `${ecoPath} L ${coords[coords.length - 1].x.toFixed(1)} ${padT + plotH} L ${coords[0].x.toFixed(1)} ${padT + plotH} Z`;
  const basePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yBase.toFixed(1)}`)
    .join(' ');

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-6">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-bold text-[#F5F7F8]">Energy Analytics</h2>
          </div>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Simulated consumption vs. unautomated baseline (₹{TARIFF_INR_PER_KWH.toFixed(2)}/kWh tariff)
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0D10] p-1">
          {PERIOD_LABELS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setPeriod(tab.id);
                setHoverIdx(null);
              }}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                period === tab.id
                  ? 'bg-emerald-500 text-[#05100B]'
                  : 'text-[#94A3B8] hover:text-[#F5F7F8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Period KPI Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0D10] px-3.5 py-2.5">
          <p className="text-[11px] text-[#94A3B8]">Total Consumption</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#F5F7F8] tabular-nums">
            {summary.total} kWh
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0D10] px-3.5 py-2.5">
          <p className="text-[11px] text-[#94A3B8]">Avg Daily Usage</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#F5F7F8] tabular-nums">
            {summary.avgDaily} kWh
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0D10] px-3.5 py-2.5">
          <p className="text-[11px] text-[#94A3B8]">Peak Active Load</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#F5F7F8] tabular-nums">
            {summary.peak} W
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0D10] px-3.5 py-2.5">
          <p className="text-[11px] text-[#94A3B8]">Estimated Cost</p>
          <p className="mt-1 font-mono text-sm font-semibold text-[#F5F7F8] tabular-nums">
            ₹{summary.cost.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="col-span-2 rounded-lg border border-white/[0.06] bg-[#0B0D10] px-3.5 py-2.5 sm:col-span-1">
          <p className="text-[11px] text-[#94A3B8]">Savings vs Baseline</p>
          <p className="mt-1 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
            {summary.savingsPct}% ({summary.savedKwh} kWh)
          </p>
        </div>
      </div>

      {/* Hover Readout Strip + Legend */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#0B0D10] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
          <span className="font-semibold text-[#F5F7F8]">{activePoint.label}</span>
          <span className="text-emerald-400">ECOSYNC: {activePoint.ecosyncKwh} kWh</span>
          <span className="text-[#94A3B8]">Baseline: {activePoint.baselineKwh} kWh</span>
          <span className="text-[#94A3B8]">Prev Period: {activePoint.previousKwh} kWh</span>
          {mode === 'advanced' && (
            <span className="text-[#CBD5E1]">Peak: {activePoint.peakWatts} W</span>
          )}
        </div>
        <div className="flex items-center gap-4 text-[11px] text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-emerald-400" />
            ECOSYNC
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-t border-dashed border-[#64748B]" />
            Unautomated Baseline
          </span>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="mt-4">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full overflow-visible">
          <defs>
            <linearGradient id="ecoAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-Axis Gridlines & Labels */}
          {[0, 0.33, 0.66, 1].map((t) => {
            const val = maxY * t;
            const y = padT + plotH - t * plotH;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#64748B] font-mono text-[10px] tabular-nums"
                >
                  {val >= 10 ? Math.round(val) : val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Baseline Dashed Reference */}
          <path
            d={basePath}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* ECOSYNC Area & Line */}
          <path d={ecoArea} fill="url(#ecoAreaGrad)" />
          <path
            d={ecoPath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Active Crosshair */}
          <line
            x1={activePoint.x}
            y1={padT}
            x2={activePoint.x}
            y2={padT + plotH}
            stroke="rgba(16,185,129,0.35)"
            strokeWidth="1"
          />

          {/* Interactive Data Points */}
          {coords.map((pt, idx) => {
            const isHovered = activePoint.label === pt.label;
            return (
              <g
                key={pt.label}
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onClick={() => setHoverIdx(idx)}
              >
                <rect
                  x={pt.x - plotW / coords.length / 2}
                  y={padT}
                  width={plotW / coords.length}
                  height={plotH + 20}
                  fill="transparent"
                />
                <circle
                  cx={pt.x}
                  cy={pt.yEco}
                  r={isHovered ? 5 : 3.5}
                  fill={isHovered ? '#34d399' : '#10b981'}
                  stroke="#090A0B"
                  strokeWidth="1.5"
                />
                <text
                  x={pt.x}
                  y={svgH - 8}
                  textAnchor="middle"
                  className={`font-mono text-[10px] ${
                    isHovered ? 'fill-[#F5F7F8] font-semibold' : 'fill-[#64748B]'
                  }`}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
        <span>
          Previous period comparison:{' '}
          <span className={summary.vsPrevPct <= 0 ? 'text-emerald-400' : 'text-amber-400'}>
            {summary.vsPrevPct > 0 ? `+${summary.vsPrevPct}%` : `${summary.vsPrevPct}%`}
          </span>
        </span>
        <span>Units: kWh (ECOSYNC CORE PZEM-004T simulation)</span>
      </div>
    </section>
  );
};
