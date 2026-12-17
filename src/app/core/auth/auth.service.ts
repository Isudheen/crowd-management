import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { JwtClaims, LoginRequest, LoginResponse } from '../models/api.models';

const TOKEN_STORAGE_KEY = 'kloudspot_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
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

  /** Authenticates user credentials and stores the issued JWT. */
  login(credentials: LoginRequest) {
    return this.http
      .post<LoginResponse>(`${environment.apiBaseUrl}/api/auth/login`, credentials)
      .pipe(
        tap((response) => {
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

  /** Parses the base64url payload segment of a JWT. */
  private decodeClaims(token: string): JwtClaims | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const parsed = JSON.parse(atob(padded)) as Partial<JwtClaims>;
      if (!parsed.sub || !parsed.email || typeof parsed.exp !== 'number') {
        return null;
      }
      return parsed as JwtClaims;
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
