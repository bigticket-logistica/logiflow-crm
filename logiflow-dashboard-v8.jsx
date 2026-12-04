import { useState, useEffect, useRef } from "react";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ─── CONFIGURACIÓN SUPABASE ───────────────────────────────────────────────────
const SUPABASE_URL = "https://psvdtgjvognbmxfvqbaa.supabase.co";
const SUPABASE_KEY = "sb_publishable_RayW0wqgesNI6FYZ6i0CFQ_6YHaHELP";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// wrapper compatible con el código existente
const sb = {
  from: (table) => ({
    select: async (cols="*", opts={}) => {
      let q = supabase.from(table).select(cols);
      if (opts.order) { const parts=opts.order.split("."); q=q.order(parts[0],{ascending:parts[1]==="asc"}); }
      if (opts.filter) { const m=opts.filter.match(/^(\w+)=eq\.(.+)$/); if(m) q=q.eq(m[1],m[2]); }
      const {data,error}=await q; if(error) throw error; return data||[];
    },
    update: async (data, filter) => {
      const m=filter.match(/^(\w+)=eq\.(.+)$/);
      const {data:r,error}=await supabase.from(table).update(data).eq(m[1],m[2]).select();
      if(error) throw error; return r;
    },
    insert: async (data) => {
      const {data:r,error}=await supabase.from(table).insert(data).select();
      if(error) throw error; return r;
    },
    delete: async (filter) => {
      const m=filter.match(/^(\w+)=eq\.(.+)$/);
      const {error}=await supabase.from(table).delete().eq(m[1],m[2]);
      if(error) throw error; return true;
    },
  }),
};

// ─── CONSTANTES ───────────────────────────────────────────────────────────────
// VERSION v11 · Alertas reformuladas (por vencer · sin gestión · duplicados)
// v10 · Stand By Certificaciones + colores corporativos + sin arrastre
// v12 · Flujo nuevo del portal: etapa "Docs Parciales" (el prospecto ya cargó al menos un documento)
const ETAPAS_PIPELINE = ["Nuevo Lead","Propuesta Enviada","Propuesta Aceptada","Docs Parciales","Propuesta Rechazada","Proceso Interno de Certificaciones"];
const ETAPAS_CIERRE   = ["Stand By Certificaciones","Postulante Aprobado","Postulante No Calificado"];
const ETAPAS_TODAS    = [...ETAPAS_PIPELINE, ...ETAPAS_CIERRE];
const ETAPAS_BASE_DATOS = ["Base Datos Leads"]; // leads tibios y fríos

// ─── QUÉ SE REGISTRA A MANO Y QUÉ ES AUTOMÁTICO ─────────────────────────────
// Las etapas COMERCIALES las registra el equipo (son decisiones humanas: se
// envió la propuesta, el prospecto la aceptó o la rechazó).
// Las etapas de PROCESO son automáticas y no se tocan:
//   · Proceso Interno de Certificaciones → entra al completar la postulación
//     (INE + CURP + RFC). Sin documentos no hay certificación posible.
//   · Postulante Aprobado / No Calificado → los define el cierre de
//     Certificaciones (Fuente A).
//   · Propuesta Rechazada → vuelve a Base Datos Leads por antigüedad.
// Nunca se arrastran tarjetas: el cambio se registra abriendo el detalle.
const TRANSICIONES_MANUALES = {
  "Nuevo Lead":                         ["Base Datos Leads", "Propuesta Enviada"],
  "Base Datos Leads":                   ["Propuesta Enviada"],
  "Propuesta Enviada":                  ["Propuesta Aceptada", "Propuesta Rechazada"],
  "Propuesta Aceptada":                 [],
  "Docs Parciales":                     [],
  "Propuesta Rechazada":                [],
  "Proceso Interno de Certificaciones": [],
  "Stand By Certificaciones":           [],
  "Postulante Aprobado":                [],
  "Postulante No Calificado":           [],
};
// Explicación que ve el usuario cuando la etapa ya no se toca a mano
const ETAPA_AUTOMATICA = {
  "Propuesta Aceptada": "Avanza sola: pasa a Docs Parciales con el primer documento que carga el prospecto en el portal.",
  "Docs Parciales": "Avanza sola a Proceso Interno de Certificaciones cuando el prospecto envía todos sus documentos.",
  "Propuesta Rechazada": "Vuelve a Base Datos Leads automáticamente para recontacto.",
  "Proceso Interno de Certificaciones": "La controla el flujo de Certificaciones: sale al quedar Aprobado o Rechazado.",
  "Stand By Certificaciones": "Prospecto válido que aún no se requiere. Certificaciones puede reactivar su flujo en cualquier momento.",
  "Postulante Aprobado": "Cierre definido por Certificaciones.",
  "Postulante No Calificado": "Cierre definido por Certificaciones.",
};
function puedeRegistrar(desde, hasta) {
  return (TRANSICIONES_MANUALES[desde] || []).includes(hasta);
}
function motivoBloqueo(desde, hasta) {
  if (ETAPA_AUTOMATICA[desde]) return `"${desde}" no se mueve a mano.\n\n${ETAPA_AUTOMATICA[desde]}`;
  const ok = TRANSICIONES_MANUALES[desde] || [];
  if (!ok.length) return `Desde "${desde}" no hay movimientos manuales disponibles.`;
  return `No se puede pasar de "${desde}" a "${hasta}".\n\nDesde aquí solo: ${ok.join(" · ")}.`;
}

const ETAPA_CFG = {
  // Paleta corporativa: navy #1a3a6b · naranja #F47B20 · gris para cerrados
  "Nuevo Lead":                          { color:"#1a3a6b", icon:"◆" },
  "Base Datos Leads":                    { color:"#7d8fa9", icon:"🗃" },
  "Propuesta Enviada":                   { color:"#F47B20", icon:"📄" },
  "Propuesta Aceptada":                  { color:"#1a3a6b", icon:"✓" },
  "Docs Parciales":                      { color:"#F47B20", icon:"📎" },
  "Propuesta Rechazada":                 { color:"#9aa5b1", icon:"—" },
  "Proceso Interno de Certificaciones":  { color:"#F47B20", icon:"📋" },
  "Stand By Certificaciones":            { color:"#F47B20", icon:"⏸" },
  "Postulante Aprobado":                 { color:"#1a3a6b", icon:"★" },
  "Postulante No Calificado":            { color:"#9aa5b1", icon:"—" },
};

const CANAL_CFG = {
  whatsapp:   { color:"#25D366", icon:"💬", label:"WhatsApp" },
  email:      { color:"#EA4335", icon:"📧", label:"Email" },
  facebook:   { color:"#1877F2", icon:"📘", label:"Facebook" },
  instagram:  { color:"#E1306C", icon:"📸", label:"Instagram" },
  linkedin:   { color:"#0A66C2", icon:"💼", label:"LinkedIn" },
  referido:   { color:"#F97316", icon:"🤝", label:"Referido" },
  formulario: { color:"#8B5CF6", icon:"📝", label:"Formulario" },
};

const CANALES_PLANTILLA = ["WhatsApp","Email","Facebook","Instagram","Todos"];

const getCanalCfg = (canal) => {
  if (!canal) return { color:"#888888", icon:"•", label:"Desconocido" };
  return CANAL_CFG[canal.toLowerCase()] || { color:"#888888", icon:"•", label:canal };
};

const getScoreColor = (s, clasificacion) => {
  if (clasificacion) {
    const c = clasificacion.toLowerCase();
    if (c.includes("caliente")) return "#10B981";
    if (c.includes("tibio") || c.includes("candidato")) return "#F59E0B";
    return "#EF4444";
  }
  // fallback sin clasificacion: usa porcentaje sobre 100
  return s>=70?"#10B981":s>=40?"#F59E0B":"#EF4444";
};

const formatFecha = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  const now = new Date();
  const esHoy = d.toDateString() === now.toDateString();
  const ayer = new Date(now); ayer.setDate(now.getDate()-1);
  const esAyer = d.toDateString() === ayer.toDateString();
  const hora = d.toLocaleTimeString("es-CL",{hour:"2-digit",minute:"2-digit"});
  if (esHoy)  return `Hoy ${hora}`;
  if (esAyer) return `Ayer ${hora}`;
  return `${d.toLocaleDateString("es-CL",{day:"2-digit",month:"short"})} ${hora}`;
};

const diasEntre = (a,b) => (!a||!b)?null:Math.round(Math.abs(new Date(b)-new Date(a))/86400000);

// ─── COMPONENTES BASE ─────────────────────────────────────────────────────────
const ScoreDot = ({ score, clasificacion }) => {
  const c=getScoreColor(score||0, clasificacion);
  const pct = clasificacion?.toLowerCase().includes("caliente") ? 100
    : clasificacion?.toLowerCase().includes("tibio") || clasificacion?.toLowerCase().includes("candidato") ? 65
    : clasificacion ? 25
    : Math.min(score||0, 100);
  const s = pct;
  return (
    <svg width={36} height={36} viewBox="0 0 36 36" style={{flexShrink:0}}>
      <circle cx={18} cy={18} r={15} fill="none" stroke="#f0f2f5" strokeWidth={3}/>
      <circle cx={18} cy={18} r={15} fill="none" stroke={c} strokeWidth={3}
        strokeDasharray={`${s*0.942} 94.2`} strokeLinecap="round"
        transform="rotate(-90 18 18)" style={{transition:"stroke-dasharray .6s ease"}}/>
      <text x={18} y={22} textAnchor="middle" fontSize={9} fill={c} fontWeight={700}>{s}</text>
    </svg>
  );
};

const Tag = ({ label, color }) => (
  <span style={{fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:20,
    background:color+"22",color,border:`1px solid ${color}44`,letterSpacing:.5}}>{label}</span>
);

const PAIS_CFG = {
  "Chile":  { bandera:"https://flagcdn.com/w40/cl.png", color:"#c0392b" },
  "México": { bandera:"https://flagcdn.com/w40/mx.png", color:"#27ae60" },
};

const CanalTag = ({ canal }) => { const cfg=getCanalCfg(canal); return <Tag label={`${cfg.icon} ${cfg.label}`} color={cfg.color}/>; };

const PaisFlag = ({ pais }) => {
  if(!pais) return null;
  const cfg=PAIS_CFG[pais];
  if(!cfg) return <span style={{fontSize:11,color:"#888"}}>{pais}</span>;
  return <img src={cfg.bandera} alt={pais} title={pais} style={{width:20,height:14,objectFit:"cover",borderRadius:2,display:"inline-block"}}/>;
};

const Spinner = () => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"center",padding:60}}>
    <div style={{width:32,height:32,border:"3px solid #e4e7ec",borderTopColor:"#1a3a6b",borderRadius:"50%",animation:"spin 1s linear infinite"}}/>
  </div>
);

const Modal = ({ title, onClose, children }) => (
  <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200}}>
    <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:14,padding:28,width:560,maxHeight:"90vh",overflow:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div style={{fontSize:16,fontWeight:900,color:"#1a1a1a",fontFamily:"'Outfit',sans-serif"}}>{title}</div>
        <button onClick={onClose} style={{background:"#eef2ff",border:"1px solid #dbeafe",color:"#666666",borderRadius:8,width:32,height:32,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
      </div>
      {children}
    </div>
  </div>
);

const Btn = ({ children, onClick, color="#3B82F6", outline=false, small=false }) => (
  <button onClick={onClick} style={{
    background:outline?"transparent":color, color:outline?color:"white",
    border:`1px solid ${color}`, borderRadius:8,
    padding:small?"5px 12px":"9px 18px", fontSize:small?11:12,
    cursor:"pointer", fontWeight:700, fontFamily:"'Outfit',sans-serif", transition:"all .2s"
  }}>{children}</button>
);

const Input = ({ value, onChange, placeholder, type="text", style={} }) => (
  <input type={type} value={value} onChange={onChange} placeholder={placeholder}
    style={{width:"100%",background:"#f0f2f5",color:"#1a1a1a",border:"1px solid #e4e7ec",
      borderRadius:8,padding:"9px 12px",fontSize:12,...style}}/>
);

const Textarea = ({ value, onChange, placeholder, rows=4 }) => (
  <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows}
    style={{width:"100%",background:"#f0f2f5",color:"#1a1a1a",border:"1px solid #e4e7ec",
      borderRadius:8,padding:"9px 12px",fontSize:12,resize:"vertical"}}/>
);

const Select = ({ value, onChange, children, style={} }) => (
  <select value={value} onChange={onChange}
    style={{width:"100%",background:"#f0f2f5",color:"#1a1a1a",border:"1px solid #e4e7ec",
      borderRadius:8,padding:"9px 12px",fontSize:12,cursor:"pointer",...style}}>
    {children}
  </select>
);

const Label = ({ children }) => (
  <div style={{fontSize:9,color:"#555555",fontWeight:800,letterSpacing:1,
    textTransform:"uppercase",marginBottom:6}}>{children}</div>
);

// ─── SECCIÓN: PLANTILLAS ──────────────────────────────────────────────────────
const PlantillasView = () => {
  const [plantillas, setPlantillas] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [modal, setModal]           = useState(false);
  const [editando, setEditando]     = useState(null);
  const [filtroCanal, setFiltroCanal] = useState("Todos");
  const [form, setForm] = useState({ nombre:"", canal:"WhatsApp", asunto:"", contenido:"", activa:true });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  const fetchPlantillas = async () => {
    setLoading(true);
    const data = await sb.from("plantillas").select("*", { order:"created_at.asc" });
    if (Array.isArray(data)) setPlantillas(data);
    setLoading(false);
  };

  useEffect(() => { fetchPlantillas(); }, []);

  const abrirNueva = () => {
    setEditando(null);
    setForm({ nombre:"", canal:"WhatsApp", asunto:"", contenido:"", activa:true });
    setModal(true);
  };

  const abrirEditar = (p) => {
    setEditando(p);
    setForm({ nombre:p.nombre, canal:p.canal, asunto:p.asunto||"", contenido:p.contenido, activa:p.activa });
    setModal(true);
  };

  const guardar = async () => {
    if (!form.nombre.trim() || !form.contenido.trim()) return;
    setSaving(true);
    try {
      if (editando) {
        await sb.from("plantillas").update({ ...form, updated_at: new Date().toISOString() }, `id=eq.${editando.id}`);
      } else {
        await sb.from("plantillas").insert({ ...form });
      }
      await fetchPlantillas();
      setModal(false);
      setSaved(true); setTimeout(()=>setSaved(false), 2000);
    } finally { setSaving(false); }
  };

  const eliminar = async (id) => {
    if (!confirm("¿Eliminar esta plantilla?")) return;
    await sb.from("plantillas").delete(`id=eq.${id}`);
    await fetchPlantillas();
  };

  const toggleActiva = async (p) => {
    await sb.from("plantillas").update({ activa:!p.activa }, `id=eq.${p.id}`);
    await fetchPlantillas();
  };

  const filtradas = filtroCanal==="Todos" ? plantillas : plantillas.filter(p=>p.canal===filtroCanal);

  const VARS = ["{nombre}","{empresa}","{telefono}","{zona}","{volumen}"];

  const canalColor = (c) => {
    const map = { WhatsApp:"#25D366", Email:"#EA4335", Facebook:"#1877F2", Instagram:"#E1306C", Todos:"#64748b" };
    return map[c] || "#64748b";
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:16,fontWeight:800,color:"#1a1a1a",fontFamily:"'Outfit',sans-serif"}}>
            Plantillas de Mensajes
          </div>
          <div style={{fontSize:11,color:"#555555",marginTop:2}}>
            Crea y gestiona plantillas para cada canal · Las variables se reemplazan automáticamente
          </div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {saved && <span style={{fontSize:11,color:"#10B981"}}>✓ Guardado</span>}
          <Btn onClick={abrirNueva}>+ Nueva plantilla</Btn>
        </div>
      </div>

      {/* Filtro canal */}
      <div style={{display:"flex",gap:8}}>
        {CANALES_PLANTILLA.map(c=>(
          <button key={c} onClick={()=>setFiltroCanal(c)}
            style={{padding:"6px 14px",borderRadius:20,border:`1px solid ${filtroCanal===c?canalColor(c):"#e4e7ec"}`,
              background:filtroCanal===c?canalColor(c)+"22":"none",
              color:filtroCanal===c?canalColor(c):"#475569",
              cursor:"pointer",fontSize:11,fontWeight:700,transition:"all .2s"}}>
            {c}
          </button>
        ))}
      </div>

      {/* Lista plantillas */}
      {loading ? <Spinner/> : (
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12}}>
          {filtradas.map(p=>{
            const color=canalColor(p.canal);
            return (
              <div key={p.id} style={{background:"#ffffff",border:`1px solid ${p.activa?color+"33":"#f4f5f7"}`,
                borderRadius:12,padding:16,opacity:p.activa?1:.6,transition:"all .2s"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                  <div>
                    <div style={{fontSize:13,fontWeight:800,color:"#1a1a1a"}}>{p.nombre}</div>
                    <div style={{marginTop:4}}>
                      <Tag label={p.canal} color={color}/>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:6,alignItems:"center"}}>
                    <button onClick={()=>toggleActiva(p)}
                      style={{background:p.activa?"#10B98122":"#f4f5f7",color:p.activa?"#10B981":"#475569",
                        border:`1px solid ${p.activa?"#10B98144":"#aaaaaa"}`,borderRadius:6,
                        padding:"3px 10px",fontSize:10,cursor:"pointer",fontWeight:700}}>
                      {p.activa?"Activa":"Inactiva"}
                    </button>
                  </div>
                </div>

                {p.asunto && (
                  <div style={{fontSize:11,color:"#555555",marginBottom:6}}>
                    <span style={{color:"#aaaaaa"}}>Asunto: </span>{p.asunto}
                  </div>
                )}

                <div style={{background:"#f0f2f5",borderRadius:8,padding:10,marginBottom:10,
                  fontSize:12,color:"#666666",lineHeight:1.6,
                  maxHeight:80,overflow:"hidden",textOverflow:"ellipsis"}}>
                  {p.contenido}
                </div>

                <div style={{display:"flex",gap:8}}>
                  <Btn onClick={()=>abrirEditar(p)} outline small>✏️ Editar</Btn>
                  <Btn onClick={()=>eliminar(p.id)} color="#EF4444" outline small>🗑 Eliminar</Btn>
                </div>
              </div>
            );
          })}

          {filtradas.length===0 && (
            <div style={{gridColumn:"1/-1",textAlign:"center",padding:40,color:"#aaaaaa",fontSize:13}}>
              No hay plantillas para este canal · Haz clic en "+ Nueva plantilla" para crear una
            </div>
          )}
        </div>
      )}

      {/* Variables disponibles */}
      <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:14}}>
        <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,marginBottom:8,textTransform:"uppercase"}}>
          Variables disponibles en plantillas
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {VARS.map(v=>(
            <span key={v} style={{background:"#f4f5f7",color:"#3B82F6",border:"1px solid #3B82F633",
              borderRadius:6,padding:"3px 10px",fontSize:11,fontFamily:"monospace"}}>{v}</span>
          ))}
        </div>
        <div style={{fontSize:10,color:"#aaaaaa",marginTop:6}}>
          Estas variables se reemplazan automáticamente con los datos del lead al enviar
        </div>
      </div>

      {/* Modal crear/editar */}
      {modal && (
        <Modal title={editando?"✏️ Editar plantilla":"➕ Nueva plantilla"} onClose={()=>setModal(false)}>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div>
              <Label>Nombre de la plantilla</Label>
              <Input value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}
                placeholder="Ej: Bienvenida WhatsApp"/>
            </div>

            <div>
              <Label>Canal</Label>
              <Select value={form.canal} onChange={e=>setForm(p=>({...p,canal:e.target.value}))}>
                {["WhatsApp","Email","Facebook","Instagram","Todos"].map(c=><option key={c}>{c}</option>)}
              </Select>
            </div>

            {form.canal==="Email" && (
              <div>
                <Label>Asunto del correo</Label>
                <Input value={form.asunto} onChange={e=>setForm(p=>({...p,asunto:e.target.value}))}
                  placeholder="Ej: Propuesta LogiFlow para {empresa}"/>
              </div>
            )}

            <div>
              <Label>Contenido del mensaje</Label>
              <Textarea value={form.contenido} onChange={e=>setForm(p=>({...p,contenido:e.target.value}))}
                placeholder={`Ej: Hola {nombre}! 👋 Somos LogiFlow...\n\nPuedes usar: ${VARS.join(", ")}`}
                rows={6}/>
              <div style={{display:"flex",gap:6,marginTop:6,flexWrap:"wrap"}}>
                {VARS.map(v=>(
                  <button key={v} onClick={()=>setForm(p=>({...p,contenido:p.contenido+v}))}
                    style={{background:"#f4f5f7",color:"#3B82F6",border:"1px solid #3B82F633",
                      borderRadius:6,padding:"3px 8px",fontSize:10,cursor:"pointer",fontFamily:"monospace"}}>
                    +{v}
                  </button>
                ))}
              </div>
            </div>

            <div style={{display:"flex",gap:8,marginTop:4}}>
              <Btn onClick={()=>setModal(false)} color="#475569" outline>Cancelar</Btn>
              <button onClick={guardar} disabled={saving}
                style={{flex:1,background:"#3B82F6",color:"white",border:"none",borderRadius:8,
                  padding:"10px",fontSize:12,cursor:"pointer",fontWeight:800,
                  fontFamily:"'Outfit',sans-serif",opacity:saving?.7:1}}>
                {saving?"Guardando...":editando?"💾 Guardar cambios":"✅ Crear plantilla"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── SECCIÓN: CONFIG SCORE ────────────────────────────────────────────────────
const ConfigScoreView = () => {
  const [dimensiones, setDimensiones]   = useState([]);
  const [loading, setLoading]           = useState(true);
  const [modalDim, setModalDim]         = useState(false);
  const [modalRegla, setModalRegla]     = useState(null);
  const [editandoDim, setEditandoDim]   = useState(null);
  const [formDim, setFormDim]           = useState({ nombre:"", dimension:"", descripcion:"" });
  const [formRegla, setFormRegla]       = useState({ etiqueta:"", palabras_clave:"", puntos:0 });
  const [editandoReglaIdx, setEditandoReglaIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  const fetchDimensiones = async () => {
    setLoading(true);
    const data = await sb.from("config_score").select("*", { order:"orden.asc" });
    if (Array.isArray(data)) setDimensiones(data);
    setLoading(false);
  };

  useEffect(() => { fetchDimensiones(); }, []);

  const totalPuntos = dimensiones.reduce((total, dim) => {
    if (!dim.activa) return total;
    return total + (dim.reglas||[]).reduce((a,r) => Math.max(a, r.puntos||0), 0);
  }, 0);

  // Guardar dimensión completa
  const guardarReglas = async (dim, nuevasReglas) => {
    setSaving(true);
    try {
      await sb.from("config_score").update({ reglas:nuevasReglas, updated_at:new Date().toISOString() }, `id=eq.${dim.id}`);
      await fetchDimensiones();
      setSaved(true); setTimeout(()=>setSaved(false),2000);
    } finally { setSaving(false); }
  };

  // Toggle activa
  const toggleDim = async (dim) => {
    await sb.from("config_score").update({ activa:!dim.activa }, `id=eq.${dim.id}`);
    await fetchDimensiones();
  };

  // Eliminar dimensión
  const eliminarDim = async (id) => {
    if (!confirm("¿Eliminar esta dimensión del score?")) return;
    await sb.from("config_score").delete(`id=eq.${id}`);
    await fetchDimensiones();
  };

  // Nueva dimensión
  const guardarDim = async () => {
    if (!formDim.nombre.trim()) return;
    setSaving(true);
    try {
      const orden = dimensiones.length + 1;
      if (editandoDim) {
        await sb.from("config_score").update({ nombre:formDim.nombre, descripcion:formDim.descripcion, updated_at:new Date().toISOString() }, `id=eq.${editandoDim.id}`);
      } else {
        await sb.from("config_score").insert({ dimension:formDim.dimension||formDim.nombre.toLowerCase().replace(/\s+/g,"_"), nombre:formDim.nombre, descripcion:formDim.descripcion, orden, reglas:[], activa:true });
      }
      await fetchDimensiones();
      setModalDim(false);
    } finally { setSaving(false); }
  };

  // Reglas
  const abrirRegla = (dim, idx=null) => {
    setModalRegla(dim);
    if (idx!==null) {
      const r = dim.reglas[idx];
      setFormRegla({ etiqueta:r.etiqueta, palabras_clave:(r.palabras_clave||[]).join(", "), puntos:r.puntos });
      setEditandoReglaIdx(idx);
    } else {
      setFormRegla({ etiqueta:"", palabras_clave:"", puntos:0 });
      setEditandoReglaIdx(null);
    }
  };

  const guardarRegla = async () => {
    const nuevaRegla = {
      etiqueta: formRegla.etiqueta,
      palabras_clave: formRegla.palabras_clave.split(",").map(s=>s.trim().toLowerCase()).filter(Boolean),
      puntos: parseInt(formRegla.puntos)||0,
    };
    const reglas = [...(modalRegla.reglas||[])];
    if (editandoReglaIdx!==null) reglas[editandoReglaIdx]=nuevaRegla;
    else reglas.push(nuevaRegla);
    await guardarReglas(modalRegla, reglas);
    setModalRegla(null);
  };

  const eliminarRegla = async (dim, idx) => {
    const reglas = dim.reglas.filter((_,i)=>i!==idx);
    await guardarReglas(dim, reglas);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>

      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:16,fontWeight:800,color:"#1a1a1a",fontFamily:"'Outfit',sans-serif"}}>
            Configuración del Score
          </div>
          <div style={{fontSize:11,color:"#555555",marginTop:2}}>
            Ajusta las dimensiones y puntajes · Los cambios aplican en el próximo cálculo de N8N
          </div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {saved && <span style={{fontSize:11,color:"#10B981"}}>✓ Guardado en Supabase</span>}
          <Btn onClick={()=>{ setEditandoDim(null); setFormDim({nombre:"",dimension:"",descripcion:""}); setModalDim(true); }}>
            + Nueva dimensión
          </Btn>
        </div>
      </div>

      {/* Score total estimado */}
      <div style={{background:"linear-gradient(135deg,#1a3a6b,#1a3a6b)",border:"1px solid #e4e7ec",
        borderRadius:12,padding:16,display:"flex",gap:20,alignItems:"center"}}>
        <div>
          <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,textTransform:"uppercase"}}>
            Puntaje máximo posible
          </div>
          <div style={{fontSize:40,fontWeight:900,color:getScoreColor(totalPuntos),fontFamily:"monospace"}}>
            {totalPuntos}
          </div>
        </div>
        <div style={{flex:1}}>
          <div style={{height:8,background:"#f4f5f7",borderRadius:4}}>
            <div style={{height:"100%",width:`${Math.min(totalPuntos,100)}%`,
              background:getScoreColor(totalPuntos),borderRadius:4,transition:"width .8s"}}/>
          </div>
          <div style={{fontSize:10,color:"#555555",marginTop:4}}>
            Umbrales: Lead Frío &lt;40 · Prospecto 41-70 · Candidato 71-85 · Lead Caliente &gt;86
          </div>
        </div>
      </div>

      {/* Dimensiones */}
      {loading ? <Spinner/> : (
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {dimensiones.map(dim=>{
            const maxPts = (dim.reglas||[]).reduce((a,r)=>Math.max(a,r.puntos||0),0);
            return (
              <div key={dim.id} style={{background:"#ffffff",border:`1px solid ${dim.activa?"#e4e7ec":"#f4f5f7"}`,
                borderRadius:12,overflow:"hidden",opacity:dim.activa?1:.5,transition:"all .2s"}}>

                {/* Header dimensión */}
                <div style={{padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",
                  borderBottom:"1px solid #f4f5f7"}}>
                  <div>
                    <div style={{fontSize:13,fontWeight:800,color:"#1a1a1a"}}>{dim.nombre}</div>
                    {dim.descripcion && <div style={{fontSize:11,color:"#555555",marginTop:2}}>{dim.descripcion}</div>}
                  </div>
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    <div style={{textAlign:"center"}}>
                      <div style={{fontSize:18,fontWeight:900,color:getScoreColor(maxPts),fontFamily:"monospace"}}>{maxPts}</div>
                      <div style={{fontSize:8,color:"#aaaaaa"}}>MAX PTS</div>
                    </div>
                    <button onClick={()=>toggleDim(dim)}
                      style={{background:dim.activa?"#10B98122":"#f4f5f7",color:dim.activa?"#10B981":"#475569",
                        border:`1px solid ${dim.activa?"#10B98144":"#aaaaaa"}`,borderRadius:6,
                        padding:"4px 10px",fontSize:10,cursor:"pointer",fontWeight:700}}>
                      {dim.activa?"Activa":"Inactiva"}
                    </button>
                    <Btn onClick={()=>abrirRegla(dim)} color="#3B82F6" outline small>+ Regla</Btn>
                    <Btn onClick={()=>eliminarDim(dim.id)} color="#EF4444" outline small>🗑</Btn>
                  </div>
                </div>

                {/* Reglas */}
                <div style={{padding:12,display:"flex",flexDirection:"column",gap:6}}>
                  {(dim.reglas||[]).map((regla,idx)=>(
                    <div key={idx} style={{display:"flex",alignItems:"center",gap:10,
                      background:"#f0f2f5",borderRadius:8,padding:"8px 12px"}}>
                      <div style={{flex:1}}>
                        <div style={{fontSize:12,color:"#1a1a1a",fontWeight:600}}>{regla.etiqueta}</div>
                        {regla.palabras_clave?.length>0 && (
                          <div style={{display:"flex",gap:4,marginTop:4,flexWrap:"wrap"}}>
                            {regla.palabras_clave.map(k=>(
                              <span key={k} style={{background:"#f4f5f7",color:"#888888",border:"1px solid #aaaaaa",
                                borderRadius:4,padding:"1px 6px",fontSize:9,fontFamily:"monospace"}}>{k}</span>
                            ))}
                          </div>
                        )}
                        {regla.palabras_clave?.length===0 && (
                          <div style={{fontSize:9,color:"#aaaaaa",marginTop:2}}>Sin palabras clave (condición por defecto)</div>
                        )}
                      </div>
                      <div style={{display:"flex",gap:8,alignItems:"center"}}>
                        <div style={{textAlign:"center",minWidth:40}}>
                          <div style={{fontSize:16,fontWeight:900,color:getScoreColor(regla.puntos),fontFamily:"monospace"}}>
                            +{regla.puntos}
                          </div>
                          <div style={{fontSize:8,color:"#aaaaaa"}}>PTS</div>
                        </div>
                        <Btn onClick={()=>abrirRegla(dim,idx)} color="#F59E0B" outline small>✏️</Btn>
                        <Btn onClick={()=>eliminarRegla(dim,idx)} color="#EF4444" outline small>×</Btn>
                      </div>
                    </div>
                  ))}
                  {(dim.reglas||[]).length===0 && (
                    <div style={{textAlign:"center",color:"#aaaaaa",fontSize:11,padding:10}}>
                      Sin reglas · Haz clic en "+ Regla" para agregar
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal nueva dimensión */}
      {modalDim && (
        <Modal title={editandoDim?"Editar dimensión":"Nueva dimensión"} onClose={()=>setModalDim(false)}>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div>
              <Label>Nombre</Label>
              <Input value={formDim.nombre} onChange={e=>setFormDim(p=>({...p,nombre:e.target.value}))}
                placeholder="Ej: Tipo de Vehículo"/>
            </div>
            <div>
              <Label>Descripción (opcional)</Label>
              <Input value={formDim.descripcion} onChange={e=>setFormDim(p=>({...p,descripcion:e.target.value}))}
                placeholder="Ej: Tipo de vehículo que necesita el prospecto"/>
            </div>
            <div style={{display:"flex",gap:8}}>
              <Btn onClick={()=>setModalDim(false)} color="#475569" outline>Cancelar</Btn>
              <button onClick={guardarDim} disabled={saving}
                style={{flex:1,background:"#3B82F6",color:"white",border:"none",borderRadius:8,
                  padding:"10px",fontSize:12,cursor:"pointer",fontWeight:800,
                  fontFamily:"'Outfit',sans-serif"}}>
                {saving?"Guardando...":"✅ Crear dimensión"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal nueva/editar regla */}
      {modalRegla && (
        <Modal title={editandoReglaIdx!==null?"Editar regla":"Nueva regla"} onClose={()=>setModalRegla(null)}>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div style={{background:"#f0f2f5",borderRadius:8,padding:10,fontSize:11,color:"#555555"}}>
              Dimensión: <span style={{color:"#1a1a1a",fontWeight:700}}>{modalRegla.nombre}</span>
            </div>
            <div>
              <Label>Etiqueta de la regla</Label>
              <Input value={formRegla.etiqueta} onChange={e=>setFormRegla(p=>({...p,etiqueta:e.target.value}))}
                placeholder="Ej: Zona principal"/>
            </div>
            <div>
              <Label>Palabras clave (separadas por coma)</Label>
              <Input value={formRegla.palabras_clave} onChange={e=>setFormRegla(p=>({...p,palabras_clave:e.target.value}))}
                placeholder="Ej: santiago, providencia, las condes"/>
              <div style={{fontSize:9,color:"#aaaaaa",marginTop:4}}>
                Déjalo vacío para que sea la condición por defecto (cuando no coincide ninguna otra)
              </div>
            </div>
            <div>
              <Label>Puntos a otorgar</Label>
              <Input value={formRegla.puntos} onChange={e=>setFormRegla(p=>({...p,puntos:e.target.value}))}
                type="number" placeholder="Ej: 15"/>
            </div>
            <div style={{display:"flex",gap:8}}>
              <Btn onClick={()=>setModalRegla(null)} color="#475569" outline>Cancelar</Btn>
              <button onClick={guardarRegla} disabled={saving}
                style={{flex:1,background:"#3B82F6",color:"white",border:"none",borderRadius:8,
                  padding:"10px",fontSize:12,cursor:"pointer",fontWeight:800,
                  fontFamily:"'Outfit',sans-serif"}}>
                {saving?"Guardando...":"✅ Guardar regla"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── LEAD CARD ────────────────────────────────────────────────────────────────
const LeadCard = ({ lead, onSelect }) => {
  const cfg=ETAPA_CFG[lead.etapa]||{color:"#888888"};
  // Tiene pregunta sin responder si llegó pregunta del prospecto pero el analista aún no contestó
  const tienePreguntaPendiente = !!(lead.preguntas_prospecto && lead.preguntas_prospecto.trim()) && !lead.respuesta_analista_preguntas;
  return (
    <div onClick={()=>onSelect(lead)}
      style={{
        background: tienePreguntaPendiente ? "#fffbeb" : "#ffffff",
        border:"1px solid #e4e7ec",
        borderLeft: tienePreguntaPendiente ? "4px solid #F47B20" : "1px solid #e4e7ec",
        borderRadius:10,
        padding:12,
        cursor:"grab",
        transition:"all .2s",
        userSelect:"none",
        boxShadow: tienePreguntaPendiente ? "0 0 0 1px #fde6c8" : "none"
      }}
      onMouseEnter={e=>{e.currentTarget.style.borderTopColor=cfg.color;e.currentTarget.style.borderRightColor=cfg.color;e.currentTarget.style.borderBottomColor=cfg.color;e.currentTarget.style.transform="translateY(-2px)";}}
      onMouseLeave={e=>{e.currentTarget.style.borderTopColor="#e4e7ec";e.currentTarget.style.borderRightColor="#e4e7ec";e.currentTarget.style.borderBottomColor="#e4e7ec";e.currentTarget.style.transform="translateY(0)";}}>
      {tienePreguntaPendiente&&(
        <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:8,padding:"3px 8px",background:"#F47B20",borderRadius:6,fontSize:9,fontWeight:800,color:"#ffffff",letterSpacing:.5,textTransform:"uppercase",width:"fit-content"}}>
          <span>❓</span><span>Pregunta pendiente</span>
        </div>
      )}
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:7}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:12,fontWeight:700,color:"#1a1a1a",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{lead.nombre||"Sin nombre"}</div>
          <div style={{fontSize:10,color:"#555555",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{lead.empresa||"Sin empresa"}</div>
        </div>
        <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:3}}>
          <ScoreDot score={lead.score} clasificacion={lead.clasificacion}/>
          {lead.pais&&<PaisFlag pais={lead.pais}/>}
        </div>
      </div>
      <div style={{marginBottom:6}}><CanalTag canal={lead.canal}/></div>
      {lead.volumen&&<div style={{fontSize:10,color:"#555555"}}>📦 {lead.volumen}</div>}
      {lead.docs_total>0&&!["Proceso Interno de Certificaciones","Postulante Aprobado"].includes(lead.etapa)&&(
        <div style={{fontSize:10,fontWeight:700,color:lead.docs_cargados>=lead.docs_total?"#17704A":"#B5520B"}}>📎 Documentos {lead.docs_cargados||0} de {lead.docs_total}</div>
      )}
      {lead.motivo_no_calificado&&<div style={{fontSize:10,color:"#555555"}}>Motivo: {lead.motivo_no_calificado}</div>}
      {lead.wa_no_entregado&&(
        <div style={{display:"inline-block",marginTop:4,padding:"2px 6px",background:"#FDECEA",color:"#C0392B",borderRadius:5,fontSize:9,fontWeight:800}}>⚠ WhatsApp no entregado</div>
      )}
      <div style={{fontSize:10,color:"#aaaaaa",marginTop:3}}>⏱ {formatFecha(lead.updated_at)}</div>
      {lead.clasificacion&&(
        <div style={{marginTop:6}}>
          <Tag label={`${lead.emoji||""} ${lead.clasificacion}`}
            color={lead.clasificacion?.includes("Caliente")?"#EF4444":lead.clasificacion?.includes("Candidato")?"#F59E0B":"#F97316"}/>
        </div>
      )}
    </div>
  );
};

const KanbanCol = ({ etapa, leads, onSelect }) => {
  const cfg=ETAPA_CFG[etapa]||{color:"#888888",icon:"•"};
  return (
    <div style={{width:ETAPAS_CIERRE.includes(etapa)?280:etapa==="Nuevo Lead"?160:245,flexShrink:0,display:"flex",flexDirection:"column",height:"100%"}}
>
      <div style={{padding:"8px 12px",background:"#ffffff",borderRadius:"10px 10px 0 0",flexShrink:0,
        borderBottom:`2px solid ${cfg.color}`,
        display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:10,fontWeight:800,color:cfg.color,textTransform:"uppercase",letterSpacing:1}}>{cfg.icon} {etapa}</span>
        <span style={{fontSize:10,fontWeight:800,background:cfg.color+"22",color:cfg.color,padding:"2px 8px",borderRadius:20}}>{leads.length}</span>
      </div>
      <div style={{flex:1,overflowY:"auto",background:"#f0f2f5",borderRadius:"0 0 10px 10px",
        padding:8,display:"flex",flexDirection:"column",gap:7,minHeight:120,
        border:"1px solid transparent"}}>
        {leads.map(lead=><LeadCard key={lead.id} lead={lead} onSelect={onSelect}/>)}
        {leads.length===0&&(
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",
            color:"#888888",fontSize:12,minHeight:80}}>
            {"Sin leads"}
          </div>
        )}
      </div>
    </div>
  );
};

const Pipeline = ({ leads, onSelect, onEtapaChange }) => {
  const normalizarEtapa=(e)=>{
    if(!e) return "Nuevo Lead";
    const mapa={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};
    return mapa[e.toLowerCase().trim()]||e;
  };
  const lpe=(etapa)=>leads.filter(l=>normalizarEtapa(l.etapa)===etapa);
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <div style={{fontSize:10,color:"#aaaaaa",textAlign:"center",padding:"4px 0 8px",flexShrink:0}}>
        Clic en una tarjeta para ver su detalle · las etapas de certificación avanzan solas
      </div>
      <div style={{flex:1,overflowX:"auto",overflowY:"hidden"}}>
        <div style={{display:"flex",gap:10,minWidth:"fit-content",height:"100%"}}>
          {ETAPAS_PIPELINE.map(e=><KanbanCol key={e} etapa={e} leads={lpe(e)} onSelect={onSelect}/>)}
          <div style={{width:2,background:"linear-gradient(to bottom,transparent,#aaaaaa,transparent)",borderRadius:4,flexShrink:0,margin:"0 4px"}}/>
          {ETAPAS_CIERRE.map(e=><KanbanCol key={e} etapa={e} leads={lpe(e)} onSelect={onSelect}/>)}
        </div>
      </div>
    </div>
  );
};

// ─── KPIs ─────────────────────────────────────────────────────────────────────
const KPIsView = ({ leads }) => {
  const [descargando,setDescargando]=useState(false);
  const reporteRef=useRef(null);
  const norm=(e)=>{if(!e)return"Nuevo Lead";const m={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};return m[e.toLowerCase().trim()]||e;};

  const descargarPDF=async()=>{
    if(!reporteRef.current) return;
    setDescargando(true);
    try {
      if(!window.html2canvas){const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";document.head.appendChild(s);await new Promise(r=>s.onload=r);}
      if(!window.jspdf){const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";document.head.appendChild(s);await new Promise(r=>s.onload=r);}
      const canvas=await window.html2canvas(reporteRef.current,{scale:2,backgroundColor:"#f0f2f5",useCORS:true});
      const imgData=canvas.toDataURL("image/png");
      const {jsPDF}=window.jspdf;
      const pdf=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
      const pdfW=pdf.internal.pageSize.getWidth();
      const pdfH=(canvas.height*pdfW)/canvas.width;
      pdf.addImage(imgData,"PNG",0,0,pdfW,pdfH);
      pdf.save(`BigTicket_KPIs_Generales_${new Date().toLocaleDateString("es-CL").replace(/\//g,"-")}.pdf`);
    } catch(e){alert("Error generando PDF: "+e.message);}
    finally{setDescargando(false);}
  };

  const ganados=leads.filter(l=>norm(l.etapa)==="Postulante Aprobado"),perdidos=leads.filter(l=>norm(l.etapa)==="Postulante No Calificado");
  const cerrados=ganados.length+perdidos.length;
  const tasaCierre=cerrados>0?Math.round((ganados.length/cerrados)*100):0;
  const tiempos=ganados.map(l=>diasEntre(l.created_at,l.updated_at)).filter(d=>d!==null);
  const tiempoPromedio=tiempos.length?Math.round(tiempos.reduce((a,b)=>a+b,0)/tiempos.length):null;
  const canales={};
  leads.forEach(l=>{const c=(l.fuente_contacto||l.canal||"desconocido").toLowerCase();if(!canales[c])canales[c]={total:0,ganados:0};canales[c].total++;if(norm(l.etapa)==="Postulante Aprobado")canales[c].ganados++;});
  const canalStats=Object.entries(canales).map(([canal,d])=>({canal,total:d.total,ganados:d.ganados,eficacia:d.total>0?Math.round((d.ganados/d.total)*100):0})).sort((a,b)=>b.eficacia-a.eficacia);
  const canalEficaz=canalStats[0],canalMenos=canalStats[canalStats.length-1],canalVol=[...canalStats].sort((a,b)=>b.total-a.total)[0];
  const scoreEtapa=ETAPAS_TODAS.map(e=>{const ls=leads.filter(l=>norm(l.etapa)===e);return{etapa:e,score:ls.length?Math.round(ls.reduce((a,l)=>a+(l.score||0),0)/ls.length):0,count:ls.length};}).filter(e=>e.count>0);
  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}} ref={reporteRef}>
      <div style={{display:"flex",justifyContent:"flex-end"}}>
        <button onClick={descargarPDF} disabled={descargando}
          style={{background:"#1a3a6b",color:"white",border:"none",borderRadius:8,padding:"9px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif",opacity:descargando?0.6:1}}>
          {descargando?"Generando...":"⬇ Descargar PDF"}
        </button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        {[["✅","Tasa de cierre",`${tasaCierre}%`,"#10B981",`${ganados.length} postulantes aprobados de ${cerrados}`],["⏱","Tiempo promedio",tiempoPromedio!==null?`${tiempoPromedio}d`:"—","#3B82F6","Días lead→Postulante Aprobado"],["📝","Postulantes Aprobados",ganados.length,"#10B981",`${perdidos.length} no calificados`],["🚫","Postulantes No Calificados",perdidos.length,"#EF4444",`${cerrados>0?Math.round((perdidos.length/cerrados)*100):0}% del total cerrado`]].map(([icon,label,val,color,sub])=>(
          <div key={label} style={{background:"#ffffff",border:`1px solid ${color}22`,borderRadius:12,padding:16}}>
            <div style={{fontSize:22}}>{icon}</div>
            <div style={{fontSize:28,fontWeight:900,color,fontFamily:"monospace",marginTop:6}}>{val}</div>
            <div style={{fontSize:11,color:"#555555",fontWeight:700,marginTop:2}}>{label}</div>
            <div style={{fontSize:10,color:"#aaaaaa",marginTop:3}}>{sub}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
        {[["🏆","Canal más eficaz",canalEficaz,"#10B981"],["⚠️","Canal menos eficaz",canalMenos,"#EF4444"],["📊","Mayor volumen",canalVol,"#3B82F6"]].map(([icon,label,canal,color])=>{
          if(!canal)return null;
          const cfg=getCanalCfg(canal.canal);
          return(
            <div key={label} style={{background:"#ffffff",border:`1px solid ${color}22`,borderRadius:12,padding:16}}>
              <div style={{fontSize:11,fontWeight:800,color:"#555555",letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>{icon} {label}</div>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                <span style={{fontSize:24}}>{cfg.icon}</span>
                <div><div style={{fontSize:16,fontWeight:800,color:cfg.color}}>{cfg.label}</div><div style={{fontSize:11,color:"#555555"}}>{canal.total} leads</div></div>
              </div>
              <div style={{display:"flex",gap:16}}>
                <div style={{textAlign:"center"}}><div style={{fontSize:22,fontWeight:900,color,fontFamily:"monospace"}}>{canal.eficacia}%</div><div style={{fontSize:9,color:"#555555"}}>EFICACIA</div></div>
                <div style={{textAlign:"center"}}><div style={{fontSize:22,fontWeight:900,color:"#10B981",fontFamily:"monospace"}}>{canal.ganados}</div><div style={{fontSize:9,color:"#555555"}}>FIRMADOS</div></div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
        <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Tasa de conversión por canal</div>
        {canalStats.map(({canal,total,ganados:g,eficacia})=>{const cfg=getCanalCfg(canal);return(
          <div key={canal} style={{marginBottom:12}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:12,color:"#666666"}}>{cfg.icon} {cfg.label}</span>
              <div style={{display:"flex",gap:12}}><span style={{fontSize:10,color:"#555555"}}>{total} leads · {g} firmados</span><span style={{fontSize:12,fontWeight:800,color:cfg.color}}>{eficacia}%</span></div>
            </div>
            <div style={{height:6,background:"#f4f5f7",borderRadius:4}}><div style={{height:"100%",width:`${eficacia}%`,background:cfg.color,borderRadius:4,transition:"width .8s ease"}}/></div>
          </div>
        );})}
      </div>
      <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
        <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Score promedio por etapa</div>
        {scoreEtapa.map(({etapa,score,count})=>{const cfg=ETAPA_CFG[etapa]||{color:"#888888",icon:"•"};return(
          <div key={etapa} style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
            <div style={{width:150,fontSize:11,color:"#888888",flexShrink:0}}>{cfg.icon} {etapa}</div>
            <div style={{flex:1,height:6,background:"#f4f5f7",borderRadius:4}}><div style={{height:"100%",width:`${score}%`,background:getScoreColor(score),borderRadius:4,transition:"width .8s ease"}}/></div>
            <div style={{width:65,display:"flex",justifyContent:"space-between",flexShrink:0}}>
              <span style={{fontSize:12,fontWeight:800,color:getScoreColor(score),fontFamily:"monospace"}}>{score}</span>
              <span style={{fontSize:10,color:"#aaaaaa"}}>({count})</span>
            </div>
          </div>
        );})}
      </div>
    </div>
  );
};

// ─── TIMELINE VIEW ────────────────────────────────────────────────────────────
const TimelineView = ({ lead }) => {
  const [historial,setHistorial]=useState([]);
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    const fetch=async()=>{
      const data=await sb.from("lead_historial").select("*",{filter:`lead_id=eq.${lead.id}`,order:"created_at.asc"});
      if(Array.isArray(data)) setHistorial(data);
      setLoading(false);
    };
    fetch();
  },[lead.id]);

  const eventos=[
    {icon:"🎯",label:`Captado vía ${lead.fuente_contacto||lead.canal||"desconocido"}`,fecha:lead.created_at,color:"#3B82F6"},
    lead.score>0&&{icon:"⭐",label:`Score calculado: ${lead.score} pts → ${lead.clasificacion||""}`,fecha:lead.created_at,color:getScoreColor(lead.score)},
    ...historial.map(h=>({
      icon:ETAPA_CFG[h.etapa_nueva]?.icon||"📊",
      label:`Cambio de etapa: ${h.etapa_anterior} → ${h.etapa_nueva}`,
      fecha:h.created_at,
      color:ETAPA_CFG[h.etapa_nueva]?.color||"#64748b"
    }))
  ].filter(Boolean).sort((a,b)=>new Date(a.fecha)-new Date(b.fecha));

  return(
    <div style={{display:"flex",flexDirection:"column",gap:0}}>
      <div style={{fontSize:10,fontWeight:800,color:"#aac3e8",letterSpacing:1,marginBottom:12,textTransform:"uppercase"}}>Historia del lead</div>
      {loading?<div style={{color:"#aac3e8",fontSize:12}}>Cargando historial...</div>:(
        <div style={{position:"relative"}}>
          <div style={{position:"absolute",left:15,top:0,bottom:0,width:2,background:"#ffffff30"}}/>
          {eventos.map((ev,i)=>(
            <div key={i} style={{display:"flex",gap:14,paddingBottom:16,position:"relative"}}>
              <div style={{width:32,height:32,borderRadius:"50%",border:`2px solid ${ev.color}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,zIndex:1,background:"#1a3a6b"}}>
                {ev.icon}
              </div>
              <div style={{flex:1,paddingTop:4}}>
                <div style={{fontSize:12,fontWeight:700,color:"#ffffff",lineHeight:1.4}}>{ev.label}</div>
                <div style={{fontSize:10,color:"#aac3e8",marginTop:3}}>{formatFecha(ev.fecha)}</div>
              </div>
            </div>
          ))}
          {eventos.length===0&&<div style={{color:"#aac3e8",fontSize:12,paddingLeft:46}}>Sin movimientos aún</div>}
        </div>
      )}
    </div>
  );
};

// ─── PANEL DETALLE ────────────────────────────────────────────────────────────
const IMAGENES_VEHICULO_CRM = {
  "Small Van":         "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=320&h=213&fit=crop&auto=format",
  "Large Van":         "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=320&h=213&fit=crop&auto=format",
  "Small + Large Van": "https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=320&h=213&fit=crop&auto=format",
  "Extra Van":         "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=320&h=213&fit=crop&auto=format",
  "Furgón":            "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=320&h=213&fit=crop&auto=format",
};

const LeadPanel = ({ lead, onClose, onUpdate, onEtapaChangeRequest, onDeleteRequest }) => {
  const [tab,setTab]=useState("info");
  const [etapa,setEtapa]=useState(lead.etapa||"Nuevo Lead");
  const [saving,setSaving]=useState(false);
  const [saved,setSaved]=useState(false);
  const [respuestas,setRespuestas]=useState([]);
  // Comentarios CRM (analista)
  const [comentarios,setComentarios]=useState(lead.comentarios_crm||"");
  const [savingComentarios,setSavingComentarios]=useState(false);
  const [savedComentarios,setSavedComentarios]=useState(false);
  // Respuesta del analista a las preguntas del prospecto (envío por WhatsApp via N8N)
  // Links que el analista suele necesitar al responder: la propuesta de ESTE
  // candidato y el formulario de incorporación.
  const URL_PORTAL_BASE = "https://bigticket-portal.vercel.app";
  const linkPropuesta = `${URL_PORTAL_BASE}?lead=${lead.id}&propuesta=1`;
  const linkFormulario = `${URL_PORTAL_BASE}?onboarding=1`;
  const [copiadoLink,setCopiadoLink]=useState(null);
  const copiarLink=(cual,url)=>{
    navigator.clipboard?.writeText(url);
    setCopiadoLink(cual);
    setTimeout(()=>setCopiadoLink(null),1800);
  };

  // Reenvío de la propuesta por WhatsApp: dispara el mismo webhook que usa
  // el portal al postular, así que pasa por la normalización del teléfono
  // del flujo 04 (521 + 10 dígitos en México).
  const [reenviando,setReenviando]=useState(false);
  const reenviarPropuesta=async()=>{
    const dig=String(lead.telefono||"").replace(/\D/g,"");
    const esCL=String(lead.pais||"").toLowerCase().includes("chi");
    const largo=esCL?8:10;
    if(dig.length<largo){
      alert(`El teléfono de este lead está incompleto: "${lead.telefono||"vacío"}".\n\nSe necesitan ${largo} dígitos. Corrígelo antes de reenviar.`);
      return;
    }
    if(!confirm(`¿Reenviar la propuesta a ${lead.nombre}?\n\nWhatsApp: ${(esCL?"+569":"+521")+dig.slice(-largo)}\n\nLe llegará la plantilla con el link de su propuesta.`))return;
    setReenviando(true);
    try{
      const resp=await fetch("https://bigticket2026.app.n8n.cloud/webhook/propuesta-enviada",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          nombre:lead.nombre, telefono:lead.telefono, pais:lead.pais||"México",
          campana_nombre:lead.origen||"Postulación libre",
          clasificacion:lead.clasificacion, lead_id:lead.id,
        }),
      });
      if(!resp.ok)throw new Error("el servicio de WhatsApp no respondió ("+resp.status+")");
      alert("📲 Propuesta reenviada.\n\nEl mensaje sale en unos 30 segundos (el flujo tiene una espera).\nSi no llega, revisa la ejecución del flujo 04 en n8n.");
    }catch(e){ alert("No se pudo reenviar: "+e.message); }
    finally{ setReenviando(false); }
  };

  const [respuestaAnalista,setRespuestaAnalista]=useState(lead.respuesta_analista_preguntas||"");
  const [enviandoRespuesta,setEnviandoRespuesta]=useState(false);
  const [respuestaEnviada,setRespuestaEnviada]=useState(!!lead.respuesta_analista_preguntas);

  useEffect(()=>{ setEtapa(lead.etapa||"Nuevo Lead"); },[lead.etapa]);
  useEffect(()=>{ setComentarios(lead.comentarios_crm||""); },[lead.id, lead.comentarios_crm]);
  useEffect(()=>{
    setRespuestaAnalista(lead.respuesta_analista_preguntas||"");
    setRespuestaEnviada(!!lead.respuesta_analista_preguntas);
  },[lead.id, lead.respuesta_analista_preguntas]);

  const handleEnviarRespuestaWhatsApp=async()=>{
    if(!respuestaAnalista.trim()){
      alert("Escribe una respuesta antes de enviar");
      return;
    }
    if(!lead.telefono){
      alert("Este lead no tiene teléfono registrado");
      return;
    }
    if(!confirm("¿Confirmas el envío de esta respuesta por WhatsApp al lead?\n\nLlegará desde el número oficial de Bigticket usando una plantilla aprobada por Meta.")) return;

    setEnviandoRespuesta(true);
    try{
      // Usar el teléfono tal cual viene de Supabase. Solo limpiamos caracteres no numéricos
      const tel=String(lead.telefono).replace(/\D/g,"");

      // 2) Obtener nombre de campaña si tiene
      let campanaNombre="Postulación libre";
      if(lead.campana_id){
        const {data:c}=await supabase.from("campanas").select("nombre").eq("id",lead.campana_id).single();
        if(c?.nombre) campanaNombre=c.nombre;
      }

      // 3) Disparar webhook N8N (envía por WhatsApp con plantilla)
      const webhookUrl="https://bigticket2026.app.n8n.cloud/webhook/respuesta-pregunta-lead";
      const payload={
        lead_id: lead.id,
        telefono: tel,
        nombre: lead.nombre||"",
        campana_nombre: campanaNombre,
        preguntas: lead.preguntas_prospecto||"",
        respuesta: respuestaAnalista.trim()
      };

      await fetch(webhookUrl,{
        method:"POST",
        mode:"no-cors",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(payload)
      });

      // 4) Guardar en Supabase para trazabilidad
      const ahora=new Date().toISOString();
      const {error}=await supabase.from("leads").update({
        respuesta_analista_preguntas: respuestaAnalista.trim(),
        respuesta_analista_fecha: ahora,
        updated_at: ahora
      }).eq("id",lead.id);
      if(error) throw error;

      // 5) Registrar en historial
      await supabase.from("lead_historial").insert({
        lead_id: lead.id,
        etapa_anterior: lead.etapa,
        etapa_nueva: lead.etapa,
        comentario: "📨 Respuesta enviada por WhatsApp al prospecto"
      });

      setRespuestaEnviada(true);
      onUpdate&&onUpdate({...lead, respuesta_analista_preguntas: respuestaAnalista.trim(), respuesta_analista_fecha: ahora});
      alert("✅ Respuesta enviada por WhatsApp\n\nEl mensaje fue disparado al webhook de N8N usando la plantilla oficial de Meta.");
    }catch(e){
      console.error("Error enviando respuesta:",e);
      alert("⚠️ Error al enviar: "+(e.message||"webhook no disponible"));
    }finally{
      setEnviandoRespuesta(false);
    }
  };

  const handleGuardarComentarios=async()=>{
    setSavingComentarios(true);
    setSavedComentarios(false);
    const {error}=await supabase.from("leads").update({comentarios_crm:comentarios, updated_at:new Date().toISOString()}).eq("id",lead.id);
    setSavingComentarios(false);
    if(error){
      console.log("Error guardando comentarios:", error.message);
      alert("Error al guardar comentarios: "+error.message);
      return;
    }
    setSavedComentarios(true);
    onUpdate&&onUpdate({...lead, comentarios_crm:comentarios});
    setTimeout(()=>setSavedComentarios(false), 2500);
  };

  useEffect(()=>{
    const fetchResp=async()=>{
      const {data,error}=await supabase.from("lead_respuestas").select("*").eq("lead_id",lead.id).order("created_at");
      if(error) console.log("Error lead_respuestas:", error.message);
      if(Array.isArray(data)) setRespuestas(data);
    };
    fetchResp();
  },[lead.id]);

  const etapaCfg=ETAPA_CFG[etapa]||{color:"#888888"};
  const scoreColor=getScoreColor(lead.score||0, lead.clasificacion);
  return (
    <div style={{position:"fixed",top:0,right:0,width:480,height:"100vh",background:"#1a3a6b",borderLeft:"1px solid #e4e7ec",display:"flex",flexDirection:"column",zIndex:100,boxShadow:"-30px 0 80px rgba(0,0,0,.7)"}}>
      <div style={{padding:"18px 20px",background:"linear-gradient(135deg,#0f1f3d,#1a3a6b)",borderBottom:"1px solid #e4e7ec",flexShrink:0}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div style={{flex:1}}>
            <div style={{fontSize:18,fontWeight:800,color:"#ffffff"}}>{lead.nombre||"Sin nombre"}</div>
            <div style={{fontSize:12,color:"#aac3e8",marginTop:2}}>{lead.cargo?`${lead.cargo} · `:""}{lead.empresa||"Sin empresa"}</div>
            <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
              <CanalTag canal={lead.fuente_contacto||lead.canal}/>
              {lead.pais&&<div style={{display:"flex",alignItems:"center",gap:4,background:"#f0f2f5",borderRadius:20,padding:"2px 8px"}}><PaisFlag pais={lead.pais}/><span style={{fontSize:10,fontWeight:700,color:"#555"}}>{lead.pais}</span></div>}
              {lead.clasificacion&&<Tag label={`${lead.emoji||""} ${lead.clasificacion}`} color={lead.clasificacion?.includes("Caliente")?"#EF4444":lead.clasificacion?.includes("Candidato")?"#F59E0B":"#F97316"}/>}
              {lead.tag_reactivacion&&<Tag label={`⏸️ ${lead.tag_reactivacion.replace("pausado_","Pausado: ").replace("_"," ")}`} color="#6B7280"/>}
              {lead.ultimo_recontacto_momento&&!lead.tag_reactivacion&&<Tag label={`🔄 ${lead.ultimo_recontacto_momento}`} color="#8B5CF6"/>}
            </div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <ScoreDot score={lead.score} clasificacion={lead.clasificacion}/>
            <button onClick={()=>onDeleteRequest&&onDeleteRequest(lead)} title="Eliminar tarjeta" style={{background:"#fee2e2",border:"1px solid #fecaca",color:"#DC2626",borderRadius:8,width:32,height:32,cursor:"pointer",fontSize:15,display:"flex",alignItems:"center",justifyContent:"center"}}>🗑</button>
            <button onClick={onClose} style={{background:"#eef2ff",border:"1px solid #dbeafe",color:"#666666",borderRadius:8,width:32,height:32,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
          </div>
        </div>
        <div style={{marginTop:12,display:"flex",gap:8,alignItems:"center"}}>
          {/* Etapas comerciales: se registran aquí. Etapas de proceso: solo lectura. */}
          {(TRANSICIONES_MANUALES[etapa]||[]).length>0 ? (
            <select value={etapa} onChange={e=>onEtapaChangeRequest&&onEtapaChangeRequest(lead,e.target.value)}
              style={{flex:1,background:"#ffffff",color:etapaCfg.color,border:`1px solid ${etapaCfg.color}44`,borderRadius:8,padding:"7px 12px",fontSize:12,cursor:"pointer",fontWeight:600}}>
              <option value={etapa}>{etapa}</option>
              {TRANSICIONES_MANUALES[etapa].map(e=><option key={e} value={e}>→ {e}</option>)}
            </select>
          ) : (
            <div title={ETAPA_AUTOMATICA[etapa]||"Etapa controlada por el proceso"}
              style={{flex:1,background:"#ffffff",color:etapaCfg.color,border:`1px solid ${etapaCfg.color}44`,borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:11}}>🔒</span> {etapa}
            </div>
          )}
          {saving&&<span style={{fontSize:10,color:"#3B82F6"}}>Guardando...</span>}
          {saved&&<span style={{fontSize:10,color:"#10B981"}}>✓ Guardado</span>}
        </div>
        {ETAPA_AUTOMATICA[etapa]&&(
          <div style={{marginTop:6,fontSize:10,color:"#cbd5e1"}}>🔒 {ETAPA_AUTOMATICA[etapa]}</div>
        )}

      </div>
      <div style={{display:"flex",background:"#1a3a6b",borderBottom:"1px solid #e4e7ec",flexShrink:0}}>
        {[["info","📋 Datos"],["score","⭐ Score"],["timeline","🕐 Historial"],["postulacion","📝 Información"],["comentarios","💬 Comentarios"],["preguntas","❓ Preguntas Prospecto"]].map(([id,label])=>(
          <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"10px 4px",background:"none",border:"none",borderBottom:tab===id?"2px solid #3B82F6":"2px solid transparent",color:tab===id?"#FFFFFF":"#E8EAED",fontSize:10,fontWeight:700,cursor:"pointer",letterSpacing:.3,lineHeight:1.2}}>{label}</button>
        ))}
      </div>
      <div style={{flex:1,overflow:"auto",padding:16}}>
        {tab==="info"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{background:"#fff8ef",border:"1px solid #fcd9b6",borderRadius:10,padding:14}}>
              <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:200}}>
                  <div style={{fontSize:12.5,fontWeight:800,color:"#b45309"}}>📲 Reenviar propuesta por WhatsApp</div>
                  <div style={{fontSize:11.5,color:"#8a6d3b",lineHeight:1.5}}>
                    Vuelve a enviarle la plantilla con el link de su propuesta.
                  </div>
                  <div style={{fontSize:11,color:"#98a2b3",marginTop:3,fontFamily:"monospace"}}>
                    {lead.telefono||"— sin teléfono —"}
                  </div>
                </div>
                <button onClick={reenviarPropuesta} disabled={reenviando}
                  style={{background:"#F47B20",color:"#fff",border:"none",borderRadius:9,padding:"11px 18px",
                    fontSize:12.5,fontWeight:800,cursor:reenviando?"wait":"pointer",opacity:reenviando?0.6:1,whiteSpace:"nowrap"}}>
                  {reenviando?"Enviando…":"📲 Reenviar propuesta"}
                </button>
              </div>
            </div>

            <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:10,padding:14}}>
              <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,marginBottom:10,textTransform:"uppercase"}}>Datos de contacto</div>
              {lead.codigo_postulacion&&(
                <div style={{background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:8,padding:"10px 14px",marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{fontSize:9,color:"#0369a1",fontWeight:800,letterSpacing:1,textTransform:"uppercase",marginBottom:2}}>Código postulación</div>
                    <div style={{fontSize:16,fontWeight:900,color:"#0369a1",letterSpacing:2,fontFamily:"monospace"}}>{lead.codigo_postulacion}</div>
                  </div>
                  <button onClick={()=>navigator.clipboard?.writeText(lead.codigo_postulacion)}
                    style={{background:"#e0f2fe",color:"#0369a1",border:"none",borderRadius:6,padding:"5px 10px",fontSize:11,cursor:"pointer",fontWeight:700}}>
                    Copiar
                  </button>
                </div>
              )}
              {[["📞","Teléfono",lead.telefono],["📧","Email",lead.email],["📍","Zona",lead.zona],["📦","Volumen",lead.volumen],["🔗","Canal",lead.fuente_contacto||lead.canal],["📅","Captado",formatFecha(lead.created_at)],["🔄","Actualizado",formatFecha(lead.updated_at)]].filter(([,,v])=>v).map(([icon,k,v])=>(
                <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #f4f5f7"}}>
                  <span style={{fontSize:12,color:"#555555"}}>{icon} {k}</span>
                  <span style={{fontSize:12,color:"#1a1a1a",fontWeight:600}}>{v}</span>
                </div>
              ))}
              {lead.pais&&(
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:"1px solid #f4f5f7"}}>
                  <span style={{fontSize:12,color:"#555555"}}>🌎 País</span>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <PaisFlag pais={lead.pais}/>
                    <span style={{fontSize:12,color:"#1a1a1a",fontWeight:600}}>{lead.pais}</span>
                  </div>
                </div>
              )}
            </div>
            {lead.notas&&<div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:10,padding:14}}><div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,marginBottom:8,textTransform:"uppercase"}}>Notas</div><div style={{fontSize:12,color:"#666666",lineHeight:1.6}}>{lead.notas}</div></div>}

            {/* Sección vehículo */}
            {(lead.tipo_vehiculo||lead.onboarding_completado) && (
              <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:10,padding:14}}>
                <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,marginBottom:10,textTransform:"uppercase"}}>🚛 Vehículo declarado</div>
                {lead.tipo_vehiculo && (
                  <div style={{display:"flex",gap:12,alignItems:"center",marginBottom:10}}>
                    {IMAGENES_VEHICULO_CRM[lead.tipo_vehiculo] && (
                      <img src={IMAGENES_VEHICULO_CRM[lead.tipo_vehiculo]} alt={lead.tipo_vehiculo}
                        style={{width:100,height:66,objectFit:"cover",borderRadius:8,flexShrink:0,border:"1px solid #e4e7ec"}}
                        onError={e=>e.target.style.display="none"}/>
                    )}
                    <div>
                      <div style={{fontSize:13,fontWeight:800,color:"#1a3a6b"}}>{lead.tipo_vehiculo}</div>
                    </div>
                  </div>
                )}
                {lead.url_vehiculo && (
                  <div>
                    <div style={{fontSize:10,fontWeight:700,color:"#555",marginBottom:6}}>📷 Foto del vehículo subida</div>
                    <a href={lead.url_vehiculo} target="_blank" rel="noreferrer">
                      <img src={lead.url_vehiculo} alt="Foto vehículo"
                        style={{width:"100%",maxHeight:160,objectFit:"cover",borderRadius:8,border:"1px solid #e4e7ec",cursor:"pointer"}}
                        onError={e=>e.target.style.display="none"}/>
                    </a>
                    <div style={{fontSize:10,color:"#3B82F6",marginTop:4}}>← Clic para ver en tamaño completo</div>
                    {/* Badge Claude Vision */}
                    {lead.vehiculo_veredicto ? (
                      <div style={{marginTop:10,padding:"10px 12px",borderRadius:10,
                        background:lead.vehiculo_veredicto==="Aprobado"?"#dcfce7":lead.vehiculo_veredicto==="Revisar"?"#fef3c7":"#fee2e2",
                        border:`1px solid ${lead.vehiculo_veredicto==="Aprobado"?"#86efac":lead.vehiculo_veredicto==="Revisar"?"#fcd34d":"#fca5a5"}`}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:lead.vehiculo_comentario?6:0}}>
                          <span style={{fontSize:16}}>
                            {lead.vehiculo_veredicto==="Aprobado"?"✅":lead.vehiculo_veredicto==="Revisar"?"⚠️":"❌"}
                          </span>
                          <span style={{fontSize:13,fontWeight:700,
                            color:lead.vehiculo_veredicto==="Aprobado"?"#166534":lead.vehiculo_veredicto==="Revisar"?"#92400e":"#c0392b"}}>
                            {lead.vehiculo_veredicto}
                          </span>
                          {lead.vehiculo_score!=null&&(
                            <span style={{marginLeft:"auto",fontSize:12,fontWeight:700,
                              color:lead.vehiculo_veredicto==="Aprobado"?"#166534":lead.vehiculo_veredicto==="Revisar"?"#92400e":"#c0392b"}}>
                              {lead.vehiculo_score}/100
                            </span>
                          )}
                        </div>
                        {lead.vehiculo_comentario&&(
                          <div style={{fontSize:11,color:"#555",fontStyle:"italic"}}>
                            "{lead.vehiculo_comentario}"
                          </div>
                        )}
                      </div>
                    ):(
                      <div style={{marginTop:8,fontSize:11,color:"#F47B20",fontWeight:600}}>
                        ⏳ Verificación Claude Vision pendiente
                      </div>
                    )}
                  </div>
                )}
                {lead.onboarding_completado && !lead.url_vehiculo && (
                  <div style={{fontSize:11,color:"#888",fontStyle:"italic"}}>Onboarding completado — foto de vehículo no disponible</div>
                )}
              </div>
            )}
          </div>
        )}
        {tab==="score"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{background:"#ffffff",border:`1px solid ${scoreColor}33`,borderRadius:10,padding:16,textAlign:"center"}}>
              <div style={{fontSize:52,fontWeight:900,color:scoreColor,fontFamily:"monospace"}}>{lead.score||0}</div>
              <div style={{fontSize:12,color:"#888888",marginTop:4}}>Score total / 100</div>
              {lead.clasificacion&&<div style={{marginTop:8}}><Tag label={`${lead.emoji||""} ${lead.clasificacion}`} color={lead.clasificacion?.includes("Caliente")?"#EF4444":lead.clasificacion?.includes("Candidato")?"#F59E0B":"#F97316"}/></div>}
            </div>
            {lead.razones_score&&<div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:10,padding:14}}>
              <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,marginBottom:10,textTransform:"uppercase"}}>Detalle del score</div>
              {lead.razones_score.split(" | ").map((r,i)=>(
                <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8,padding:"6px 0",borderBottom:"1px solid #f4f5f7"}}>
                  <span style={{color:"#10B981"}}>✓</span><span style={{fontSize:12,color:"#666666"}}>{r}</span>
                </div>
              ))}
            </div>}
          </div>
        )}
        {tab==="timeline"&&<TimelineView lead={lead}/>}
        {tab==="postulacion"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{fontSize:10,fontWeight:800,color:"#aac3e8",letterSpacing:1,marginBottom:4,textTransform:"uppercase"}}>Información de postulación</div>
            {[
              ["🗓️","Fecha postulación",      lead.created_at ? new Date(lead.created_at).toLocaleDateString("es-MX",{day:"2-digit",month:"long",year:"numeric"}) : null],
              ["📍","Región / Estado",         lead.region_estado],
              ["🏢","Zona / SVC",              lead.zona],
              ["🚐","Tipo de vehículo",        lead.tipo_vehiculo],
              ["📦","Volumen declarado",       lead.volumen],
              ["🎯","Tipo postulación",        lead.tipo_postulacion],
              ["📋","Campaña",                 lead.origen ? lead.origen.replace("Campaña: ","") : lead.campana_id],
              ["🌐","Canal de captación",      lead.fuente_contacto||lead.canal],
              ["🌎","País",                    lead.pais],
              ["🏷️","Código postulación",      lead.codigo_postulacion],
              ["💬","Comentario vehículo",     lead.vehiculo_comentario],
              ["📝","Notas internas",          lead.notas],
              ["✅","Onboarding completado",   lead.onboarding_completado?"Sí":"No"],
            ].filter(([,,v])=>v!=null&&v!=="").map(([icon,label,valor])=>(
              <div key={label} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"9px 0",borderBottom:"1px solid #ffffff15"}}>
                <span style={{fontSize:12,color:"#aac3e8"}}>{icon} {label}</span>
                <span style={{fontSize:12,color:"#ffffff",fontWeight:600,textAlign:"right",maxWidth:220}}>{String(valor)}</span>
              </div>
            ))}
            {lead.url_vehiculo&&(
              <div style={{marginTop:8}}>
                <div style={{fontSize:10,color:"#aac3e8",fontWeight:800,letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Foto del vehículo</div>
                <img src={lead.url_vehiculo} alt="Vehículo" style={{width:"100%",borderRadius:10,border:"1px solid #ffffff20"}} onError={e=>e.target.style.display="none"}/>
              </div>
            )}
            {(lead.score>0||lead.razones_score)&&(
              <div style={{marginTop:8}}>
                <div style={{fontSize:10,fontWeight:800,color:"#aac3e8",letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Puntaje de postulación</div>
                <div style={{background:"#ffffff15",borderRadius:10,padding:"12px 14px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:lead.razones_score?12:0}}>
                    <div style={{fontSize:32,fontWeight:900,color:"#F47B20",fontFamily:"monospace"}}>{lead.score||0}</div>
                    <div>
                      <div style={{fontSize:10,color:"#aac3e8"}}>Score total / 100</div>
                      {lead.clasificacion&&<div style={{fontSize:11,fontWeight:700,color:"#ffffff"}}>{lead.emoji||""} {lead.clasificacion}</div>}
                    </div>
                  </div>
                  {lead.razones_score&&lead.razones_score.split(" | ").map((r,i)=>(
                    <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8,padding:"5px 0",borderTop:"1px solid #ffffff15"}}>
                      <span style={{color:"#10B981",flexShrink:0}}>✓</span>
                      <span style={{fontSize:11,color:"#e2e8f0"}}>{r}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {lead.tipo_postulacion==="libre"&&lead.notas&&(
              <div style={{marginTop:8}}>
                <div style={{fontSize:10,fontWeight:800,color:"#aac3e8",letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Postulación libre — información adicional</div>
                <div style={{background:"#ffffff15",borderRadius:10,padding:"12px 14px",fontSize:12,color:"#e2e8f0",lineHeight:1.7}}>
                  {lead.notas}
                </div>
              </div>
            )}
            {respuestas.length>0&&(
              <div style={{marginTop:8}}>
                <div style={{fontSize:10,fontWeight:800,color:"#aac3e8",letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>
                  Respuestas del formulario
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:0}}>
                  {respuestas.map((r)=>(
                    <div key={r.id} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"9px 0",borderBottom:"1px solid #ffffff15"}}>
                      <div style={{flex:1}}>
                        <div style={{fontSize:10,color:"#aac3e8",marginBottom:2}}>{r.pregunta}</div>
                        <div style={{fontSize:12,color:"#ffffff",fontWeight:600}}>{r.respuesta||"—"}</div>
                      </div>
                      {r.puntaje_maximo>0&&(
                        <div style={{flexShrink:0,marginLeft:12,textAlign:"right"}}>
                          <div style={{fontSize:11,fontWeight:800,color:r.puntaje>0?"#10B981":"#aac3e8"}}>
                            {r.puntaje}/{r.puntaje_maximo} pts
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {lead.tipo_postulacion==="campaña"&&(
                    <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0",marginTop:4}}>
                      <span style={{fontSize:11,fontWeight:800,color:"#aac3e8"}}>PUNTAJE TOTAL</span>
                      <span style={{fontSize:14,fontWeight:900,color:"#F47B20"}}>{respuestas.reduce((s,r)=>s+r.puntaje,0)} pts</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {tab==="comentarios"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:10,padding:14}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,textTransform:"uppercase"}}>💬 Comentarios del analista</div>
                {comentarios&&<span style={{fontSize:9,color:"#888"}}>{comentarios.length} caracteres</span>}
              </div>
              <textarea
                value={comentarios}
                onChange={e=>setComentarios(e.target.value)}
                placeholder="Escribe aquí tus comentarios sobre este lead… seguimiento de llamadas, observaciones, próximos pasos, etc."
                style={{
                  width:"100%",
                  minHeight:200,
                  padding:"12px 14px",
                  border:"1px solid #e4e7ec",
                  borderRadius:8,
                  fontSize:13,
                  color:"#1a1a1a",
                  fontFamily:"inherit",
                  lineHeight:1.6,
                  resize:"vertical",
                  outline:"none",
                  background:"#fafbfc",
                  boxSizing:"border-box"
                }}
                onFocus={e=>e.target.style.borderColor="#3B82F6"}
                onBlur={e=>e.target.style.borderColor="#e4e7ec"}
              />
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12,gap:10}}>
                <div style={{fontSize:10,color:"#888"}}>
                  {savingComentarios&&<span style={{color:"#3B82F6"}}>Guardando…</span>}
                  {savedComentarios&&<span style={{color:"#10B981",fontWeight:700}}>✓ Guardado correctamente</span>}
                  {!savingComentarios&&!savedComentarios&&comentarios!==(lead.comentarios_crm||"")&&<span style={{color:"#F59E0B"}}>● Cambios sin guardar</span>}
                </div>
                <button
                  onClick={handleGuardarComentarios}
                  disabled={savingComentarios||comentarios===(lead.comentarios_crm||"")}
                  style={{
                    background: (savingComentarios||comentarios===(lead.comentarios_crm||"")) ? "#cbd5e1" : "#3B82F6",
                    color:"#ffffff",
                    border:"none",
                    borderRadius:8,
                    padding:"8px 18px",
                    fontSize:12,
                    fontWeight:700,
                    cursor: (savingComentarios||comentarios===(lead.comentarios_crm||"")) ? "not-allowed" : "pointer",
                    letterSpacing:.5
                  }}>
                  {savingComentarios?"Guardando...":"Guardar comentario"}
                </button>
              </div>
            </div>
            <div style={{background:"#fef3c7",border:"1px solid #fcd34d",borderRadius:8,padding:"10px 12px",fontSize:11,color:"#92400e",lineHeight:1.5}}>
              💡 <strong>Tip:</strong> Estos comentarios son internos del CRM y no son visibles para el postulante. Úsalos para registrar interacciones, contexto de llamadas, notas de validación o próximos pasos.
            </div>
          </div>
        )}
        {tab==="preguntas"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:10,padding:14}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,textTransform:"uppercase"}}>❓ Preguntas del prospecto</div>
                {lead.preguntas_prospecto_fecha&&(
                  <span style={{fontSize:9,color:"#888"}}>
                    📅 {new Date(lead.preguntas_prospecto_fecha).toLocaleDateString("es-MX",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}
                  </span>
                )}
              </div>
              {lead.preguntas_prospecto?(
                <>
                  {/* Las preguntas del lead */}
                  <div style={{background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:10,padding:"14px 16px",fontSize:13,color:"#1a1a1a",lineHeight:1.7,whiteSpace:"pre-wrap",fontFamily:"inherit"}}>
                    {lead.preguntas_prospecto}
                  </div>
                  <div style={{marginTop:10,display:"flex",gap:8,flexWrap:"wrap"}}>
                    <button
                      onClick={()=>{
                        navigator.clipboard?.writeText(lead.preguntas_prospecto);
                        alert("✓ Preguntas copiadas al portapapeles");
                      }}
                      style={{background:"#eef2ff",color:"#1a3a6b",border:"1px solid #c7d2fe",borderRadius:8,padding:"6px 12px",fontSize:11,fontWeight:700,cursor:"pointer"}}>
                      📋 Copiar preguntas
                    </button>
                  </div>

                  {/* Links listos para pegar en la respuesta */}
                  <div style={{marginTop:12,background:"#f8fafc",border:"1px solid #e4e7ec",borderRadius:10,padding:"11px 13px"}}>
                    <div style={{fontSize:10,fontWeight:800,color:"#555",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>
                      🔗 Links para el mensaje
                    </div>
                    {[
                      ["propuesta","💼 Propuesta de este candidato",linkPropuesta,"Personalizado — abre su propuesta directo"],
                      ["formulario","📋 Formulario de incorporación",linkFormulario,"Mismo para todos — se identifica adentro"],
                    ].map(([k,titulo,url,nota])=>(
                      <div key={k} style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",padding:"7px 0",borderTop:k==="formulario"?"1px solid #eef0f3":"none"}}>
                        <div style={{flex:1,minWidth:170}}>
                          <div style={{fontSize:12,fontWeight:700,color:"#1a3a6b"}}>{titulo}</div>
                          <div style={{fontSize:10.5,color:"#98a2b3",wordBreak:"break-all"}}>{url}</div>
                          <div style={{fontSize:10,color:"#b0b7c3",fontStyle:"italic"}}>{nota}</div>
                        </div>
                        <button onClick={()=>copiarLink(k,url)}
                          style={{background:copiadoLink===k?"#dcfce7":"#eef2ff",color:copiadoLink===k?"#16a34a":"#1a3a6b",
                            border:`1px solid ${copiadoLink===k?"#86efac":"#c7d2fe"}`,borderRadius:8,padding:"6px 12px",
                            fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
                          {copiadoLink===k?"✓ Copiado":"⧉ Copiar"}
                        </button>
                        {!respuestaEnviada&&(
                          <button onClick={()=>setRespuestaAnalista(prev=>{
                              const base=(prev||"").trimEnd();
                              const linea=(k==="propuesta"?"Aquí tu propuesta: ":"Completa tu formulario aquí: ")+url;
                              return base?`${base}\n\n${linea}`:linea;
                            })}
                          style={{background:"#1a3a6b",color:"#fff",border:"none",borderRadius:8,padding:"6px 12px",
                            fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
                          + Insertar
                        </button>
                        )}
                      </div>
                    ))}
                    <div style={{fontSize:10,color:"#98a2b3",marginTop:6}}>
                      «Insertar» agrega el link al final de tu respuesta. Ojo con el límite de 600 caracteres.
                    </div>
                  </div>

                  {/* Bloque de respuesta del analista — envío automático por WhatsApp */}
                  <div style={{marginTop:18,paddingTop:14,borderTop:"1px solid #e4e7ec"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                      <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:1,textTransform:"uppercase"}}>✉️ Tu respuesta al prospecto</div>
                      {respuestaEnviada&&lead.respuesta_analista_fecha&&(
                        <span style={{fontSize:9,color:"#10B981",fontWeight:700}}>
                          ✓ Enviada {new Date(lead.respuesta_analista_fecha).toLocaleDateString("es-MX",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})}
                        </span>
                      )}
                    </div>

                    {respuestaEnviada?(
                      <>
                        <div style={{background:"#f0fdf4",border:"1px solid #86efac",borderRadius:10,padding:"14px 16px",fontSize:13,color:"#1a1a1a",lineHeight:1.7,whiteSpace:"pre-wrap"}}>
                          {lead.respuesta_analista_preguntas}
                        </div>
                        <div style={{marginTop:10,fontSize:11,color:"#16a34a",display:"flex",alignItems:"center",gap:6}}>
                          <span>📲</span>
                          <span>Enviada al WhatsApp del lead vía Meta Business API · plantilla <code style={{background:"#dcfce7",padding:"1px 6px",borderRadius:4,fontSize:10}}>respuesta_pregunta_lead</code></span>
                        </div>
                        <button
                          onClick={()=>{
                            if(confirm("¿Quieres editar y reenviar una nueva respuesta? La anterior quedará registrada en el historial.")){
                              setRespuestaEnviada(false);
                            }
                          }}
                          style={{marginTop:10,background:"transparent",color:"#1a3a6b",border:"1px solid #c7d2fe",borderRadius:8,padding:"6px 12px",fontSize:11,fontWeight:700,cursor:"pointer"}}>
                          ✏️ Enviar respuesta adicional
                        </button>
                      </>
                    ):(
                      <>
                        <textarea
                          value={respuestaAnalista}
                          onChange={e=>setRespuestaAnalista(e.target.value)}
                          placeholder="Escribe aquí tu respuesta al prospecto. Será enviada automáticamente por WhatsApp desde el número oficial de Bigticket..."
                          maxLength={600}
                          style={{
                            width:"100%",
                            minHeight:140,
                            padding:"12px 14px",
                            border:"1px solid #e4e7ec",
                            borderRadius:8,
                            fontSize:13,
                            color:"#1a1a1a",
                            fontFamily:"inherit",
                            lineHeight:1.6,
                            resize:"vertical",
                            outline:"none",
                            background:"#fafbfc",
                            boxSizing:"border-box"
                          }}
                          onFocus={e=>e.target.style.borderColor="#3B82F6"}
                          onBlur={e=>e.target.style.borderColor="#e4e7ec"}
                        />
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10,gap:10,flexWrap:"wrap"}}>
                          <div style={{fontSize:10,color:"#888"}}>
                            {respuestaAnalista.length}/600 caracteres · {!lead.telefono && <span style={{color:"#dc2626",fontWeight:700}}>⚠️ Sin teléfono</span>}
                          </div>
                          <div style={{display:"flex",gap:6}}>
                            <button
                              onClick={handleEnviarRespuestaWhatsApp}
                              disabled={enviandoRespuesta||!respuestaAnalista.trim()||!lead.telefono}
                              style={{
                                background: (enviandoRespuesta||!respuestaAnalista.trim()||!lead.telefono) ? "#cbd5e1" : "#25D366",
                                color:"#fff",
                                border:"none",
                                borderRadius:8,
                                padding:"8px 16px",
                                fontSize:12,
                                fontWeight:700,
                                cursor: (enviandoRespuesta||!respuestaAnalista.trim()||!lead.telefono) ? "not-allowed" : "pointer",
                                letterSpacing:.3
                              }}>
                              {enviandoRespuesta?"Enviando...":"📨 Enviar respuesta por WhatsApp"}
                            </button>
                          </div>
                        </div>
                        <div style={{marginTop:8,fontSize:10,color:"#888",lineHeight:1.5}}>
                          ℹ️ La respuesta se enviará desde el número oficial Bigticket vía Meta Business API usando la plantilla aprobada <code style={{background:"#f4f4f5",padding:"1px 5px",borderRadius:3,fontSize:10}}>respuesta_pregunta_lead</code>. Quedará registrada en este lead y en el historial.
                        </div>
                      </>
                    )}
                  </div>
                </>
              ):(
                <div style={{textAlign:"center",padding:"30px 16px",color:"#aaa",fontSize:12}}>
                  <div style={{fontSize:32,marginBottom:8,opacity:.4}}>📭</div>
                  <div style={{fontWeight:600,color:"#888"}}>El prospecto no ha enviado preguntas</div>
                  <div style={{fontSize:11,marginTop:4,color:"#aaa"}}>Si envía preguntas desde el portal de propuesta, aparecerán aquí.</div>
                </div>
              )}
            </div>
            {lead.preguntas_prospecto&&(
              <div style={{background:"#fef3c7",border:"1px solid #fcd34d",borderRadius:8,padding:"10px 12px",fontSize:11,color:"#92400e",lineHeight:1.5}}>
                ⚠️ <strong>Importante:</strong> El prospecto envió estas preguntas <strong>antes</strong> de aceptar o rechazar la propuesta. Resuélvelas pronto para no perder el lead.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── KPIs POR CAMPAÑA ─────────────────────────────────────────────────────────
const KPIsCampanaView = ({ leads }) => {
  const [campanaFiltro,setCampanaFiltro]=useState("todas");
  const [descargando,setDescargando]=useState(false);
  const reporteRef=useRef(null);
  const norm=(e)=>{if(!e)return"Nuevo Lead";const m={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};return m[e.toLowerCase().trim()]||e;};

  const descargarPDF=async()=>{
    if(!reporteRef.current) return;
    setDescargando(true);
    try {
      const script=document.createElement("script");
      script.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      document.head.appendChild(script);
      await new Promise(r=>script.onload=r);
      const script2=document.createElement("script");
      script2.src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      document.head.appendChild(script2);
      await new Promise(r=>script2.onload=r);
      const canvas=await window.html2canvas(reporteRef.current,{scale:2,backgroundColor:"#f0f2f5",useCORS:true});
      const imgData=canvas.toDataURL("image/png");
      const {jsPDF}=window.jspdf;
      const pdf=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
      const pdfW=pdf.internal.pageSize.getWidth();
      const pdfH=(canvas.height*pdfW)/canvas.width;
      pdf.addImage(imgData,"PNG",0,0,pdfW,pdfH);
      const nombre=campanaFiltro==="todas"?"KPIs_Todas_Campanas":campanaFiltro.replace(/\s+/g,"_");
      pdf.save(`BigTicket_${nombre}_${new Date().toLocaleDateString("es-CL").replace(/\//g,"-")}.pdf`);
    } catch(e){alert("Error generando PDF: "+e.message);}
    finally{setDescargando(false);}
  };
  const campanas=[...new Set(leads.filter(l=>l.campana_id&&l.origen).map(l=>l.origen.replace("Campaña: ","")))].filter(Boolean).sort();

  const leadsFiltered=campanaFiltro==="todas"
    ? leads.filter(l=>l.campana_id)
    : leads.filter(l=>(l.origen||"").includes(campanaFiltro));

  const total=leadsFiltered.length;
  if(total===0) return(
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <select value={campanaFiltro} onChange={e=>setCampanaFiltro(e.target.value)}
        style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:8,padding:"9px 12px",fontSize:13,maxWidth:400}}>
        <option value="todas">Todas las campañas</option>
        {campanas.map(c=><option key={c} value={c}>{c}</option>)}
      </select>
      <div style={{background:"#ffffff",borderRadius:12,border:"1px solid #e4e7ec",padding:40,textAlign:"center",color:"#aaaaaa"}}>No hay leads de campaña para mostrar</div>
    </div>
  );

  const pct=(n)=>total>0?Math.round((n/total)*100):0;
  const propAceptadas=leadsFiltered.filter(l=>["Propuesta Aceptada","Docs Parciales","Proceso Interno de Certificaciones","Postulante Aprobado","Postulante No Calificado"].includes(norm(l.etapa))).length;
  const propRechazadas=leadsFiltered.filter(l=>norm(l.etapa)==="Propuesta Rechazada").length;
  const contratosFirmados=leadsFiltered.filter(l=>norm(l.etapa)==="Postulante Aprobado").length;
  const contratosNoFirmados=leadsFiltered.filter(l=>norm(l.etapa)==="Postulante No Calificado").length;
  const enProceso=leadsFiltered.filter(l=>!["Postulante Aprobado","Postulante No Calificado","Propuesta Rechazada","Base Datos Leads"].includes(norm(l.etapa))).length;

  // Canal con más ingresos
  const canalesMap={};
  leadsFiltered.forEach(l=>{const c=(l.fuente_contacto||l.canal||"Desconocido");canalesMap[c]=(canalesMap[c]||0)+1;});
  const canalTop=Object.entries(canalesMap).sort((a,b)=>b[1]-a[1]);

  // Tiempo promedio de cierre
  const tiempos=leadsFiltered.filter(l=>norm(l.etapa)==="Postulante Aprobado").map(l=>diasEntre(l.created_at,l.updated_at)).filter(d=>d!==null);
  const tiempoPromedio=tiempos.length?Math.round(tiempos.reduce((a,b)=>a+b,0)/tiempos.length):null;

  // Score promedio
  const scorePromedio=leadsFiltered.length?Math.round(leadsFiltered.reduce((a,l)=>a+(l.score||0),0)/leadsFiltered.length):0;

  // Leads calientes
  const calientes=leadsFiltered.filter(l=>(l.clasificacion||"").toLowerCase().includes("caliente")).length;

  const METRICAS=[
    ["📋","Total postulaciones",total,"#3B82F6","leads en esta campaña"],
    ["✅","Propuestas aceptadas",`${pct(propAceptadas)}%`,"#10B981",`${propAceptadas} de ${total}`],
    ["❌","Propuestas rechazadas",`${pct(propRechazadas)}%`,"#EF4444",`${propRechazadas} de ${total}`],
    ["📝","Postulantes Aprobados",`${pct(contratosFirmados)}%`,"#059669",`${contratosFirmados} de ${total}`],
    ["🚫","Postulantes No Calificados",`${pct(contratosNoFirmados)}%`,"#DC2626",`${contratosNoFirmados} de ${total}`],
    ["⏳","En proceso",enProceso,"#F59E0B","leads activos en pipeline"],
    ["⭐","Score promedio",scorePromedio,"#F59E0B","puntos promedio"],
    ["🔴","Leads calientes",`${pct(calientes)}%`,"#EF4444",`${calientes} calientes`],
    ["⏱","Tiempo prom. cierre",tiempoPromedio!==null?`${tiempoPromedio}d`:"—","#8B5CF6","días lead→contrato firmado"],
  ];

  return(
    <div style={{display:"flex",flexDirection:"column",gap:16}} ref={reporteRef}>
      {/* Filtro campaña */}
      <div style={{display:"flex",gap:12,alignItems:"center"}}>
        <select value={campanaFiltro} onChange={e=>setCampanaFiltro(e.target.value)}
          style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:8,padding:"9px 14px",fontSize:13,flex:1,maxWidth:400,cursor:"pointer"}}>
          <option value="todas">📊 Todas las campañas</option>
          {campanas.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <div style={{fontSize:12,color:"#888888"}}>{total} leads {campanaFiltro!=="todas"?`en "${campanaFiltro}"`:"en total"}</div>
        <button onClick={descargarPDF} disabled={descargando}
          style={{background:"#1a3a6b",color:"white",border:"none",borderRadius:8,padding:"9px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif",opacity:descargando?0.6:1,flexShrink:0}}>
          {descargando?"Generando...":"⬇ Descargar PDF"}
        </button>
      </div>

      {/* Métricas principales */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
        {METRICAS.map(([icon,label,val,color,sub])=>(
          <div key={label} style={{background:"#ffffff",border:`1px solid ${color}22`,borderRadius:12,padding:16}}>
            <div style={{fontSize:20}}>{icon}</div>
            <div style={{fontSize:26,fontWeight:900,color,fontFamily:"monospace",marginTop:6}}>{val}</div>
            <div style={{fontSize:11,color:"#555555",fontWeight:700,marginTop:2}}>{label}</div>
            <div style={{fontSize:10,color:"#aaaaaa",marginTop:2}}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Canal con más ingresos */}
      <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
        <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Origen de leads</div>
        {canalTop.map(([canal,count])=>{const cfg=getCanalCfg(canal.toLowerCase());return(
          <div key={canal} style={{marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:12,color:"#666666"}}>{cfg.icon} {cfg.label||canal}</span>
              <div style={{display:"flex",gap:12}}>
                <span style={{fontSize:10,color:"#555555"}}>{count} leads</span>
                <span style={{fontSize:12,fontWeight:800,color:cfg.color}}>{pct(count)}%</span>
              </div>
            </div>
            <div style={{height:6,background:"#f4f5f7",borderRadius:4}}>
              <div style={{height:"100%",width:`${pct(count)}%`,background:cfg.color,borderRadius:4,transition:"width .8s ease"}}/>
            </div>
          </div>
        );})}
      </div>

      {/* Comparativa de campañas si se muestra "todas" */}
      {campanaFiltro==="todas"&&campanas.length>1&&(
        <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
          <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Comparativa de campañas</div>
          {campanas.map(c=>{
            const ls=leads.filter(l=>(l.origen||"").includes(c));
            const tot=ls.length;
            const firm=ls.filter(l=>norm(l.etapa)==="Postulante Aprobado").length;
            const tasa=tot>0?Math.round((firm/tot)*100):0;
            return(
              <div key={c} style={{marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:12,color:"#1a1a1a",fontWeight:600}}>{c}</span>
                  <div style={{display:"flex",gap:16}}>
                    <span style={{fontSize:10,color:"#555555"}}>{tot} postulaciones · {firm} firmados</span>
                    <span style={{fontSize:12,fontWeight:800,color:tasa>=50?"#10B981":tasa>=25?"#F59E0B":"#EF4444"}}>{tasa}%</span>
                  </div>
                </div>
                <div style={{height:6,background:"#f4f5f7",borderRadius:4}}>
                  <div style={{height:"100%",width:`${tasa}%`,background:tasa>=50?"#10B981":tasa>=25?"#F59E0B":"#EF4444",borderRadius:4,transition:"width .8s ease"}}/>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─── EMBUDO DE CONVERSIÓN ─────────────────────────────────────────────────────
const EmbudoView = ({ leads }) => {
  const [campanaFiltro, setCampanaFiltro] = useState("todas");
  const [descargando, setDescargando] = useState(false);
  const [descargandoXLS, setDescargandoXLS] = useState(false);
  const reporteRef = useRef(null);

  const descargarExcel = async (ETAPAS, campanaFiltro, campanas, leads, norm, pct, total) => {
    setDescargandoXLS(true);
    try {
      if (!window.XLSX) {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
        document.head.appendChild(s);
        await new Promise(r => s.onload = r);
      }
      const wb = window.XLSX.utils.book_new();
      // Hoja 1: Resumen embudo
      const embудоData = [
        ["Etapa", "Cantidad", "% del Total"],
        ...ETAPAS.map(et => [et.label, et.n, `${pct(et.n, total)}%`])
      ];
      const ws1 = window.XLSX.utils.aoa_to_sheet(embудоData);
      window.XLSX.utils.book_append_sheet(wb, ws1, "Embudo");
      // Hoja 2: Por campaña
      if (campanas.length > 0) {
        const campData = [["Campaña", "Total", "Aprobados", "% Aprobación"]];
        campanas.forEach(c => {
          const ls = leads.filter(l => (l.origen||"").includes(c));
          const tot = ls.length;
          const aprov = ls.filter(l => norm(l.etapa) === "Postulante Aprobado").length;
          campData.push([c, tot, aprov, `${pct(aprov, tot)}%`]);
        });
        const ws2 = window.XLSX.utils.aoa_to_sheet(campData);
        window.XLSX.utils.book_append_sheet(wb, ws2, "Por Campaña");
      }
      const nombre = campanaFiltro === "todas" ? "Embudo_Todas" : campanaFiltro.replace(/\s+/g,"_");
      window.XLSX.writeFile(wb, `BigTicket_Embudo_${nombre}_${new Date().toLocaleDateString("es-CL").replace(/\//g,"-")}.xlsx`);
    } catch(e) { alert("Error generando Excel: " + e.message); }
    finally { setDescargandoXLS(false); }
  };

  const norm=(e)=>{if(!e)return"Nuevo Lead";const m={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};return m[e.toLowerCase().trim()]||e;};

  const campanas = [...new Set(leads.filter(l=>l.campana_id&&l.origen).map(l=>l.origen.replace("Campaña: ","")))].filter(Boolean).sort();

  const leadsFiltered = campanaFiltro === "todas"
    ? leads.filter(l => l.campana_id)
    : leads.filter(l => (l.origen||"").includes(campanaFiltro));

  // ── Cálculo de etapas del embudo ──
  const total        = leadsFiltered.length;
  const preCalif     = leadsFiltered.filter(l => {
    const e = norm(l.etapa);
    return (l.clasificacion||"").toLowerCase().includes("caliente") ||
      ["Propuesta Enviada","Propuesta Aceptada","Docs Parciales","Propuesta Rechazada","Postulante Aprobado","Postulante No Calificado"].includes(e);
  }).length;
  const potenciales  = leadsFiltered.filter(l => {
    const e = norm(l.etapa);
    return ["Propuesta Aceptada","Docs Parciales","Postulante Aprobado","Postulante No Calificado"].includes(e);
  }).length;
  const validacion   = leadsFiltered.filter(l => {
    const e = norm(l.etapa);
    return ["Postulante Aprobado","Postulante No Calificado","Proceso Interno de Certificaciones","Onboarding Pendiente"].includes(e) ||
      (l.onboarding_completado === true);
  }).length;
  const aprobados    = leadsFiltered.filter(l => norm(l.etapa) === "Postulante Aprobado").length;

  const pct = (n, base) => base > 0 ? Math.round((n / base) * 100) : 0;

  const ETAPAS = [
    { label: "Prospectos",            sub: "Total postulaciones",                    n: total,       color: "#3B82F6", icon: "👥", base: total },
    { label: "Pre-Calificados",       sub: "Leads calientes o propuesta enviada",    n: preCalif,    color: "#8B5CF6", icon: "⭐", base: total },
    { label: "Clientes Potenciales",  sub: "Aceptaron la propuesta económica",       n: potenciales, color: "#F59E0B", icon: "✅", base: total },
    { label: "Validación",            sub: "Completaron formulario de onboarding",   n: validacion,  color: "#10B981", icon: "📋", base: total },
    { label: "Aprobados",             sub: "Postulante Aprobado — activos",          n: aprobados,   color: "#059669", icon: "🏆", base: total },
  ];

  const maxN = total || 1;

  const descargarPDF = async () => {
    if (!reporteRef.current) return;
    setDescargando(true);
    try {
      if (!window.html2canvas) { const s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"; document.head.appendChild(s); await new Promise(r=>s.onload=r); }
      if (!window.jspdf)       { const s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";    document.head.appendChild(s); await new Promise(r=>s.onload=r); }
      const canvas   = await window.html2canvas(reporteRef.current, { scale: 2, backgroundColor: "#f0f2f5", useCORS: true });
      const imgData  = canvas.toDataURL("image/png");
      const { jsPDF } = window.jspdf;
      const pdf      = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pdfW     = pdf.internal.pageSize.getWidth();
      const pdfH     = (canvas.height * pdfW) / canvas.width;
      if (pdfH > pdf.internal.pageSize.getHeight()) {
        const ratio  = pdf.internal.pageSize.getHeight() / pdfH;
        pdf.addImage(imgData, "PNG", 0, 0, pdfW * ratio, pdf.internal.pageSize.getHeight());
      } else {
        pdf.addImage(imgData, "PNG", 0, 0, pdfW, pdfH);
      }
      const nombre = campanaFiltro === "todas" ? "Embudo_Todas" : campanaFiltro.replace(/\s+/g,"_");
      pdf.save(`BigTicket_Embudo_${nombre}_${new Date().toLocaleDateString("es-CL").replace(/\//g,"-")}.pdf`);
    } catch(e) { alert("Error generando PDF: "+e.message); }
    finally { setDescargando(false); }
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* Filtros y acciones */}
      <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"}}>
        <select value={campanaFiltro} onChange={e=>setCampanaFiltro(e.target.value)}
          style={{background:"#fff",border:"1px solid #e4e7ec",borderRadius:8,padding:"9px 14px",fontSize:13,flex:1,maxWidth:400,cursor:"pointer"}}>
          <option value="todas">📊 Todas las campañas</option>
          {campanas.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <div style={{fontSize:12,color:"#888"}}>{total} leads {campanaFiltro!=="todas"?`en "${campanaFiltro}"`:"en total"}</div>
        <button onClick={descargarPDF} disabled={descargando}
          style={{background:"#1a3a6b",color:"#fff",border:"none",borderRadius:8,padding:"9px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif",opacity:descargando?0.6:1,flexShrink:0}}>
          {descargando?"Generando...":"⬇ Descargar PDF"}
        </button>
        <button onClick={()=>descargarExcel(ETAPAS,campanaFiltro,campanas,leads,norm,pct,total)} disabled={descargandoXLS}
          style={{background:"#059669",color:"#fff",border:"none",borderRadius:8,padding:"9px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif",opacity:descargandoXLS?0.6:1,flexShrink:0}}>
          {descargandoXLS?"Generando...":"⬇ Descargar Excel"}
        </button>
      </div>

      {/* Reporte embudo */}
      <div ref={reporteRef} style={{background:"#f0f2f5",padding:24,borderRadius:16}}>

        {/* Header reporte */}
        <div style={{background:"#1a3a6b",borderRadius:12,padding:"20px 24px",marginBottom:24,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:20,fontWeight:900,color:"#fff",fontFamily:"'Outfit',sans-serif"}}>📊 Embudo de Conversión</div>
            <div style={{fontSize:12,color:"#ffffff88",marginTop:4}}>
              {campanaFiltro==="todas"?"Todas las campañas":`Campaña: ${campanaFiltro}`} · {new Date().toLocaleDateString("es-CL",{day:"2-digit",month:"long",year:"numeric"})}
            </div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:32,fontWeight:900,color:"#3B82F6",fontFamily:"monospace"}}>{total}</div>
            <div style={{fontSize:10,color:"#ffffff88",fontWeight:700,letterSpacing:1}}>TOTAL PROSPECTOS</div>
          </div>
        </div>

        {/* Embudo visual */}
        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:24}}>
          {ETAPAS.map((et, i) => {
            const w = maxN > 0 ? Math.max(30, Math.round((et.n / maxN) * 100)) : 30;
            const convPrev = i > 0 ? pct(et.n, ETAPAS[i-1].n) : 100;
            return (
              <div key={et.label}>
                {/* Flecha de conversión entre etapas */}
                {i > 0 && (
                  <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:8,padding:"4px 0",marginBottom:4}}>
                    <div style={{height:1,flex:1,background:"#e4e7ec"}}/>
                    <div style={{fontSize:11,fontWeight:700,color: convPrev >= 50 ? "#10B981" : convPrev >= 25 ? "#F59E0B" : "#EF4444",
                      background:"#fff",border:`1px solid ${convPrev >= 50 ? "#10B98133" : convPrev >= 25 ? "#F59E0B33" : "#EF444433"}`,
                      borderRadius:20,padding:"2px 10px"}}>
                      ↓ {convPrev}% conversión
                    </div>
                    <div style={{height:1,flex:1,background:"#e4e7ec"}}/>
                  </div>
                )}
                {/* Barra del embudo */}
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:32,textAlign:"center",fontSize:18,flexShrink:0}}>{et.icon}</div>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:5,alignItems:"center"}}>
                      <div>
                        <span style={{fontSize:13,fontWeight:800,color:"#1a1a1a",fontFamily:"'Outfit',sans-serif"}}>{et.label}</span>
                        <span style={{fontSize:11,color:"#888",marginLeft:8}}>{et.sub}</span>
                      </div>
                      <div style={{display:"flex",gap:16,alignItems:"center",flexShrink:0}}>
                        <span style={{fontSize:22,fontWeight:900,color:et.color,fontFamily:"monospace"}}>{et.n}</span>
                        <span style={{fontSize:13,fontWeight:700,color:"#555",minWidth:40,textAlign:"right"}}>{pct(et.n, total)}%</span>
                      </div>
                    </div>
                    <div style={{height:28,background:"#e4e7ec",borderRadius:6,overflow:"hidden"}}>
                      <div style={{height:"100%",width:`${w}%`,background:`linear-gradient(90deg, ${et.color}, ${et.color}cc)`,
                        borderRadius:6,transition:"width 1s ease",display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:8}}>
                        {et.n > 0 && <span style={{fontSize:10,fontWeight:800,color:"#fff"}}>{et.n}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Métricas clave */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:24}}>
          {[
            ["Tasa Pre-Calif.",    `${pct(preCalif,total)}%`,    "#8B5CF6", `${preCalif} de ${total}`],
            ["Tasa Potenciales",   `${pct(potenciales,total)}%`, "#F59E0B", `${potenciales} de ${preCalif} pre-calif.`],
            ["Tasa Onboarding",    `${pct(validacion,total)}%`,  "#10B981", `${validacion} de ${potenciales} potenciales`],
            ["Tasa Aprobación",    `${pct(aprobados,total)}%`,   "#059669", `${aprobados} de ${total} totales`],
          ].map(([label,val,color,sub])=>(
            <div key={label} style={{background:"#fff",borderRadius:10,padding:14,border:`1px solid ${color}33`}}>
              <div style={{fontSize:24,fontWeight:900,color,fontFamily:"monospace"}}>{val}</div>
              <div style={{fontSize:11,fontWeight:700,color:"#555",marginTop:4}}>{label}</div>
              <div style={{fontSize:10,color:"#aaa",marginTop:2}}>{sub}</div>
            </div>
          ))}
        </div>

        {/* Comparativa por campaña si es "todas" */}
        {campanaFiltro==="todas" && campanas.length > 1 && (
          <div style={{background:"#fff",borderRadius:12,padding:16,border:"1px solid #e4e7ec"}}>
            <div style={{fontSize:10,fontWeight:800,color:"#555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Comparativa por campaña</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:10}}>
              {campanas.map(c => {
                const ls = leads.filter(l=>(l.origen||"").includes(c));
                const tot = ls.length;
                const aprov = ls.filter(l=>norm(l.etapa)==="Postulante Aprobado").length;
                const tasa = pct(aprov, tot);
                return (
                  <div key={c} style={{background:"#f8f9fa",borderRadius:8,padding:12,border:"1px solid #e4e7ec"}}>
                    <div style={{fontSize:12,fontWeight:700,color:"#1a1a1a",marginBottom:6,lineHeight:1.3}}>{c}</div>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                      <span style={{fontSize:10,color:"#888"}}>{tot} leads</span>
                      <span style={{fontSize:13,fontWeight:900,color:tasa>=50?"#059669":tasa>=25?"#F59E0B":"#EF4444"}}>{tasa}%</span>
                    </div>
                    <div style={{height:5,background:"#e4e7ec",borderRadius:3}}>
                      <div style={{height:"100%",width:`${tasa}%`,background:tasa>=50?"#059669":tasa>=25?"#F59E0B":"#EF4444",borderRadius:3}}/>
                    </div>
                    <div style={{fontSize:9,color:"#aaa",marginTop:4}}>{aprov} aprobados</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{marginTop:16,textAlign:"center",fontSize:10,color:"#aaa"}}>
          Generado por BIGPRO FLOTA CRM · {new Date().toLocaleString("es-CL")}
        </div>
      </div>
    </div>
  );
};

// ─── REPORTE POR CAMPAÑA ──────────────────────────────────────────────────────
const ReporteCampanaView = ({ leads }) => {
  const [campanaFiltro, setCampanaFiltro] = useState("todas");
  const [busqueda, setBusqueda] = useState("");
  const [descargandoXLS, setDescargandoXLS] = useState(false);

  // Lista de campañas únicas (mismo patrón que EmbudoView)
  const campanas = [...new Set(leads.filter(l => l.campana_id && l.origen).map(l => l.origen.replace("Campaña: ", "")))].filter(Boolean).sort();

  // Filtrar leads según campaña seleccionada
  const leadsFiltered = (campanaFiltro === "todas"
    ? leads.filter(l => l.campana_id)
    : leads.filter(l => (l.origen || "").includes(campanaFiltro))
  ).filter(l => {
    if (!busqueda) return true;
    const q = busqueda.toLowerCase();
    return (l.nombre || "").toLowerCase().includes(q) ||
           (l.empresa || "").toLowerCase().includes(q) ||
           (l.email || "").toLowerCase().includes(q) ||
           (l.telefono || "").toLowerCase().includes(q);
  });

  // Helper: formatear fecha como "2026-05-02 22:31"
  const formatFechaExcel = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Mapear lead → fila del Excel (mismas 12 columnas)
  const leadToRow = (l) => ({
    "Operación":           l.origen ? l.origen.replace("Campaña: ", "") : "",
    "Nombre del Prospecto": l.nombre || "",
    "Empresa":             l.empresa || "",
    "Fono":                l.telefono || "",
    "Email":               l.email || "",
    "Fuente":              l.fuente_contacto || l.canal || "",
    "Fecha de Registro":   formatFechaExcel(l.created_at),
    "Estado/Temperatura":  l.clasificacion || "",
    "Score":               l.score || 0,
    "Etapa del Proceso":   (l.etapa || "").toUpperCase(),
    "Tipo de Unidad":      l.tipo_vehiculo || "",
    "Comentarios":         l.comentarios_crm || ""
  });

  const COLUMNAS = ["Operación","Nombre del Prospecto","Empresa","Fono","Email","Fuente","Fecha de Registro","Estado/Temperatura","Score","Etapa del Proceso","Tipo de Unidad","Comentarios"];

  const descargarExcel = async () => {
    setDescargandoXLS(true);
    try {
      // Cargar SheetJS dinámicamente si no está disponible
      if (!window.XLSX) {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
        document.head.appendChild(s);
        await new Promise(r => s.onload = r);
      }

      const wb = window.XLSX.utils.book_new();
      const filas = leadsFiltered.map(leadToRow);
      // Construir array of arrays con header
      const aoa = [COLUMNAS, ...filas.map(f => COLUMNAS.map(c => f[c]))];
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);

      // Anchos de columna (aproximados para que se vea bien)
      ws["!cols"] = [
        { wch: 18 }, // Operación
        { wch: 28 }, // Nombre
        { wch: 25 }, // Empresa
        { wch: 18 }, // Fono
        { wch: 30 }, // Email
        { wch: 12 }, // Fuente
        { wch: 18 }, // Fecha
        { wch: 14 }, // Estado
        { wch: 8 },  // Score
        { wch: 22 }, // Etapa
        { wch: 18 }, // Tipo Unidad
        { wch: 40 }  // Comentarios
      ];

      window.XLSX.utils.book_append_sheet(wb, ws, "Prospectos");

      const nombre = campanaFiltro === "todas" ? "Todas_las_campanas" : campanaFiltro.replace(/[\s|]+/g, "_");
      const fecha = new Date().toLocaleDateString("es-CL").replace(/\//g, "-");
      window.XLSX.writeFile(wb, `BigTicket_Reporte_${nombre}_${fecha}.xlsx`);
    } catch(e) {
      alert("Error generando Excel: " + e.message);
    } finally {
      setDescargandoXLS(false);
    }
  };

  // Color por estado/temperatura para visualización
  const colorTemp = (clas) => {
    const c = (clas || "").toLowerCase();
    if (c.includes("caliente")) return { bg: "#fee2e2", color: "#c0392b" };
    if (c.includes("tibio"))    return { bg: "#fef3c7", color: "#92400e" };
    if (c.includes("candidato")) return { bg: "#fef3c7", color: "#92400e" };
    if (c.includes("frío") || c.includes("frio")) return { bg: "#dbeafe", color: "#1e40af" };
    return { bg: "#f4f5f7", color: "#666" };
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      {/* Header del reporte */}
      <div style={{ background: "#1a3a6b", borderRadius: 12, padding: "20px 24px", marginBottom: 16, color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 900, fontFamily: "'Outfit',sans-serif" }}>📑 Reporte por Campaña</div>
            <div style={{ fontSize: 11, color: "#aac3e8", marginTop: 4 }}>Exporta a Excel los prospectos por campaña con todas sus columnas oficiales</div>
          </div>
          <button
            onClick={descargarExcel}
            disabled={descargandoXLS || leadsFiltered.length === 0}
            style={{
              background: descargandoXLS || leadsFiltered.length === 0 ? "#94a3b8" : "#10B981",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              padding: "10px 22px",
              fontSize: 13,
              fontWeight: 800,
              cursor: descargandoXLS || leadsFiltered.length === 0 ? "not-allowed" : "pointer",
              fontFamily: "'Outfit',sans-serif",
              letterSpacing: .3
            }}>
            {descargandoXLS ? "⏳ Generando..." : `📥 Descargar Excel (${leadsFiltered.length})`}
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 16, marginBottom: 16, border: "1px solid #e4e7ec", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 240px" }}>
          <label style={{ fontSize: 10, fontWeight: 800, color: "#555", letterSpacing: 1, textTransform: "uppercase" }}>Campaña</label>
          <select
            value={campanaFiltro}
            onChange={e => setCampanaFiltro(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #e4e7ec", borderRadius: 8, fontSize: 13, color: "#1a1a1a", background: "#fff", cursor: "pointer" }}>
            <option value="todas">📊 Todas las campañas ({leads.filter(l => l.campana_id).length})</option>
            {campanas.map(c => {
              const n = leads.filter(l => (l.origen || "").includes(c)).length;
              return <option key={c} value={c}>{c} ({n})</option>;
            })}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: "2 1 280px" }}>
          <label style={{ fontSize: 10, fontWeight: 800, color: "#555", letterSpacing: 1, textTransform: "uppercase" }}>Buscar</label>
          <input
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            placeholder="🔍 Nombre, empresa, email o teléfono..."
            style={{ padding: "8px 12px", border: "1px solid #e4e7ec", borderRadius: 8, fontSize: 13, color: "#1a1a1a", background: "#fff" }}/>
        </div>
        <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 8, padding: "8px 14px", fontSize: 12, color: "#0369a1", fontWeight: 700 }}>
          {leadsFiltered.length} prospectos encontrados
        </div>
      </div>

      {/* Vista previa de la tabla (mismas columnas que el Excel) */}
      <div style={{ flex: 1, background: "#fff", borderRadius: 12, border: "1px solid #e4e7ec", overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #e4e7ec", background: "#f8f9fa", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#555", letterSpacing: 1, textTransform: "uppercase" }}>👁️ Vista previa del Excel</div>
          <div style={{ fontSize: 10, color: "#888" }}>Mismas columnas que el archivo descargado</div>
        </div>
        <div style={{ flex: 1, overflow: "auto" }}>
          {leadsFiltered.length === 0 ? (
            <div style={{ padding: 60, textAlign: "center", color: "#aaa" }}>
              <div style={{ fontSize: 48, marginBottom: 12, opacity: .3 }}>📭</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#888" }}>Sin prospectos para mostrar</div>
              <div style={{ fontSize: 12, marginTop: 6 }}>Cambia los filtros o selecciona otra campaña</div>
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
              <thead>
                <tr style={{ background: "#1a3a6b", color: "#fff", position: "sticky", top: 0, zIndex: 1 }}>
                  {COLUMNAS.map(c => (
                    <th key={c} style={{ padding: "10px 8px", textAlign: "left", fontSize: 10, fontWeight: 700, letterSpacing: .3, textTransform: "uppercase", whiteSpace: "nowrap", borderRight: "1px solid #ffffff20" }}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leadsFiltered.map((l, i) => {
                  const row = leadToRow(l);
                  const tempColors = colorTemp(l.clasificacion);
                  return (
                    <tr key={l.id} style={{ background: i % 2 === 0 ? "#fff" : "#fafbfc", borderBottom: "1px solid #f1f3f5" }}>
                      <td style={{ padding: "8px", color: "#1a3a6b", fontWeight: 600, whiteSpace: "nowrap" }}>{row["Operación"]}</td>
                      <td style={{ padding: "8px", color: "#1a1a1a", fontWeight: 600 }}>{row["Nombre del Prospecto"]}</td>
                      <td style={{ padding: "8px", color: "#555" }}>{row["Empresa"]}</td>
                      <td style={{ padding: "8px", color: "#555", whiteSpace: "nowrap" }}>{row["Fono"]}</td>
                      <td style={{ padding: "8px", color: "#555", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={row["Email"]}>{row["Email"]}</td>
                      <td style={{ padding: "8px", color: "#555" }}>{row["Fuente"]}</td>
                      <td style={{ padding: "8px", color: "#555", whiteSpace: "nowrap", fontFamily: "monospace", fontSize: 10 }}>{row["Fecha de Registro"]}</td>
                      <td style={{ padding: "8px" }}>
                        {row["Estado/Temperatura"] && (
                          <span style={{ background: tempColors.bg, color: tempColors.color, padding: "2px 8px", borderRadius: 10, fontSize: 10, fontWeight: 700 }}>
                            {row["Estado/Temperatura"]}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "8px", textAlign: "center", fontWeight: 800, color: "#1a3a6b" }}>{row["Score"]}</td>
                      <td style={{ padding: "8px", color: "#555", fontSize: 10, fontWeight: 700, whiteSpace: "nowrap" }}>{row["Etapa del Proceso"]}</td>
                      <td style={{ padding: "8px", color: "#555" }}>{row["Tipo de Unidad"]}</td>
                      <td style={{ padding: "8px", color: "#555", maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={row["Comentarios"]}>{row["Comentarios"]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
const DashboardMetrics = ({ leads }) => {
  const norm=(e)=>{if(!e)return"Nuevo Lead";const m={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};return m[e.toLowerCase().trim()]||e;};
  const hoy=new Date();hoy.setHours(0,0,0,0);
  const nuevosHoy=leads.filter(l=>l.created_at&&new Date(l.created_at)>=hoy).length;
  const scorePromedio=leads.length?Math.round(leads.reduce((a,l)=>a+(l.score||0),0)/leads.length):0;
  const ganados=leads.filter(l=>norm(l.etapa)==="Postulante Aprobado").length;
  const cerrados=ganados+leads.filter(l=>norm(l.etapa)==="Postulante No Calificado").length;
  const tasaCierre=cerrados>0?Math.round((ganados/cerrados)*100):0;
  const canalData=Object.entries(leads.reduce((a,l)=>{const c=(l.fuente_contacto||l.canal)?.toLowerCase()||"otro";a[c]=(a[c]||0)+1;return a},{})).sort((a,b)=>b[1]-a[1]);
  const etapaData=ETAPAS_TODAS.map(e=>({etapa:e,count:leads.filter(l=>norm(l.etapa)===e).length}));
  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        {[["👥","Total Leads",leads.length,"#3B82F6"],["🆕","Nuevos hoy",nuevosHoy,"#10B981"],["⭐","Score promedio",scorePromedio,"#F59E0B"],["✅","Tasa de cierre",`${tasaCierre}%`,"#10B981"]].map(([icon,label,val,color])=>(
          <div key={label} style={{background:"#ffffff",border:`1px solid ${color}22`,borderRadius:12,padding:16}}>
            <div style={{fontSize:24}}>{icon}</div>
            <div style={{fontSize:30,fontWeight:900,color,fontFamily:"monospace",marginTop:6}}>{val}</div>
            <div style={{fontSize:11,color:"#555555",fontWeight:700,marginTop:2}}>{label}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
          <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Leads por canal</div>
          {canalData.map(([canal,count])=>{const cfg=getCanalCfg(canal);return(
            <div key={canal} style={{marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                <span style={{fontSize:12,color:"#666666"}}>{cfg.icon} {cfg.label}</span>
                <span style={{fontSize:12,fontWeight:800,color:cfg.color}}>{count}</span>
              </div>
              <div style={{height:5,background:"#f4f5f7",borderRadius:4}}><div style={{height:"100%",width:`${(count/leads.length)*100}%`,background:cfg.color,borderRadius:4,transition:"width .8s ease"}}/></div>
            </div>
          );})}
        </div>
        <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
          <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:14,textTransform:"uppercase"}}>Pipeline por etapa</div>
          {etapaData.map(({etapa,count})=>{const cfg=ETAPA_CFG[etapa]||{color:"#888888"};return(
            <div key={etapa} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid #f4f5f7"}}>
              <span style={{fontSize:11,color:"#888888"}}>{cfg.icon} {etapa}</span>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{height:4,width:`${Math.max(count*10,4)}px`,maxWidth:60,background:cfg.color,borderRadius:4}}/>
                <span style={{fontSize:12,fontWeight:800,color:cfg.color,fontFamily:"monospace",minWidth:20,textAlign:"right"}}>{count}</span>
              </div>
            </div>
          );})}
        </div>
      </div>
      <div style={{background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:12,padding:16}}>
        <div style={{fontSize:10,fontWeight:800,color:"#555555",letterSpacing:2,marginBottom:12,textTransform:"uppercase"}}>Leads recientes</div>
        {leads.slice(0,5).map(lead=>(
          <div key={lead.id} style={{display:"flex",alignItems:"center",gap:12,padding:"9px 0",borderBottom:"1px solid #ffffff"}}>
            <div style={{width:34,height:34,borderRadius:"50%",background:"#eef2ff",border:"1px solid #dbeafe",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"#888888",fontWeight:700,flexShrink:0}}>{(lead.nombre||"?")[0].toUpperCase()}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12,fontWeight:700,color:"#1a1a1a",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{lead.nombre} · {lead.empresa}</div>
              <div style={{fontSize:10,color:"#555555"}}>{lead.etapa||"Nuevo Lead"} · {formatFecha(lead.created_at)}</div>
            </div>
            <CanalTag canal={lead.canal}/><ScoreDot score={lead.score} clasificacion={lead.clasificacion}/>
          </div>
        ))}
        {leads.length===0&&<div style={{color:"#aaaaaa",fontSize:12}}>No hay leads aún</div>}
      </div>
    </div>
  );
};

// ─── TABLA ────────────────────────────────────────────────────────────────────
const TablaLeads = ({ leads, onSelect }) => (
  <div style={{background:"#ffffff",borderRadius:12,border:"1px solid #e4e7ec",overflow:"hidden"}}>
    <table style={{width:"100%",borderCollapse:"collapse"}}>
      <thead><tr style={{background:"#f0f2f5"}}>{["Prospecto","Empresa","Canal","País","Etapa","Score","Clasificación","Actualizado",""].map(h=><th key={h} style={{padding:"10px 14px",textAlign:"left",fontSize:9,fontWeight:800,color:"#aaaaaa",textTransform:"uppercase",letterSpacing:1}}>{h}</th>)}</tr></thead>
      <tbody>{leads.map((lead,i)=>{
        const cfg=ETAPA_CFG[lead.etapa]||{color:"#888888",icon:"•"};
        const tienePreguntaPendiente = !!(lead.preguntas_prospecto && lead.preguntas_prospecto.trim()) && !lead.respuesta_analista_preguntas;
        const baseBg = tienePreguntaPendiente ? "#fffbeb" : (i%2===0?"#ffffff":"#f8f9fa");
        return(
        <tr key={lead.id} style={{borderTop:"1px solid #f0f2f5",background:baseBg,cursor:"pointer",borderLeft:tienePreguntaPendiente?"3px solid #F47B20":"3px solid transparent"}}
          onClick={()=>onSelect(lead)} onMouseEnter={e=>e.currentTarget.style.background="#eef2ff"} onMouseLeave={e=>e.currentTarget.style.background=baseBg}>
          <td style={{padding:"10px 14px"}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              {tienePreguntaPendiente&&<span title="Tiene pregunta pendiente sin responder" style={{background:"#F47B20",color:"#fff",fontSize:9,fontWeight:800,padding:"2px 5px",borderRadius:4,letterSpacing:.3}}>❓</span>}
              <div>
                <div style={{fontSize:12,fontWeight:700,color:"#1a1a1a"}}>{lead.nombre||"—"}</div>
                <div style={{fontSize:10,color:"#aaaaaa"}}>{lead.email||"—"}</div>
              </div>
            </div>
          </td>
          <td style={{padding:"10px 14px",fontSize:12,color:"#888888"}}>{lead.empresa||"—"}</td>
          <td style={{padding:"10px 14px"}}><CanalTag canal={lead.fuente_contacto||lead.canal}/></td>
          <td style={{padding:"10px 14px"}}><div style={{display:"flex",alignItems:"center",gap:6}}><PaisFlag pais={lead.pais}/><span style={{fontSize:12,color:"#888"}}>{lead.pais||"—"}</span></div></td>
          <td style={{padding:"10px 14px"}}><Tag label={`${cfg.icon} ${lead.etapa||"Nuevo Lead"}`} color={cfg.color}/></td>
          <td style={{padding:"10px 14px"}}><ScoreDot score={lead.score} clasificacion={lead.clasificacion}/></td>
          <td style={{padding:"10px 14px"}}>{lead.clasificacion?<Tag label={`${lead.emoji||""} ${lead.clasificacion}`} color={lead.clasificacion?.includes("Caliente")?"#EF4444":lead.clasificacion?.includes("Candidato")?"#F59E0B":"#F97316"}/>:<span style={{color:"#aaaaaa",fontSize:11}}>—</span>}</td>
          <td style={{padding:"10px 14px",fontSize:11,color:"#aaaaaa"}}>{formatFecha(lead.updated_at)}</td>
          <td style={{padding:"10px 14px"}}><button onClick={e=>{e.stopPropagation();onSelect(lead);}} style={{background:"#eef2ff",color:"#1a3a6b",border:"none",borderRadius:6,padding:"5px 10px",fontSize:11,cursor:"pointer",fontWeight:700}}>Ver →</button></td>
        </tr>
      );})}</tbody>
    </table>
  </div>
);

// ─── APP ──────────────────────────────────────────────────────────────────────
// ─── SISTEMA DE ALERTAS ───────────────────────────────────────────────────────
// Solo se vigilan las etapas donde la gestión humana cambia el resultado.
// "Propuesta Rechazada" quedó fuera: un job la limpia sola cada hora.
// Los umbrales están alineados con la política de barrido: a los 10 días sin
// avanzar, el lead vuelve a Base Datos Leads. Por eso se avisa ANTES (día 8),
// para tener margen de rescate.
const ETAPAS_MONITOR = ["Nuevo Lead", "Propuesta Enviada", "Propuesta Aceptada", "Docs Parciales"];
const DIAS_BARRIDO     = 10;   // debe coincidir con el barrido a Base Datos
const DIAS_POR_VENCER  = 8;    // aviso con 2 días de margen
const HORAS_SIN_GESTION = 72;  // 3 días sin ninguna interacción

const normEtapaAlerta = (e) => {
  if (!e) return "Nuevo Lead";
  const m = {"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead",
    "contactado":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada",
    "propuesta rechazada":"Propuesta Rechazada","postulante aprobado":"Postulante Aprobado",
    "postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones",
    "proceso interno de certificaciones":"Proceso Interno de Certificaciones",
    "stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};
  return m[e.toLowerCase().trim()] || e;
};

const calcAlertas = (leads) => {
  const ahora = Date.now();
  const porVencer = [], sinGestion = [], duplicados = [];

  // Duplicados: misma persona (correo o teléfono) en más de un lead activo
  const activos = leads.filter(l => ETAPAS_MONITOR.includes(normEtapaAlerta(l.etapa))
                                 || normEtapaAlerta(l.etapa) === "Proceso Interno de Certificaciones");
  const porClave = {};
  activos.forEach(l => {
    [String(l.email || "").toLowerCase().trim(),
     String(l.telefono || "").replace(/[^\d]/g, "").slice(-10)]
      .filter(k => k && k.length > 4)
      .forEach(k => { (porClave[k] = porClave[k] || []).push(l); });
  });
  const yaVisto = new Set();
  Object.values(porClave).forEach(grupo => {
    if (grupo.length < 2) return;
    const clave = grupo.map(g => g.id).sort().join("|");
    if (yaVisto.has(clave)) return;
    yaVisto.add(clave);
    duplicados.push({ ...grupo[0], repeticiones: grupo.length, hermanos: grupo.slice(1) });
  });

  leads.forEach(l => {
    const etapa = normEtapaAlerta(l.etapa);
    if (!ETAPAS_MONITOR.includes(etapa)) return;
    const dias = Math.floor((ahora - new Date(l.updated_at || l.created_at)) / 86400000);
    const horas = Math.floor((ahora - new Date(l.updated_at || l.created_at)) / 3600000);
    if (dias >= DIAS_POR_VENCER) porVencer.push({ ...l, dias, restan: Math.max(0, DIAS_BARRIDO - dias), etapaNorm: etapa });
    else if (horas >= HORAS_SIN_GESTION) sinGestion.push({ ...l, horas, dias, etapaNorm: etapa });
  });

  porVencer.sort((a, b) => b.dias - a.dias);
  sinGestion.sort((a, b) => b.horas - a.horas);
  return { porVencer, sinGestion, duplicados };
};

const AlertasPopup = ({ leads, onClose, onVerLead }) => {
  const { porVencer, sinGestion, duplicados } = calcAlertas(leads);
  const total = porVencer.length + sinGestion.length + duplicados.length;
  if (total === 0) return null;

  const Fila = ({ l, derecha, subtitulo, color }) => (
    <div onClick={() => onVerLead && onVerLead(l)}
      style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10,
        background:"#fff", border:`1px solid ${color}33`, borderLeft:`3px solid ${color}`,
        borderRadius:9, padding:"10px 13px", marginBottom:7, cursor:"pointer" }}>
      <div style={{ minWidth:0 }}>
        <div style={{ fontSize:13, fontWeight:800, color:"#1a1a1a", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{l.nombre || "Sin nombre"}</div>
        <div style={{ fontSize:11, color:"#888" }}>{subtitulo}</div>
      </div>
      <div style={{ textAlign:"right", flexShrink:0 }}>{derecha}</div>
    </div>
  );

  const Titulo = ({ icono, texto, color, n }) => (
    <div style={{ fontSize:10, fontWeight:800, color, letterSpacing:1.4, textTransform:"uppercase", marginBottom:9 }}>
      {icono} {texto} ({n})
    </div>
  );

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.55)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300 }}>
      <div style={{ background:"#fff", borderRadius:16, width:600, maxHeight:"82vh", display:"flex", flexDirection:"column", boxShadow:"0 20px 60px rgba(0,0,0,.3)" }}>
        <div style={{ padding:"20px 24px", borderBottom:"1px solid #f0f2f5", display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
          <div>
            <div style={{ fontSize:18, fontWeight:900, color:"#1a1a1a", fontFamily:"'Outfit',sans-serif" }}>🔔 Alertas del CRM</div>
            <div style={{ fontSize:12, color:"#888", marginTop:2 }}>
              {total} {total === 1 ? "alerta" : "alertas"} · clic en una fila para abrir el lead
            </div>
          </div>
          <button onClick={onClose} style={{ background:"#f0f2f5", border:"none", borderRadius:8, width:34, height:34, cursor:"pointer", fontSize:18, color:"#666" }}>×</button>
        </div>

        <div style={{ overflow:"auto", padding:"16px 24px", display:"flex", flexDirection:"column", gap:18 }}>
          {porVencer.length > 0 && (
            <div>
              <Titulo icono="🔴" texto={`Por vencer — vuelven a Base Datos a los ${DIAS_BARRIDO} días`} color="#EF4444" n={porVencer.length} />
              {porVencer.map(l => (
                <Fila key={l.id} l={l} color="#EF4444"
                  subtitulo={`${l.etapaNorm} · ${l.dias} días sin avanzar`}
                  derecha={<>
                    <div style={{ fontSize:13, fontWeight:800, color:"#EF4444" }}>{l.restan === 0 ? "hoy" : `${l.restan} d`}</div>
                    <div style={{ fontSize:9.5, color:"#888" }}>{l.restan === 0 ? "se mueve" : "de margen"}</div>
                  </>} />
              ))}
            </div>
          )}

          {sinGestion.length > 0 && (
            <div>
              <Titulo icono="🟠" texto={`Sin gestión hace más de ${HORAS_SIN_GESTION} h`} color="#F47B20" n={sinGestion.length} />
              {sinGestion.map(l => (
                <Fila key={l.id} l={l} color="#F47B20"
                  subtitulo={`${l.etapaNorm} · sin interacción`}
                  derecha={<>
                    <div style={{ fontSize:13, fontWeight:800, color:"#F47B20" }}>{l.horas}h</div>
                    <div style={{ fontSize:9.5, color:"#888" }}>{l.dias} d</div>
                  </>} />
              ))}
            </div>
          )}

          {duplicados.length > 0 && (
            <div>
              <Titulo icono="🟣" texto="Posibles duplicados — misma persona en varios leads" color="#7c3aed" n={duplicados.length} />
              {duplicados.map(l => (
                <Fila key={l.id} l={l} color="#7c3aed"
                  subtitulo={`${l.email || l.telefono || "—"} · ${l.repeticiones} postulaciones`}
                  derecha={<>
                    <div style={{ fontSize:13, fontWeight:800, color:"#7c3aed" }}>×{l.repeticiones}</div>
                    <div style={{ fontSize:9.5, color:"#888" }}>revisar</div>
                  </>} />
              ))}
            </div>
          )}
        </div>

        <div style={{ padding:"14px 24px", borderTop:"1px solid #f0f2f5", flexShrink:0 }}>
          <button onClick={onClose} style={{ width:"100%", background:"#1a3a6b", color:"#fff", border:"none", borderRadius:9, padding:"12px", fontSize:13, fontWeight:800, cursor:"pointer" }}>Entendido, cerrar</button>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [leads,setLeads]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(null);
  const [seccion,setSeccion]=useState("campana");
  const [selectedLead,setSelectedLead]=useState(null);
  const [busqueda,setBusqueda]=useState("");
  const [vista,setVista]=useState("pipeline");
  const [lastUpdate,setLastUpdate]=useState(null);
  const [showAlertas,setShowAlertas]=useState(false);
  const [descargandoXLS,setDescargandoXLS]=useState(false);
  const refreshInterval=useRef(null);
  const alertasMostradas=useRef(false);

  const fetchLeads=async()=>{
    const norm=(e)=>{if(!e)return"Nuevo Lead";const m={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};return m[e.toLowerCase().trim()]||e;};
    try{const data=await sb.from("leads").select("*",{order:"created_at.desc"});
      if(Array.isArray(data)){
        const normalized=data.map(l=>({...l,etapa:norm(l.etapa)}));
        setLeads(normalized);setLastUpdate(new Date());setError(null);
        if(!alertasMostradas.current){
          const {porVencer,sinGestion,duplicados}=calcAlertas(normalized);
          if(porVencer.length+sinGestion.length+duplicados.length>0){setShowAlertas(true);}
          alertasMostradas.current=true;
        }
      }
      else setError("Error al cargar leads");
    }catch{setError("Sin conexión a Supabase");}
    finally{setLoading(false);}
  };

  useEffect(()=>{fetchLeads();refreshInterval.current=setInterval(fetchLeads,30000);return()=>clearInterval(refreshInterval.current);},[]);

  const NORM=(e)=>{if(!e)return"Nuevo Lead";const m={"nuevo lead":"Nuevo Lead","nuevo":"Nuevo Lead","new":"Nuevo Lead","postulante":"Nuevo Lead","contactado":"Base Datos Leads","reunión agendada":"Base Datos Leads","reunion agendada":"Base Datos Leads","negociación":"Base Datos Leads","negociacion":"Base Datos Leads","propuesta enviada":"Propuesta Enviada","propuesta aceptada":"Propuesta Aceptada","propuesta rechazada":"Propuesta Rechazada","contrato firmado":"Postulante Aprobado","contrato no firmado":"Postulante No Calificado","ganado":"Postulante Aprobado","perdido":"Postulante No Calificado","postulante aprobado":"Postulante Aprobado","postulante no calificado":"Postulante No Calificado","entrevistas y validaciones":"Proceso Interno de Certificaciones","proceso interno de certificaciones":"Proceso Interno de Certificaciones","stand by certificaciones":"Stand By Certificaciones","base datos leads":"Base Datos Leads"};return m[e.toLowerCase().trim()]||e;};

  const [confirmModal,setConfirmModal]=useState(null); // {lead, nuevaEtapa}
  const [bloqueoModal,setBloqueoModal]=useState(null);  // {titulo, mensaje} — movimiento rechazado por el flujo
  const [deleteModal,setDeleteModal]=useState(null);   // {lead}

  // Los movimientos manuales están deshabilitados: el tablero es un espejo del
  // estado real. Se conserva el handler como candado por si alguna vista intenta
  // cambiar la etapa desde el navegador.
  // Solo se registran las etapas comerciales; las de proceso son automáticas.
  const handleEtapaChange=(lead,nuevaEtapa)=>{
    const etapaActual=NORM(lead.etapa);
    if(etapaActual===nuevaEtapa) return;
    if(!puedeRegistrar(etapaActual,nuevaEtapa)){
      setBloqueoModal({titulo:"Movimiento no disponible",mensaje:motivoBloqueo(etapaActual,nuevaEtapa)});
      return;
    }
    setConfirmModal({lead,nuevaEtapa,etapaActual});
  };

  const confirmarCambioEtapa=async()=>{
    if(!confirmModal) return;
    const {lead,nuevaEtapa,etapaActual}=confirmModal;
    setConfirmModal(null);
    try{
      await sb.from("leads").update({etapa:nuevaEtapa},`id=eq.${lead.id}`);
      await sb.from("lead_historial").insert({lead_id:lead.id,etapa_anterior:etapaActual,etapa_nueva:nuevaEtapa});
      setLeads(prev=>prev.map(l=>l.id===lead.id?{...l,etapa:nuevaEtapa}:l));
      if(selectedLead?.id===lead.id)setSelectedLead(p=>({...p,etapa:nuevaEtapa}));
    }catch(e){console.error(e);}
  };

  const handleLeadUpdate=(updated)=>{
    setLeads(prev=>prev.map(l=>l.id===updated.id?updated:l));
    if(selectedLead?.id===updated.id)setSelectedLead(updated);
  };

  // ─── Eliminar lead (tarjeta) ──────────────────────────────────────────────
  const handleEliminarLead=(lead)=>{ setDeleteModal({lead}); };

  const confirmarEliminarLead=async()=>{
    if(!deleteModal) return;
    const {lead}=deleteModal;
    setDeleteModal(null);
    try{
      // 1) Borrar registros relacionados (tolerante: si una tabla no tiene filas, sigue)
      const tablasHijas=["lead_historial","lead_respuestas","postulaciones","onboarding_terceros"];
      for(const t of tablasHijas){
        const {error}=await supabase.from(t).delete().eq("lead_id",lead.id);
        if(error) console.warn(`Aviso: no se borraron dependencias en ${t}:`, error.message);
      }
      // 2) Borrar el lead
      const {error}=await supabase.from("leads").delete().eq("id",lead.id);
      if(error) throw error;
      // 3) Actualizar UI
      setLeads(prev=>prev.filter(l=>l.id!==lead.id));
      if(selectedLead?.id===lead.id) setSelectedLead(null);
    }catch(e){
      console.error("Error eliminando lead:",e);
      alert("⚠️ No se pudo eliminar la tarjeta: "+(e.message||"error desconocido"));
    }
  };

  // ─── Descargar Excel con TODA la info de las tarjetas de la pestaña ─────────
  const descargarLeadsExcel = async (lista, etiqueta, nombreHoja) => {
    if (!lista || lista.length === 0) { alert("No hay leads para exportar en esta pestaña."); return; }
    setDescargandoXLS(true);
    try {
      // Cargar SheetJS dinámicamente si aún no está disponible
      if (!window.XLSX) {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
        document.head.appendChild(s);
        await new Promise(r => s.onload = r);
      }

      // Formatea timestamps a "AAAA-MM-DD HH:MM". Si no es fecha válida, devuelve el valor crudo.
      const fmt = (v) => {
        if (v === null || v === undefined || v === "") return "";
        const d = new Date(v);
        if (isNaN(d.getTime())) return String(v);
        const pad = n => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };
      const si_no = (v) => v === true ? "Sí" : v === false ? "No" : (v ?? "");

      // Registro COMPLETO del lead: [Encabezado, función de valor, ancho de columna]
      // El analista filtra/oculta lo que no necesite. La columna "Etapa del Proceso" siempre va incluida.
      const CAMPOS = [
        ["ID",                       l => l.id ?? "",                                                    12],
        ["Pipefy Card ID",           l => l.pipefy_card_id ?? "",                                        16],
        ["Código Postulación",       l => l.codigo_postulacion ?? "",                                    16],
        ["Tipo de Postulación",      l => l.tipo_postulacion ?? "",                                      16],
        ["Operación / Campaña",      l => l.origen ? l.origen.replace("Campaña: ", "") : (l.campana_id ?? ""), 22],
        ["Etapa del Proceso",        l => (l.etapa || "").toUpperCase(),                                 24],
        ["Nombre del Prospecto",     l => l.nombre ?? "",                                                26],
        ["Empresa",                  l => l.empresa ?? "",                                               24],
        ["Cargo",                    l => l.cargo ?? "",                                                 18],
        ["Teléfono",                 l => l.telefono ?? "",                                              16],
        ["Email",                    l => l.email ?? "",                                                 28],
        ["País",                     l => l.pais ?? "",                                                  12],
        ["Región / Estado · CEDIS / SVC", l => l.region_estado ?? "",                                    22],
        ["Zona",                     l => l.zona ?? "",                                                  14],
        ["Canal / Fuente",           l => l.fuente_contacto || l.canal || "",                            16],
        ["CURP",                     l => l.curp ?? "",                                                  20],
        ["Motivo No Calificado",     l => l.motivo_no_calificado ?? "",                                  20],
        ["Resp. Tipo de Unidad",     l => l.resp_tipo_unidad ?? "",                                      22],
        ["Resp. Unidad Disponible",  l => l.resp_disponible === "si" ? "Sí" : l.resp_disponible === "no" ? "No" : (l.resp_disponible ?? ""), 14],
        ["Resp. Factura",            l => l.resp_factura === "si" ? "Sí" : l.resp_factura === "no" ? "No" : (l.resp_factura ?? ""), 12],
        ["Constitución",             l => l.constitucion === "fisica" ? "Persona física" : l.constitucion === "moral" ? "Persona moral" : "", 16],
        ["Razón Social",             l => l.razon_social ?? "",                                          24],
        ["RFC Empresa",              l => l.rfc_empresa ?? "",                                           16],
        ["Cantidad de Vehículos",    l => l.cantidad_vehiculos ?? "",                                    12],
        ["Será el Conductor",        l => si_no(l.es_conductor),                                          12],
        ["Documentos Cargados",      l => l.docs_total ? `${l.docs_cargados || 0} de ${l.docs_total}` : "", 14],
        ["WhatsApp No Entregado",    l => l.wa_no_entregado ? "Sí" : "",                                  14],
        ["Propuesta Aceptada (fecha)", l => fmt(l.propuesta_aceptada_at),                                18],
        ["Versión de Propuesta",     l => l.propuesta_version_aceptada ?? "",                             12],
        ["Aviso de Privacidad (fecha)", l => fmt(l.privacidad_aceptada_at),                              18],
        ["Última Actividad Portal",  l => fmt(l.ultima_actividad_at),                                    18],
        ["Score",                    l => l.score ?? "",                                                  8],
        ["Razones del Score",        l => l.razones_score ?? "",                                         36],
        ["Clasificación",            l => l.clasificacion ?? "",                                         16],
        ["Volumen",                  l => l.volumen ?? "",                                               14],
        ["Tipo de Unidad",           l => l.tipo_vehiculo ?? "",                                         16],
        ["Veredicto Vehículo",       l => l.vehiculo_veredicto ?? "",                                    16],
        ["Score Vehículo",           l => l.vehiculo_score ?? "",                                        12],
        ["Comentario Vehículo",      l => l.vehiculo_comentario ?? "",                                   36],
        ["URL Vehículo",             l => l.url_vehiculo ?? "",                                          30],
        ["Preguntas del Prospecto",  l => l.preguntas_prospecto ?? "",                                   40],
        ["Fecha Preguntas",          l => fmt(l.preguntas_prospecto_fecha),                              18],
        ["Respuesta del Analista",   l => l.respuesta_analista_preguntas ?? "",                          40],
        ["Fecha Respuesta Analista", l => fmt(l.respuesta_analista_fecha),                               18],
        ["Notas",                    l => l.notas ?? "",                                                 36],
        ["Comentarios CRM",          l => l.comentarios_crm ?? "",                                       40],
        ["Tag Reactivación",         l => l.tag_reactivacion ?? "",                                      16],
        ["Último Recontacto",        l => fmt(l.ultimo_recontacto_momento),                              18],
        ["Onboarding Completado",    l => si_no(l.onboarding_completado),                                16],
        ["Fecha de Registro",        l => fmt(l.created_at),                                             18],
        ["Última Actualización",     l => fmt(l.updated_at),                                             18],
      ];

      const headers = CAMPOS.map(c => c[0]);
      const wb = window.XLSX.utils.book_new();
      const aoa = [headers, ...lista.map(l => CAMPOS.map(c => c[1](l)))];
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = CAMPOS.map(c => ({ wch: c[2] }));
      ws["!autofilter"] = { ref: window.XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: lista.length, c: CAMPOS.length - 1 } }) };
      window.XLSX.utils.book_append_sheet(wb, ws, nombreHoja || "Leads");

      const fecha = new Date().toLocaleDateString("es-CL").replace(/\//g, "-");
      window.XLSX.writeFile(wb, `BigTicket_LogiFlow_${etiqueta}_${fecha}.xlsx`);
    } catch (e) {
      alert("Error generando Excel: " + e.message);
    } finally {
      setDescargandoXLS(false);
    }
  };

  const esCaliente=(l)=>(l.clasificacion||"").toLowerCase().includes("caliente");
  const esBaseDatos=(l)=>{
    const e=NORM(l.etapa);
    return e==="Base Datos Leads"||(!esCaliente(l)&&e==="Nuevo Lead"&&l.tipo_postulacion==="libre");
  };

  const scoreOrden=(l)=>{
    const c=(l.clasificacion||"").toLowerCase();
    if(c.includes("caliente")) return 0;
    if(c.includes("tibio"))    return 1;
    return 2;
  };

  const busquedaFilter=(l)=>(l.nombre||"").toLowerCase().includes(busqueda.toLowerCase())||(l.empresa||"").toLowerCase().includes(busqueda.toLowerCase())||(l.email||"").toLowerCase().includes(busqueda.toLowerCase());

  const leadsCampana=[...leads]
    .filter(l=>l.tipo_postulacion==="campaña"||(l.campana_id&&!l.tipo_postulacion))
    .filter(l=>NORM(l.etapa)!=="Base Datos Leads")
    .filter(busquedaFilter)
    .sort((a,b)=>{const d=new Date(b.created_at)-new Date(a.created_at);return d!==0?d:scoreOrden(a)-scoreOrden(b);});

  const leadsLibre=[...leads]
    .filter(l=>l.tipo_postulacion==="libre"||(!l.campana_id&&!l.tipo_postulacion))
    .filter(l=>NORM(l.etapa)!=="Base Datos Leads")
    .filter(busquedaFilter)
    .sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

  const leadsBaseDatos=[...leads]
    .filter(l=>NORM(l.etapa)==="Base Datos Leads"||
      NORM(l.etapa)==="Propuesta Rechazada"||
      NORM(l.etapa)==="Postulante No Calificado"||
      (!esCaliente(l)&&["Contactado","Reunión Agendada","Negociación"].includes(l.etapa)))
    .filter(busquedaFilter)
    .sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

  const NAV=[
    {id:"dashboard",   icon:"◈", label:"Dashboard"},
    {id:"campana",     icon:"🎯",label:"Leads Campaña",      count:leadsCampana.length},
    {id:"libre",       icon:"📋",label:"Leads Libre",         count:leadsLibre.length},
    {id:"basedatos",   icon:"🗄️",label:"Base Datos Leads",   count:leadsBaseDatos.length},
    {id:"kpis",        icon:"📊",label:"KPIs Generales"},
    {id:"kpiscampana", icon:"🎯",label:"KPIs por Campaña"},
    {id:"embudo",      icon:"🔻",label:"Embudo Conversión"},
    {id:"reportecampana",icon:"📑",label:"Reporte por Campaña"},
  ];

  return (
    <div style={{display:"flex",height:"100vh",background:"#f0f2f5",color:"#1a1a1a",overflow:"hidden",fontFamily:"'DM Mono','Fira Code',monospace"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Outfit:wght@400;600;700;800;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;height:4px}::-webkit-scrollbar-track{background:#f0f2f5}::-webkit-scrollbar-thumb{background:#d0d5dd;border-radius:4px}
        input,textarea,select{outline:none;font-family:inherit;}
        @keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
      `}</style>

      {/* SIDEBAR */}
      <div style={{width:200,background:"#1a3a6b",borderRight:"1px solid #ffffff20",display:"flex",flexDirection:"column",flexShrink:0}}>
        <div style={{padding:"20px 16px",borderBottom:"1px solid #ffffff20"}}>
          <div style={{fontSize:20,fontWeight:900,letterSpacing:-1,fontFamily:"'Outfit',sans-serif"}}>
            <span style={{color:"#FF6B00"}}>BIGPRO</span><span style={{color:"#ffffff"}}> FLOTA</span>
          </div>
          <div style={{fontSize:9,color:"#ffffff88",fontWeight:700,letterSpacing:2,marginTop:3}}>BIGPRO · CRM LIVE</div>
        </div>
        <nav style={{flex:1,padding:"10px 10px"}}>
          {NAV.map(item=>(
            <button key={item.id} onClick={()=>setSeccion(item.id)}
              style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderRadius:8,
                background:seccion===item.id?"rgba(255,255,255,0.15)":"none",border:seccion===item.id?"1px solid rgba(255,255,255,0.3)":"1px solid transparent",
                color:"#ffffff",cursor:"pointer",fontSize:12,
                fontWeight:seccion===item.id?700:500,marginBottom:3,transition:"all .2s",textAlign:"left",fontFamily:"'Outfit',sans-serif",
                textShadow:"0 1px 2px rgba(0,0,0,0.3)"}}>
              <span style={{fontSize:14,color:"#ffffff"}}>{item.icon}</span>
              {item.label}
              {item.count!==undefined&&<span style={{marginLeft:"auto",background:"#3B82F622",color:"#93c5fd",fontSize:9,fontWeight:800,padding:"1px 6px",borderRadius:20}}>{item.count}</span>}
            </button>
          ))}
        </nav>
        <div style={{padding:12,borderBottom:"1px solid #ffffff20"}}>
          <button onClick={fetchLeads} style={{width:"100%",background:"#1a3a6b",border:"1px solid #e4e7ec",color:"#888888",borderRadius:8,padding:"7px",fontSize:11,cursor:"pointer",fontWeight:600,fontFamily:"'Outfit',sans-serif"}}>🔄 Actualizar</button>
          {lastUpdate&&<div style={{fontSize:9,color:"#aaaaaa",textAlign:"center",marginTop:4}}>{lastUpdate.toLocaleTimeString("es-CL",{hour:"2-digit",minute:"2-digit"})}</div>}
        </div>
        <div style={{padding:12}}>
          <div style={{background:"#1a3a6b",border:"1px solid #e4e7ec",borderRadius:8,padding:"8px 10px"}}>
            <div style={{fontSize:9,color:"#aaaaaa",fontWeight:700,letterSpacing:1}}>ESTADO DB</div>
            <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:error?"#EF4444":"#10B981",animation:error?"none":"pulse 2s infinite"}}/>
              <span style={{fontSize:10,color:error?"#EF4444":"#10B981",fontWeight:700}}>{error?"Error":"Conectado"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <div style={{height:56,background:"#1a3a6b",borderBottom:"1px solid #ffffff20",display:"flex",alignItems:"center",padding:"0 20px",gap:12,flexShrink:0}}>
          <div style={{flex:1,display:"flex",gap:10,alignItems:"center"}}>
            {(seccion==="campana"||seccion==="libre")&&(
              <>
                <input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="🔍 Buscar leads..."
                  style={{background:"#ffffff",color:"#1a1a1a",border:"1px solid #e4e7ec",borderRadius:7,padding:"6px 12px",fontSize:12,width:220}}/>
                <div style={{display:"flex",background:"#ffffff",border:"1px solid #e4e7ec",borderRadius:7,overflow:"hidden"}}>
                  {[["pipeline","⬛ Kanban"],["lista","☰ Lista"]].map(([v,label])=>(
                    <button key={v} onClick={()=>setVista(v)} style={{padding:"6px 12px",background:vista===v?"#F47B20":"none",border:"none",color:vista===v?"#ffffff":"#ffffffaa",cursor:"pointer",fontSize:11,fontWeight:vista===v?700:400}}>{label}</button>
                  ))}
                </div>
                {seccion==="campana"&&(
                  <button onClick={()=>descargarLeadsExcel(leadsCampana,"Leads_Campana","Leads Campaña")}
                    disabled={descargandoXLS||leadsCampana.length===0}
                    style={{background:descargandoXLS||leadsCampana.length===0?"#94a3b8":"#10B981",color:"#ffffff",border:"none",borderRadius:7,padding:"6px 14px",fontSize:11,fontWeight:700,cursor:descargandoXLS||leadsCampana.length===0?"not-allowed":"pointer",fontFamily:"'Outfit',sans-serif",whiteSpace:"nowrap"}}>
                    {descargandoXLS?"⏳ Generando...":`📥 Descargar Excel (${leadsCampana.length})`}
                  </button>
                )}
              </>
            )}
            {seccion==="basedatos"&&(
              <>
                <input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="🔍 Buscar leads..."
                  style={{background:"#ffffff",color:"#1a1a1a",border:"1px solid #e4e7ec",borderRadius:7,padding:"6px 12px",fontSize:12,width:220}}/>
                <button onClick={()=>descargarLeadsExcel(leadsBaseDatos,"Base_Datos_Leads","Base Datos Leads")}
                  disabled={descargandoXLS||leadsBaseDatos.length===0}
                  style={{background:descargandoXLS||leadsBaseDatos.length===0?"#94a3b8":"#10B981",color:"#ffffff",border:"none",borderRadius:7,padding:"6px 14px",fontSize:11,fontWeight:700,cursor:descargandoXLS||leadsBaseDatos.length===0?"not-allowed":"pointer",fontFamily:"'Outfit',sans-serif",whiteSpace:"nowrap"}}>
                  {descargandoXLS?"⏳ Generando...":`📥 Descargar Excel (${leadsBaseDatos.length})`}
                </button>
              </>
            )}
            <div style={{fontSize:11,color:"#888888"}}>
              {seccion==="dashboard"  &&"📊 Resumen en tiempo real"}
              {seccion==="campana"    &&`🎯 ${leadsCampana.length} leads de campaña · ordenados por fecha y puntaje`}
              {seccion==="libre"      &&`📋 ${leadsLibre.length} leads postulación libre · ordenados por fecha`}
              {seccion==="basedatos"  &&`🗄️ ${leadsBaseDatos.length} leads · tibios, fríos, rechazados y no calificados`}
              {seccion==="kpis"       &&"📊 KPIs Generales"}
              {seccion==="kpiscampana"&&"🎯 KPIs por Campaña"}
              {seccion==="embudo"     &&"🔻 Embudo de Conversión"}
              {seccion==="reportecampana"&&"📑 Reporte por Campaña — exportable a Excel"}
            </div>
          </div>
          <div style={{background:"#dcfce7",border:"1px solid #86efac",borderRadius:7,padding:"5px 10px",fontSize:10,color:"#166534",fontWeight:700}}>⚡ N8N Activo</div>
          {(()=>{const {porVencer,sinGestion,duplicados}=calcAlertas(leads);const total=porVencer.length+sinGestion.length+duplicados.length;return total>0?(
            <button onClick={()=>setShowAlertas(true)} style={{position:"relative",background:"#EF444422",border:"1px solid #EF444466",borderRadius:7,padding:"5px 10px",fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",gap:4}}>
              🔔
              <span style={{position:"absolute",top:-5,right:-5,background:"#EF4444",color:"white",borderRadius:"50%",width:16,height:16,fontSize:9,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{total}</span>
            </button>
          ):null;})()}
        </div>

        <div style={{flex:1,overflow:"auto",padding:20,display:"flex",flexDirection:"column"}}>
          {loading?<Spinner/>:error?(
            <div style={{background:"#fff5f5",border:"1px solid #fca5a5",borderRadius:12,padding:24,textAlign:"center"}}>
              <div style={{fontSize:24,marginBottom:8}}>⚠️</div>
              <div style={{fontSize:14,color:"#EF4444",fontWeight:700}}>{error}</div>
              <button onClick={fetchLeads} style={{marginTop:12,background:"#f4f5f7",color:"#666666",border:"1px solid #aaaaaa",borderRadius:8,padding:"8px 16px",fontSize:12,cursor:"pointer"}}>Reintentar</button>
            </div>
          ):(
            <div style={{flex:1,display:"flex",flexDirection:"column",minHeight:0}}>
              {seccion==="dashboard"  &&<DashboardMetrics leads={leads}/>}
              {seccion==="campana"    &&(vista==="pipeline"?<Pipeline leads={leadsCampana} onSelect={setSelectedLead} onEtapaChange={handleEtapaChange}/>:<TablaLeads leads={leadsCampana} onSelect={setSelectedLead}/>)}
              {seccion==="libre"      &&(vista==="pipeline"?<Pipeline leads={leadsLibre}   onSelect={setSelectedLead} onEtapaChange={handleEtapaChange}/>:<TablaLeads leads={leadsLibre}   onSelect={setSelectedLead}/>)}
              {seccion==="basedatos"  &&<TablaLeads leads={leadsBaseDatos} onSelect={setSelectedLead}/>}
              {seccion==="kpis"       &&<KPIsView leads={leads}/>}
              {seccion==="kpiscampana"&&<KPIsCampanaView leads={leads}/>}
              {seccion==="embudo"     &&<EmbudoView leads={leads}/>}
              {seccion==="reportecampana"&&<ReporteCampanaView leads={leads}/>}
            </div>
          )}
        </div>
      </div>

      {selectedLead&&<LeadPanel lead={selectedLead} onClose={()=>setSelectedLead(null)} onUpdate={handleLeadUpdate} onEtapaChangeRequest={handleEtapaChange} onDeleteRequest={handleEliminarLead}/>}
      {showAlertas&&<AlertasPopup leads={leads} onClose={()=>setShowAlertas(false)} onVerLead={(lead)=>{setSelectedLead(lead);setSeccion(lead.tipo_postulacion==="libre"?"libre":"campana");}}/>}
      {bloqueoModal&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:300}}
          onClick={()=>setBloqueoModal(null)}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:"#fff",borderRadius:14,padding:"22px 24px",maxWidth:460,boxShadow:"0 20px 60px rgba(0,0,0,.35)"}}>
            <div style={{fontSize:15,fontWeight:800,color:"#c0392b",marginBottom:8}}>🔒 {bloqueoModal.titulo}</div>
            <div style={{fontSize:13,color:"#334155",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{bloqueoModal.mensaje}</div>
            <button onClick={()=>setBloqueoModal(null)}
              style={{marginTop:16,width:"100%",background:"#1a3a6b",color:"#fff",border:"none",borderRadius:9,padding:"11px",fontSize:13,fontWeight:700,cursor:"pointer"}}>
              Entendido
            </button>
          </div>
        </div>
      )}
      {confirmModal&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:400}}>
          <div style={{background:"#ffffff",borderRadius:14,padding:28,width:400,boxShadow:"0 20px 60px rgba(0,0,0,.3)"}}>
            <div style={{fontSize:16,fontWeight:900,color:"#1a1a1a",fontFamily:"'Outfit',sans-serif",marginBottom:6}}>¿Confirmar cambio de etapa?</div>
            <div style={{fontSize:12,color:"#555555",marginBottom:20}}>Lead: <strong>{confirmModal.lead.nombre||"Sin nombre"}</strong></div>
            <div style={{display:"flex",alignItems:"center",gap:12,background:"#f0f2f5",borderRadius:10,padding:"14px 16px",marginBottom:20}}>
              <div style={{flex:1,textAlign:"center"}}>
                <div style={{fontSize:10,color:"#888888",marginBottom:4}}>ETAPA ACTUAL</div>
                <div style={{fontSize:13,fontWeight:800,color:ETAPA_CFG[confirmModal.etapaActual]?.color||"#888888"}}>{ETAPA_CFG[confirmModal.etapaActual]?.icon} {confirmModal.etapaActual}</div>
              </div>
              <div style={{fontSize:20,color:"#aaaaaa"}}>→</div>
              <div style={{flex:1,textAlign:"center"}}>
                <div style={{fontSize:10,color:"#888888",marginBottom:4}}>NUEVA ETAPA</div>
                <div style={{fontSize:13,fontWeight:800,color:ETAPA_CFG[confirmModal.nuevaEtapa]?.color||"#888888"}}>{ETAPA_CFG[confirmModal.nuevaEtapa]?.icon} {confirmModal.nuevaEtapa}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setConfirmModal(null)} style={{flex:1,background:"#f0f2f5",color:"#475569",border:"none",borderRadius:8,padding:"10px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif"}}>Cancelar</button>
              <button onClick={confirmarCambioEtapa} style={{flex:1,background:"#1a3a6b",color:"white",border:"none",borderRadius:8,padding:"10px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif"}}>✓ Confirmar cambio</button>
            </div>
          </div>
        </div>
      )}
      {deleteModal&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:400}}>
          <div style={{background:"#ffffff",borderRadius:14,padding:28,width:400,boxShadow:"0 20px 60px rgba(0,0,0,.3)"}}>
            <div style={{fontSize:16,fontWeight:900,color:"#DC2626",fontFamily:"'Outfit',sans-serif",marginBottom:6}}>🗑 ¿Eliminar tarjeta?</div>
            <div style={{fontSize:12,color:"#555555",marginBottom:14}}>Lead: <strong>{deleteModal.lead.nombre||"Sin nombre"}</strong></div>
            <div style={{fontSize:12,color:"#991B1B",background:"#fee2e2",border:"1px solid #fecaca",borderRadius:10,padding:"12px 14px",marginBottom:20}}>
              Esta acción es <strong>permanente</strong>. Se borrará el lead y sus registros relacionados (historial, respuestas, postulaciones y onboarding) de Supabase. No se puede deshacer.
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setDeleteModal(null)} style={{flex:1,background:"#f0f2f5",color:"#475569",border:"none",borderRadius:8,padding:"10px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif"}}>Cancelar</button>
              <button onClick={confirmarEliminarLead} style={{flex:1,background:"#DC2626",color:"white",border:"none",borderRadius:8,padding:"10px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"'Outfit',sans-serif"}}>🗑 Eliminar definitivamente</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


