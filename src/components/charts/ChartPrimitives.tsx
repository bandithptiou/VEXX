import React from 'react';
import { ChartDateRange } from './chartTheme';

interface DateRangeFilterProps {
  value: ChartDateRange;
  onChange: (next: ChartDateRange) => void;
  ariaLabel?: string;
}

export function DateRangeFilter({
  value,
  onChange,
  ariaLabel = 'Chart date range',
}: DateRangeFilterProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex items-center gap-0.5 p-0.5 bg-[#0A0A0A] border border-[#242424] rounded-full w-fit shrink-0"
    >
      {(['3M', '6M', '12M'] as const).map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => onChange(r)}
          className={`px-3 py-1 text-[11px] font-semibold rounded-full transition-colors whitespace-nowrap ${
            value === r
              ? 'bg-[#DFFF35] text-[#000000]'
              : 'text-[#8E9299] hover:text-[#FFFFFF]'
          }`}
        >
          {r}
        </button>
      ))}
    </div>
  );
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: ChartCardProps) {
  return (
    <section
      className={`rounded-3xl bg-[#141414] border border-[#242424] p-5 sm:p-6 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-display font-semibold text-[#FFFFFF]">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#8E9299] mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

interface ProgressChartRowProps {
  label: string;
  meta: string;
  percent: number;
  tone?: 'primary' | 'secondary' | 'negative' | 'neutral';
  valueLabel: string;
}

export function ProgressChartRow({
  label,
  meta,
  percent,
  tone = 'primary',
  valueLabel,
}: ProgressChartRowProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const fillClass =
    tone === 'negative'
      ? 'bg-[#F6465D]'
      : tone === 'secondary'
        ? 'bg-[#8E9299]'
        : tone === 'neutral'
          ? 'bg-[#FFFFFF]'
          : 'bg-[#DFFF35]';

  const percentTextClass =
    tone === 'negative'
      ? 'text-[#F6465D]'
      : tone === 'secondary'
        ? 'text-[#8E9299]'
        : tone === 'neutral'
          ? 'text-[#FFFFFF]'
          : 'text-[#DFFF35]';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <div className="min-w-0">
          <span className="font-semibold text-[#FFFFFF] truncate">{label}</span>
          <span className="text-[#8E9299] ml-2 text-[11px]">{meta}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 tabular-nums font-mono">
          <span className="text-[#FFFFFF]">{valueLabel}</span>
          <span className={`font-semibold ${percentTextClass}`}>{clamped}%</span>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2 rounded-full bg-[#242424] overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${fillClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
