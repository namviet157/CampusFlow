/**
 * Explicit backend switch. The app stays an in-memory demo unless a build or
 * dev environment sets VITE_API_MODE=live. There is no implicit connection.
 */
export type ApiMode = "demo" | "live";

export const API_MODE: ApiMode = import.meta.env["VITE_API_MODE"] === "live" ? "live" : "demo";

export const API_BASE = "/api/v1";
export const EVENTS_PATH = "/api/v1/events";

export const isLiveMode = API_MODE === "live";
