import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getAccessToken();

  // Do not add bearer token to login/token/authorize requests.
  if (
    !token ||
    req.url.includes('/oauth/token') ||
    req.url.includes('/oauth/authorize') ||
    req.url.includes('/login')
  ) {
    return next(req);
  }

  const authenticatedRequest = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    },
    withCredentials: true
  });

  return next(authenticatedRequest);
};
