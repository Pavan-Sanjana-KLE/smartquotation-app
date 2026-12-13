export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function hostFromUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

export function isSameOriginRequest(request: Request): boolean {
  const expectedHost = request.headers.get("host")?.toLowerCase();
  if (!expectedHost) return false;

  const originHost = hostFromUrl(request.headers.get("origin"));
  if (originHost) return originHost === expectedHost;

  const refererHost = hostFromUrl(request.headers.get("referer"));
  if (refererHost) return refererHost === expectedHost;

  // Same-origin browser navigations and some server-to-server health checks omit Origin.
  return request.headers.get("sec-fetch-site") === "same-origin" || !request.headers.get("origin");
}

export function isMutatingMethod(method: string): boolean {
  return ["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase());
}
