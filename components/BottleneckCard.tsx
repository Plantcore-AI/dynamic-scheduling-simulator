import React from 'react';
import { AlertTriangle, ArrowUpRight, Timer } from 'lucide-react';
import { Bottleneck } from '../types/scheduler';

interface BottleneckCardProps {
  bottleneck: Bottleneck;
}

const riskColor: Record<Bottleneck['riskLevel'], string> = {
  low: 'text-emerald-600 bg-emerald-50',
  medium: 'text-amber-600 bg-amber-50',
  high: 'text-red-600 bg-red-50',
};

const riskLabel: Record<Bottleneck['riskLevel'], string> = {
  low: '低',
  medium: '中',
  high: '高',
};

const BottleneckCard: React.FC<BottleneckCardProps> = ({ bottleneck }) => {
  const utilizationPercent = Math.round(bottleneck.utilization * 100);

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">瓶颈资源</p>
          <h4 className="text-lg font-semibold text-slate-900">{bottleneck.resource}</h4>
        </div>
        <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${riskColor[bottleneck.riskLevel]}`}>
          <AlertTriangle className="mr-1 h-4 w-4" />
          风险 {riskLabel[bottleneck.riskLevel]}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span className="flex items-center gap-1">
            <ArrowUpRight className="h-4 w-4 text-red-500" />
            产线负载
          </span>
          <span className="font-semibold text-slate-800">{utilizationPercent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${utilizationPercent > 90 ? 'bg-red-500' : 'bg-amber-400'}`}
            style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span className="flex items-center gap-1">
            <Timer className="h-4 w-4 text-slate-500" />
            排队时长
          </span>
          <span className="font-semibold text-slate-800">{bottleneck.queueTime.toFixed(1)} h</span>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">受影响订单</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {bottleneck.topOrders.map((order) => (
            <span
              key={order}
              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
            >
              {order}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
        <p className="font-semibold text-slate-800">建议</p>
        <p className="mt-1 leading-relaxed">{bottleneck.action}</p>
      </div>
    </div>
  );
};

export default BottleneckCard;
