'use client';

import React, { useMemo } from 'react';
import { HeatmapCell } from '../types/scheduler';

interface ResourceHeatmapGridProps {
  data: HeatmapCell[];
  resourceFilter?: string[];
}

const cellColor = (util: number, scenario: HeatmapCell['scenario']) => {
  const capped = Math.max(0, Math.min(util, 1));
  const hue = scenario === 'simulated' ? 210 : 220;
  const lightness = 95 - capped * 45;
  const saturation = 70 + capped * 20;
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

export const ResourceHeatmapGrid: React.FC<ResourceHeatmapGridProps> = ({
  data,
  resourceFilter,
}) => {
  const filtered = useMemo(
    () => (resourceFilter?.length ? data.filter((d) => resourceFilter.includes(d.resource)) : data),
    [data, resourceFilter],
  );
  if (!filtered.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-slate-500">
        暂无热力数据
      </div>
    );
  }

  const periods = Array.from(new Set(filtered.map((d) => d.period)));
  const resources = Array.from(new Set(filtered.map((d) => d.resource)));

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-100 bg-white shadow-sm">
      <table className="min-w-full text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 bg-white px-4 py-2 text-left text-xs uppercase tracking-wide text-slate-500">
              资源 / 场景
            </th>
            {periods.map((period) => (
              <th key={period} className="px-3 py-2 text-center text-xs text-slate-500">
                {period}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {resources.map((resource) => (
            <React.Fragment key={resource}>
              {(['baseline', 'simulated'] as HeatmapCell['scenario'][]).map((scenario) => (
                <tr key={`${resource}-${scenario}`} className="border-t border-slate-100">
                  <td className="sticky left-0 bg-white px-4 py-2 font-semibold text-slate-800">
                    <div className="flex items-center gap-1">
                      <span>{resource}</span>
                      <span className="text-xs text-slate-500">
                        {scenario === 'baseline' ? '基准' : '仿真'}
                      </span>
                    </div>
                  </td>
                  {periods.map((period) => {
                    const cell = filtered.find(
                      (d) => d.resource === resource && d.period === period && d.scenario === scenario,
                    );
                    const util = cell?.utilization ?? 0;
                    return (
                      <td key={`${resource}-${scenario}-${period}`} className="px-3 py-2">
                        <div
                          className="flex h-12 items-center justify-center rounded-lg text-xs font-semibold text-slate-800 shadow-inner"
                          style={{
                            background: cellColor(util, scenario),
                            color: util > 0.85 ? '#fff' : '#0f172a',
                          }}
                          title={`${resource} ${period} · ${scenario} · ${(util * 100).toFixed(0)}%`}
                        >
                          {(util * 100).toFixed(0)}%
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ResourceHeatmapGrid;
