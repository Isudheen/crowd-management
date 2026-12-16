import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import Chart from 'chart.js/auto';
import { OccupancyBucket } from '../../../../core/models/api.models';
import { formatBucketLabel } from '../../../../core/utils/format.utils';

@Component({
  selector: 'app-occupancy-chart',
  templateUrl: './occupancy-chart.html',
  styleUrl: './occupancy-chart.css',
})
export class OccupancyChart {
  readonly buckets = input<OccupancyBucket[]>([]);
  readonly includeDate = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly hasError = input<boolean>(false);
  readonly retry = output<void>();

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');

  constructor() {
    effect((onCleanup) => {
      const canvas = this.canvasRef()?.nativeElement;
      const buckets = this.buckets();
      const includeDate = this.includeDate();

      if (!canvas || buckets.length === 0) {
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      const labels = buckets.map((b) => formatBucketLabel(b.local, includeDate));
      const values = buckets.map((b) => Math.round(b.avg * 10) / 10);

      const chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Average Occupancy',
              data: values,
              borderColor: '#2dd4bf',
              backgroundColor: 'rgba(45, 212, 191, 0.14)',
              borderWidth: 2,
              fill: true,
              tension: 0.35,
              pointRadius: 2.5,
              pointHoverRadius: 5,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            x: {
              grid: { color: 'rgba(148, 163, 184, 0.1)' },
              ticks: { color: '#94a3b8', maxRotation: 0, autoSkip: true, maxTicksLimit: 10 },
            },
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(148, 163, 184, 0.1)' },
              ticks: { color: '#94a3b8' },
            },
          },
        },
      });

      onCleanup(() => chart.destroy());
    });
  }
}
