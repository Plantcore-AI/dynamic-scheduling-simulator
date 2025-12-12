'use client';

import React, { useMemo, useState } from 'react';
import { Clock3, Info } from 'lucide-react';
import { ScheduleTask } from '../types/scheduler';

interface SimulationGanttChartProps {
  tasks: ScheduleTask[];
  resourceFilter?: string[];
  timeAxisLabel?: string;
}

const rushPattern =
  'repeating-linear-gradient(45deg, rgba(59,130,246,0.85), rgba(59,130,246,0.85) 6px, rgba(59,130,246,0.5) 6px, rgba(59,130,246,0.5) 12px)';

const getColor = (id: string) => {
  const palette = ['#3b82f6', '#22c55e', '#a855f7', '#f59e0b', '#ef4444', '#06b6d4'];
  const hash = id.split('').reduce((acc, cur) => acc + cur.charCodeAt(0), 0);
  return palette[hash % palette.length];
};

export const SimulationGanttChart: React.FC<SimulationGanttChartProps> = ({
  tasks,
  resourceFilter,
  timeAxisLabel = '时间 (h)',
}) => {
  const filtered = useMemo(
    () =>
      resourceFilter?.length
        ? tasks.filter((task) => resourceFilter.includes(task.resource))
        : tasks,
    [tasks, resourceFilter],
  );

  const [hoverTask, setHoverTask] = useState<ScheduleTask | null>(null);

  if (!filtered.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-slate-500">
        暂无甘特数据
      </div>
    );
  }

  const resources = Array.from(new Set(filtered.map((task) => task.resource)));
  const maxEnd = filtered.reduce(
    (max, task) => Math.max(max, task.end, task.baselineEnd),
    filtered[0].end,
  );

  const toPercent = (value: number) => `${(value / maxEnd) * 100}%`;

  return (
    <div className="relative space-y-3 rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Clock3 className="h-4 w-4 text-blue-600" />
          <span>{timeAxisLabel}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1">
            <span className="h-2 w-8 rounded bg-slate-200" />
            基准影子
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1">
            <span className="h-2 w-8 rounded bg-blue-500" />
            仿真排程
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1">
            <span
              className="h-2 w-8 rounded"
              style={{ backgroundImage: rushPattern, backgroundSize: '12px 12px' }}
            />
            Rush 斜纹
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {resources.map((resource) => {
          const resourceTasks = filtered.filter((task) => task.resource === resource);
          return (
            <div key={resource} className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-slate-800">{resource}</span>
                <span className="flex items-center gap-1 text-slate-500">
                  <Info className="h-3.5 w-3.5" />
                  {resourceTasks.length} 个任务
                </span>
              </div>
              <div className="relative h-14 rounded-lg bg-slate-50">
                {resourceTasks.map((task) => {
                  const barColor = task.color || getColor(task.orderId);
                  return (
                    <React.Fragment key={task.id}>
                      <div
                        className="absolute top-2 h-4 rounded-full bg-slate-200/80"
                        style={{
                          left: toPercent(task.baselineStart),
                          width: toPercent(task.baselineEnd - task.baselineStart),
                        }}
                      />
                      <div
                        className="absolute top-1.5 h-5 rounded-full shadow-sm ring-1 ring-slate-200/70"
                        style={{
                          left: toPercent(task.start),
                          width: toPercent(task.end - task.start),
                          background: task.isRush ? rushPattern : barColor,
                          backgroundColor: task.isRush ? undefined : barColor,
                        }}
                        onMouseEnter={() => setHoverTask(task)}
                        onMouseLeave={() => setHoverTask((prev) => (prev?.id === task.id ? null : prev))}
                      >
                        <span className="absolute inset-x-1 top-0.5 truncate text-[10px] font-semibold text-white drop-shadow">
                          {task.orderId}
                        </span>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {hoverTask && (
        <div className="pointer-events-none absolute right-3 top-3 z-10 w-72 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
          <p className="text-sm font-semibold text-slate-900">{hoverTask.orderId}</p>
          <p className="text-xs text-slate-500">{hoverTask.resource}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-600">
            <div>
              <p className="text-slate-500">基准</p>
              <p className="font-semibold text-slate-900">
                {hoverTask.baselineStart} → {hoverTask.baselineEnd}h
              </p>
            </div>
            <div>
              <p className="text-slate-500">仿真</p>
              <p className="font-semibold text-slate-900">
                {hoverTask.start} → {hoverTask.end}h
              </p>
            </div>
          </div>
          <p className="mt-1 text-xs text-blue-600">
            {hoverTask.isRush ? 'Rush 任务 · 斜纹标记' : '普通任务'}
          </p>
        </div>
      )}
    </div>
  );
};

export default SimulationGanttChart;
