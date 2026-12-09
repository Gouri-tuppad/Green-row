import type { Obstacle, Parcel, PlanResult, TreePreset } from "./types";

const BASE = (import.meta.env.VITE_API_URL as string | undefined) || "/api";
let token: string | null = localStorage.getItem("tg_token");

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function setToken(t: string | null) {
  token = t;
  if (t) localStorage.setItem("tg_token", t); else localStorage.removeItem("tg_token");
}
export const hasToken = () => !!token;

async function req<T>(path: string, init: RequestInit & { params?: Record<string, string | number> } = {}): Promise<T> {
  const qs = init.params ? "?" + new URLSearchParams(Object.entries(init.params).map(([k, v]) => [k, String(v)])) : "";
  const res = await fetch(BASE + path + qs, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (res.status === 401) setToken(null);
  if (!res.ok) {
    let msg = res.statusText;
    try { const j = await res.json(); msg = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail); } catch { /* ignore */ }
    throw new ApiError(res.status, msg);
  }
  return res.json() as Promise<T>;
}
const post = <T,>(path: string, body: unknown, params?: Record<string, string | number>) =>
  req<T>(path, { method: "POST", body: JSON.stringify(body ?? {}), params });

export interface Query { district: string; taluk: string; village: string; survey_no: string; hissa_no: string }

export const api = {
  requestOtp: (phone: string) => post<{ message: string }>("/auth/request-otp", { phone }),
  verifyOtp: (phone: string, otp: string) => post<{ access_token: string; role: string }>("/auth/verify-otp", { phone, otp }),
  mine: () => req<Parcel[]>("/parcels/mine"),
  lookup: (q: Query) => req<Parcel>("/parcels/lookup", { params: { ...q } }),
  link: (q: Query) => post<Parcel>("/parcels/link", {}, { ...q }),
  rtc: (id: number, name: string) => req<{ name: string; share_percent: number; khata?: string; registered_since?: string }[]>(`/parcels/${id}/rtc`, { params: { name } }),
  trees: () => req<Record<string, TreePreset>>("/plans/trees"),
  preview: (body: unknown) => post<PlanResult>("/plans/preview", body),
  savePlan: (body: unknown) => post<{ id: number }>("/plans", body),
  plans: (parcel_id: number) => req<{ id: number; tree: string; result: { trees: number }; created_at: string }[]>("/plans", { params: { parcel_id } }),
  schedule: (planting_date: string) => req<{ task: string; date: string; days_from_today: number }[]>("/plans/schedule", { params: { planting_date } }),
  crops: (parcel_id: number) => req<{ id: number; season: string; crop: string; irrigation: string | null; area_acres: number | null }[]>("/crops", { params: { parcel_id } }),
  addCrop: (body: unknown) => post("/crops", body),
  lri: (parcel_id: number) => req<any>("/extras/lri", { params: { parcel_id } }),
  fruits: (parcel_id: number) => req<any>("/extras/fruits", { params: { parcel_id } }),
  kisan: (parcel_id: number) => req<any>("/extras/kisan", { params: { parcel_id } }),
};
export type { Obstacle };
