export const environment = {
  production: false,

  // Change these URLs to your Spring Boot services.
  authBaseUrl: 'http://localhost:5010/auth',
  merchantApiBaseUrl: 'http://localhost:5020',

  clientId: 'FNP001',
  redirectUri: 'http://localhost:4200/oauth/callback',
  scope: 'merchant',

  loginPath: '/login',
  authorizePath: '/oauth/authorize',
  tokenPath: '/oauth/token',
  logoutPath: '/logout'
};
