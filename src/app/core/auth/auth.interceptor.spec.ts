import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authServiceMock: { token: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let routerMock: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authServiceMock = {
      token: vi.fn().mockReturnValue('jwt-token-123'),
      logout: vi.fn(),
    };
    routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('attaches Bearer token to protected API requests', () => {
    http.get(`${environment.apiBaseUrl}/api/sites`).subscribe();

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/sites`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-123');
    req.flush([]);
  });

  it('does not attach Bearer token to login requests', () => {
    http.post(`${environment.apiBaseUrl}/api/auth/login`, {}).subscribe();

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/auth/login`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ token: 'abc' });
  });

  it('logs out and navigates to /login on 401 from protected API', () => {
    http.get(`${environment.apiBaseUrl}/api/sites`).subscribe({
      error: () => undefined,
    });

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/sites`);
    req.flush({ errorMessage: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('does not trigger logout on 401 from login endpoint', () => {
    http.post(`${environment.apiBaseUrl}/api/auth/login`, {}).subscribe({
      error: () => undefined,
    });

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/auth/login`);
    req.flush(
      { errorMessage: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });
});
