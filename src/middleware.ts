import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const requestId = crypto.randomUUID();
  const start = Date.now();
  const res = NextResponse.next();
  res.headers.set("x-request-id", requestId);
  res.headers.set("x-powered-by", "Next.js");
  res.headers.set("Cache-Control", "no-store");

  if (req.nextUrl.pathname.startsWith("/api")) {
    // Very simple request logging
    console.log(
      JSON.stringify({
        requestId,
        method: req.method,
        path: req.nextUrl.pathname,
        query: Object.fromEntries(req.nextUrl.searchParams.entries()),
        durationMs: Date.now() - start,
      })
    );
  }
  return res;
}

export const config = {
  matcher: ["/api/:path*"],
};
