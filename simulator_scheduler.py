#!/usr/bin/env python3
"""
SimPy-based scheduler simulator for machines and orders.

Reads `scheduler_synthetic_dataset.csv`, injects rush orders, runs a
priority-based single-machine-per-line schedule, and writes `metrics.json`
with makespan, average wait time, and per-machine utilization.
"""

from __future__ import annotations

import csv
import json
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple

import simpy

# Tune these to adjust simulated speeds and rush insertion behaviour.
PRODUCTION_RATE_PER_HOUR = 50.0  # units processed per hour on each machine
RUSH_SCHEDULE_FRACTIONS = (0.25, 0.50, 0.75)  # when rush orders appear across the horizon
RUSH_QUANTITIES = (180, 220, 260)

DATE_FMT = "%Y-%m-%dT%H:%M:%S"


@dataclass
class Job:
    job_id: str
    job_type: str
    release_dt: datetime
    quantity: int
    priority: int
    target_line_id: Optional[str]
    processing_time: float = 0.0
    release_offset: float = 0.0  # hours from the simulation zero-time
    is_rush: bool = False
    meta: Dict[str, str] = field(default_factory=dict)


class Machine:
    def __init__(self, env: simpy.Environment, machine_id: str):
        self.machine_id = machine_id
        self.resource = simpy.PriorityResource(env, capacity=1)
        self.busy_time = 0.0


def compute_processing_time(quantity: int, rate_per_hour: float) -> float:
    """
    Translate quantity into processing time in hours.
    A small floor keeps extremely short tasks from becoming zero-length.
    """
    return max(0.25, quantity / rate_per_hour)


def parse_bool(value: str) -> bool:
    return str(value).strip().lower() == "true"


def load_jobs(csv_path: Path, rate_per_hour: float) -> Tuple[List[Job], datetime, float, List[str]]:
    jobs: List[Job] = []
    machine_ids: List[str] = []

    with csv_path.open("r", newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            release_dt = datetime.fromisoformat(row["release_time"])
            quantity = int(row["quantity"])
            priority = int(row["priority"])
            target_line = row["target_line_id"].strip() if row["target_line_id"] else None
            if target_line:
                machine_ids.append(target_line)

            job = Job(
                job_id=row["order_id"],
                job_type=row.get("job_type", "regular"),
                release_dt=release_dt,
                quantity=quantity,
                priority=priority,
                target_line_id=target_line,
                processing_time=compute_processing_time(quantity, rate_per_hour),
                meta={
                    "style_id": row.get("style_id", ""),
                    "customer_id": row.get("customer_id", ""),
                    "allow_partial_delivery": parse_bool(row.get("allow_partial_delivery", "")),
                },
            )
            jobs.append(job)

    base_start = min(job.release_dt for job in jobs)
    for job in jobs:
        job.release_offset = (job.release_dt - base_start).total_seconds() / 3600.0

    horizon_hours = max(job.release_offset for job in jobs)
    unique_machine_ids = sorted({m for m in machine_ids if m})
    return jobs, base_start, horizon_hours, unique_machine_ids


def create_rush_jobs(
    base_start: datetime,
    horizon_hours: float,
    rate_per_hour: float,
) -> List[Job]:
    rush_jobs: List[Job] = []
    adjusted_horizon = max(horizon_hours, 12.0)  # ensure rush events appear even on short horizons
    for idx, frac in enumerate(RUSH_SCHEDULE_FRACTIONS):
        offset = adjusted_horizon * frac
        quantity = RUSH_QUANTITIES[min(idx, len(RUSH_QUANTITIES) - 1)]
        release_dt = base_start + timedelta(hours=offset)
        rush_jobs.append(
            Job(
                job_id=f"RUSH{idx+1:02d}",
                job_type="rush",
                release_dt=release_dt,
                quantity=quantity,
                priority=0,  # highest priority in the queue
                target_line_id=None,
                processing_time=compute_processing_time(quantity, rate_per_hour),
                release_offset=offset,
                is_rush=True,
                meta={"rush_level": idx + 1},
            )
        )
    return rush_jobs


class SchedulerSimulator:
    def __init__(self, env: simpy.Environment, machines: Dict[str, Machine], jobs: Iterable[Job]):
        self.env = env
        self.machines = machines
        self.jobs = list(jobs)
        self.wait_times: List[float] = []
        self.completions: Dict[str, float] = {}

    def priority_value(self, job: Job) -> int:
        # Lower numbers are served first in PriorityResource.
        return -1 if job.is_rush else job.priority

    def select_machine(self, job: Job) -> Machine:
        if job.target_line_id and job.target_line_id in self.machines:
            return self.machines[job.target_line_id]
        # Route to the least-loaded machine based on queue + in-service count.
        return min(
            self.machines.values(),
            key=lambda m: len(m.resource.queue) + m.resource.count,
        )

    def job_runner(self, job: Job) -> simpy.events.Event:
        # Hold until the job is released into the system.
        yield self.env.timeout(job.release_offset)
        arrival = self.env.now

        machine = self.select_machine(job)
        request = machine.resource.request(priority=self.priority_value(job))
        yield request

        start = self.env.now
        self.wait_times.append(start - arrival)

        machine.busy_time += job.processing_time
        yield self.env.timeout(job.processing_time)

        machine.resource.release(request)
        finish = self.env.now
        self.completions[job.job_id] = finish

    def run(self) -> Tuple[Dict[str, float], List[float]]:
        for job in self.jobs:
            self.env.process(self.job_runner(job))
        self.env.run()
        return self.completions, self.wait_times


def build_machines(env: simpy.Environment, machine_ids: List[str]) -> Dict[str, Machine]:
    ids = machine_ids or ["M1"]
    return {mid: Machine(env, mid) for mid in ids}


def compute_metrics(
    completions: Dict[str, float],
    wait_times: List[float],
    machines: Dict[str, Machine],
) -> Dict[str, object]:
    if completions:
        makespan = max(completions.values())
    else:
        makespan = 0.0

    avg_wait = sum(wait_times) / len(wait_times) if wait_times else 0.0
    utilization = {
        mid: (machine.busy_time / makespan if makespan > 0 else 0.0)
        for mid, machine in machines.items()
    }

    # Round for readability in the JSON output.
    return {
        "makespan": round(makespan, 3),
        "wait_time": round(avg_wait, 3),
        "utilization": {mid: round(val, 3) for mid, val in utilization.items()},
    }


def main() -> None:
    csv_path = Path("scheduler_synthetic_dataset.csv")
    if not csv_path.exists():
        raise FileNotFoundError(f"Dataset not found at {csv_path}")

    jobs, base_start, horizon_hours, machine_ids = load_jobs(csv_path, PRODUCTION_RATE_PER_HOUR)
    rush_jobs = create_rush_jobs(base_start, horizon_hours, PRODUCTION_RATE_PER_HOUR)
    jobs.extend(rush_jobs)

    env = simpy.Environment()
    machines = build_machines(env, machine_ids)
    simulator = SchedulerSimulator(env, machines, jobs)
    completions, wait_times = simulator.run()

    metrics = compute_metrics(completions, wait_times, machines)
    with Path("metrics.json").open("w", encoding="utf-8") as handle:
        json.dump(metrics, handle, indent=2)

    print("Simulation complete.")
    print(f"Makespan (hours): {metrics['makespan']}")
    print(f"Average wait (hours): {metrics['wait_time']}")
    print("Utilization:", metrics["utilization"])


if __name__ == "__main__":
    main()
