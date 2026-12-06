export type FuenteLead = "landing_web" | "instagram" | "facebook" | "whatsapp" | "referido";
export type EstadoLead = "nuevo" | "contactado" | "cotizado" | "ganado" | "perdido";
export type TipoInteraccion = "llamada" | "whatsapp" | "correo" | "reunion" | "cambio_estado";

export interface Lead {
  id: number;
  nombre: string;
  correo: string;
  telefono: string;
  interes: string;
  mensaje: string;
  fuente: FuenteLead;
  estado: EstadoLead;
  asignado_a: number | string | null;
  asignado_a_username?: string;
  creado_en: string;
}

export interface Interaccion {
  id: number;
  lead?: number;
  lead_id?: number;
  tipo: TipoInteraccion;
  nota: string;
  fecha: string;
  registrado_por: string;
}

export interface MetricasResponse {
  total_leads: number;
  leads_ganados: number;
  tasa_conversion: number;
  por_estado: Record<string, number>;
  por_fuente: Record<string, number>;
}