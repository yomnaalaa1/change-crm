/**
 * Who may open which page.
 * - Not signed in: only the login page, the style guide and the /auth routes.
 * - Signed in: everything, but the login page sends you to Today.
 */

export type AccessDecision = { type: 'allow' } | { type: 'redirect'; to: string };

const PUBLIC_PATHS = ['/login', '/styleguide', '/auth'];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function decideAccess(pathname: string, signedIn: boolean): AccessDecision {
  if (!signedIn && !isPublicPath(pathname)) {
    return { type: 'redirect', to: '/login' };
  }
  if (signedIn && pathname === '/login') {
    return { type: 'redirect', to: '/' };
  }
  return { type: 'allow' };
}
