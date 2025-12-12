import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

interface ComparisonMetricCardProps {
  label: string;
  baseValue: number;
  simulatedValue: number;
  unit?: string;
  inverse?: boolean;
  highlight?: string;
}

const formatValue = (value: number, unit?: string) => {
  const formatted = Number.isInteger(value) ? value.toString() : value.toFixed(2);
  return `${formatted}${unit ? ` ${unit}` : ''}`;
};

export const ComparisonMetricCard: React.FC<ComparisonMetricCardProps> = ({
  label,
  baseValue,
  simulatedValue,
  unit,
  inverse = false,
  highlight,
}) => {
  const diff =
    baseValue === 0 ? 0 : ((simulatedValue - baseValue) / Math.abs(baseValue || 1)) * 100;
  const isImprovement = inverse ? diff < 0 : diff > 0;
  const color =
    diff === 0 ? 'text-slate-500' : isImprovement ? 'text-emerald-600' : 'text-red-500';
  const bg =
    diff === 0 ? 'bg-slate-100 text-slate-700' : isImprovement ? 'bg-emerald-50' : 'bg-red-50';
  const ArrowIcon =
    diff === 0 ? Minus : isImprovement === inverse ? ArrowDownRight : ArrowUpRight;

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
          {highlight && <p className="text-xs text-slate-500">{highlight}</p>}
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${bg}`}>
          <ArrowIcon className={`h-4 w-4 ${color}`} />
          <span className={`font-semibold ${color}`}>
            {diff === 0 ? '0%' : `${Math.abs(diff).toFixed(1)}%`}
          </span>
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-xs text-slate-500">仿真方案</p>
          <p className="text-lg font-semibold text-slate-900">{formatValue(simulatedValue, unit)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-xs text-slate-500">基准</p>
          <p className="text-lg font-semibold text-slate-900">{formatValue(baseValue, unit)}</p>
        </div>
      </div>
    </div>
  );
};

export default ComparisonMetricCard;
