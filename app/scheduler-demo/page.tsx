'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronRight,
  Download,
  Loader2,
  Play,
  Shield,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import ABChart from '../../components/ABChart';
import BottleneckCard from '../../components/BottleneckCard';
import ComparisonMetricCard from '../../components/ComparisonMetricCard';
import OrderInputTable from '../../components/OrderInputTable';
import ResourceHeatmapGrid from '../../components/ResourceHeatmapGrid';
import RiskBoard from '../../components/RiskBoard';
import SimulationGanttChart from '../../components/SimulationGanttChart';
import { useSimulationStore } from '../../store/simulationStore';
import { RiskLevel } from '../../types/scheduler';

const SchedulerDemoPage = () => {
  const {
    config,
    results,
    status,
    errorMessage,
    initialize,
    runSimulation,
    updateConfig,
    updateRushOrder,
    addRushOrder,
    removeRushOrder,
    setResourceFilter,
    resetError,
  } = useSimulationStore();

  const [activeTab, setActiveTab] = useState<'gantt' | 'heatmap' | 'risk'>('gantt');
  const [fullscreenRisk, setFullscreenRisk] = useState(false);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const resourceOptions = useMemo(
    () =>
      results
        ? Array.from(new Set(results.resourceUtilization.map((item) => item.resource)))
        : [],
    [results],
  );

  const loadingBaseline = status === 'loading' && !results;
  const simulating = status === 'loading' && !!results;

  const handleRun = async () => {
    resetError();
    await runSimulation();
  };

  const toggleResource = (resource: string) => {
    const exists = config.resourceFilter.includes(resource);
    const next = exists
      ? config.resourceFilter.filter((r) => r !== resource)
      : [...config.resourceFilter, resource];
    setResourceFilter(next);
  };

  const headerBadgeColor: Record<RiskLevel, string> = {
    low: 'bg-emerald-50 text-emerald-700',
    medium: 'bg-amber-50 text-amber-700',
    high: 'bg-red-50 text-red-700',
    info: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white shadow">
              <BarChart3 size={20} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">智能排产仿真系统 v2.0</p>
              <p className="text-base font-semibold text-slate-900">
                Dynamic Scheduling & Rush Simulator
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 shadow-sm">
              <Activity className="h-4 w-4 text-blue-600" />
              <span>基准版本</span>
              <select
                className="rounded-md border border-slate-200 px-2 py-1 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                value={config.baselineId}
                onChange={(e) => updateConfig({ baselineId: e.target.value })}
              >
                {(results?.availableBaselines ?? [config.baselineId]).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Download size={16} />
              导出报告
            </button>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm">
              <UserCircle2 size={18} />
              PMC | Chen
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 lg:flex-row">
        <aside className="w-full lg:sticky lg:top-20 lg:w-[360px] lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto lg:pr-1">
          <div className="flex h-full flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm lg:pb-2">
            <section className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">时间窗 & 过滤器</h3>
                <Sparkles className="h-4 w-4 text-blue-500" />
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                <label className="block text-xs text-slate-500">Time Horizon</label>
                <select
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  value={config.timeHorizon}
                  onChange={(e) => updateConfig({ timeHorizon: e.target.value })}
                >
                  {(results?.timeHorizonOptions ?? ['3d', '5d', '7d', '10d']).map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <label className="block text-xs text-slate-500">开始日期</label>
                  <input
                    type="date"
                    className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                    value={config.dateRange.start}
                    onChange={(e) =>
                      updateConfig({ dateRange: { ...config.dateRange, start: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500">结束日期</label>
                  <input
                    type="date"
                    className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                    value={config.dateRange.end}
                    onChange={(e) =>
                      updateConfig({ dateRange: { ...config.dateRange, end: e.target.value } })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-slate-500">Resource Filter</p>
                <div className="flex flex-wrap gap-2">
                  {resourceOptions.map((resource) => (
                    <label
                      key={resource}
                      className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                        config.resourceFilter.includes(resource)
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        checked={config.resourceFilter.includes(resource)}
                        onChange={() => toggleResource(resource)}
                      />
                      {resource}
                    </label>
                  ))}
                  {!resourceOptions.length && (
                    <span className="text-xs text-slate-500">等待加载资源列表...</span>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
              <OrderInputTable
                orders={config.rushOrders}
                onUpdate={updateRushOrder}
                onAdd={addRushOrder}
                onRemove={removeRushOrder}
              />
            </section>

            <section className="space-y-4 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">策略控制</h4>
                <Shield className="h-4 w-4 text-slate-500" />
              </div>
              <div className="space-y-3 text-sm text-slate-700">
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">排产策略</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['FIFO', 'EDD', 'RouteA', 'RouteB'] as const).map((strategy) => (
                      <button
                        key={strategy}
                        type="button"
                        onClick={() => updateConfig({ strategy })}
                        className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                          config.strategy === strategy
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {strategy}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Capacity Buffer</p>
                    <span className="text-xs font-semibold text-slate-700">
                      {config.params.bufferRatio}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={config.params.bufferRatio}
                    onChange={(e) =>
                      updateConfig({
                        params: { ...config.params, bufferRatio: Number(e.target.value) },
                      })
                    }
                    className="h-2 w-full cursor-pointer rounded-lg bg-slate-200 accent-blue-600"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Rush 优先阈值 (1-5)</p>
                    <span className="text-xs font-semibold text-slate-700">
                      {config.params.priorityThreshold}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={config.params.priorityThreshold}
                    onChange={(e) => {
                      const value = Math.max(1, Math.min(5, Number(e.target.value)));
                      updateConfig({
                        params: { ...config.params, priorityThreshold: value },
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleRun}
                disabled={simulating || loadingBaseline}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {simulating || loadingBaseline ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    仿真中...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    开始仿真
                  </>
                )}
              </button>
            </section>
          </div>
        </aside>

        <main className="flex-1 space-y-6">
          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <section className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">当前仿真配置</p>
                <h4 className="text-lg font-semibold text-slate-900">
                  {config.strategy} · 缓冲 {config.params.bufferRatio}% · Rush 阈值{' '}
                  {config.params.priorityThreshold}
                </h4>
                <p className="text-xs text-slate-500">
                  急单 {config.rushOrders.length} 条 | 时间窗 {config.dateRange.start} →{' '}
                  {config.dateRange.end} | 上次仿真：{' '}
                  {results?.lastSimulated ? new Date(results.lastSimulated).toLocaleString() : '—'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                {config.rushOrders.map((order) => (
                  <span
                    key={order.id}
                    className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-700"
                  >
                    {order.id} · {order.qty}件 · {order.due} · {order.hardDue ? '硬交期' : '可弹性'}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="sticky top-2 z-10">
            <div className="rounded-2xl border border-slate-100 bg-white/95 p-4 shadow-lg backdrop-blur">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">KPI 对比 (Sticky)</p>
                  <p className="text-sm text-slate-600">
                    {results?.scenarios.A} vs {results?.scenarios.B}
                  </p>
                </div>
                {results?.kpis.healthIndex !== undefined && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      results.kpis.healthIndex > 0.8
                        ? headerBadgeColor.low
                        : results.kpis.healthIndex > 0.6
                          ? headerBadgeColor.medium
                          : headerBadgeColor.high
                    }`}
                  >
                    Health {Math.round(results.kpis.healthIndex * 100)}%
                  </span>
                )}
              </div>
              {loadingBaseline && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="h-28 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              )}
              {!loadingBaseline && results && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                  <ComparisonMetricCard
                    label="总完工时间 (h)"
                    baseValue={results.kpis.fifoMakespan}
                    simulatedValue={results.kpis.rushMakespan}
                    unit="h"
                    inverse
                  />
                  <ComparisonMetricCard
                    label="准交率"
                    baseValue={results.kpis.onTimeDelivery.baseline * 100}
                    simulatedValue={results.kpis.onTimeDelivery.rush * 100}
                    unit="%"
                  />
                  <ComparisonMetricCard
                    label="平均等待"
                    baseValue={results.kpis.avgWait.baseline}
                    simulatedValue={results.kpis.avgWait.rush}
                    unit="h"
                    inverse
                  />
                  <ComparisonMetricCard
                    label="影响率"
                    baseValue={results.kpis.impactPercent}
                    simulatedValue={results.kpis.impactPercent}
                    unit="%"
                    inverse
                    highlight="受影响普通订单比例"
                  />
                </div>
              )}
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">核心可视化</p>
                <h4 className="text-lg font-semibold text-slate-900">Smart Tabs</h4>
              </div>
              <div className="flex items-center gap-2">
                {(['gantt', 'heatmap', 'risk'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      activeTab === tab
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab === 'gantt' && '智能甘特'}
                    {tab === 'heatmap' && '资源热力图'}
                    {tab === 'risk' && '风险看板'}
                  </button>
                ))}
                <label className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    checked={fullscreenRisk}
                    onChange={(e) => setFullscreenRisk(e.target.checked)}
                  />
                  大屏只读
                </label>
              </div>
            </div>
            <div>
              {loadingBaseline && (
                <div className="flex h-80 items-center justify-center rounded-xl bg-slate-50">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                </div>
              )}
              {!loadingBaseline && results && (
                <>
                  {activeTab === 'gantt' && (
                    <SimulationGanttChart
                      tasks={results.ganttData}
                      resourceFilter={config.resourceFilter}
                      timeAxisLabel="时间 (h)"
                    />
                  )}
                  {activeTab === 'heatmap' && (
                    <ResourceHeatmapGrid
                      data={results.heatmapData}
                      resourceFilter={config.resourceFilter}
                    />
                  )}
                  {activeTab === 'risk' && (
                    <div className={fullscreenRisk ? 'min-h-[420px]' : ''}>
                      <RiskBoard data={results.riskBoard} compact={!fullscreenRisk} />
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">A/B Test</p>
                  <h4 className="text-lg font-semibold text-slate-900">KPI 对比图</h4>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                  <ChevronRight className="h-4 w-4" />
                  {results?.scenarios.A} → {results?.scenarios.B}
                </span>
              </div>
              <div className="mt-3">
                {results && (
                  <ABChart
                    title="A/B Test KPI 对比"
                    data={results.abTestSeries}
                    scenarioLabels={{ A: results.scenarios.A, B: results.scenarios.B }}
                  />
                )}
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">资源利用率</p>
                  <h4 className="text-lg font-semibold text-slate-900">Bottleneck Watch</h4>
                </div>
              </div>
              <div className="mt-3 space-y-3">
                {results?.resourceUtilization.map((item) => (
                  <div key={item.resource} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-sm text-slate-700">
                      <span className="font-semibold text-slate-900">{item.resource}</span>
                      <span className={item.scenarioB > 0.9 ? 'text-red-500' : 'text-emerald-600'}>
                        {(item.scenarioB * 100).toFixed(0)}% (B)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full rounded-full ${
                          item.scenarioB > 0.9 ? 'bg-red-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${Math.min(item.scenarioB * 100, 100)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      A: {(item.scenarioA * 100).toFixed(0)}% / B: {(item.scenarioB * 100).toFixed(0)}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">受影响订单</p>
                  <h4 className="text-lg font-semibold text-slate-900">Impact Report</h4>
                </div>
                <span className="text-xs text-slate-500">{results?.impactOrders.length ?? 0} 条</span>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2 text-left">订单号</th>
                      <th className="px-4 py-2 text-left">原交期</th>
                      <th className="px-4 py-2 text-left">新交期</th>
                      <th className="px-4 py-2 text-left">延误</th>
                      <th className="px-4 py-2 text-left">备注</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {results?.impactOrders.map((order) => (
                      <tr key={order.orderId} className="hover:bg-slate-50">
                        <td className="px-4 py-2 font-semibold text-slate-900">{order.orderId}</td>
                        <td className="px-4 py-2 text-slate-700">{order.originalDue}</td>
                        <td className="px-4 py-2 text-slate-700">{order.newDue}</td>
                        <td
                          className={`px-4 py-2 font-semibold ${
                            order.delayHours > 0 ? 'text-red-500' : 'text-emerald-600'
                          }`}
                        >
                          {order.delayHours}h
                        </td>
                        <td className="px-4 py-2 text-slate-600">{order.note ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">策略建议</p>
                  <h4 className="text-lg font-semibold text-slate-900">AI Insights</h4>
                </div>
              </div>
              <div className="space-y-3">
                {results?.recommendations.map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                    <p className="text-sm font-semibold text-slate-900">建议 {idx + 1}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">瓶颈资源</p>
                <h4 className="text-lg font-semibold text-slate-900">Bottleneck Radar</h4>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              {results?.bottlenecks.map((item) => (
                <BottleneckCard key={item.resource} bottleneck={item} />
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default SchedulerDemoPage;
