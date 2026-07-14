export type MetricLabels = Record<string, string>;

export type MetricsSnapshot = {
  counters: Record<string, number>;
  histograms: Record<string, { count: number; sum: number; avg: number }>;
};

export class Metrics {
  private counters = new Map<string, number>();
  private histograms = new Map<string, number[]>();

  increment(name: string, labels: MetricLabels = {}, value = 1): void {
    const key = this.key(name, labels);
    this.counters.set(key, (this.counters.get(key) ?? 0) + value);
  }

  observe(name: string, value: number, labels: MetricLabels = {}): void {
    const key = this.key(name, labels);
    const bucket = this.histograms.get(key) ?? [];
    bucket.push(value);
    this.histograms.set(key, bucket);
  }

  getSnapshot(): MetricsSnapshot {
    const counters = Object.fromEntries(this.counters.entries());
    const histograms: MetricsSnapshot["histograms"] = {};

    for (const [key, values] of this.histograms.entries()) {
      const sum = values.reduce((total, value) => total + value, 0);
      histograms[key] = {
        count: values.length,
        sum,
        avg: values.length === 0 ? 0 : sum / values.length,
      };
    }

    return { counters, histograms };
  }

  reset(): void {
    this.counters.clear();
    this.histograms.clear();
  }

  private key(name: string, labels: MetricLabels): string {
    const parts = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, value]) => `${label}=${value}`);
    return parts.length === 0 ? name : `${name}{${parts.join(",")}}`;
  }
}
