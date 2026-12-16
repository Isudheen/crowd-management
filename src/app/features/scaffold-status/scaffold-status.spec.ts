import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ScaffoldStatus } from './scaffold-status';

describe('ScaffoldStatus', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScaffoldStatus],
    }).compileComponents();
  });

  it('should display the application heading and configured API origin', () => {
    const fixture = TestBed.createComponent(ScaffoldStatus);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe(
      'Kloudspot Crowd Management System',
    );
    expect(compiled.querySelector('code')?.textContent?.trim()).toBe(environment.apiBaseUrl);
  });
});
