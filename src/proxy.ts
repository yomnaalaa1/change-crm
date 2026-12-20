import { NextResponse, type NextRequest } from 'next/server';

import { decideAccess } from '@/lib/auth-routes';
import { updateSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await updateSession(request);
  const decision = decideAccess(request.nextUrl.pathname, signedIn);

  if (decision.type === 'redirect') {
    const redirect = NextResponse.redirect(new URL(decision.to, request.url));
    // Keep any refreshed login cookies.
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    return redirect;
  }

  return response;
}

export const config = {
  // Skip static files and images.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
