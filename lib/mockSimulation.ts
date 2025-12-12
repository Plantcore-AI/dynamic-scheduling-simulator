import baseData from '../public/demo/scheduler.json';
import {
  AbTestSeries,
  Bottleneck,
  HeatmapCell,
  ResourceUtilizationItem,
  RiskBoardMetric,
  ScheduleTask,
  SimulationConfig,
  SimulationOutputs,
  Strategy,
} from '../types/scheduler';

const DAY_MS = 24 * 60 * 60 * 1000;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const parseTimeHorizonDays = (value: string, fallback = 7) => {
  const match = value?.match(/(\d+)/);
  const days = match ? Number(match[1]) : fallback;
  return Number.isFinite(days) && days > 0 ? days : fallback;
};

const safeDate = (value?: string | null) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

const formatDate = (date: Date | null | undefined) => {
  if (!date) return '';
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parsePeriodToDate = (period: string, year: number) => {
  const [month, day] = period.split('/').map((part) => Number(part));
  if (!month || !day) return null;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const resolveWindow = (config: SimulationConfig, heatmap: HeatmapCell[]) => {
  const basePeriodCount = new Set(heatmap.map((cell) => cell.period)).size || 1;
  const horizonDays = parseTimeHorizonDays(config.timeHorizon, basePeriodCount);
  const startDate = safeDate(config.dateRange.start);
  const endDateInput = safeDate(config.dateRange.end);
  const baseYear = startDate?.getFullYear() ?? endDateInput?.getFullYear() ?? new Date().getFullYear();

  const earliestPeriod = heatmap
    .map((cell) => parsePeriodToDate(cell.period, baseYear))
    .filter((d): d is Date => !!d)
    .sort((a, b) => a.getTime() - b.getTime())[0];

  const effectiveStart = startDate ?? earliestPeriod ?? safeDate(`${baseYear}-01-01`);
  const rangeDays =
    effectiveStart && endDateInput
      ? Math.max(1, Math.round((endDateInput.getTime() - effectiveStart.getTime()) / DAY_MS) + 1)
      : null;
  const windowDays = Math.max(1, Math.min(rangeDays ?? horizonDays, horizonDays));
  const windowEndDate = effectiveStart ? addDays(effectiveStart, windowDays - 1) : endDateInput ?? null;

  return {
    startDate: effectiveStart,
    endDate: windowEndDate,
    windowDays,
    windowHours: windowDays * 24,
    basePeriodCount,
  };
};

const strategyImpact: Record<Strategy, number> = {
  FIFO: 0.02,
  EDD: -0.01,
  RouteA: -0.03,
  RouteB: -0.05,
};

export const getBaselineTemplate = (): SimulationOutputs =>
  structuredClone(baseData as SimulationOutputs);

const withScenarioLabel = (config: SimulationConfig) =>
  `${config.strategy} · Buffer ${config.params.bufferRatio}% · Rush≤${config.params.priorityThreshold}`;

const recalcRisk = (utilization: number) => {
  if (utilization >= 0.9) return 'high' as const;
  if (utilization >= 0.75) return 'medium' as const;
  return 'low' as const;
};

const updateAbSeries = (series: AbTestSeries[], net: number, kpis: SimulationOutputs['kpis']) =>
  series.map((row) => {
    if (row.metric === 'Makespan (h)') {
      return { ...row, scenarioB: Number((row.scenarioB * (1 + net)).toFixed(2)) };
    }
    if (row.metric === 'Avg Wait (h)') {
      return { ...row, scenarioB: Number((row.scenarioB * (1 + net * 0.6)).toFixed(2)) };
    }
    if (row.metric === 'On-time Delivery') {
      return { ...row, scenarioB: clamp(row.scenarioB * (1 - net / 1.8), 0, 1) };
    }
    if (row.metric === 'Impact Rate') {
      return { ...row, scenarioB: kpis.impactPercent / 100 };
    }
    if (row.metric === 'Bottleneck Queue (h)') {
      return { ...row, scenarioB: Number((row.scenarioB * (1 + net)).toFixed(1)) };
    }
    if (row.metric === 'Overtime (h)') {
      return { ...row, scenarioB: Math.max(0, Number((row.scenarioB * (1 + net)).toFixed(1))) };
    }
    return row;
  });

const updateResourceUtilization = (
  utilization: ResourceUtilizationItem[],
  net: number,
  filter: string[],
  scopeFactor: number,
): ResourceUtilizationItem[] =>
  utilization.map((item) => {
    const netFactor = filter.length && !filter.includes(item.resource) ? net * 0.25 : net;
    const utilA = clamp(item.scenarioA * (0.7 + scopeFactor * 0.3), 0, 1.2);
    const utilB = clamp(item.scenarioB * (1 + netFactor * 0.9) * (0.7 + scopeFactor * 0.3), 0, 1.2);
    return { ...item, scenarioA: Number(utilA.toFixed(3)), scenarioB: Number(utilB.toFixed(3)) };
  });

const updateHeatmap = (
  heatmap: HeatmapCell[],
  net: number,
  filter: string[],
  scopeFactor: number,
  window: { startDate: Date | null; endDate: Date | null },
) =>
  heatmap
    .filter((cell) => {
      if (!window.startDate || !window.endDate) return true;
      const parsed = parsePeriodToDate(cell.period, window.startDate.getFullYear());
      if (!parsed) return true;
      return parsed >= window.startDate && parsed <= window.endDate;
    })
    .map((cell) => {
      if (cell.scenario === 'baseline') {
        const scaled = clamp(cell.utilization * (0.7 + scopeFactor * 0.3), 0, 1.2);
        return { ...cell, utilization: Number(scaled.toFixed(3)) };
      }
      const netFactor = filter.length && !filter.includes(cell.resource) ? net * 0.2 : net;
      const nextValue = clamp(
        cell.utilization * (1 + netFactor * 0.9) * (0.7 + scopeFactor * 0.3),
        0,
        1.2,
      );
      return { ...cell, utilization: Number(nextValue.toFixed(3)) };
    });

const updateTasks = (
  tasks: ScheduleTask[],
  net: number,
  filter: string[],
  windowHours: number,
  timeScale: number,
) =>
  tasks
    .map((task) => {
      const duration = task.end - task.start;
      const factor = task.isRush ? net * 0.8 : net;
      const durationDelta = clamp(duration * (1 + factor), 1, duration * 1.3);
      const offset = net < 0 ? -Math.abs(net) * 3 : Math.abs(net) * 2;
      const resourceBoost = filter.length && !filter.includes(task.resource) ? 0 : offset;
      const scaledBaselineStart = clamp(task.baselineStart * timeScale, 0, windowHours);
      const scaledBaselineEnd = clamp(task.baselineEnd * timeScale, scaledBaselineStart, windowHours);
      const startRaw = (task.start + resourceBoost) * timeScale;
      if (startRaw >= windowHours) return null;
      const start = clamp(startRaw, 0, windowHours);
      const end = Math.min(Number((start + durationDelta * timeScale).toFixed(1)), windowHours);
      return {
        ...task,
        baselineStart: scaledBaselineStart,
        baselineEnd: scaledBaselineEnd,
        start,
        end,
      };
    })
    .filter((task): task is ScheduleTask => !!task);

const updateImpactReport = (
  impact: SimulationOutputs['impactReport'],
  net: number,
  rushCount: number,
  scopeFactor: number,
) =>
  impact.map((item) => {
    const delta = rushCount ? rushCount * 1.2 : 0;
    const delay = Math.max(
      0,
      Number(((item.delayHours * (1 + net) + delta) * (0.7 + scopeFactor * 0.3)).toFixed(1)),
    );
    return { ...item, delayHours: delay };
  });

const updateBottlenecksScoped = (
  bottlenecks: Bottleneck[],
  util: ResourceUtilizationItem[],
  net: number,
  scopeFactor: number,
): Bottleneck[] => {
  const utilMap = Object.fromEntries(util.map((u) => [u.resource, u.scenarioB]));
  return bottlenecks.map((bn) => {
    const updatedUtil = utilMap[bn.resource] ?? bn.utilization;
    const queueTime = Math.max(
      0,
      Number((bn.queueTime * (1 + net) * (0.7 + scopeFactor * 0.3)).toFixed(1)),
    );
    return {
      ...bn,
      utilization: Number(updatedUtil.toFixed(3)),
      queueTime,
      riskLevel: recalcRisk(updatedUtil),
    };
  });
};

const updateRiskBoard = (
  riskBoard: RiskBoardMetric[],
  net: number,
  scopeFactor: number,
): RiskBoardMetric[] =>
  riskBoard.map((metric) => {
    const trend = Number(((metric.trend + net * 10) * (0.85 + scopeFactor * 0.25)).toFixed(2));
    const status =
      metric.status === 'info'
        ? 'info'
        : metric.title.includes('延期') || metric.title.includes('急单')
          ? recalcRisk(clamp(trend / 10 + 0.75 + net * 0.6, 0, 1.2))
          : recalcRisk(clamp(trend / 10 + 0.6 + net * 0.4, 0, 1.2));
    return { ...metric, trend, status };
  });

const applyScopeToKpis = (
  kpis: SimulationOutputs['kpis'],
  scopeFactor: number,
  windowRatio: number,
): SimulationOutputs['kpis'] => {
  const scale = (value: number) => Number((value * (0.7 + scopeFactor * 0.3)).toFixed(2));
  const deliveryScale = clamp(0.9 + scopeFactor * 0.2, 0, 1.2);
  const impactScale = 0.5 + scopeFactor * 0.5;

  const bottleneckQueue = kpis.bottleneckQueue
    ? {
        baseline: scale(kpis.bottleneckQueue.baseline),
        rush: scale(kpis.bottleneckQueue.rush),
      }
    : undefined;

  const overtimeHours = kpis.overtimeHours
    ? {
        baseline: scale(kpis.overtimeHours.baseline),
        rush: scale(kpis.overtimeHours.rush),
      }
    : undefined;

  return {
    ...kpis,
    fifoMakespan: scale(kpis.fifoMakespan),
    rushMakespan: scale(kpis.rushMakespan),
    avgWait: {
      baseline: scale(kpis.avgWait.baseline),
      rush: scale(kpis.avgWait.rush),
    },
    onTimeDelivery: {
      baseline: clamp(kpis.onTimeDelivery.baseline * deliveryScale, 0, 1),
      rush: clamp(kpis.onTimeDelivery.rush * deliveryScale, 0, 1),
    },
    impactPercent: Number((kpis.impactPercent * impactScale * (0.85 + windowRatio * 0.15)).toFixed(1)),
    bottleneckQueue,
    overtimeHours,
    healthIndex:
      typeof kpis.healthIndex === 'number'
        ? clamp(kpis.healthIndex * (0.85 + scopeFactor * 0.25), 0, 1)
        : kpis.healthIndex,
  };
};

export const mockSimulationResult = (
  config: SimulationConfig,
  baseline: SimulationOutputs = getBaselineTemplate(),
): SimulationOutputs => {
  const base = structuredClone(baseline);
  const window = resolveWindow(config, base.heatmapData);
  const net =
    strategyImpact[config.strategy] +
    -(config.params.bufferRatio / 100) * 0.4 +
    (config.params.priorityThreshold - 3) * 0.01 +
    Math.min(config.rushOrders.length * 0.01, 0.05);

  const totalResources = Math.max(new Set(base.resourceUtilization.map((item) => item.resource)).size, 1);
  const resourceShare = config.resourceFilter.length
    ? Math.min(config.resourceFilter.length / totalResources, 1)
    : 1;
  const windowRatio = Math.min(window.windowDays / Math.max(window.basePeriodCount, 1), 1);
  const scopeFactor = clamp(0.6 * windowRatio + 0.4 * resourceShare, 0.4, 1);
  const timeScale = Math.min(windowRatio, 1);

  const kpisBase = {
    ...base.kpis,
    rushMakespan: Number((base.kpis.rushMakespan * (1 + net)).toFixed(2)),
    onTimeDelivery: {
      baseline: base.kpis.onTimeDelivery.baseline,
      rush: clamp(base.kpis.onTimeDelivery.rush * (1 - net / 1.8), 0, 1),
    },
    avgWait: {
      baseline: base.kpis.avgWait.baseline,
      rush: Number((base.kpis.avgWait.rush * (1 + net * 0.6)).toFixed(2)),
    },
    impactPercent: Number(
      (base.kpis.impactPercent + config.rushOrders.length * 0.4 + net * 6).toFixed(1),
    ),
    bottleneckQueue: base.kpis.bottleneckQueue
      ? {
          baseline: base.kpis.bottleneckQueue.baseline,
          rush: Number((base.kpis.bottleneckQueue.rush * (1 + net)).toFixed(1)),
        }
      : undefined,
    overtimeHours: base.kpis.overtimeHours
      ? {
          baseline: base.kpis.overtimeHours.baseline,
          rush: Math.max(0, Number((base.kpis.overtimeHours.rush * (1 + net)).toFixed(1))),
        }
      : undefined,
    healthIndex: clamp(base.kpis.healthIndex ?? 0.75 + net * -0.5, 0, 1),
  };

  const kpis = applyScopeToKpis(kpisBase, scopeFactor, windowRatio);

  const updatedUtil = updateResourceUtilization(
    base.resourceUtilization,
    net,
    config.resourceFilter,
    scopeFactor,
  );
  const ganttData = updateTasks(base.ganttData, net, config.resourceFilter, window.windowHours, timeScale);
  const heatmapData = updateHeatmap(
    base.heatmapData,
    net,
    config.resourceFilter,
    scopeFactor,
    { startDate: window.startDate, endDate: window.endDate },
  );
  const impactReport = updateImpactReport(base.impactReport, net, config.rushOrders.length, scopeFactor);
  const bottleneckCandidates = updateBottlenecksScoped(base.bottlenecks, updatedUtil, net, scopeFactor);
  const bottlenecks =
    config.resourceFilter.length > 0
      ? bottleneckCandidates.filter((bn) => config.resourceFilter.includes(bn.resource))
      : bottleneckCandidates;
  const riskBoard = updateRiskBoard(base.riskBoard, net, scopeFactor);

  const recommendationPrefix = [
    `当前策略：${withScenarioLabel(config)}`,
    `时间窗：${config.dateRange.start} → ${formatDate(window.endDate) || config.dateRange.end} · ${config.timeHorizon}`,
    config.resourceFilter.length
      ? `仅关注资源：${config.resourceFilter.join(', ')}`
      : '资源范围：全部产线',
  ];

  const rushOrdersDesc =
    config.rushOrders.length > 0
      ? `急单 ${config.rushOrders.length} 条，最高优先级 ${Math.max(
          ...config.rushOrders.map((r) => (r.priority === '高' ? 5 : r.priority === '中' ? 3 : 1)),
        )}`
      : '暂无急单，使用基准排产。';

  return {
    ...base,
    baselineVersion: config.baselineId || base.baselineVersion,
    lastSimulated: new Date().toISOString(),
    scenarios: {
      ...base.scenarios,
      B: withScenarioLabel(config),
    },
    kpis,
    abTestSeries: updateAbSeries(base.abTestSeries, net, kpis),
    resourceUtilization: updatedUtil,
    ganttData,
    heatmapData,
    impactOrders: impactReport,
    impactReport,
    bottlenecks,
    recommendations: [
      ...recommendationPrefix,
      rushOrdersDesc,
      ...(net <= 0 ? ['方案预计缩短完工并提升准交率，建议锁定该配置。'] : ['风险升高，建议降低 Rush 阈值或增加缓冲 2-4%。']),
      ...base.recommendations.slice(0, 2),
    ],
    riskBoard,
  };
};
