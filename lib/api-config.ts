/**
 * Backend API base URL (FastAPI), without trailing slash.
 * Example: http://127.0.0.1:8000/api/v1
 */
export function getApiBaseUrl(): string {
  // Use Next.js API routes for now instead of external FastAPI
  const raw =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_BASE_URL) || "http://localhost:3000/api";
  return raw.trim().replace(/\/$/, "");
}

export function isApiConfigured(): boolean {
  // Always return true to force API usage
  return true;
}
