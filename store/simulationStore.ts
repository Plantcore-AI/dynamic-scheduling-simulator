import { create } from 'zustand';
import {
  RushOrder,
  SimulationConfig,
  SimulationOutputs,
  SimulationRequest,
  SimulationState,
} from '../types/scheduler';

interface SimulationStore extends SimulationState {
  initialize: () => Promise<void>;
  runSimulation: () => Promise<void>;
  updateConfig: (patch: Partial<SimulationConfig>) => void;
  updateRushOrder: (index: number, patch: Partial<RushOrder>) => void;
  addRushOrder: () => void;
  removeRushOrder: (index: number) => void;
  setResourceFilter: (resources: string[]) => void;
  resetError: () => void;
}

const defaultConfig: SimulationConfig = {
  baselineId: 'Week_2025-12-15_V3',
  rushOrders: [
    { id: 'VIP-23019', qty: 480, due: '2025-12-18', priority: '高', hardDue: true },
    { id: 'REG-4410', qty: 260, due: '2025-12-20', priority: '中', hardDue: false },
  ],
  strategy: 'RouteB',
  params: {
    bufferRatio: 10,
    priorityThreshold: 3,
  },
  timeHorizon: '7d',
  dateRange: {
    start: '2025-12-15',
    end: '2025-12-22',
  },
  resourceFilter: [],
};

const API_PATH = '/api/scheduler/simulate';

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  config: defaultConfig,
  status: 'idle',
  errorMessage: undefined,
  results: null,
  baseline: null,
  resetError: () => set({ errorMessage: undefined }),
  updateConfig: (patch) =>
    set((state) => ({
      config: {
        ...state.config,
        ...patch,
        params: {
          ...state.config.params,
          ...(patch.params ?? {}),
        },
        dateRange: patch.dateRange
          ? { ...state.config.dateRange, ...patch.dateRange }
          : state.config.dateRange,
        resourceFilter: patch.resourceFilter ?? state.config.resourceFilter,
        rushOrders: patch.rushOrders ?? state.config.rushOrders,
      },
    })),
  addRushOrder: () =>
    set((state) => ({
      config: {
        ...state.config,
        rushOrders: [
          ...state.config.rushOrders,
          {
            id: `RUSH-${state.config.rushOrders.length + 1}`,
            qty: 100,
            due: state.config.dateRange.end,
            priority: '中',
            hardDue: false,
          },
        ],
      },
    })),
  updateRushOrder: (index, patch) =>
    set((state) => {
      const next = [...state.config.rushOrders];
      next[index] = { ...next[index], ...patch };
      return { config: { ...state.config, rushOrders: next } };
    }),
  removeRushOrder: (index) =>
    set((state) => ({
      config: {
        ...state.config,
        rushOrders: state.config.rushOrders.filter((_, i) => i !== index),
      },
    })),
  setResourceFilter: (resources) =>
    set((state) => ({ config: { ...state.config, resourceFilter: resources } })),
  initialize: async () => {
    if (get().status === 'loading' || get().baseline) return;
    set({ status: 'loading', errorMessage: undefined });
    try {
      const res = await fetch(API_PATH, { method: 'GET' });
      if (!res.ok) {
        throw new Error(`Init failed with status ${res.status}`);
      }
      const json: SimulationOutputs = await res.json();
      set((state) => ({
        baseline: json,
        results: json,
        status: 'success',
        config: {
          ...state.config,
          baselineId: json.baselineVersion ?? state.config.baselineId,
          timeHorizon: json.timeHorizonOptions?.[2] ?? state.config.timeHorizon,
        },
      }));
    } catch (err) {
      set({
        status: 'error',
        errorMessage: err instanceof Error ? err.message : '初始化失败',
      });
    }
  },
  runSimulation: async () => {
    const config = get().config;
    set({ status: 'loading', errorMessage: undefined });
    try {
      const payload: SimulationRequest = { config };
      const res = await fetch(API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`Simulation failed with status ${res.status}`);
      }
      const json: SimulationOutputs = await res.json();
      set({ results: json, baseline: get().baseline ?? json, status: 'success' });
    } catch (err) {
      set({
        status: 'error',
        errorMessage: err instanceof Error ? err.message : '仿真失败，请稍后重试',
      });
    }
  },
}));
