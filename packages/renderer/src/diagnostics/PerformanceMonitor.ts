export interface PerformanceSnapshot {
  fps: number;
  averageFps: number;
  frameMs: number;
  p95FrameMs: number;
  p99FrameMs: number;
  maxFrameMs: number;
  frameSpikes: number;
  frameSamples: number;
  recentFrameTimes: number[];
}

/** A bounded rolling sampler; sampling is constant time and history is capped. */
export class PerformanceMonitor {
  private readonly frames: number[] = [];
  private lastTime: number | null = null;
  private lastSampleTime: number | null = null;
  private sampleFrames = 0;
  private sampleDuration = 0;
  private spikes = 0;

  constructor(private readonly capacity = 360, private readonly spikeThresholdMs = 50, private readonly reportIntervalMs = 750) {}

  sample(now: number): PerformanceSnapshot | null {
    if (this.lastTime === null) {
      this.lastTime = this.lastSampleTime = now;
      return null;
    }
    const frameMs = Math.max(0, now - this.lastTime);
    this.lastTime = now;
    this.frames.push(frameMs);
    if (this.frames.length > this.capacity) this.frames.shift();
    this.sampleFrames++;
    this.sampleDuration += frameMs;
    if (frameMs > this.spikeThresholdMs) this.spikes++;
    if (now - this.lastSampleTime! < this.reportIntervalMs) return null;

    const sorted = [...this.frames].sort((a, b) => a - b);
    const percentile = (value: number) => sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * value) - 1)] ?? 0;
    const result: PerformanceSnapshot = {
      fps: this.sampleDuration > 0 ? Math.round(this.sampleFrames * 1000 / this.sampleDuration) : 0,
      averageFps: this.frames.length ? Math.round(1000 / (this.frames.reduce((sum, value) => sum + value, 0) / this.frames.length)) : 0,
      frameMs,
      p95FrameMs: percentile(.95),
      p99FrameMs: percentile(.99),
      maxFrameMs: sorted[sorted.length - 1] ?? 0,
      frameSpikes: this.spikes,
      frameSamples: this.frames.length,
      recentFrameTimes: this.frames.slice(-90),
    };
    this.lastSampleTime = now;
    this.sampleFrames = 0;
    this.sampleDuration = 0;
    this.spikes = 0;
    return result;
  }

  reset(): void {
    this.frames.length = 0;
    this.lastTime = null;
    this.lastSampleTime = null;
    this.sampleFrames = 0;
    this.sampleDuration = 0;
    this.spikes = 0;
  }
}
