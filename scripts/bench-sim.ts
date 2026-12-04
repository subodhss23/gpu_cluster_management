import { performance } from "node:perf_hooks";
import { SimEngine } from "../lib/sim/engine";

const engine = new SimEngine(20310314);
const samples: number[] = [];
for (let i = 0; i < 600; i++) {
  const t = performance.now();
  engine.tick();
  samples.push(performance.now() - t);
}
samples.sort((a, b) => a - b);
const p = (q: number) => samples[Math.floor(samples.length * q)];
console.log(`ticks: ${samples.length}`);
console.log(`avg: ${(samples.reduce((a, b) => a + b, 0) / samples.length).toFixed(2)}ms`);
console.log(`p50: ${p(0.5).toFixed(2)}ms · p95: ${p(0.95).toFixed(2)}ms · max: ${samples[samples.length - 1].toFixed(2)}ms`);
