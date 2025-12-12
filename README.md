# 动态排产与插单仿真器 (Demo)

基于 Next.js App Router 的排产/插单仿真前端 Demo，内置 mock 仿真接口与可视化组件，覆盖甘特基准影子、资源热力图、风险看板和可编辑急单表。

## 技术栈
- Next.js 16（App Router）+ TypeScript
- TailwindCSS
- Zustand（全局 SimulationState）
- Recharts + 自定义 SVG（甘特、热力图等）
- Lucide 图标

## 快速开始
```bash
# 1) 安装依赖
npm install

# 2) 开发模式
npm run dev
# 打开 http://localhost:3000/scheduler-demo

# 3) 生产构建
npm run build

# 4) 代码检查（Next 16 无内置 lint 命令）
npx eslint .
```

## 核心能力
- **全局状态**：`store/simulationStore.ts` 使用 Zustand 保存 config/status/results/baseline，页面共享。
- **Mock 接口**：`/api/scheduler/simulate`（`app/api/scheduler/simulate/route.ts`）基于 `public/demo/scheduler.json` 生成仿真结果，内置 1.5s 延时；`lib/mockSimulation.ts` 可对接真实后端或扩展字段。
- **可视化 Tab**：
  - 智能甘特图 `components/SimulationGanttChart.tsx`：基准影子 + 斜纹 Rush 标记，悬停浮层。
  - 资源热力图 `components/ResourceHeatmapGrid.tsx`：行=资源，列=时间段，基准/仿真分行。
  - 风险看板 `components/RiskBoard.tsx`：健康度卡片，可切大屏只读。
- **KPI 粘顶卡**：`components/ComparisonMetricCard.tsx` 展示基准 vs 仿真差异（箭头/颜色规则）。
- **可编辑急单表**：`components/OrderInputTable.tsx` 支持增删改、数量/交期校验。
- **策略控制**：策略单选、缓冲滑块、Rush 阈值输入、时间窗选择、资源过滤 chips。

## 主要入口与文件
- 页面：`app/scheduler-demo/page.tsx`（左控右显布局、Tab、KPI 粘顶、A/B 对比、瓶颈卡、建议）
- 全局状态：`store/simulationStore.ts`
- Mock 逻辑：`lib/mockSimulation.ts`
- API：`app/api/scheduler/simulate/route.ts`
- 规格文档：`phase5_frontend_spec_scheduler.md`
- 基线数据：`public/demo/scheduler.json`

## 数据流
1) 首次进入 `/scheduler-demo` 时调用 `GET /api/scheduler/simulate` 取基线 (baselineVersion, kpis, ganttData, heatmapData, riskBoard 等)。  
2) 用户在左侧修改策略/急单/时间窗/资源过滤 → 点击“开始仿真” → 触发 `POST /api/scheduler/simulate`，返回完整 system_outputs。  
3) 右侧组件按全局 `results` 重渲染；甘特/热力图支持资源过滤；风险看板支持大屏只读模式。  

## 字段速查（部分）
- `kpis.fifoMakespan` / `kpis.rushMakespan`：基准 vs 仿真总完工时间 (h)
- `kpis.onTimeDelivery.baseline|rush`：准交率 (0-1)
- `kpis.avgWait.baseline|rush`：平均等待 (h)
- `impactOrders` / `impactReport`：受影响订单表
- `ganttData`：基准影子 + 仿真排程
- `heatmapData`：资源-时间段利用率（baseline/simulated）
- `riskBoard`：风险/健康卡片
- `recommendations`：策略建议（含当前配置说明）

## 操作指南
- 左侧：编辑急单（表格增删改），调整策略/缓冲/Rush 阈值，选时间窗与资源过滤 → 点击“开始仿真”。
- 右侧：  
  - 顶部 KPI 粘顶；  
  - Tab 1 甘特：对比基准影子与仿真条，Rush 有斜纹；  
  - Tab 2 热力：基准/仿真分行对比；  
  - Tab 3 风险看板：可切“大屏只读”；  
  - A/B 图、受影响订单、瓶颈卡、策略建议同步刷新。  

## 可选：Python 仿真脚本
仓库仍包含 `simulator_scheduler.py`、`scheduler_abtest.py` 等，用于离线生成指标，可自行运行并产出新的 JSON/CSV 替换 `public/demo/scheduler.json`。
