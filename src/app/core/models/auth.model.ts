export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  authenticated: boolean;
  username?: string;
  merchantId?: string;
  message?: string;
}

export interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;

  // Supports APIs that return camelCase.
  accessToken?: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
}

export interface StoredToken {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresAt?: number;
}
