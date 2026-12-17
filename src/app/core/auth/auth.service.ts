import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { JwtClaims, LoginRequest, LoginResponse } from '../models/api.models';

const TOKEN_STORAGE_KEY = 'kloudspot_auth_token';
const MAX_TIMEOUT_MS = 2_147_483_647;

function isJwtClaims(value: unknown): value is JwtClaims {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const claims = value as Record<string, unknown>;
  return (
    typeof claims['sub'] === 'string' &&
    claims['sub'].length > 0 &&
    typeof claims['email'] === 'string' &&
    claims['email'].length > 0 &&
    typeof claims['name'] === 'string' &&
    typeof claims['role'] === 'string' &&
    typeof claims['iat'] === 'number' &&
    Number.isFinite(claims['iat']) &&
    typeof claims['exp'] === 'number' &&
    Number.isFinite(claims['exp'])
  );
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly tokenSignal = signal<string | null>(this.loadStoredToken());

  /** Active JWT token or null when signed out. */
  readonly token = this.tokenSignal.asReadonly();

  /** Decoded claims extracted from the active JWT. */
  readonly user = computed<JwtClaims | null>(() => {
    const token = this.tokenSignal();
    return token ? this.decodeClaims(token) : null;
  });

  /** Whether a non-expired session is currently active. */
  readonly isAuthenticated = computed(() => {
    const claims = this.user();
    return claims !== null && !this.isExpired(claims);
  });

  constructor() {
    effect((onCleanup) => {
      const claims = this.user();
      if (!claims) {
        return;
      }

      let timer: ReturnType<typeof setTimeout> | undefined;
      const expMs = claims.exp * 1000;

      const scheduleCheck = () => {
        const remainingMs = expMs - Date.now();
        if (remainingMs <= 0) {
          this.logout();
          void this.router.navigate(['/login']);
          return;
        }
        timer = setTimeout(scheduleCheck, Math.min(remainingMs, MAX_TIMEOUT_MS));
      };

      scheduleCheck();
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** Authenticates user credentials and stores the issued JWT. */
  login(credentials: LoginRequest) {
    return this.http
      .post<LoginResponse>(`${environment.apiBaseUrl}/api/auth/login`, credentials)
      .pipe(
        tap((response) => {
          const claims = this.decodeClaims(response.token);
          if (!claims || this.isExpired(claims)) {
            throw new Error('Received an invalid or expired authentication token.');
          }
          this.persistToken(response.token);
          this.tokenSignal.set(response.token);
        }),
      );
  }

  /** Clears the active token from memory and storage. */
  logout(): void {
    this.clearStoredToken();
    this.tokenSignal.set(null);
  }

  /** Loads and validates any previously persisted token on startup. */
  private loadStoredToken(): string | null {
    const stored = this.readStorage();
    if (!stored) {
      return null;
    }

    const claims = this.decodeClaims(stored);
    if (!claims || this.isExpired(claims)) {
      this.clearStoredToken();
      return null;
    }

    return stored;
  }

  /** Parses and runtime-validates the base64url payload segment of a JWT. */
  private decodeClaims(token: string): JwtClaims | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const parsed: unknown = JSON.parse(atob(padded));
      return isJwtClaims(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  /** Checks whether the JWT expiration timestamp has passed. */
  private isExpired(claims: JwtClaims): boolean {
    return claims.exp * 1000 <= Date.now();
  }

  /** Safely reads the stored token from localStorage. */
  private readStorage(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  /** Persists the JWT token in localStorage. */
  private persistToken(token: string): void {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
      return;
    }
  }

  /** Removes the stored JWT token from localStorage. */
  private clearStoredToken(): void {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      return;
    }
  }
}
