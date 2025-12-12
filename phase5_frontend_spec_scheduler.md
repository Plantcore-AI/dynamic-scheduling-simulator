

------

# Phase 5: 动态排产与插单仿真器 (Demo) 前端设计与技术说明书

文件名: phase5_frontend_spec_scheduler.md

版本: 1.0.0

日期: 2025-12-11

架构师: Gemini (Frontend Architect Role)

------

## 1. 产品定位与目标用户

### 1.1 产品定位

“动态排产与插单仿真器 (Dynamic Scheduling Simulator)” 是一个基于 Web 的决策支持系统（DSS）。

它不仅仅是一个排产结果查看器，更是一个**“What-if 分析沙盒”**。它允许用户在不破坏现场生产的情况下，模拟插入急单、调整排产策略或更改资源配置，并即时量化其对 总完工时间 (Makespan)、准交率 和 资源瓶颈 的影响。

### 1.2 核心目标用户

- **决策者 (PMC/业务/厂长):** 关注“能不能接单”、“何时能交货”以及“插单对 VIP 客户的影响”。
- **执行者 (生产主管/IE):** 关注“哪里会堵”、“是否需要加班”以及“线平衡优化效果”。

------

## 2. 核心使用路径 (User Journeys)

基于输入文档中的 `interaction_scenarios`，设计以下三条核心路径：

### 路径 A：急单评估闭环 (Sales & PMC)

1. 用户进入系统，看到当前的 **基准排产 (S⁰)** 概况。
2. 打开左侧 **“插单配置面板”**，录入急单信息（款号、数量、交期）。
3. 点击 **“运行仿真”**。
4. 系统并在 **KPI 卡片区** 对比展示 `fifo_makespan` vs `rush_makespan`。
5. 用户查看 **“受影响订单报告”**，确认 VIP 客户未受严重影响。
6. 用户导出排期结论反馈给客户。

### 路径 B：排产策略调优 (Production & Manager)

1. 用户发现当前排产导致 **“瓶颈资源清单”** 中某缝纫组负载过高（>95%）。
2. 在配置面板调整 **“排产策略”**（如从 FIFO 切换到 Route A 启发式）或调整 **“插单优先级阈值”**。
3. 重新运行仿真。
4. 观察 **“资源利用率热力图”**，确认瓶颈是否转移或缓解。
5. 查看甘特图，确认整体流程更紧凑。

### 路径 C：大屏监控模式 (Manager)

1. 用户开启 **“交期风险看板”** 模式。
2. 系统全屏展示健康度指标：准交率趋势、延期订单数、急单占比。
3. 用户仅做只读浏览，用于周会汇报。

------

## 3. 页面信息架构 (IA)

页面采用 **“左控右显” (Left Control, Right Visualization)** 的布局模式，强调沉浸式分析体验。

Code snippet

```
graph TD
    A[根布局 (Layout)] --> B[顶部导航栏 (Global Header)]
    A --> C[主体内容区 (Main)]
    
    B --> B1[系统Logo]
    B --> B2[当前基准版本选择]
    B --> B3[导出/保存按钮]
    B --> B4[用户角色切换]

    C --> D[左侧边栏: 配置与输入 (Collapsible)]
    D --> D1[插单录入表单]
    D --> D2[策略参数配置 (滑块/单选)]
    D --> D3[运行仿真按钮 (Action)]

    C --> E[右侧内容: 仿真结果看板]
    E --> E1[KPI 指标对比卡片组 (Top)]
    E --> E2[核心可视化区 (Middle)]
    E2 --> E2a[Tab 1: 双方案甘特图 (核心)]
    E2b[Tab 2: 资源热力图]
    E2c[Tab 3: 风险看板]
    E --> E3[详细数据区 (Bottom)]
    E3 --> E3a[受影响订单列表]
    E3b[瓶颈资源清单]
    E3c[策略建议]
```

------

## 4. 页面原型描述 (文字版)

### 4.1 顶部导航栏

- **左侧:** 标题 "智能排产仿真系统 v2.0"。
- **中间:** 下拉框 `baseline_schedule_version`，显示当前作为地基的历史排产版本（如 "Week_2025-12-15_V3"）。
- **右侧:** "导出报告 (PDF)" 按钮，用户头像/角色指示器。

### 4.2 左侧配置面板 (可折叠)

- **标题:** "仿真参数配置"。
- **区块 1: 急单池 (Rush Orders)**
  - 表格形式，支持“添加一行”。
  - 字段: 订单号, 数量, 期望交期, 优先级 (Select), 硬交期 (Switch)。
- **区块 2: 策略控制 (Strategy Control)**
  - `scheduling_strategy`: 单选按钮组 (FIFO / EDD / Route A / Route B)。
  - `capacity_buffer_ratio`: 滑块 (0% - 20%)。
  - `rush_priority_threshold`: 数字输入 (1-5)。
- **底部:** 一个醒目的主按钮 **"开始仿真 (Run Simulation)"**。加载时显示 Spinner。

### 4.3 右侧：KPI 指标卡片组 (Sticky Top)

一行 4-5 个卡片，每个卡片包含：

- **Label:** 指标名 (e.g., "总完工时间 (Makespan)").
- **Value:** 仿真后数值 (e.g., "48.5h").
- **Comparison:** 与基准对比 (e.g., "⬆️ 12%" 红字表示变长，绿字表示缩短).
- **Metric Mapping:** 对应 JSON 中的 `fifo_makespan`, `rush_makespan`, `impact_percent`, `on_time_delivery_rate`.

### 4.4 右侧：核心可视化 Tab 页

- **Tab 1: 智能甘特图 (Smart Gantt)**
  - **Y轴:** 资源 (产线/工位)，**X轴:** 时间。
  - **内容:** 展示订单色块。
  - **特色:** 支持 **"影子模式"** —— 也就是在同一行淡淡地显示基准排产位置，实色显示插单后位置，直观体现"被挤压"的效果。
  - **交互:** 鼠标悬停显示订单详情；点击高亮同订单所有工序。
- **Tab 2: 资源热力图 (Resource Heatmap)**
  - 矩阵图，行=资源，列=时间段 (天/班次)。
  - 颜色深浅代表 `utilization`。
  - 点击某格可钻取查看该时段的具体任务。

### 4.5 右侧：详细数据面板

- **左半部分: 受影响订单 (Impact Report)**
  - 表格列出因插单导致延误的普通订单。
  - 列: 订单号, 原交期, 新交期, 延误时长 (高亮).
- **右半部分: 策略建议 (AI Insight)**
  - 列表展示 `strategy_recommendations`。
  - 例如: "⚠️ 建议将 VIP_A 订单拆批生产，可减少 10% 等待时间"。

------

## 5. 组件清单 (Component Specifications)

### 5.1 基础 UI 组件 (基于 Shadcn/ui + Tailwind)

- `Button`, `Input`, `Select`, `Slider`, `Switch`, `Table`, `Tabs`, `Card`, `Badge`, `Dialog` (用于版本详情).

### 5.2 业务可视化组件 (基于 Recharts & Custom SVG)

1. **`ComparisonMetricCard`**:
   - Props: `label`, `baseValue`, `simulatedValue`, `unit`, `inverse` (是否越小越好).
   - Logic: 计算差异百分比，自动判定颜色 (红/绿).
2. **`SimulationGanttChart`**:
   - **技术难点:** Recharts 的 `BarChart` (Range Bar) 可以实现基础甘特，但为了交互性（拖拽/悬停/对比），建议封装一个基于 SVG 的自定义组件或使用高度定制的 Recharts `Customized` 组件。
   - **数据源:** 接收 `ScheduleTask[]` 数组。
   - **功能:** 渲染时间轴、资源行、任务条。不同订单不同颜色。急单使用**带斜纹的纹理**填充以示区分。
3. **`ResourceHeatmapGrid`**:
   - 使用 CSS Grid 布局或 Recharts `ScatterChart` (变种) 渲染。
   - Props: `resourceData` (含利用率).
4. **`OrderInputTable`**:
   - 动态表单组件，支持数组字段的增删改。
   - 验证: 数量 > 0, 交期格式正确.

### 5.3 过滤器组件

- `DateRangePicker`: 控制仿真时间窗口。
- `ResourceFilter`: 在甘特图中只看特定产线。

------

## 6. 状态与数据流设计

使用 **React Context API** + **useReducer** 或 **Zustand** 管理全局状态。

### 6.1 State Store Structure (`useSimulationStore`)

TypeScript

```
interface SimulationState {
  // 1. 配置输入 (Inputs)
  config: {
    baselineId: string;
    rushOrders: RushOrder[];
    strategy: 'FIFO' | 'EDD' | 'RouteA' | 'RouteB';
    params: {
        bufferRatio: number;
        priorityThreshold: number;
    };
    timeHorizon: string;
  };
  
  // 2. 仿真状态 (Status)
  status: 'idle' | 'loading' | 'success' | 'error';
  errorMessage?: string;

  // 3. 仿真结果 (Outputs - 对应 system_outputs JSON)
  results: {
    metrics: {
        fifoMakespan: number;
        rushMakespan: number;
        impactPercent: number;
        // ... 其他 KPI
    };
    ganttData: ScheduleTask[]; // 转换后的甘特图数据
    heatmapData: ResourceUsage[];
    impactReport: AffectedOrder[];
    recommendations: string[];
    bottlenecks: BottleneckResource[];
  } | null;
}
```

### 6.2 Data Flow

1. **Init:** 页面加载，调用 API 获取所有可选的 `baseline_schedule_version` 和基础配置 `line_and_shift_config`。
2. **User Action:** 用户修改左侧配置，Update `config` state。
3. **Trigger:** 用户点击 "Run Simulation"。
4. **Async Logic:**
   - Set `status` = 'loading'.
   - POST `/api/scheduler/simulate` with `config` payload.
   - Backend 运行 Python/Algorithm 逻辑 (Mocked in Demo).
   - Receive JSON Response (即用户提供的 JSON 结构).
5. **Render:** Set `status` = 'success', Update `results`. UI 组件根据新数据重绘。

------

## 7. 技术栈建议

- **Framework:** **Next.js 14 (App Router)**
  - 理由: 服务端渲染对首屏加载有利，API Routes 方便构建 Mock 接口或转发请求到后端算法服务。
- **Styling:** **Tailwind CSS**
  - 理由: 快速构建布局，配合 `clsx` 处理动态状态样式（如利用率告警颜色）。
- **Component Library:** **Shadcn/ui** (基于 Radix UI)
  - 理由: 无头组件，高度可定制，代码直接复制到项目中，方便 Codex/GPT 生成代码。
- **Visualization:** **Recharts**
  - 理由: React 生态中最成熟的图表库。
  - *注:* 对于甘特图，如果 Recharts 的 `RangeBar` 限制太多，允许使用简单的 `SVG` 渲染或 `vis-timeline` 的 React 封装。
- **Icons:** **Lucide React** (标准、轻量)。
- **State Management:** **Zustand** (轻量级，比 Context 更少样板代码)。

------

## 8. 代码生成约束 (供 Codex/Cursor/Windsurf 使用)

当您使用 AI 辅助编程工具生成代码时，请附带以下约束提示 (System Prompt)：

Markdown

```
You are an expert React/Next.js developer using TypeScript.

**Project Context:**
Building a "Dynamic Scheduling & Rush Order Simulator" for a garment factory.

**Tech Stack Constraints:**
- Use Next.js 14 App Router.
- Use Tailwind CSS for styling.
- Use 'recharts' for data visualization.
- Use 'lucide-react' for icons.
- Strictly strictly use Functional Components with Hooks.
- Define TypeScript interfaces for all Props and State, matching the provided JSON schema precisely.

**UI/UX Guidelines:**
- The layout must have a persistent Sidebar for inputs and a Main area for outputs.
- Use a "Card" based layout for the KPI section.
- Color coding: 
  - Green (#22c55e) for improvement/good status.
  - Red (#ef4444) for delay/bottleneck/bad status.
  - Blue (#3b82f6) for Rush Orders visually.
  - Gray (#9ca3af) for Baseline/Original schedule.

**Data Handling:**
- Create a mock data generator function `mockSimulationResult(config)` that returns data matching the `system_outputs` structure in the spec.
- Do not make real API calls, simulate a 1.5s delay using `setTimeout`.

**Specific Component Logic:**
- **Gantt Chart:** Create a component using Recharts `<BarChart layout="vertical">` with range bars. If that is too complex, generate a custom SVG-based Gantt component.
- **KPI Cards:** Must show an arrow icon (Up/Down) based on the comparison between `fifo_makespan` and `rush_makespan`.
```

------

### 下一步建议

**是否需要我为您生成核心组件（如 `SimulationGanttChart` 或 `ConfigurationPanel`）的具体 React 代码框架？**