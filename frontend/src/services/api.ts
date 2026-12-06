import { INITIAL_LEADS, INITIAL_INTERACCIONES } from "../mocks/leadsMock";
import type { Lead, Interaccion, EstadoLead, MetricasResponse } from "../types/crm";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

let leadsDB: Lead[] = [...INITIAL_LEADS];
let interaccionesDB: Interaccion[] = [...INITIAL_INTERACCIONES];

function authHeaders(json = true): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
  };
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

export const crmService = {
  async login(username: string, password: string) {
    if (USE_MOCK) {
      const token = "mock-jwt-token-shelato-2026";
      localStorage.setItem("token", token);
      return { access: token };
    }
    const res = await fetch(`${API_URL}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      throw new Error("Usuario o contraseña incorrectos. Prueba con vendedor1 o admin_shelato.");
    }
    const data = await res.json();
    localStorage.setItem("token", data.access);
    if (data.refresh) localStorage.setItem("refresh_token", data.refresh);
    localStorage.setItem("username", username);
    return data;
  },

  async getLeads(filters?: { estado?: string; fuente?: string; q?: string }): Promise<Lead[]> {
    if (USE_MOCK) return leadsDB;
    const params = new URLSearchParams();
    if (filters?.estado) params.append("estado", filters.estado);
    if (filters?.fuente) params.append("fuente", filters.fuente);
    if (filters?.q) params.append("q", filters.q);

    const res = await fetch(`${API_URL}/leads/?${params.toString()}`, {
      headers: authHeaders(false),
    });
    if (res.status === 401) {
      localStorage.removeItem("token");
      throw new Error("Sesión expirada");
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.results || [];
  },

  async createLead(data: Omit<Lead, "id" | "estado" | "creado_en" | "asignado_a">): Promise<Lead> {
    const res = await fetch(`${API_URL}/leads/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(JSON.stringify(err));
    }
    return res.json();
  },

  async updateLead(id: number, data: Partial<Lead>): Promise<Lead> {
    const payload = { ...data };
    delete payload.asignado_a; // Evita enviar strings como "vendedor1" al FK numérico
    const res = await fetch(`${API_URL}/leads/${id}/`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("No tienes permiso o hubo un error al actualizar el lead.");
    return res.json();
  },

  async updateEstado(id: number, estado: EstadoLead): Promise<Lead> {
    const res = await fetch(`${API_URL}/leads/${id}/estado/`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ estado }),
    });
    if (!res.ok) throw new Error("Error al cambiar el estado del lead.");
    return res.json();
  },

  async getInteracciones(leadId: number): Promise<Interaccion[]> {
    const res = await fetch(`${API_URL}/leads/${leadId}/interacciones/`, {
      headers: authHeaders(false),
    });
    const data = await res.json();
    return Array.isArray(data) ? data : data.results || [];
  },

  async addInteraccion(leadId: number, data: { tipo: string; nota: string; fecha?: string }): Promise<Interaccion> {
    const res = await fetch(`${API_URL}/leads/${leadId}/interacciones/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Error al registrar la interacción.");
    return res.json();
  },

  async getMetricas(): Promise<MetricasResponse> {
    const res = await fetch(`${API_URL}/metricas/`, {
      headers: authHeaders(false),
    });
    if (!res.ok) throw new Error("Error al cargar métricas.");
    return res.json();
  },
};