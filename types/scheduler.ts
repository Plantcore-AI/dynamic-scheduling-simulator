export type Strategy = 'FIFO' | 'EDD' | 'RouteA' | 'RouteB';

export type RiskLevel = 'low' | 'medium' | 'high' | 'info';

export interface KpiPair {
  baseline: number;
  rush: number;
}

export interface SchedulerKpis {
  fifoMakespan: number;
  rushMakespan: number;
  impactPercent: number;
  onTimeDelivery: KpiPair;
  avgWait: KpiPair;
  bottleneckQueue?: KpiPair;
  overtimeHours?: KpiPair;
  healthIndex?: number;
}

export interface AbTestSeries {
  metric: string;
  scenarioA: number;
  scenarioB: number;
  inverse?: boolean;
  unit?: string;
}

export interface ResourceUtilizationItem {
  resource: string;
  scenarioA: number;
  scenarioB: number;
}

export interface ImpactOrder {
  orderId: string;
  originalDue: string;
  newDue: string;
  delayHours: number;
  note?: string;
  severity?: RiskLevel;
}

export interface Bottleneck {
  resource: string;
  utilization: number;
  queueTime: number;
  riskLevel: Exclude<RiskLevel, 'info'>;
  topOrders: string[];
  action: string;
}

export interface ScheduleTask {
  id: string;
  orderId: string;
  resource: string;
  baselineStart: number;
  baselineEnd: number;
  start: number;
  end: number;
  isRush: boolean;
  color?: string;
}

export interface HeatmapCell {
  resource: string;
  period: string;
  utilization: number;
  scenario: 'baseline' | 'simulated';
}

export interface RiskBoardMetric {
  title: string;
  value: string;
  trend: number;
  status: RiskLevel;
  description?: string;
}

export interface SimulationOutputs {
  baselineVersion: string;
  lastSimulated: string;
  scenarios: {
    A: string;
    B: string;
  };
  kpis: SchedulerKpis;
  abTestSeries: AbTestSeries[];
  resourceUtilization: ResourceUtilizationItem[];
  impactOrders: ImpactOrder[];
  bottlenecks: Bottleneck[];
  recommendations: string[];
  ganttData: ScheduleTask[];
  heatmapData: HeatmapCell[];
  impactReport: ImpactOrder[];
  riskBoard: RiskBoardMetric[];
  availableBaselines?: string[];
  timeHorizonOptions?: string[];
}

export interface RushOrder {
  id: string;
  qty: number;
  due: string;
  priority: '高' | '中' | '低';
  hardDue: boolean;
}

export interface SimulationConfig {
  baselineId: string;
  rushOrders: RushOrder[];
  strategy: Strategy;
  params: {
    bufferRatio: number;
    priorityThreshold: number;
  };
  timeHorizon: string;
  dateRange: {
    start: string;
    end: string;
  };
  resourceFilter: string[];
}

export interface SimulationState {
  config: SimulationConfig;
  status: 'idle' | 'loading' | 'success' | 'error';
  errorMessage?: string;
  results: SimulationOutputs | null;
  baseline: SimulationOutputs | null;
}

export interface SimulationRequest {
  config: SimulationConfig;
}

export type SchedulerData = SimulationOutputs;
