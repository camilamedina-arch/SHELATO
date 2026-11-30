import { INITIAL_LEADS, INITIAL_INTERACCIONES } from "../mocks/leadsMock";
import type { Lead, Interaccion, EstadoLead } from "../types/crm";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

let leadsDB: Lead[] = [...INITIAL_LEADS];
let interaccionesDB: Interaccion[] = [...INITIAL_INTERACCIONES];

export const crmService = {
  async login(username: string, password: string) {
    if (USE_MOCK) {
      if ((username === "vendedor1" || username === "admin") && password === "123456") {
        const token = "mock-jwt-token-shelato-2026";
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify({ username, rol: username === "admin" ? "Administrador" : "Vendedor" }));
        return { access: token };
      }
      throw new Error("Credenciales inválidas. Usa vendedor1 / 123456");
    }
    const res = await fetch(`${API_URL}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw new Error("Credenciales inválidas");
    const data = await res.json();
    localStorage.setItem("token", data.access);
    return data;
  },

  async getLeads(filters?: { estado?: string; fuente?: string; q?: string }): Promise<Lead[]> {
    if (USE_MOCK) {
      return leadsDB.filter((l) => {
        const matchEstado = !filters?.estado || l.estado === filters.estado;
        const matchFuente = !filters?.fuente || l.fuente === filters.fuente;
        const matchQ =
          !filters?.q ||
          l.nombre.toLowerCase().includes(filters.q.toLowerCase()) ||
          l.interes.toLowerCase().includes(filters.q.toLowerCase());
        return matchEstado && matchFuente && matchQ;
      });
    }
    const params = new URLSearchParams(filters as Record<string, string>);
    const res = await fetch(`${API_URL}/leads/?${params.toString()}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    return res.json();
  },

  async createLead(data: Omit<Lead, "id" | "estado" | "creado_en">): Promise<Lead> {
    if (USE_MOCK) {
      const newLead: Lead = { ...data, id: Date.now(), estado: "nuevo", creado_en: new Date().toISOString() };
      leadsDB = [newLead, ...leadsDB];
      return newLead;
    }
    const res = await fetch(`${API_URL}/leads/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateLead(id: number, data: Partial<Lead>): Promise<Lead> {
    if (USE_MOCK) {
      leadsDB = leadsDB.map((l) => (l.id === id ? { ...l, ...data } : l));
      return leadsDB.find((l) => l.id === id)!;
    }
    const res = await fetch(`${API_URL}/leads/${id}/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateEstado(id: number, estado: EstadoLead) {
    return this.updateLead(id, { estado });
  },

  async getInteracciones(leadId: number): Promise<Interaccion[]> {
    if (USE_MOCK) return interaccionesDB.filter((i) => i.lead_id === leadId);
    const res = await fetch(`${API_URL}/leads/${leadId}/interacciones/`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    return res.json();
  },

  async addInteraccion(leadId: number, data: Omit<Interaccion, "id" | "lead_id" | "registrado_por">): Promise<Interaccion> {
    if (USE_MOCK) {
      const nueva: Interaccion = { ...data, id: Date.now(), lead_id: leadId, registrado_por: "vendedor1" };
      interaccionesDB = [nueva, ...interaccionesDB];
      return nueva;
    }
    const res = await fetch(`${API_URL}/leads/${leadId}/interacciones/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: JSON.stringify(data),
    });
    return res.json();
  },
};