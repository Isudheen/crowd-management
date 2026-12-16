import { ChangeDetectionStrategy, Component } from '@angular/core';
import { environment } from '../../../environments/environment';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-scaffold-status',
  template: `
    <main class="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <section class="max-w-lg w-full rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl">
        <span
          class="inline-flex items-center rounded-full bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300 ring-1 ring-inset ring-teal-500/30"
        >
          Angular 22 + Tailwind + Vitest
        </span>
        <h1 class="mt-4 text-2xl font-semibold tracking-tight text-white">
          Kloudspot Crowd Management System
        </h1>
        <p class="mt-2 text-sm text-slate-400">
          Initial application scaffold is ready. Configured API origin:
          <code class="text-slate-200">{{ apiBaseUrl }}</code>
        </p>
      </section>
    </main>
  `,
})
export class ScaffoldStatus {
  protected readonly apiBaseUrl = environment.apiBaseUrl;
}
