import { NextRequest, NextResponse } from "next/server";

import { getToken } from "next-auth/jwt";

export default async function AppMiddleware(req: NextRequest) {
  const url = req.nextUrl;
  const path = url.pathname;
  const isInvited = url.searchParams.has("invitation");
  const token = (await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  })) as {
    email?: string;
    user?: {
      createdAt?: string;
    };
  };

  // UNAUTHENTICATED if there's no token and the path isn't /login, redirect to /login
  if (!token?.email && path !== "/login") {
    const loginUrl = new URL(`/login`, req.url);
    // Append "next" parameter only if not navigating to the root
    if (path !== "/") {
      const nextPath =
        path === "/auth/confirm-email-change" ? `${path}${url.search}` : path;

      loginUrl.searchParams.set("next", encodeURIComponent(nextPath));
    }
    return NextResponse.redirect(loginUrl);
  }

  // AUTHENTICATED if the user was created in the last 10 seconds, redirect to "/welcome"
  if (
    token?.email &&
    token?.user?.createdAt &&
    new Date(token?.user?.createdAt).getTime() > Date.now() - 10000 &&
    path !== "/welcome" &&
    !isInvited
  ) {
    return NextResponse.redirect(new URL("/welcome", req.url));
  }

  // AUTHENTICATED if the path is /login, redirect to "/dashboard"
  if (token?.email && path === "/login") {
    const rawNext = url.searchParams.get("next") || "";
    const decoded = rawNext ? decodeURIComponent(rawNext) : "";
    // Only allow same-origin redirects. A string prefix check ("/") is not
    // enough: the WHATWG URL parser normalizes "\" and control chars, so values
    // like "/\evil.com" textually look relative but resolve cross-origin.
    // Resolve against the request origin and compare origins instead.
    let nextPath = "/dashboard";
    if (decoded && !/[\\\x00-\x1f]/.test(decoded)) {
      try {
        const candidate = new URL(decoded, req.url);
        if (candidate.origin === new URL(req.url).origin) {
          nextPath = candidate.pathname + candidate.search + candidate.hash;
        }
      } catch {
        // malformed next — fall back to /dashboard
      }
    }
    return NextResponse.redirect(new URL(nextPath, req.url));
  }
}
