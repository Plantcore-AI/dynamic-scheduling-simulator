import { NextResponse } from 'next/server';
import { mockSimulationResult, getBaselineTemplate } from '../../../../lib/mockSimulation';
import { SimulationRequest } from '../../../../types/scheduler';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET() {
  const baseline = getBaselineTemplate();
  return NextResponse.json(baseline);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SimulationRequest;
    if (!body?.config) {
      return NextResponse.json({ message: 'Missing config' }, { status: 400 });
    }
    await delay(1500);
    const baseline = getBaselineTemplate();
    const result = mockSimulationResult(body.config, baseline);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Simulation error' },
      { status: 500 },
    );
  }
}
