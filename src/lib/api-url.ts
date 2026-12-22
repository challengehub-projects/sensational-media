const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

/** Always use the deployed API, including when testing the frontend locally. */
export function apiUrl(): string {
  return API_URL;
}

export function wsUrl(): string {
  return `${API_URL.replace(/^http/, "ws")}/api/realtime`;
}
