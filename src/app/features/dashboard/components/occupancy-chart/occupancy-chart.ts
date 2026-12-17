import { Component, effect, ElementRef, input, output, viewChild } from '@angular/core';
import Chart, { Plugin } from 'chart.js/auto';
import { OccupancyBucket } from '../../../../core/models/api.models';
import { formatBucketLabel } from '../../../../core/utils/format.utils';

@Component({
  selector: 'app-occupancy-chart',
  templateUrl: './occupancy-chart.html',
  styleUrl: './occupancy-chart.css',
})
export class OccupancyChart {
  /** Hourly occupancy data points to plot. */
  readonly buckets = input<OccupancyBucket[]>([]);

  /** Includes date prefixes on x-axis tick labels. */
  readonly includeDate = input<boolean>(false);

  /** Displays a loading placeholder while data is fetched. */
  readonly loading = input<boolean>(false);

  /** Shows an error banner with a retry button when true. */
  readonly hasError = input<boolean>(false);

  /** Draws the dashed LIVE marker at the latest data point. */
  readonly isLive = input<boolean>(true);

  /** Emits when the user triggers a retry from the error state. */
  readonly retry = output<void>();

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');

  constructor() {
    effect((onCleanup) => {
      const canvas = this.canvasRef()?.nativeElement;
      const buckets = this.buckets();
      const includeDate = this.includeDate();
      const showLive = this.isLive();

      if (!canvas || buckets.length === 0) {
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      const labels = buckets.map((b) => formatBucketLabel(b.local, includeDate));
      const values = buckets.map((b) => Math.round(b.avg * 10) / 10);

      const gradient = ctx.createLinearGradient(0, 0, 0, 260);
      gradient.addColorStop(0, 'rgba(112, 160, 158, 0.28)');
      gradient.addColorStop(1, 'rgba(112, 160, 158, 0.0)');

      const liveMarkerPlugin: Plugin<'line'> = {
        id: 'liveMarker',
        afterDatasetsDraw(chartInstance) {
          if (!showLive) {
            return;
          }
          const meta = chartInstance.getDatasetMeta(0);
          const lastPoint = meta.data[meta.data.length - 1];
          if (!lastPoint) {
            return;
          }
          const { ctx: c, chartArea } = chartInstance;
          const x = lastPoint.x;

          c.save();
          c.beginPath();
          c.setLineDash([4, 4]);
          c.strokeStyle = '#C62828';
          c.lineWidth = 1.5;
          c.moveTo(x, chartArea.top);
          c.lineTo(x, chartArea.bottom);
          c.stroke();

          c.setLineDash([]);
          const badgeWidth = 16;
          const badgeHeight = 36;
          const badgeX = Math.min(
            Math.max(x - badgeWidth / 2, chartArea.left),
            chartArea.right - badgeWidth,
          );
          const badgeY = chartArea.top;

          c.fillStyle = '#C62828';
          c.beginPath();
          c.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 3);
          c.fill();

          c.fillStyle = '#FFFFFF';
          c.font = '600 9px Inter, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.translate(badgeX + badgeWidth / 2, badgeY + badgeHeight / 2);
          c.rotate(-Math.PI / 2);
          c.fillText('LIVE', 0, 0);
          c.restore();
        },
      };

      const chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Occupancy',
              data: values,
              borderColor: '#70A09E',
              backgroundColor: gradient,
              borderWidth: 2,
              fill: true,
              tension: 0.4,
              pointRadius: 0,
              pointHoverRadius: 4,
              pointBackgroundColor: '#00948E',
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
              border: { color: '#E5E7EB', dash: [4, 4] },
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
        plugins: [liveMarkerPlugin],
      });

      onCleanup(() => chart.destroy());
    });
  }
}
