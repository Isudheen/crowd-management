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
  /** Hourly male and female counts to plot. */
  readonly buckets = input<DemographicsBucket[]>([]);

  /** Total aggregated male count for the doughnut breakdown. */
  readonly maleTotal = input<number>(0);

  /** Total aggregated female count for the doughnut breakdown. */
  readonly femaleTotal = input<number>(0);

  /** Percentage share of male visitors. */
  readonly malePercent = input<number>(0);

  /** Percentage share of female visitors. */
  readonly femalePercent = input<number>(0);

  /** Includes date prefixes on timeline x-axis labels. */
  readonly includeDate = input<boolean>(false);

  /** Displays loading skeletons while demographics data is fetched. */
  readonly loading = input<boolean>(false);

  /** Shows an error state with retry action when true. */
  readonly hasError = input<boolean>(false);

  /** Emits when the user clicks retry on an error panel. */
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
              backgroundColor: ['#7BA3A6', '#B2DCDE'],
              borderWidth: 0,
              borderRadius: 10,
              spacing: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '72%',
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

      const maleGradient = ctx.createLinearGradient(0, 0, 0, 240);
      maleGradient.addColorStop(0, 'rgba(123, 163, 166, 0.2)');
      maleGradient.addColorStop(1, 'rgba(123, 163, 166, 0.0)');

      const femaleGradient = ctx.createLinearGradient(0, 0, 0, 240);
      femaleGradient.addColorStop(0, 'rgba(178, 220, 222, 0.2)');
      femaleGradient.addColorStop(1, 'rgba(178, 220, 222, 0.0)');

      const chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Male',
              data: buckets.map((b) => Math.round(b.male * 10) / 10),
              borderColor: '#7BA3A6',
              backgroundColor: maleGradient,
              borderWidth: 2,
              fill: true,
              tension: 0.4,
              pointRadius: 0,
              pointHoverRadius: 4,
            },
            {
              label: 'Female',
              data: buckets.map((b) => Math.round(b.female * 10) / 10),
              borderColor: '#B2DCDE',
              backgroundColor: femaleGradient,
              borderWidth: 2,
              fill: true,
              tension: 0.4,
              pointRadius: 0,
              pointHoverRadius: 4,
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
              border: { color: '#E5E7EB' },
              grid: { color: '#F1F5F9' },
              ticks: { color: '#6B7280', maxRotation: 0, autoSkip: true, maxTicksLimit: 11 },
              title: {
                display: true,
                text: 'Time',
                color: '#374151',
                font: { size: 12, weight: 500 },
              },
            },
            y: {
              beginAtZero: true,
              border: { display: false },
              grid: { color: '#F1F5F9' },
              ticks: { color: '#6B7280' },
              title: {
                display: true,
                text: 'Count',
                color: '#374151',
                font: { size: 12, weight: 500 },
              },
            },
          },
        },
      });

      onCleanup(() => chart.destroy());
    });
  }
}
