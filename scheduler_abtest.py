#!/usr/bin/env python3
"""
A/B test simulator comparing FIFO vs. rush-priority scheduling.

Outputs:
- makespan_AB.csv with scenario, makespan, average wait.
- utilization_AB.csv with scenario, machine_id, utilization.
"""

from __future__ import annotations

import csv
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple

import simpy

DATE_FMT = "%Y-%m-%dT%H:%M:%S"
DATASET_PATH = Path("scheduler_synthetic_dataset.csv")
PRODUCTION_RATE_PER_HOUR = 50.0
RUSH_SCHEDULE_FRACTIONS = (0.25, 0.50, 0.75)
RUSH_QUANTITIES = (180, 220, 260)


@dataclass
class Job:
    job_id: str
    release_dt: datetime
    quantity: int
    priority: int
    target_line_id: Optional[str]
    processing_time: float
    release_offset: float
    is_rush: bool = False
    meta: Dict[str, str] = field(default_factory=dict)


class Machine:
    def __init__(self, env: simpy.Environment, machine_id: str):
        self.machine_id = machine_id
        self.resource = simpy.PriorityResource(env, capacity=1)
        self.busy_time = 0.0


def compute_processing_time(quantity: int, rate_per_hour: float) -> float:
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

            jobs.append(
                Job(
                    job_id=row["order_id"],
                    release_dt=release_dt,
                    quantity=quantity,
                    priority=priority,
                    target_line_id=target_line,
                    processing_time=compute_processing_time(quantity, rate_per_hour),
                    release_offset=0.0,
                    meta={
                        "style_id": row.get("style_id", ""),
                        "customer_id": row.get("customer_id", ""),
                        "allow_partial_delivery": parse_bool(row.get("allow_partial_delivery", "")),
                    },
                )
            )

    base_start = min(job.release_dt for job in jobs)
    for job in jobs:
        job.release_offset = (job.release_dt - base_start).total_seconds() / 3600.0

    horizon_hours = max(job.release_offset for job in jobs)
    unique_machine_ids = sorted({m for m in machine_ids if m})
    return jobs, base_start, horizon_hours, unique_machine_ids


def create_rush_jobs(base_start: datetime, horizon_hours: float, rate_per_hour: float) -> List[Job]:
    rush_jobs: List[Job] = []
    adjusted_horizon = max(horizon_hours, 12.0)
    for idx, frac in enumerate(RUSH_SCHEDULE_FRACTIONS):
        offset = adjusted_horizon * frac
        qty = RUSH_QUANTITIES[min(idx, len(RUSH_QUANTITIES) - 1)]
        rush_jobs.append(
            Job(
                job_id=f"RUSH{idx+1:02d}",
                release_dt=base_start + timedelta(hours=offset),
                quantity=qty,
                priority=0,
                target_line_id=None,
                processing_time=compute_processing_time(qty, rate_per_hour),
                release_offset=offset,
                is_rush=True,
                meta={"rush_level": idx + 1},
            )
        )
    return rush_jobs


class SchedulerSimulator:
    def __init__(self, env: simpy.Environment, machines: Dict[str, Machine], jobs: Iterable[Job], policy: str):
        self.env = env
        self.machines = machines
        self.jobs = list(jobs)
        self.policy = policy
        self.wait_times: List[float] = []
        self.completions: Dict[str, float] = {}

    def priority_value(self, job: Job) -> int:
        if self.policy == "B":
            return -1 if job.is_rush else job.priority
        return 0  # FIFO

    def select_machine(self, job: Job) -> Machine:
        if job.target_line_id and job.target_line_id in self.machines:
            return self.machines[job.target_line_id]
        return min(self.machines.values(), key=lambda m: len(m.resource.queue) + m.resource.count)

    def job_runner(self, job: Job):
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
        self.completions[job.job_id] = self.env.now

    def run(self) -> Tuple[Dict[str, float], List[float]]:
        for job in self.jobs:
            self.env.process(self.job_runner(job))
        self.env.run()
        return self.completions, self.wait_times


def build_machines(env: simpy.Environment, machine_ids: List[str]) -> Dict[str, Machine]:
    ids = machine_ids or ["M1"]
    return {mid: Machine(env, mid) for mid in ids}


def compute_metrics(completions: Dict[str, float], wait_times: List[float], machines: Dict[str, Machine]) -> Dict[str, object]:
    makespan = max(completions.values()) if completions else 0.0
    avg_wait = sum(wait_times) / len(wait_times) if wait_times else 0.0
    utilization = {
        mid: (machine.busy_time / makespan if makespan > 0 else 0.0)
        for mid, machine in machines.items()
    }
    return {
        "makespan": round(makespan, 3),
        "wait_time": round(avg_wait, 3),
        "utilization": {mid: round(val, 3) for mid, val in utilization.items()},
    }


def run_scenario(policy: str) -> Dict[str, object]:
    jobs, base_start, horizon_hours, machine_ids = load_jobs(DATASET_PATH, PRODUCTION_RATE_PER_HOUR)
    rush_jobs = create_rush_jobs(base_start, horizon_hours, PRODUCTION_RATE_PER_HOUR)
    jobs_with_rush = jobs + rush_jobs

    env = simpy.Environment()
    machines = build_machines(env, machine_ids)
    simulator = SchedulerSimulator(env, machines, jobs_with_rush, policy)
    completions, wait_times = simulator.run()
    metrics = compute_metrics(completions, wait_times, machines)
    return metrics


def write_makespan_csv(results: Dict[str, Dict[str, object]]) -> None:
    with Path("makespan_AB.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["scenario", "makespan", "avg_wait"])
        for scenario in ("A", "B"):
            metrics = results[scenario]
            writer.writerow([scenario, metrics["makespan"], metrics["wait_time"]])


def write_utilization_csv(results: Dict[str, Dict[str, object]]) -> None:
    with Path("utilization_AB.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["scenario", "machine_id", "utilization"])
        for scenario in ("A", "B"):
            for machine_id, util in results[scenario]["utilization"].items():
                writer.writerow([scenario, machine_id, util])


def main() -> None:
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    results = {
        "A": run_scenario(policy="A"),  # FIFO
        "B": run_scenario(policy="B"),  # Rush-priority
    }

    write_makespan_csv(results)
    write_utilization_csv(results)

    print("A/B simulation complete.")
    for scenario, metrics in results.items():
        print(f"{scenario} -> makespan: {metrics['makespan']} h, avg_wait: {metrics['wait_time']} h")


if __name__ == "__main__":
    main()
