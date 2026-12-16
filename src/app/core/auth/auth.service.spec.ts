import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

function makeJwt(claims: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.sig`;
}

describe('AuthService', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('starts unauthenticated when no token is stored', () => {
    const service = TestBed.inject(AuthService);
    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('restores valid non-expired token from localStorage', () => {
    const token = makeJwt({
      sub: '1',
      email: 'test@test.com',
      name: 'Test Account',
      role: 'user',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    localStorage.setItem('kloudspot_auth_token', token);

    const service = TestBed.inject(AuthService);
    expect(service.token()).toBe(token);
    expect(service.user()?.email).toBe('test@test.com');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('discards expired token from localStorage', () => {
    const expiredToken = makeJwt({
      sub: '1',
      email: 'test@test.com',
      name: 'Test Account',
      role: 'user',
      iat: Math.floor(Date.now() / 1000) - 7200,
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    localStorage.setItem('kloudspot_auth_token', expiredToken);

    const service = TestBed.inject(AuthService);
    expect(service.token()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('kloudspot_auth_token')).toBeNull();
  });

  it('persists token and updates signals on login', () => {
    const service = TestBed.inject(AuthService);
    const token = makeJwt({
      sub: '1',
      email: 'test@test.com',
      name: 'Test Account',
      role: 'user',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    let receivedToken: string | undefined;
    service.login({ email: 'test@test.com', password: '1234567890' }).subscribe((res) => {
      receivedToken = res.token;
    });

    const req = httpTesting.expectOne(`${environment.apiBaseUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'test@test.com', password: '1234567890' });
    req.flush({ token });

    expect(receivedToken).toBe(token);
    expect(service.token()).toBe(token);
    expect(service.isAuthenticated()).toBe(true);
    expect(localStorage.getItem('kloudspot_auth_token')).toBe(token);
  });

  it('clears token and user state on logout', () => {
    const token = makeJwt({
      sub: '1',
      email: 'test@test.com',
      name: 'Test Account',
      role: 'user',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    localStorage.setItem('kloudspot_auth_token', token);

    const service = TestBed.inject(AuthService);
    service.logout();

    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('kloudspot_auth_token')).toBeNull();
  });
});
