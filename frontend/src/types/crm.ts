export type FuenteLead = "landing_web" | "instagram" | "facebook" | "whatsapp" | "referido";
export type EstadoLead = "nuevo" | "contactado" | "cotizado" | "ganado" | "perdido";
export type TipoInteraccion = "llamada" | "whatsapp" | "correo" | "reunion";

export interface Lead {
  id: number;
  nombre: string;
  correo: string;
  telefono: string;
  interes: string;
  mensaje: string;
  fuente: FuenteLead;
  estado: EstadoLead;
  asignado_a: string;
  creado_en: string;
}

export interface Interaccion {
  id: number;
  lead_id: number;
  tipo: TipoInteraccion;
  nota: string;
  fecha: string;
  registrado_por: string;
}