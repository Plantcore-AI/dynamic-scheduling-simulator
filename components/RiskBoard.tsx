import React from 'react';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { RiskBoardMetric } from '../types/scheduler';

interface RiskBoardProps {
  data: RiskBoardMetric[];
  compact?: boolean;
}

const statusColor: Record<RiskBoardMetric['status'], string> = {
  low: 'bg-emerald-50 text-emerald-700',
  medium: 'bg-amber-50 text-amber-700',
  high: 'bg-red-50 text-red-700',
  info: 'bg-slate-100 text-slate-700',
};

export const RiskBoard: React.FC<RiskBoardProps> = ({ data, compact = false }) => (
  <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
    {data.map((metric, idx) => {
      const trendUp = metric.trend >= 0;
      return (
        <div
          key={`${metric.title}-${idx}`}
          className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">{metric.title}</p>
              <p className="text-2xl font-semibold text-slate-900">{metric.value}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${statusColor[metric.status]}`}
            >
              <AlertTriangle className="h-4 w-4" />
              {metric.status.toUpperCase()}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm">
            {trendUp ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
            <span className={trendUp ? 'text-emerald-600' : 'text-red-500'}>
              {trendUp ? '+' : ''}
              {metric.trend.toFixed(2)}
            </span>
            {metric.description && <span className="text-slate-500">{metric.description}</span>}
          </div>
        </div>
      );
    })}
  </div>
);

export default RiskBoard;
