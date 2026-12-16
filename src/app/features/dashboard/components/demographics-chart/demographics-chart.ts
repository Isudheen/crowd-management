import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import Chart from 'chart.js/auto';
import { DemographicsBucket } from '../../../../core/models/api.models';
import { formatBucketLabel } from '../../../../core/utils/format.utils';

@Component({
  selector: 'app-demographics-chart',
  templateUrl: './demographics-chart.html',
  styleUrl: './demographics-chart.css',
})
export class DemographicsChart {
  readonly buckets = input<DemographicsBucket[]>([]);
  readonly maleTotal = input<number>(0);
  readonly femaleTotal = input<number>(0);
  readonly malePercent = input<number>(0);
  readonly femalePercent = input<number>(0);
  readonly includeDate = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly hasError = input<boolean>(false);
  readonly retry = output<void>();

  private readonly pieCanvasRef = viewChild<ElementRef<HTMLCanvasElement>>('pieCanvas');
  private readonly lineCanvasRef = viewChild<ElementRef<HTMLCanvasElement>>('lineCanvas');

  constructor() {
    effect((onCleanup) => {
      const canvas = this.pieCanvasRef()?.nativeElement;
      const male = this.maleTotal();
      const female = this.femaleTotal();

      if (!canvas || male + female === 0) {
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      const chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Male', 'Female'],
          datasets: [
            {
              data: [male, female],
              backgroundColor: ['#38bdf8', '#f472b6'],
              borderColor: '#0f172a',
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: { display: false },
          },
        },
      });

      onCleanup(() => chart.destroy());
    });

    effect((onCleanup) => {
      const canvas = this.lineCanvasRef()?.nativeElement;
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

      const chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Male',
              data: buckets.map((b) => Math.round(b.male * 10) / 10),
              borderColor: '#38bdf8',
              backgroundColor: 'rgba(56, 189, 248, 0.1)',
              borderWidth: 2,
              tension: 0.35,
              pointRadius: 2,
            },
            {
              label: 'Female',
              data: buckets.map((b) => Math.round(b.female * 10) / 10),
              borderColor: '#f472b6',
              backgroundColor: 'rgba(244, 114, 182, 0.1)',
              borderWidth: 2,
              tension: 0.35,
              pointRadius: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: '#cbd5e1', boxWidth: 12 },
            },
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
