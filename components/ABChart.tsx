import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AbTestSeries } from '../types/scheduler';

export interface ABChartProps {
  title?: string;
  data: AbTestSeries[];
  scenarioLabels?: {
    A: string;
    B: string;
  };
}

const colors = {
  A: '#94a3b8',
  B: '#3b82f6',
};

const valueFormatter = (value?: number) => {
  if (value === undefined || value === null || Number.isNaN(value)) return '-';
  if (value < 1) return `${(value * 100).toFixed(1)}%`;
  return value.toFixed(2);
};

const renderTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const a = payload.find((item: any) => item.dataKey === 'scenarioA')?.value;
  const b = payload.find((item: any) => item.dataKey === 'scenarioB')?.value;
  const aValue = typeof a === 'number' ? a : undefined;
  const bValue = typeof b === 'number' ? b : undefined;
  const diff =
    typeof aValue === 'number' && typeof bValue === 'number'
      ? ((bValue - aValue) / aValue) * 100
      : null;

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 shadow-md">
      <div className="text-sm font-medium text-slate-800">{label}</div>
      <div className="mt-1 space-y-0.5 text-xs text-slate-600">
        <div className="flex justify-between gap-2">
          <span className="font-semibold text-slate-700">A</span>
          <span>{valueFormatter(aValue)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="font-semibold text-slate-700">B</span>
          <span>{valueFormatter(bValue)}</span>
        </div>
        {diff !== null && (
          <div className="flex justify-between gap-2 pt-1">
            <span className="font-semibold text-slate-700">Δ</span>
            <span className={diff > 0 ? 'text-red-500' : 'text-emerald-600'}>
              {diff > 0 ? '⬆️' : '⬇️'} {Math.abs(diff).toFixed(1)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const ABChart: React.FC<ABChartProps> = ({
  title = 'A/B Test 对比',
  data,
  scenarioLabels = { A: '场景 A', B: '场景 B' },
}) => {
  if (!data?.length) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
        暂无 A/B 数据
      </div>
    );
  }

  return (
    <div className="h-80 w-full rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-baseline justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{scenarioLabels.A} vs {scenarioLabels.B}</p>
        </div>
      </div>
      <div className="mt-4 h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" barGap={8} margin={{ left: 90, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis type="number" tickFormatter={valueFormatter} axisLine={false} tickLine={false} />
            <YAxis
              dataKey="metric"
              type="category"
              width={120}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#475569', fontSize: 12 }}
            />
            <Tooltip content={renderTooltip} />
            <Legend
              formatter={(value) => (value === 'scenarioA' ? scenarioLabels.A : scenarioLabels.B)}
            />
            <Bar dataKey="scenarioA" name="A" fill={colors.A} radius={[4, 4, 4, 4]} />
            <Bar dataKey="scenarioB" name="B" fill={colors.B} radius={[4, 4, 4, 4]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ABChart;
