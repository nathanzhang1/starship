import { getSession } from "next-auth/react";
import type {
  Application,
  ApplicationListResponse,
  ApplicationListQuery,
  CreateApplicationBody,
  UpdateApplicationBody,
  ParseJDInput,
  ParsedJD,
  Season,
  AuthRegisterBody,
  AuthLoginBody,
  AuthResponse,
  SettingsResponse,
  UpdateSettingsBody,
  DuplicateCheckResult,
} from "@repo/types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const session = await getSession();
  const token = (session as { token?: string } | null)?.token;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorBody: { error?: string; code?: string } = {};
    try {
      errorBody = await res.json();
    } catch {}
    const err = new Error(errorBody.error ?? `HTTP ${res.status}`) as Error & {
      code?: string;
      status?: number;
    };
    err.code = errorBody.code;
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (body: AuthRegisterBody) =>
    apiFetch<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: AuthLoginBody) =>
    apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

// ─── Settings ─────────────────────────────────────────────────────────────────

export const settingsApi = {
  get: () => apiFetch<SettingsResponse>("/settings"),
  update: (body: UpdateSettingsBody) =>
    apiFetch<SettingsResponse>("/settings", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

// ─── Seasons ──────────────────────────────────────────────────────────────────

export const seasonsApi = {
  list: () => apiFetch<Season[]>("/seasons"),
  create: (body: { name: string }) =>
    apiFetch<Season>("/seasons", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Partial<Season>) =>
    apiFetch<Season>(`/seasons/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  delete: (id: string) =>
    apiFetch<void>(`/seasons/${id}`, { method: "DELETE" }),
};

// ─── Applications ─────────────────────────────────────────────────────────────

export const applicationsApi = {
  parse: (body: ParseJDInput) =>
    apiFetch<ParsedJD>("/applications/parse", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  list: (query: ApplicationListQuery = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        if (Array.isArray(v)) {
          params.set(k, v.join(","));
        } else {
          params.set(k, String(v));
        }
      }
    });
    const qs = params.toString();
    return apiFetch<ApplicationListResponse>(
      `/applications${qs ? `?${qs}` : ""}`
    );
  },
  get: (id: string) => apiFetch<Application>(`/applications/${id}`),
  create: (body: CreateApplicationBody) =>
    apiFetch<{ application: Application; duplicates: DuplicateCheckResult }>(
      "/applications",
      { method: "POST", body: JSON.stringify(body) }
    ),
  update: (id: string, body: UpdateApplicationBody) =>
    apiFetch<Application>(`/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  delete: (id: string) =>
    apiFetch<void>(`/applications/${id}`, { method: "DELETE" }),
};
