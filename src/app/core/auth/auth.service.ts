import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  HttpClient,
  HttpHeaders,
  HttpParams
} from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  LoginRequest,
  LoginResponse,
  StoredToken,
  TokenResponse
} from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly tokenKey = 'merchant_portal_token';
  private readonly stateKey = 'merchant_portal_oauth_state';
  private readonly verifierKey = 'merchant_portal_pkce_verifier';

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  // ---------------------------------------------------------
  // 1. LOGIN
  // ---------------------------------------------------------

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${environment.authBaseUrl}${environment.loginPath}`,
      request,
      {
        withCredentials: true
      }
    );
  }

  // ---------------------------------------------------------
  // 2. START OAUTH AUTHORIZATION
  // ---------------------------------------------------------

  startAuthorization(): void {

    if (!this.isBrowser) {
      return;
    }

    const state = this.randomString(32);
    const verifier = this.randomString(64);

    localStorage.setItem(this.stateKey, state);
    localStorage.setItem(this.verifierKey, verifier);

    this.createCodeChallenge(verifier)
      .then(challenge => {

        const params = new URLSearchParams({
          response_type: 'code',
          client_id: environment.clientId,
          redirect_uri: environment.redirectUri,
          scope: environment.scope,
          state: state,
          code_challenge: challenge,
          code_challenge_method: 'S256'
        });

        const authorizeUrl =
          `${environment.authBaseUrl}` +
          `${environment.authorizePath}?${params.toString()}`;

        console.log('Redirecting to OAuth authorize:', authorizeUrl);

        window.location.href = authorizeUrl;
      })
      .catch(error => {
        console.error('Unable to create PKCE challenge', error);
      });
  }

  // ---------------------------------------------------------
  // 3. EXCHANGE AUTHORIZATION CODE FOR TOKEN
  // ---------------------------------------------------------

  exchangeCode(
    code: string,
    state: string
  ): Observable<TokenResponse> {

    if (!this.isBrowser) {
      throw new Error(
        'OAuth code exchange must run in the browser.'
      );
    }

    const savedState =
      localStorage.getItem(this.stateKey);

    const verifier =
      localStorage.getItem(this.verifierKey);

    // Validate OAuth state
    if (!savedState || savedState !== state) {

      this.clearOAuthData();

      throw new Error(
        'Invalid OAuth state.'
      );
    }

    // Validate PKCE verifier
    if (!verifier) {

      this.clearOAuthData();

      throw new Error(
        'PKCE verifier is missing.'
      );
    }

    const body = new HttpParams()
      .set('grantType', 'authorization_code')
      .set('code', code)
      .set('clientId', environment.clientId)
      .set('redirectUri', environment.redirectUri)
      .set('codeVerifier', verifier)
      .set("clientSecret",
                "dRsKEGqWDpLKM4gc0ZknM-qRUdDzmKiEH0xQe5LrlPI");

    const headers = new HttpHeaders({
      'Content-Type':
        'application/x-www-form-urlencoded'
    });

    return this.http.post<TokenResponse>(
      `${environment.authBaseUrl}${environment.tokenPath}`,
      body.toString(),
      {
        headers,
        withCredentials: true
      }
    ).pipe(

      tap(response => {

        const accessToken =
          response.access_token ??
          response.accessToken;

        if (!accessToken) {
          throw new Error(
            'Access token was not returned by authorization server.'
          );
        }

        const refreshToken =
          response.refresh_token ??
          response.refreshToken;

        const tokenType =
          response.token_type ??
          response.tokenType ??
          'Bearer';

        const expiresIn =
          response.expires_in ??
          response.expiresIn;

        const storedToken: StoredToken = {

          accessToken,

          refreshToken,

          tokenType,

          expiresAt: expiresIn
            ? Date.now() + expiresIn * 1000
            : undefined
        };

        localStorage.setItem(
          this.tokenKey,
          JSON.stringify(storedToken)
        );

        this.clearOAuthData();

        console.log(
          'OAuth authentication completed successfully.'
        );
      })
    );
  }

  // ---------------------------------------------------------
  // 4. GET TOKEN
  // ---------------------------------------------------------

  getToken(): StoredToken | null {

    // IMPORTANT:
    // SSR does not have localStorage.
    if (!this.isBrowser) {
      return null;
    }

    const value =
      localStorage.getItem(this.tokenKey);

    if (!value) {
      return null;
    }

    try {

      return JSON.parse(value) as StoredToken;

    } catch (error) {

      console.error(
        'Invalid stored authentication token',
        error
      );

      this.clearToken();

      return null;
    }
  }

  // ---------------------------------------------------------
  // 5. ACCESS TOKEN
  // ---------------------------------------------------------

  getAccessToken(): string | null {

    const token = this.getToken();

    if (!token) {
      return null;
    }

    // Optional expiration check
    if (
      token.expiresAt &&
      Date.now() >= token.expiresAt
    ) {
      console.warn(
        'Access token has expired.'
      );

      this.clearToken();

      return null;
    }

    return token.accessToken;
  }

  // ---------------------------------------------------------
  // 6. AUTHENTICATION STATUS
  // ---------------------------------------------------------

  isAuthenticated(): boolean {

    if (!this.isBrowser) {
      return false;
    }

    return !!this.getAccessToken();
  }

  // ---------------------------------------------------------
  // 7. LOGOUT
  // ---------------------------------------------------------

  logout(): void {

    if (!this.isBrowser) {
      return;
    }

    this.clearToken();

    window.location.href =
      `${environment.authBaseUrl}${environment.logoutPath}`;
  }

  // ---------------------------------------------------------
  // 8. CLEAR TOKEN
  // ---------------------------------------------------------

  clearToken(): void {

    if (!this.isBrowser) {
      return;
    }

    localStorage.removeItem(
      this.tokenKey
    );

    this.clearOAuthData();
  }

  // ---------------------------------------------------------
  // 9. CLEAR OAUTH DATA
  // ---------------------------------------------------------

  private clearOAuthData(): void {

    if (!this.isBrowser) {
      return;
    }

    localStorage.removeItem(
      this.stateKey
    );

    localStorage.removeItem(
      this.verifierKey
    );
  }

  // ---------------------------------------------------------
  // 10. RANDOM STRING
  // ---------------------------------------------------------

  private randomString(length: number): string {

    const bytes =
      new Uint8Array(length);

    crypto.getRandomValues(bytes);

    return Array.from(bytes)
      .map(byte =>
        ('0' + (byte % 36).toString(36))
          .slice(-1)
      )
      .join('');
  }

  // ---------------------------------------------------------
  // 11. PKCE SHA-256
  // ---------------------------------------------------------

  private async createCodeChallenge(
    verifier: string
  ): Promise<string> {

    const data =
      new TextEncoder().encode(verifier);

    const digest =
      await crypto.subtle.digest(
        'SHA-256',
        data
      );

    return this.base64UrlEncode(
      new Uint8Array(digest)
    );
  }

  // ---------------------------------------------------------
  // 12. BASE64 URL ENCODE
  // ---------------------------------------------------------

  private base64UrlEncode(
    bytes: Uint8Array
  ): string {

    let binary = '';

    bytes.forEach(byte => {
      binary += String.fromCharCode(byte);
    });

    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}