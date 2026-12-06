import { useEffect, useState } from "react";
import "./App.css";
import { crmService } from "./services/api";
import type { EstadoLead, FuenteLead, Interaccion, Lead, MetricasResponse, TipoInteraccion } from "./types/crm";

type Vista = "listado" | "formulario" | "detalle" | "metricas";

export function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [username, setUsername] = useState("vendedor1");
  const [password, setPassword] = useState("Shelato2026*");
  const [loginError, setLoginError] = useState("");

  const [vista, setVista] = useState<Vista>("listado");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [metricas, setMetricas] = useState<MetricasResponse | null>(null);
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroFuente, setFiltroFuente] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [interacciones, setInteracciones] = useState<Interaccion[]>([]);
  const [editId, setEditId] = useState<number | null>(null);

  const [formLead, setFormLead] = useState({
    nombre: "", correo: "", telefono: "", interes: "", mensaje: "", fuente: "instagram" as FuenteLead
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [tipoInt, setTipoInt] = useState<TipoInteraccion>("whatsapp");
  const [notaInt, setNotaInt] = useState("");
  const [errorInt, setErrorInt] = useState("");

  const cargarLeads = async () => {
    try {
      const data = await crmService.getLeads({ estado: filtroEstado, fuente: filtroFuente, q: busqueda });
      setLeads(data);
    } catch {
      setToken(null);
    }
  };

  const cargarMetricas = async () => {
    try {
      const data = await crmService.getMetricas();
      setMetricas(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (token) {
      cargarLeads();
      cargarMetricas();
    }
  }, [token, filtroEstado, filtroFuente, busqueda]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await crmService.login(username, password);
      setToken(res.access);
      setLoginError("");
    } catch (err: any) {
      setLoginError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("username");
    setToken(null);
  };

  const abrirCrear = () => {
    setEditId(null);
    setFormLead({ nombre: "", correo: "", telefono: "", interes: "", mensaje: "", fuente: "instagram" });
    setFormErrors({});
    setVista("formulario");
  };

  const abrirEditar = (lead: Lead) => {
    setEditId(lead.id);
    setFormLead({
      nombre: lead.nombre, correo: lead.correo, telefono: lead.telefono,
      interes: lead.interes, mensaje: lead.mensaje || "", fuente: lead.fuente
    });
    setFormErrors({});
    setVista("formulario");
  };

  const guardarLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (formLead.nombre.trim().length < 3) errs.nombre = "El nombre es obligatorio (mín. 3 letras).";
    if (!/\S+@\S+\.\S+/.test(formLead.correo)) errs.correo = "Ingresa un correo electrónico válido.";
    if (formLead.telefono.trim().length < 8) errs.telefono = "El teléfono debe tener al menos 8 dígitos.";
    if (!formLead.interes.trim()) errs.interes = "Indica el producto o sabor de interés.";
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (editId) {
      await crmService.updateLead(editId, formLead);
    } else {
      await crmService.createLead(formLead);
    }
    await cargarLeads();
    await cargarMetricas();
    setVista("listado");
  };

  const abrirDetalle = async (lead: Lead) => {
    setSelectedLead(lead);
    const ints = await crmService.getInteracciones(lead.id);
    setInteracciones(ints);
    setNotaInt("");
    setErrorInt("");
    setVista("detalle");
  };

  const cambiarEstado = async (nuevoEstado: EstadoLead) => {
    if (!selectedLead) return;
    const actualizado = await crmService.updateEstado(selectedLead.id, nuevoEstado);
    setSelectedLead(actualizado);
    const ints = await crmService.getInteracciones(selectedLead.id);
    setInteracciones(ints);
    await cargarLeads();
    await cargarMetricas();
  };

  const registrarInteraccion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    if (!notaInt.trim()) {
      setErrorInt("La nota de seguimiento es obligatoria.");
      return;
    }
    await crmService.addInteraccion(selectedLead.id, {
      tipo: tipoInt,
      nota: notaInt,
    });
    const ints = await crmService.getInteracciones(selectedLead.id);
    setInteracciones(ints);
    setNotaInt("");
    setErrorInt("");
  };

  if (!token) {
    return (
      <div className="login-box">
        <h2 style={{ marginBottom: 8 }}>SHELATO CRM</h2>
        <p style={{ marginBottom: 20, color: "#64748b", fontSize: "0.9rem" }}>Gestión comercial de leads · León, Nicaragua</p>
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Usuario</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="vendedor1 o admin_shelato" />
          </div>
          <div className="form-group">
            <label>Contraseña</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Shelato2026*" />
          </div>
          {loginError && <p className="error-msg" style={{ marginBottom: 12 }}>{loginError}</p>}
          <button type="submit" className="btn-primary" style={{ width: "100%" }}>Iniciar sesión</button>
        </form>
      </div>
    );
  }

  const totalLeads = metricas?.total_leads ?? leads.length;
  const ganados = metricas?.leads_ganados ?? leads.filter((l) => l.estado === "ganado").length;
  const conversion = metricas?.tasa_conversion?.toFixed(1) ?? (totalLeads ? ((ganados / totalLeads) * 100).toFixed(1) : "0.0");
  const estados: EstadoLead[] = ["nuevo", "contactado", "cotizado", "ganado", "perdido"];
  const fuentes: FuenteLead[] = ["landing_web", "instagram", "whatsapp", "facebook", "referido"];

  return (
    <div>
      <nav className="navbar">
        <h1>SHELATO CRM <small style={{ fontSize: "0.75rem", fontWeight: "normal" }}>({localStorage.getItem("username") || username})</small></h1>
        <div className="nav-links">
          <button className={vista === "listado" ? "active" : ""} onClick={() => setVista("listado")}>Leads</button>
          <button className={vista === "formulario" ? "active" : ""} onClick={abrirCrear}>+ Nuevo Lead</button>
          <button className={vista === "metricas" ? "active" : ""} onClick={() => { cargarMetricas(); setVista("metricas"); }}>Métricas</button>
          <button onClick={handleLogout}>Cerrar sesión</button>
        </div>
      </nav>

      <div className="container">
        {vista === "listado" && (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2>Leads Captados ({leads.length})</h2>
              <button className="btn-primary" onClick={abrirCrear}>+ Registrar Lead</button>
            </div>
            <div className="filters">
              <input placeholder="Buscar por nombre o interés..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                <option value="">Todos los estados</option>
                {estados.map((est) => <option key={est} value={est}>{est.toUpperCase()}</option>)}
              </select>
              <select value={filtroFuente} onChange={(e) => setFiltroFuente(e.target.value)}>
                <option value="">Todas las fuentes</option>
                {fuentes.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Interés</th>
                    <th>Fuente</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td><strong>{l.nombre}</strong><br /><small>{l.telefono}</small></td>
                      <td>{l.interes}</td>
                      <td>{l.fuente}</td>
                      <td><span className={`badge badge-${l.estado}`}>{l.estado}</span></td>
                      <td>{new Date(l.creado_en).toLocaleDateString()}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button className="btn-primary" onClick={() => abrirDetalle(l)}>Detalle</button>
                        <button className="btn-secondary" onClick={() => abrirEditar(l)}>Editar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {vista === "formulario" && (
          <div className="card" style={{ maxWidth: 600, margin: "0 auto" }}>
            <h2 style={{ marginBottom: 16 }}>{editId ? "Editar Lead" : "Registrar Nuevo Lead"}</h2>
            <form onSubmit={guardarLead}>
              <div className="form-group">
                <label>Nombre completo *</label>
                <input value={formLead.nombre} onChange={(e) => setFormLead({ ...formLead, nombre: e.target.value })} />
                {formErrors.nombre && <span className="error-msg">{formErrors.nombre}</span>}
              </div>
              <div className="form-group">
                <label>Correo electrónico *</label>
                <input value={formLead.correo} onChange={(e) => setFormLead({ ...formLead, correo: e.target.value })} />
                {formErrors.correo && <span className="error-msg">{formErrors.correo}</span>}
              </div>
              <div className="form-group">
                <label>Teléfono *</label>
                <input value={formLead.telefono} onChange={(e) => setFormLead({ ...formLead, telefono: e.target.value })} />
                {formErrors.telefono && <span className="error-msg">{formErrors.telefono}</span>}
              </div>
              <div className="form-group">
                <label>Producto / Interés *</label>
                <input value={formLead.interes} onChange={(e) => setFormLead({ ...formLead, interes: e.target.value })} />
                {formErrors.interes && <span className="error-msg">{formErrors.interes}</span>}
              </div>
              <div className="form-group">
                <label>Fuente de captación *</label>
                <select value={formLead.fuente} onChange={(e) => setFormLead({ ...formLead, fuente: e.target.value as FuenteLead })}>
                  {fuentes.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Mensaje o notas iniciales</label>
                <textarea rows={3} value={formLead.mensaje} onChange={(e) => setFormLead({ ...formLead, mensaje: e.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="submit" className="btn-primary">Guardar Lead</button>
                <button type="button" className="btn-secondary" onClick={() => setVista("listado")}>Cancelar</button>
              </div>
            </form>
          </div>
        )}

        {vista === "detalle" && selectedLead && (
          <div>
            <button className="btn-secondary" style={{ marginBottom: 14 }} onClick={() => setVista("listado")}>← Volver al listado</button>
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                <div>
                  <h2>{selectedLead.nombre}</h2>
                  <p>{selectedLead.correo} · Tel: {selectedLead.telefono}</p>
                  <p style={{ marginTop: 8 }}><strong>Interés:</strong> {selectedLead.interes}</p>
                  <p><strong>Fuente:</strong> {selectedLead.fuente} | <strong>Mensaje:</strong> {selectedLead.mensaje || "Sin mensaje"}</p>
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: "bold", marginBottom: 6 }}>Estado en Pipeline:</label>
                  <select value={selectedLead.estado} onChange={(e) => cambiarEstado(e.target.value as EstadoLead)}>
                    {estados.map((est) => <option key={est} value={est}>{est.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Registrar Nueva Interacción</h3>
              <form onSubmit={registrarInteraccion} style={{ display: "grid", gap: 10 }}>
                <select value={tipoInt} onChange={(e) => setTipoInt(e.target.value as TipoInteraccion)}>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="llamada">Llamada</option>
                  <option value="correo">Correo</option>
                  <option value="reunion">Reunión</option>
                </select>
                <textarea rows={2} placeholder="Escribe el resumen del contacto..." value={notaInt} onChange={(e) => setNotaInt(e.target.value)} />
                {errorInt && <span className="error-msg">{errorInt}</span>}
                <button type="submit" className="btn-primary" style={{ width: "fit-content" }}>Guardar Interacción</button>
              </form>

              <h3 style={{ margin: "20px 0 12px" }}>Historial de Seguimiento ({interacciones.length})</h3>
              {interacciones.length === 0 ? <p>Aún no hay interacciones registradas.</p> : interacciones.map((i) => (
                <div key={i.id} style={{ padding: 12, borderLeft: "4px solid #142F59", background: "#f8fafc", marginBottom: 8, borderRadius: 6 }}>
                  <strong>{i.tipo.replace("_", " ").toUpperCase()}</strong> — <small>{new Date(i.fecha).toLocaleString()} ({i.registrado_por})</small>
                  <p style={{ marginTop: 4 }}>{i.nota}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {vista === "metricas" && (
          <div>
            <div className="metrics-grid">
              <div className="card"><h3>Total Leads</h3><p style={{ fontSize: "2rem", fontWeight: "bold" }}>{totalLeads}</p></div>
              <div className="card"><h3>Leads Ganados</h3><p style={{ fontSize: "2rem", fontWeight: "bold", color: "#36B7A5" }}>{ganados}</p></div>
              <div className="card"><h3>Tasa de Conversión</h3><p style={{ fontSize: "2rem", fontWeight: "bold", color: "#E94D83" }}>{conversion}%</p></div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Gráfico: Leads por Estado del Pipeline</h3>
              {estados.map((est) => {
                const count = metricas?.por_estado?.[est] ?? leads.filter((l) => l.estado === est).length;
                const pct = totalLeads ? Math.round((count / totalLeads) * 100) : 0;
                return (
                  <div key={est} className="bar-row">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>{est.toUpperCase()}</strong><span>{count} leads ({pct}%)</span>
                    </div>
                    <div className="bar-bg"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Leads por Fuente de Captación</h3>
              {fuentes.map((f) => {
                const count = metricas?.por_fuente?.[f] ?? leads.filter((l) => l.fuente === f).length;
                const pct = totalLeads ? Math.round((count / totalLeads) * 100) : 0;
                return (
                  <div key={f} className="bar-row">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>{f}</strong><span>{count} leads ({pct}%)</span>
                    </div>
                    <div className="bar-bg"><div className="bar-fill" style={{ width: `${pct}%`, background: "#36B7A5" }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;