import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { JwtClaims } from '../../core/models/api.models';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  it('renders user identity and signs out to /login', () => {
    const logoutSpy = vi.fn();
    const navigateSpy = vi.fn().mockResolvedValue(true);
    const userSignal = signal<JwtClaims | null>({
      sub: '1',
      email: 'test@test.com',
      name: 'Test Account',
      role: 'user',
      iat: 1000,
      exp: 9999999999,
    });

    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        {
          provide: AuthService,
          useValue: { user: userSignal.asReadonly(), logout: logoutSpy },
        },
        { provide: Router, useValue: { navigate: navigateSpy } },
      ],
    });

    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Test Account');
    expect(el.textContent).toContain('test@test.com');

    el.querySelector<HTMLButtonElement>('button')?.click();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
