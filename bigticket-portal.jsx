import { useState, useEffect, useRef } from "react";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://psvdtgjvognbmxfvqbaa.supabase.co";
const SUPABASE_KEY = "sb_publishable_RayW0wqgesNI6FYZ6i0CFQ_6YHaHELP";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const SUPERADMIN_KEY = "PortalTerceros2026";
const DONB_URL = "https://psvdtgjvognbmxfvqbaa.supabase.co/storage/v1/object/public/assets/Don_B1.jpeg";

const CANALES = {
  whatsapp:  { label: "WhatsApp",       color: "#25D366", initial: "W" },
  facebook:  { label: "Facebook",       color: "#1877F2", initial: "f" },
  instagram: { label: "Instagram",      color: "#E1306C", initial: "I" },
  referidos: { label: "Referidos",      color: "#F59E0B", initial: "R" },
  web:       { label: "Formulario Web", color: "#7c3aed", initial: "W" },
  portal:    { label: "Portal web",     color: "#1a3a6b", initial: "P" },
};

const PAISES = {
  Chile:  { bandera: "https://flagcdn.com/w80/cl.png", emoji: "🇨🇱", label: "Chile" },
  México: { bandera: "https://flagcdn.com/w80/mx.png", emoji: "🇲🇽", label: "México" },
};

const TIPOS_PREGUNTA = [
  { value: "sino",      label: "Sí / No" },
  { value: "escala",    label: "Escala por rangos" },
  { value: "seleccion", label: "Selección con puntaje" },
  { value: "texto",     label: "Texto informativo" },
];

const VARIABLES_LIST = [
  "Tipo de vehículo","Volumen del vehículo (m³)","Cantidad de vehículos",
  "Zona de reparto","Facturación","Modalidad de pago","Disponibilidad",
  "Experiencia requerida","Rango de ingresos","Vehículo propio",
  "Licencia vigente","Disponibilidad inmediata","Conocimiento de zona",
];

function getCanal() {
  if (typeof window === "undefined") return "portal";
  return new URLSearchParams(window.location.search).get("canal") || "portal";
}

function getFingerprint() {
  const nav = window.navigator;
  const screen = window.screen;
  const str = [
    nav.language, nav.platform, nav.hardwareConcurrency,
    screen.width, screen.height, screen.colorDepth,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join("|");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

async function registrarVisita(canal) {
  if (canal === "portal") return; // no registrar visitas directas sin canal
  try {
    const fingerprint = getFingerprint();
    await sb.from("canal_visitas").insert({ canal, fingerprint });
  } catch(_) {}
}
function isCampActive(c) {
  if (!c.toggle_activo) return false;
  const now = new Date(); now.setHours(0,0,0,0);
  if (c.fecha_inicio && new Date(c.fecha_inicio) > now) return false;
  if (c.fecha_fin && new Date(c.fecha_fin + "T23:59:59") < now) return false;
  return true;
}
function getDiasRestantes(fechaFin) {
  if (!fechaFin) return null;
  const diff = Math.ceil((new Date(fechaFin) - new Date()) / (1000*60*60*24));
  return diff > 0 ? diff : 0;
}
function calcClasificacion(score, scoreMax) {
  if (!scoreMax) return "Frío";
  const pct = (score / scoreMax) * 100;
  if (pct >= 70) return "Caliente";
  if (pct >= 40) return "Tibio";
  return "Frío";
}
function calcScoreRespuestas(vars, respuestas) {
  return vars.reduce((total, v) => {
    const r = respuestas[v.id];
    const opts = v.opciones || [];
    if (v.tipo === "sino") return total + (r === "si" ? (opts[0]?.puntos || 0) : 0);
    if (v.tipo === "escala" || v.tipo === "seleccion") {
      const opt = opts.find(o => o.valor === r);
      return total + (opt?.puntos || 0);
    }
    if (v.tipo === "texto") return total + (r && r.trim() ? (opts[0]?.puntos || 0) : 0);
    return total;
  }, 0);
}
function maxScoreField(sf) {
  const opts = sf.opciones || [];
  if (sf.tipo === "sino") return opts[0]?.puntos || 0;
  if (!opts.length) return 0;
  return Math.max(...opts.map(o => o.puntos || 0));
}

const css = `
  @import url('https://fonts.bunny.net/css?family=geist:400,500,600,700,800&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:'Geist',sans-serif;background:#f0f2f5;min-height:100vh;}
  .topbar{background:#1a3a6b;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;}
  .logo{color:#fff;font-size:16px;font-weight:600;}.logo span{color:#F47B20;}
  .tag-op{background:#F47B20;color:#fff;font-size:11px;padding:3px 10px;border-radius:20px;font-weight:500;}
  .canal-badge{font-size:11px;padding:3px 10px;border-radius:20px;background:rgba(255,255,255,0.15);color:#fff;}
  .btn-gw{background:transparent;color:#fff;border:0.5px solid rgba(255,255,255,0.3);border-radius:8px;padding:6px 12px;font-size:12px;cursor:pointer;font-family:'Geist',sans-serif;}
  .btn-gw:hover{background:rgba(255,255,255,0.1);}
  .pg{padding:20px;max-width:960px;margin:0 auto;padding-bottom:90px;} .pg-form{padding:20px;max-width:960px;margin:0 auto;padding-top:16px;padding-bottom:90px;}
  .sec-title{font-size:20px;font-weight:600;color:#1a1a1a;margin-bottom:4px;}
  .sec-sub{font-size:13px;color:#666;margin-bottom:20px;}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;margin-bottom:28px;}
  .camp-card{background:#fff;border:0.5px solid #e4e7ec;border-radius:14px;padding:18px;transition:border-color 0.15s,transform 0.1s;}
  .camp-card:hover{border-color:#F47B20;transform:translateY(-1px);}
  .badge-active{font-size:11px;padding:3px 8px;border-radius:20px;background:#dcfce7;color:#166534;white-space:nowrap;}
  .badge-days{font-size:11px;padding:3px 8px;border-radius:20px;background:#dbeafe;color:#1e40af;white-space:nowrap;}
  .tags{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;}
  .ctag{font-size:11px;padding:3px 8px;border-radius:6px;background:#f4f5f7;color:#555;}
  .libre-card{background:#fff;border:1.5px dashed #d0d5dd;border-radius:14px;padding:24px;text-align:center;margin-bottom:28px;}
  .campo-error input,.campo-error select,.campo-error textarea{border:1.5px solid #ef4444!important;background:#fff5f5!important;}
  .error-msg{font-size:11px;color:#ef4444;margin-top:3px;font-weight:600;}
  .campo-error .field-label{color:#ef4444!important;}
  .btn-orange{background:#F47B20;color:#fff;border:none;border-radius:10px;padding:11px 20px;font-size:13px;font-weight:600;cursor:pointer;width:100%;margin-top:14px;font-family:'Geist',sans-serif;transition:background 0.15s;}
  .btn-orange:hover{background:#d96a10;}.btn-orange:disabled{background:#ccc;cursor:not-allowed;}
  .btn-blue{background:#1a3a6b;color:#fff;border:none;border-radius:10px;padding:11px 20px;font-size:13px;font-weight:600;cursor:pointer;font-family:'Geist',sans-serif;}
  .btn-blue:hover{background:#142d54;}
  .btn-back{background:transparent;border:none;cursor:pointer;font-size:13px;color:#1a3a6b;font-weight:600;font-family:'Geist',sans-serif;padding:0;}
  .btn-danger{background:transparent;color:#c0392b;border:0.5px solid #f5a7a7;border-radius:8px;padding:5px 10px;font-size:12px;cursor:pointer;font-family:'Geist',sans-serif;}
  .btn-danger:hover{background:#fff5f5;}
  .detail-header{background:#fff;border-bottom:0.5px solid #e4e7ec;padding:14px 20px;display:flex;align-items:center;gap:12px;position:sticky;top:0;z-index:9;}
  .form-card{background:#fff;border:0.5px solid #e4e7ec;border-radius:14px;padding:20px;margin-bottom:16px;}
  .form-title{font-size:14px;font-weight:600;color:#1a1a1a;margin-bottom:14px;}
  .field-row{margin-bottom:14px;}
  .field-label{font-size:12px;color:#555;margin-bottom:4px;display:block;font-weight:500;}
  input,select,textarea{width:100%;padding:9px 12px;border:0.5px solid #d0d5dd;border-radius:8px;font-size:13px;background:#fff;color:#1a1a1a;font-family:'Geist',sans-serif;outline:none;transition:border-color 0.15s;}
  input:focus,select:focus,textarea:focus{border-color:#1a3a6b;}
  textarea{height:80px;resize:none;}
  .two-col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;}
  .canal-info{background:#eef2ff;border-radius:10px;padding:10px 14px;margin-bottom:16px;margin-top:0;display:flex;align-items:center;gap:10px;}
  .canal-icon{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#fff;flex-shrink:0;}
  .radio-group{display:flex;flex-direction:column;gap:8px;}
  .radio-opt{display:flex;align-items:center;gap:8px;padding:9px 12px;border:0.5px solid #e4e7ec;border-radius:8px;cursor:pointer;transition:border-color 0.15s;}
  .radio-opt:hover{border-color:#1a3a6b;}
  .radio-opt.sel{border-color:#1a3a6b;background:#eef2ff;}
  .radio-opt input[type=radio]{width:auto;margin:0;flex-shrink:0;}
  .success-wrap{max-width:440px;margin:60px auto;padding:20px;}
  .success-card{background:#fff;border-radius:16px;padding:40px 32px;text-align:center;border:0.5px solid #e4e7ec;}
  .login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f0f2f5;padding:20px;}
  .login-card{background:#fff;border-radius:16px;padding:40px 32px;width:100%;max-width:380px;border:0.5px solid #e4e7ec;}
  .login-error{background:#fee2e2;border-radius:8px;padding:10px 14px;font-size:13px;color:#c0392b;margin-bottom:14px;text-align:center;}
  .input-wrap{position:relative;}.input-wrap input{padding-right:40px;}
  .eye-btn{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:#888;font-size:16px;padding:0;}
  .admin-nav{display:flex;gap:6px;padding:12px 20px;background:#fff;border-bottom:0.5px solid #e4e7ec;overflow-x:auto;}
  .nav-btn{padding:7px 14px;font-size:13px;border-radius:8px;border:none;cursor:pointer;background:transparent;color:#666;font-family:'Geist',sans-serif;white-space:nowrap;}
  .nav-btn.active{background:#eef2ff;color:#1a3a6b;font-weight:600;}
  .camp-row{background:#fff;border:0.5px solid #e4e7ec;border-radius:10px;padding:14px 16px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;}
  .toggle{width:40px;height:22px;border-radius:11px;border:none;cursor:pointer;position:relative;flex-shrink:0;}
  .toggle.on{background:#2e7d32;}.toggle.off{background:#c0392b;}
  .toggle-dot{width:16px;height:16px;background:#fff;border-radius:50%;position:absolute;top:3px;transition:left 0.2s;}
  .toggle.on .toggle-dot{left:21px;}.toggle.off .toggle-dot{left:3px;}
  .score-block{background:#f8f9fa;border:0.5px solid #e4e7ec;border-radius:10px;padding:14px;margin-bottom:10px;}
  .score-block-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
  .tipo-badge{font-size:10px;padding:2px 8px;border-radius:20px;}
  .tipo-sino{background:#e8eef8;color:#1a3a6b;}.tipo-escala{background:#fff3e0;color:#e65100;}
  .tipo-seleccion{background:#e8f5e9;color:#1b5e20;}.tipo-texto{background:#f3e8ff;color:#4a1080;}
  .opt-row{display:flex;align-items:center;gap:8px;margin-bottom:6px;}
  .opt-row input{flex:1;padding:6px 10px;font-size:12px;}
  .opt-row input[type=number]{width:70px;flex:none;}
  .pts-label{font-size:11px;color:#888;white-space:nowrap;}
  .add-opt-btn{font-size:11px;color:#1a3a6b;background:transparent;border:0.5px dashed #1a3a6b;border-radius:6px;padding:6px 12px;cursor:pointer;font-family:'Geist',sans-serif;margin-top:4px;}
  .post-row{background:#fff;border:0.5px solid #e4e7ec;border-radius:10px;padding:12px 16px;margin-bottom:8px;display:flex;align-items:center;gap:12px;}
  .ch-dot{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#fff;flex-shrink:0;}
  .stat-card{background:#fff;border:0.5px solid #e4e7ec;border-radius:12px;padding:16px;text-align:center;}
  .stat-val{font-size:26px;font-weight:700;color:#1a3a6b;}
  .stat-label{font-size:12px;color:#888;margin-top:4px;}
  .url-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:0.5px solid #f0f0f0;}
  .url-text{font-size:11px;color:#888;font-family:'DM Mono',monospace;}
  .country-card{background:#fff;border:0.5px solid #e4e7ec;border-radius:14px;padding:28px 20px;text-align:center;cursor:pointer;transition:border-color 0.15s,transform 0.1s;}
  .country-card:hover{border-color:#F47B20;transform:translateY(-1px);}
  .loading{text-align:center;padding:40px;color:#888;font-size:14px;}
  .empty{text-align:center;padding:32px;color:#888;font-size:13px;background:#fff;border-radius:12px;border:0.5px dashed #e4e7ec;}
  @media (max-width:600px){
    .pg{padding-bottom:80px!important;}
    .pg-form{padding-bottom:80px!important;}
    .biggy-fab{display:none!important;}
    .biggy-bar{display:flex!important;}
    .tarifas-mobile{display:block!important;}
    .tarifas-desktop{display:none!important;}
  }
  @media (min-width:601px){
    .biggy-fab{display:flex!important;}
    .biggy-bar{display:none!important;}
  }
  .biggy-bar{position:fixed;bottom:0;left:0;right:0;z-index:999;background:#1a3a6b;padding:8px 20px;align-items:center;justify-content:space-between;gap:12px;border-top:2px solid #F47B20;}
`;

function CanalInfo({ canal }) {
  const c = CANALES[canal] || CANALES.portal;
  return (
    <div className="canal-info">
      <div className="canal-icon" style={{ background: c.color }}>{c.initial}</div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#1a3a6b" }}>Canal: {c.label}</div>
        <div style={{ fontSize: 11, color: "#666" }}>Se registra automáticamente en CRM LogiFlow</div>
      </div>
    </div>
  );
}

function Toggle({ on, onChange }) {
  return <button className={`toggle ${on?"on":"off"}`} onClick={onChange}><div className="toggle-dot"/></button>;
}

function PreguntaDinamica({ variable: v, value, onChange }) {
  const opts = v.opciones || [];
  if (v.tipo === "sino") return (
    <div className="field-row">
      <span className="field-label">{v.pregunta}</span>
      <div className="radio-group">
        {[{valor:"si",label:"Sí"},{valor:"no",label:"No"}].map(o => (
          <label key={o.valor} className={`radio-opt ${value===o.valor?"sel":""}`}>
            <input type="radio" value={o.valor} checked={value===o.valor} onChange={()=>onChange(o.valor)} style={{width:"auto"}}/>
            <span style={{fontSize:13,flex:1}}>{o.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
  if (v.tipo === "escala" || v.tipo === "seleccion") return (
    <div className="field-row">
      <span className="field-label">{v.pregunta}</span>
      <div className="radio-group">
        {opts.map((o,i) => (
          <label key={i} className={`radio-opt ${value===o.valor?"sel":""}`}>
            <input type="radio" value={o.valor} checked={value===o.valor} onChange={()=>onChange(o.valor)} style={{width:"auto"}}/>
            <span style={{fontSize:13,flex:1}}>{o.valor}</span>
          </label>
        ))}
      </div>
    </div>
  );
  return (
    <div className="field-row">
      <span className="field-label">{v.pregunta}</span>
      <input type="text" value={value||""} onChange={e=>onChange(e.target.value)} placeholder="Tu respuesta"/>
    </div>
  );
}

function ScoreFieldBuilder({ field, onUpdate, onRemove, usedVariables }) {
  const opts = field.opciones || [];
  function addOpt() { onUpdate({...field, opciones:[...opts,{valor:"",puntos:0}]}); }
  function updOpt(i,k,v) { onUpdate({...field, opciones:opts.map((o,idx)=>idx===i?{...o,[k]:v}:o)}); }
  function rmOpt(i) { onUpdate({...field, opciones:opts.filter((_,idx)=>idx!==i)}); }

  return (
    <div className="score-block">
      <div className="score-block-header">
        <span style={{fontSize:13,fontWeight:600,color:"#1a1a1a"}}>{field.variable||"Nueva variable"}</span>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span className={`tipo-badge tipo-${field.tipo}`}>{TIPOS_PREGUNTA.find(t=>t.value===field.tipo)?.label}</span>
          <button className="btn-danger" onClick={onRemove} style={{padding:"3px 8px",fontSize:11}}>×</button>
        </div>
      </div>
      <div className="two-col" style={{marginBottom:10}}>
        <div>
          <span className="field-label">Variable</span>
          <select value={field.variable} onChange={e=>onUpdate({...field,variable:e.target.value})}>
            <option value="">-- Seleccionar --</option>
            {VARIABLES_LIST.filter(v=>v===field.variable||!usedVariables.includes(v)).map(v=><option key={v}>{v}</option>)}
          </select>
        </div>
        <div>
          <span className="field-label">Tipo de pregunta</span>
          <select value={field.tipo} onChange={e=>{
            const t=e.target.value;
            let o=[];
            if(t==="sino") o=[{valor:"si",puntos:10}];
            else if(t==="escala") o=[{valor:"Sin experiencia",puntos:0},{valor:"1-2 años",puntos:10},{valor:"Más de 3 años",puntos:20}];
            else if(t==="seleccion") o=[{valor:"Opción 1",puntos:10},{valor:"Opción 2",puntos:20}];
            else if(t==="texto") o=[{valor:"respuesta",puntos:10}];
            onUpdate({...field,tipo:t,opciones:o});
          }}>
            {TIPOS_PREGUNTA.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>
      <div className="field-row">
        <span className="field-label">Pregunta al postulante</span>
        <input value={field.pregunta} onChange={e=>onUpdate({...field,pregunta:e.target.value})} placeholder="¿Cómo quieres preguntarle?"/>
      </div>
      {field.tipo==="sino" && (
        <div>
          <span className="field-label">Puntos si responde SÍ (No = 0 automático)</span>
          <div className="opt-row">
            <input type="number" value={opts[0]?.puntos||0} min={0} max={200} onChange={e=>updOpt(0,"puntos",parseInt(e.target.value)||0)} style={{maxWidth:80}}/>
            <span className="pts-label">pts</span>
          </div>
        </div>
      )}
      {field.tipo==="texto" && (
        <div>
          <span className="field-label">Puntos por responder</span>
          <div className="opt-row">
            <input type="number" value={opts[0]?.puntos||0} min={0} max={200} onChange={e=>updOpt(0,"puntos",parseInt(e.target.value)||0)} style={{maxWidth:80}}/>
            <span className="pts-label">pts si escribe algo</span>
          </div>
        </div>
      )}
      {(field.tipo==="escala"||field.tipo==="seleccion") && (
        <div>
          <span className="field-label" style={{marginBottom:6,display:"block"}}>
            {field.tipo==="escala"?"Tramos — define cada rango y sus puntos":"Opciones — cada una con sus puntos (valores libres)"}
          </span>
          {opts.map((o,i)=>(
            <div key={i} className="opt-row">
              <input value={o.valor} onChange={e=>updOpt(i,"valor",e.target.value)} placeholder={field.tipo==="escala"?"Ej: 1 a 3 años":"Ej: Furgón"}/>
              <input type="number" value={o.puntos} min={0} max={200} onChange={e=>updOpt(i,"puntos",parseInt(e.target.value)||0)} style={{maxWidth:70}}/>
              <span className="pts-label">pts</span>
              {opts.length>1 && <button className="btn-danger" onClick={()=>rmOpt(i)} style={{padding:"2px 7px",fontSize:12}}>×</button>}
            </div>
          ))}
          <button className="add-opt-btn" onClick={addOpt}>+ {field.tipo==="escala"?"Agregar tramo":"Agregar opción"}</button>
        </div>
      )}
    </div>
  );
}

function ViewCountry({ onSelect, busqCorreo, setBusqCorreo, busqDoc, setBusqDoc, buscarPostulacion, buscando, errorBusqueda, onAdmin }) {
  return (
    <div>
      <div className="topbar">
        <span className="logo">Big<span>ticket</span></span>
        <button className="btn-gw" onClick={onAdmin}>Admin ⚙</button>
      </div>
      <div className="pg" style={{maxWidth:440,paddingTop:48}}>
        <div className="sec-title" style={{textAlign:"center",marginBottom:6}}>Selecciona tu operación</div>
        <div className="sec-sub" style={{textAlign:"center"}}>¿En qué país trabajarás?</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:32}}>
          {Object.entries(PAISES).map(([key,p])=>{
            const cerrado=POSTULACIONES_CERRADAS.includes(key);
            return (
            <div key={key} className="country-card" onClick={()=>{if(!cerrado)onSelect(key);}}
              style={cerrado?{opacity:0.45,cursor:"not-allowed",filter:"grayscale(1)"}:undefined}>
              <img src={p.bandera} alt={p.label} style={{width:64,height:44,objectFit:"cover",borderRadius:4,margin:"0 auto 12px",display:"block"}} onError={e=>{e.target.style.display="none";e.target.nextSibling.style.display="block";}}/>
              <span style={{fontSize:40,display:"none",marginBottom:8}}>{p.emoji}</span>
              <div style={{fontSize:15,fontWeight:600,color:"#1a1a1a"}}>{p.label}</div>
              {cerrado&&<div style={{fontSize:11,color:"#c0392b",marginTop:4}}>Postulaciones cerradas por ahora</div>}
            </div>
            );
          })}
        </div>

        {/* Consultar estado */}
        <div style={{background:"#f8f9fa",border:"1px solid #e4e7ec",borderRadius:14,padding:"20px",marginBottom:16}}>
          <div style={{fontSize:14,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>🔍 Consultar estado de postulación</div>
          <div style={{fontSize:12,color:"#888",marginBottom:14}}>Ingresa tu correo y RUT (Chile) o CURP (México)</div>
          <div style={{marginBottom:10}}>
            <input value={busqCorreo} onChange={e=>setBusqCorreo(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&buscarPostulacion()}
              placeholder="Tu correo electrónico" type="email"
              style={{width:"100%",padding:"10px 14px",borderRadius:8,border:"1px solid #e4e7ec",fontSize:13,background:"#fff",fontFamily:"'Geist',sans-serif",boxSizing:"border-box"}}/>
          </div>
          <div style={{display:"flex",gap:8}}>
            <input value={busqDoc} onChange={e=>setBusqDoc(e.target.value.toUpperCase())}
              onKeyDown={e=>e.key==="Enter"&&buscarPostulacion()}
              placeholder="RUT (ej: 12345678K) o CURP"
              style={{flex:1,padding:"10px 14px",borderRadius:8,border:"1px solid #e4e7ec",fontSize:13,background:"#fff",fontFamily:"'Geist',sans-serif"}}/>
            <button onClick={buscarPostulacion} disabled={buscando}
              style={{background:"#F47B20",color:"#fff",border:"none",borderRadius:8,padding:"10px 18px",fontSize:13,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"'Geist',sans-serif"}}>
              {buscando?"...":"Consultar"}
            </button>
          </div>
          {errorBusqueda&&<div style={{fontSize:12,color:"#EF4444",marginTop:8}}>{errorBusqueda}</div>}
        </div>

        {/* Onboarding */}
        <div style={{background:"#eef2ff",border:"1px solid #c7d7f9",borderRadius:14,padding:"20px"}}>
          <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:4}}>📋 Formulario de incorporación</div>
          <div style={{fontSize:12,color:"#555",marginBottom:14}}>¿Tu propuesta fue aceptada? Completa tu formulario de incorporación a Bigticket</div>
          <button onClick={e=>{e.currentTarget.textContent="Cargando...";e.currentTarget.disabled=true;window.location.href="?onboarding=1";}}
            style={{background:"#1a3a6b",color:"#fff",border:"none",borderRadius:8,padding:"10px 18px",fontSize:13,fontWeight:700,cursor:"pointer",width:"100%",fontFamily:"'Geist',sans-serif"}}>
            Completar formulario →
          </button>
        </div>
      </div>
    </div>
  );
}

function ViewPortal({ op, canal, campaigns, loading, onChangePais, onDetail, onLibre }) {
  const active = campaigns.filter(c=>isCampActive(c)&&c.pais===op);
  const ch = CANALES[canal]||CANALES.portal;
  return (
    <div>
      <div className="topbar">
        <span className="logo">Big<span>ticket</span> — Portal terceros</span>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span className="tag-op">{op}</span>
          <span className="canal-badge">{ch.label}</span>
          <button className="btn-gw" onClick={onChangePais}>Cambiar</button>
        </div>
      </div>
      <div className="pg">
        {POSTULACION_LIBRE_ABIERTA&&(
        <div className="libre-card">
          <div style={{fontSize:15,fontWeight:600,color:"#1a1a1a",marginBottom:6}}>Postulación abierta permanente</div>
          <div style={{fontSize:13,color:"#666",marginBottom:16}}>¿No ves una campaña que se ajuste? Postula igual — te contactaremos cuando surja una oportunidad.</div>
          <button className="btn-orange" style={{maxWidth:220,margin:"0 auto"}} onClick={onLibre}>Postular ahora</button>
        </div>
        )}
        <div className="sec-title">Campañas activas</div>
        <div className="sec-sub">Selecciona una campaña para ver los detalles y postular</div>
        {loading ? <div className="loading">Cargando campañas...</div> :
          active.length===0 ? <div className="empty">No hay campañas activas para esta operación ahora mismo.</div> :
          <div className="grid">
            {active.map(c=>{
              const dias=getDiasRestantes(c.fecha_fin);
              return (
                <div key={c.id} className="camp-card">
                  <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:10}}>
                    <span style={{fontSize:14,fontWeight:600,color:"#1a1a1a",flex:1,marginRight:8}}>{c.nombre}</span>
                    {dias!==null?<span className="badge-days">{dias} días</span>:<span className="badge-active">Activa</span>}
                  </div>
                  <div className="tags">
                    {[c.vehiculo,c.volumen_m3,c.zona,c.disponibilidad].filter(Boolean).map((t,i)=><span key={i} className="ctag">{t}</span>)}
                  </div>
                  {c.fecha_fin && <div style={{fontSize:11,color:"#e65100",marginTop:6}}>Cierra el {c.fecha_fin}</div>}
                  <button className="btn-orange" onClick={()=>onDetail(c)}>Ver detalles y postular</button>
                </div>
              );
            })}
          </div>
        }
      </div>
    </div>
  );
}

function ViewDetail({ camp, canal, onBack, onPostular }) {
  const dias=getDiasRestantes(camp.fecha_fin);
  const rows=[
    ["Tipo de vehículo",camp.vehiculo],["Volumen del vehículo",camp.volumen_m3],
    ["Cantidad requerida",camp.cantidad?`${camp.cantidad} vehículos`:null],
    ["Zona de reparto",camp.zona],["Facturación",camp.factura],
    ["Modalidad de pago",camp.modalidad_pago],["Disponibilidad",camp.disponibilidad],
    ["Experiencia requerida",camp.experiencia_anios!=null?`${camp.experiencia_anios} año(s)`:null],
    ["Ingresos estimados",camp.ingreso_rango],
    camp.fecha_fin?["Cierre",`${camp.fecha_fin}${dias!==null?` (${dias} días)`:""}`]:null,
  ].filter(r=>r&&r[1]);
  return (
    <div>
      <div className="detail-header">
        <button className="btn-back" onClick={onBack}>← Volver</button>
        <span style={{fontSize:15,fontWeight:600,color:"#1a1a1a"}}>{camp.nombre}</span>
      </div>
      <div className="pg">
        <div className="form-card">
          <div className="form-title">Detalles de la campaña</div>
          <div className="two-col">
            {rows.map(([label,val])=>(
              <div key={label}><span className="field-label">{label}</span><p style={{fontSize:13,color:"#1a1a1a",marginTop:2}}>{val}</p></div>
            ))}
          </div>
          {camp.descripcion&&<div style={{marginTop:12}}><span className="field-label">Descripción</span><p style={{fontSize:13,color:"#1a1a1a",marginTop:2}}>{camp.descripcion}</p></div>}
        </div>
        <button className="btn-orange" onClick={onPostular}>Postular a esta campaña</button>
      </div>
    </div>
  );
}

const REGIONES_CHILE = [
  "Región de Arica y Parinacota","Región de Tarapacá","Región de Antofagasta",
  "Región de Atacama","Región de Coquimbo","Región de Valparaíso",
  "Región Metropolitana de Santiago","Región del Libertador Gral. Bernardo O'Higgins",
  "Región del Maule","Región de Ñuble","Región del Biobío",
  "Región de La Araucanía","Región de Los Ríos","Región de Los Lagos",
  "Región de Aysén del Gral. Carlos Ibáñez del Campo","Región de Magallanes y de la Antártica Chilena"
];

const ESTADOS_MEXICO = [
  "SMX1 San Jerónimo Tepetlacalco",
  "SMX2 Complejo Industrial Tecnológico/Iztapalapa",
  "SMX3 Lomas de Santo Domingo Reacomodo",
  "SMX4 Bondojito",
  "SMX5 Iztapalapa",
  "SMX6 Industrial Tlaxcoapan",
  "SMX7 Cuajimalpa",
  "SMX8 Los Héroes Tecámac / Ojo de agua",
  "SMX9  Granjas México, Iztacalco",
  "SMX10  Vallejo",
  "SMX11 Outlets Punta Norte",
  "SCQ1 Colima",
  "STX1 Tlaxcala",
  "SHP1 Pachuca",
  "SCY1 Celaya",
  "SLT1 Toluca",
  "SPV1 Puebla",
  "SVR1 Veracruz",
  "SVH1 Villahermosa",
  "SQR1 Querétaro",
  "SPY1 Playa del Carmen",
];

const PREFIJOS = { "Chile": "+569", "México": "+521" };

// Países sin postulaciones nuevas (los postulantes existentes siguen con su proceso)
const POSTULACIONES_CERRADAS = ["Chile"];

// Postulación abierta (sin campaña). Bloqueada por pedido de Reclutamiento (caso BT-2026-0001):
// solo se aceptan postulaciones a campañas. Para reabrirla, cambiar a true.
const POSTULACION_LIBRE_ABIERTA = false;

// Deja el teléfono siempre con código de país. Devuelve null si el número no es válido.
// México: celular de 10 dígitos → +521XXXXXXXXXX (mismo formato que el prefijo del formulario)
// Chile:  celular de 9 dígitos  → +56XXXXXXXXX
function normalizarTelefono(tel, pais) {
  const d = String(tel || "").replace(/\D/g, "");
  if (!d) return null;
  if (pais === "México") {
    if (d.length === 10) return "+521" + d;
    if (d.length === 11) return "+52" + d;          // números de 11 dígitos (pedido dic-2026)
    if (d.length === 12 && d.startsWith("52")) return "+521" + d.slice(2);
    if (d.length === 13 && d.startsWith("52")) return "+" + d;
    return null;
  }
  if (pais === "Chile") {
    if (d.length === 9) return "+56" + d;
    if (d.length === 11 && d.startsWith("56")) return "+" + d;
    return null;
  }
  return "+" + d;
}

// Campo de teléfono con prefijo de país FIJO (no editable) y solo dígitos.
// Guarda en el estado únicamente los dígitos del celular; el prefijo se agrega al guardar (normalizarTelefono).
function CampoTelefono({ pais, value, onChange }) {
  const mx = pais === "México";
  const largo = mx ? 11 : 9;   // México: 10 u 11 dígitos
  const limpiar = (txt) => {
    let d = String(txt || "").replace(/\D/g, "");
    // Si pegan el número completo con código de país, se lo quitamos
    if (mx && d.length === 13 && d.startsWith("521")) d = d.slice(3);
    else if (mx && (d.length === 12 || d.length === 13) && d.startsWith("52")) d = d.slice(2);
    else if (!mx && d.length === 11 && d.startsWith("56")) d = d.slice(2);
    return d.slice(0, largo);
  };
  const completo = mx ? [10, 11].includes((value || "").length) : (value || "").length === largo;
  return (
    <div>
      <div style={{display:"flex",alignItems:"stretch"}}>
        <span style={{display:"flex",alignItems:"center",padding:"0 12px",background:"#eef2ff",border:"1px solid #e4e7ec",borderRight:"none",borderRadius:"8px 0 0 8px",fontSize:14,fontWeight:700,color:"#1a3a6b",whiteSpace:"nowrap",userSelect:"none"}}>
          {mx ? "🇲🇽 +52" : "🇨🇱 +56"}
        </span>
        <input value={value || ""} inputMode="numeric" autoComplete="tel-national"
          onChange={e=>onChange(limpiar(e.target.value))}
          placeholder={mx ? "Celular de 10 u 11 dígitos" : "Celular de 9 dígitos"}
          style={{flex:1,minWidth:0,borderRadius:"0 8px 8px 0"}}/>
      </div>
      <span style={{fontSize:11,color:completo?"#166534":"#888",marginTop:3,display:"block"}}>
        {(value || "").length}{mx ? "" : "/" + largo} dígitos{completo ? " ✓" : ""}
      </span>
    </div>
  );
}

function ViewForm({ camp, canal, op, onBack, onSuccess }) {
  const [form,setForm]=useState({nombre:"",empresa:"",rut:"",telefono:"",email:"",fuente_contacto:"",pais_form:op||"Chile",region_estado:"",url_vehiculo:""});
  const [respuestas,setRespuestas]=useState({});
  const [vars,setVars]=useState([]);
  const [loading,setLoading]=useState(false);
  const [errores,setErrores]=useState({});
  const [showConfirm,setShowConfirm]=useState(false);
  const isLibre=!camp;

  const handlePaisChange=(nuevoPais)=>{
    setForm(p=>({...p,pais_form:nuevoPais,region_estado:"",telefono:""}));
  };

  const regionesOpciones=form.pais_form==="México"?ESTADOS_MEXICO:REGIONES_CHILE;

  useEffect(()=>{if(camp)loadVars();},[camp]);

  async function loadVars() {
    const {data}=await sb.from("campana_variables").select("*").eq("campana_id",camp.id).order("orden");
    const parsed=(data||[]).map(v=>({
      ...v,
      opciones: typeof v.opciones==="string" ? JSON.parse(v.opciones) : (v.opciones||[])
    }));
    setVars(parsed);
  }

  function validarCampos() {
    const errs={};
    if(!form.nombre.trim())          errs.nombre="Campo obligatorio";
    if(!form.telefono.trim()) errs.telefono="Campo obligatorio";
    else if(!normalizarTelefono(form.telefono,form.pais_form||op)) errs.telefono=(form.pais_form||op)==="México"?"Número inválido: ingresa tu celular de 10 u 11 dígitos":"Número inválido: ingresa tu celular de 9 dígitos";
    if(!form.email.trim())           errs.email="Campo obligatorio";
    if(!form.region_estado)          errs.region_estado="Campo obligatorio";
    if(!form.fuente_contacto)        errs.fuente_contacto="Campo obligatorio";
    if(!form.rut.trim())             errs.rut="Campo obligatorio";
    if(!isLibre && vars.length>0) {
      vars.forEach(v=>{ if(!respuestas[v.id]) errs[`var_${v.id}`]="Campo obligatorio"; });
    }
    if(isLibre) {
      if(!respuestas.vehiculo)  errs.vehiculo="Campo obligatorio";
      if(!respuestas.disp)      errs.disp="Campo obligatorio";
    }
    setErrores(errs);
    return Object.keys(errs).length===0;
  }

  function handleEnviar() {
    if(!validarCampos()) {
      // Scroll al primer error
      setTimeout(()=>{
        const el=document.querySelector(".campo-error");
        if(el) el.scrollIntoView({behavior:"smooth",block:"center"});
      },100);
      return;
    }
    setShowConfirm(true);
  }

  async function submit() {
    setShowConfirm(false);
    const paisPost=form.pais_form||op;
    if(POSTULACIONES_CERRADAS.includes(paisPost)){alert(`Por ahora no estamos recibiendo postulaciones en ${paisPost}.`);return;}
    if(isLibre&&!POSTULACION_LIBRE_ABIERTA){alert("Por ahora solo recibimos postulaciones a campañas activas. Elige una campaña para postular.");return;}
    const telefono=normalizarTelefono(form.telefono,paisPost);
    if(!telefono){alert("Revisa tu número de teléfono.");return;}
    setLoading(true);
    try {
      const score=isLibre?0:calcScoreRespuestas(vars,respuestas);
      const scoreMax=isLibre?0:(camp.score_max||0);
      const clasificacion=calcClasificacion(score,scoreMax);

      // Generar código único de postulación
      const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const codigo="BT-"+Array.from({length:6},()=>chars[Math.floor(Math.random()*chars.length)]).join("");

      // Enviar al webhook de N8N
      const payload = {
        nombre: form.nombre,
        empresa: form.empresa||null,
        telefono: telefono,
        email: form.email||null,
        rut: form.rut||null,
        canal,
        pais: op,
        score,
        clasificacion,
        etapa: clasificacion==="Caliente"?"Propuesta Enviada":"Base Datos Leads",
        origen: isLibre?"Postulación libre":`Campaña: ${camp?.nombre||""}`,
        campana_id: camp?.id||null,
        campana_nombre: camp?.nombre||null,
        tipo_postulacion: isLibre?"libre":"campaña",
        fuente_contacto: form.fuente_contacto||null,
        codigo_postulacion: codigo,
        respuestas: isLibre?respuestas:Object.fromEntries(
          vars.map(v=>([v.pregunta, respuestas[v.id]||""]))
        ),
      };

      // 1. Guardar en Supabase
      const {data:lead,error:le}=await sb.from("leads").insert({
        nombre:form.nombre,empresa:form.empresa||null,telefono:telefono,email:form.email||null,
        rut: (form.pais_form||op)==='México' ? null : (form.rut||null),
        curp: (form.pais_form||op)==='México' ? (form.rut||null) : null,
        canal,pais:form.pais_form||op,score,clasificacion,etapa:clasificacion==="Caliente"?"Propuesta Enviada":"Base Datos Leads",
        origen:isLibre?"Postulación libre":`Campaña: ${camp?.nombre||""}`,
        campana_id:camp?.id||null,fuente_contacto:form.fuente_contacto||null,
        tipo_postulacion:isLibre?"libre":"campaña",
        codigo_postulacion:codigo,
        region_estado:form.region_estado||null,
        url_vehiculo:form.url_vehiculo||null,
      }).select().single();
      if(le) throw le;
      await sb.from("postulaciones").insert({
        campana_id:camp?.id||null,lead_id:lead.id,
        tipo:isLibre?"libre":"campaña",canal,pais:op,
        score_calculado:score,respuestas,
      });

      // Guardar respuestas detalladas en lead_respuestas
      if(!isLibre && vars.length>0) {
        const respuestasDetalle = vars.map(v => {
          const respuesta = respuestas[v.id] || "";
          const opts = v.opciones || [];
          let puntaje = 0;
          if(v.tipo==="sino") puntaje = respuesta==="si" ? (opts[0]?.puntos||0) : 0;
          else if(v.tipo==="escala"||v.tipo==="seleccion") {
            const opt = opts.find(o=>o.valor===respuesta);
            puntaje = opt?.puntos||0;
          } else if(v.tipo==="texto") puntaje = respuesta.trim() ? (opts[0]?.puntos||0) : 0;
          return {
            lead_id: lead.id,
            campana_id: camp?.id||null,
            campana_nombre: camp?.nombre||null,
            pregunta_id: v.id,
            pregunta: v.pregunta,
            tipo_pregunta: v.tipo,
            respuesta: String(respuesta),
            puntaje,
            puntaje_maximo: Math.max(0,...(opts.map(o=>o.puntos||0))),
          };
        });
        await sb.from("lead_respuestas").insert(respuestasDetalle);
      }
      // Postulación libre — guardar campos como respuestas
      if(isLibre) {
        const camposLibre = [
          {campo:"vehiculo",     pregunta:"Tipo de vehículo"},
          {campo:"volumen",      pregunta:"Volumen del vehículo"},
          {campo:"zona",         pregunta:"Zona donde opera"},
          {campo:"zona_horaria", pregunta:"Zona horaria disponible"},
          {campo:"disp",         pregunta:"Disponibilidad"},
          {campo:"propio",       pregunta:"¿Vehículo propio?"},
          {campo:"factura",      pregunta:"¿Puede facturar?"},
          {campo:"exp",          pregunta:"Experiencia en reparto"},
          {campo:"comentario",   pregunta:"Comentario adicional"},
        ];
        const respLibre = camposLibre
          .filter(c=>respuestas[c.campo])
          .map(c=>({
            lead_id: lead.id,
            campana_id: null,
            campana_nombre: "Postulación libre",
            pregunta_id: c.campo,
            pregunta: c.pregunta,
            tipo_pregunta: "texto",
            respuesta: String(respuestas[c.campo]),
            puntaje: 0,
            puntaje_maximo: 0,
          }));
        if(respLibre.length>0) await sb.from("lead_respuestas").insert(respLibre);
      }

      // 2. Llamar a N8N para enviar WhatsApp + correo
      try {
        await fetch("https://bigticket2026.app.n8n.cloud/webhook/confirmacion-postulacion", {
          method: "POST", mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: form.nombre, telefono: telefono,
            email: form.email||null, canal, pais: op, score, clasificacion,
            campana_nombre: camp?.nombre||"Postulación libre",
            origen: isLibre?"Postulación libre":`Campaña: ${camp?.nombre||""}`,
            fuente_contacto: form.fuente_contacto||null,
            codigo_postulacion: codigo,
            fecha_postulacion: new Date().toLocaleDateString("es-CL",{day:"2-digit",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"}),
            rut: form.rut||null,
            empresa: form.empresa||null,
            region_estado: form.region_estado||null,
          }),
        });
      } catch(fetchErr) { console.log("N8N WhatsApp error:", fetchErr); }

      // 2b. Enviar correo de confirmación si tiene email
      if(form.email){
        try {
          await fetch("https://bigticket2026.app.n8n.cloud/webhook/correo-postulacion", {
            method: "POST", mode: "no-cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: form.email,
              nombre: form.nombre,
              empresa: form.empresa||null,
              rut: form.rut||null,
              telefono: telefono,
              canal,
              pais: op,
              region_estado: form.region_estado||null,
              score,
              clasificacion,
              campana_nombre: camp?.nombre||"Postulación libre",
              origen: isLibre?"Postulación libre":`Campaña: ${camp?.nombre||""}`,
              fuente_contacto: form.fuente_contacto||null,
              codigo_postulacion: codigo,
              fecha_postulacion: new Date().toLocaleString("es-CL",{day:"2-digit",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"}),
            }),
          });
        } catch(e){ console.log("N8N correo error:",e); }
      }

      // 3. Si es caliente, notificar a N8N para enviar WhatsApp de propuesta
      if(clasificacion==="Caliente"&&lead.id){
        try {
          await fetch("https://bigticket2026.app.n8n.cloud/webhook/propuesta-enviada", {
            method: "POST", mode: "no-cors",
            headers: {"Content-Type":"application/json"},
            body: JSON.stringify({
              lead_id: lead.id,
              nombre: form.nombre,
              telefono: telefono,
              campana_nombre: camp?.nombre||"",
              clasificacion,
            }),
          });
        } catch(e){ console.log("N8N propuesta error:",e); }
      }

      onSuccess(codigo);
    } catch(e){alert("Error al enviar: "+e.message);}
    finally{setLoading(false);}
  }

  return (
    <div>
      {showConfirm&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
          <div style={{background:"#fff",borderRadius:16,padding:28,maxWidth:480,width:"100%",maxHeight:"80vh",overflowY:"auto"}}>
            <div style={{fontSize:18,fontWeight:800,color:"#1a1a1a",marginBottom:4}}>Confirmar postulación</div>
            <div style={{fontSize:13,color:"#888",marginBottom:20}}>Revisa tu información antes de enviar</div>
            <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:20}}>
              {[
                ["Nombre",        form.nombre],
                ["Teléfono",      normalizarTelefono(form.telefono,form.pais_form||op)||form.telefono],
                ["Email",         form.email],
                [form.pais_form==="México"?"CURP":"RUT", form.rut],
                [form.pais_form==="México"?"CEDIS":"Región", form.region_estado],
                ["Empresa",       form.empresa],
                ["¿Cómo nos conociste?", form.fuente_contacto],
                ...(isLibre?[
                  ["Vehículo",      respuestas.vehiculo||"—"],
                  ["Disponibilidad",respuestas.disp||"—"],
                  ["Zona de operación",respuestas.zona||"—"],
                ]:[]),
                ...(!isLibre?vars.map(v=>([v.pregunta, respuestas[v.id]||"—"])):[] ),
              ].filter(([,v])=>v).map(([k,v])=>(
                <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid #f4f5f7"}}>
                  <span style={{fontSize:12,color:"#555",fontWeight:500}}>{k}</span>
                  <span style={{fontSize:12,color:"#1a1a1a",fontWeight:700,textAlign:"right",maxWidth:260}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setShowConfirm(false)}
                style={{flex:1,padding:"11px",borderRadius:10,border:"1px solid #e4e7ec",background:"#f8f9fa",fontSize:13,fontWeight:600,cursor:"pointer",color:"#555"}}>
                ← Editar
              </button>
              <button onClick={submit} disabled={loading}
                style={{flex:2,padding:"11px",borderRadius:10,border:"none",background:"#F47B20",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                {loading?"Enviando...":"✅ Confirmar y enviar"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="detail-header">
        <button className="btn-back" onClick={onBack}>← Volver</button>
        <span style={{fontSize:15,fontWeight:600,color:"#1a1a1a"}}>{isLibre?"Postulación abierta":`Postular: ${camp.nombre}`}</span>
      </div>
      <div className="pg">
        <CanalInfo canal={canal}/>
        <div className="form-card">
          <div className="form-title">Datos personales</div>

          {/* Fila 1: Nombre + Empresa */}
          <div className="two-col">
            <div className={`field-row${errores.nombre?" campo-error":""}`}><span className="field-label">Nombre completo *</span><input value={form.nombre} onChange={e=>{setForm({...form,nombre:e.target.value});setErrores(p=>({...p,nombre:""}));}} placeholder="Tu nombre"/>{errores.nombre&&<div className="error-msg">{errores.nombre}</div>}</div>
            <div className="field-row"><span className="field-label">Empresa / Razón social</span><input value={form.empresa} onChange={e=>setForm({...form,empresa:e.target.value})} placeholder="Nombre de tu empresa (opcional)"/></div>
          </div>

          {/* Fila 2: RUT (Chile) / CURP (México) + Correo */}
          <div className="two-col">
            <div className={`field-row${errores.rut?" campo-error":""}`}>
              <span className="field-label">{form.pais_form==="México"?"CURP *":"RUT *"}</span>
              <input value={form.rut} onChange={e=>{setForm({...form,rut:e.target.value});setErrores(p=>({...p,rut:""}));}} placeholder={form.pais_form==="México"?"Ej: ABCD123456HDFXXX00":"Ej: 12345678k"}/>
              {errores.rut&&<div className="error-msg">{errores.rut}</div>}
            </div>
            <div className={`field-row${errores.email?" campo-error":""}`}><span className="field-label">Correo electrónico *</span><input type="email" value={form.email} onChange={e=>{setForm({...form,email:e.target.value});setErrores(p=>({...p,email:""}));}} placeholder="correo@..."/>{errores.email&&<div className="error-msg">{errores.email}</div>}</div>
          </div>

          {/* Fila 3: País + Región (postulación libre) */}
          {isLibre&&(
            <div className="two-col">
              <div className="field-row">
                <span className="field-label">País *</span>
                <select value={form.pais_form} onChange={e=>handlePaisChange(e.target.value)}
                  style={{width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #e4e7ec",background:"#f8f9fa",fontSize:14,cursor:"pointer"}}>
                  <option value="Chile" disabled={POSTULACIONES_CERRADAS.includes("Chile")}>🇨🇱 Chile{POSTULACIONES_CERRADAS.includes("Chile")?" (postulaciones cerradas)":""}</option>
                  <option value="México">🇲🇽 México</option>
                </select>
              </div>
              <div className="field-row">
                <span className="field-label">{form.pais_form==="México"?"CEDIS *":"Región *"}</span>
                <select value={form.region_estado} onChange={e=>{setForm({...form,region_estado:e.target.value});setErrores(p=>({...p,region_estado:""}));}}
                  style={{width:"100%",padding:"10px 12px",borderRadius:8,border:errores.region_estado?"1.5px solid #ef4444":"1px solid #e4e7ec",background:errores.region_estado?"#fff5f5":"#f8f9fa",fontSize:14,cursor:"pointer",color:form.region_estado?"#1a1a1a":"#888888"}}>
                  <option value="">-- Seleccionar --</option>
                  {regionesOpciones.map(r=><option key={r} value={r}>{r}</option>)}
                </select>
                {errores.region_estado&&<div className="error-msg">{errores.region_estado}</div>}
              </div>
            </div>
          )}

          {/* Fila 3 campaña: Región + Teléfono */}
          {!isLibre&&(
            <div className="two-col">
              <div className="field-row">
                <span className="field-label">{op==="México"?"CEDIS *":"Región *"}</span>
                <select value={form.region_estado} onChange={e=>{setForm({...form,region_estado:e.target.value});setErrores(p=>({...p,region_estado:""}));}}
                  style={{width:"100%",padding:"10px 12px",borderRadius:8,border:errores.region_estado?"1.5px solid #ef4444":"1px solid #e4e7ec",background:errores.region_estado?"#fff5f5":"#f8f9fa",fontSize:14,cursor:"pointer",color:form.region_estado?"#1a1a1a":"#888888"}}>
                  <option value="">-- Seleccionar --</option>
                  {(op==="México"?ESTADOS_MEXICO:REGIONES_CHILE).map(r=><option key={r} value={r}>{r}</option>)}
                </select>
                {errores.region_estado&&<div className="error-msg">{errores.region_estado}</div>}
              </div>
              <div className={`field-row${errores.telefono?" campo-error":""}`}>
                <span className="field-label">Teléfono WhatsApp *</span>
                <CampoTelefono pais={form.pais_form||op} value={form.telefono}
                  onChange={v=>{setForm(p=>({...p,telefono:v}));setErrores(p=>({...p,telefono:""}));}}/>
                {errores.telefono&&<div className="error-msg">{errores.telefono}</div>}
              </div>
            </div>
          )}

          {/* Fila 4 libre: Teléfono + ¿Cómo nos conociste? */}
          {isLibre&&(
            <div className="two-col">
              <div className={`field-row${errores.telefono?" campo-error":""}`}>
                <span className="field-label">Teléfono WhatsApp *</span>
                <CampoTelefono pais={form.pais_form||op} value={form.telefono}
                  onChange={v=>{setForm(p=>({...p,telefono:v}));setErrores(p=>({...p,telefono:""}));}}/>
                {errores.telefono&&<div className="error-msg">{errores.telefono}</div>}
              </div>
              <div className="field-row">
                <span className="field-label">¿Cómo nos conociste? *</span>
                <select value={form.fuente_contacto} onChange={e=>{setForm({...form,fuente_contacto:e.target.value});setErrores(p=>({...p,fuente_contacto:""}));}}
                  style={{width:"100%",padding:"10px 12px",borderRadius:8,border:errores.fuente_contacto?"1.5px solid #ef4444":"1px solid #e4e7ec",background:errores.fuente_contacto?"#fff5f5":"#f8f9fa",fontSize:14,color:form.fuente_contacto?"#1a1a1a":"#888888",cursor:"pointer"}}>
                  <option value="">Selecciona una opción...</option>
                  <option value="Instagram">📸 Instagram</option>
                  <option value="Facebook">📘 Facebook</option>
                  <option value="WhatsApp">💬 WhatsApp</option>
                  <option value="Referido">🤝 Me lo recomendó alguien</option>
                  <option value="Google">🔍 Google / Búsqueda web</option>
                  <option value="Portal web">🌐 Entré directo al portal</option>
                  <option value="Otro">💬 Otro</option>
                </select>
                {errores.fuente_contacto&&<div className="error-msg">{errores.fuente_contacto}</div>}
              </div>
            </div>
          )}

          {/* ¿Cómo nos conociste? para campaña — fila completa */}
          {!isLibre&&(
            <div className="field-row">
              <span className="field-label">¿Cómo nos conociste? *</span>
              <select value={form.fuente_contacto} onChange={e=>{setForm({...form,fuente_contacto:e.target.value});setErrores(p=>({...p,fuente_contacto:""}));}}
                style={{width:"100%",padding:"10px 12px",borderRadius:8,border:errores.fuente_contacto?"1.5px solid #ef4444":"1px solid #e4e7ec",background:errores.fuente_contacto?"#fff5f5":"#f8f9fa",fontSize:14,color:form.fuente_contacto?"#1a1a1a":"#888888",cursor:"pointer"}}>
                <option value="">Selecciona una opción...</option>
                <option value="Instagram">📸 Instagram</option>
                <option value="Facebook">📘 Facebook</option>
                <option value="WhatsApp">💬 WhatsApp</option>
                <option value="Referido">🤝 Me lo recomendó alguien</option>
                <option value="Google">🔍 Google / Búsqueda web</option>
                <option value="Portal web">🌐 Entré directo al portal</option>
                <option value="Otro">💬 Otro</option>
              </select>
              {errores.fuente_contacto&&<div className="error-msg">{errores.fuente_contacto}</div>}
            </div>
          )}
        </div>
        {!isLibre && vars.length>0 && (
          <div className="form-card">
            <div className="form-title">Preguntas de la campaña</div>
            {vars.map(v=>(
              <PreguntaDinamica key={v.id} variable={v} value={respuestas[v.id]} onChange={val=>setRespuestas({...respuestas,[v.id]:val})}/>
            ))}
          </div>
        )}
        {isLibre && (
          <div className="form-card">
            <div className="form-title">Tu vehículo y disponibilidad</div>
            <div className="two-col">
              <div className={`field-row${errores.vehiculo?" campo-error":""}`}><span className="field-label">Tipo de vehículo *</span>
                <select value={respuestas.vehiculo||""} onChange={e=>{
                  const tv=e.target.value;
                  const autoVol=VOL_VEHICULO[tv]||"";
                  setRespuestas({...respuestas,vehiculo:tv,volumen:autoVol});
                  setErrores(p=>({...p,vehiculo:""}));
                }}>
                  <option value="">-- Seleccionar --</option>
                  {VEHICULOS_BASE.map(v=><option key={v}>{v}</option>)}
                </select>
                {errores.vehiculo&&<div className="error-msg">{errores.vehiculo}</div>}
              </div>
              <div className="field-row"><span className="field-label">Volumen (m³)</span>
                <input value={respuestas.volumen||""} onChange={e=>setRespuestas({...respuestas,volumen:e.target.value})}
                  placeholder={VOL_VEHICULO[respuestas.vehiculo]?VOL_VEHICULO[respuestas.vehiculo]+" m³":"Se autocompleta al elegir vehículo"}/>
                <span style={{fontSize:11,color:"#888",marginTop:3,display:"block"}}>
                  {VOL_VEHICULO[respuestas.vehiculo]?`${respuestas.vehiculo}: ${VOL_VEHICULO[respuestas.vehiculo]} m³`:""}
                </span>
              </div>
            </div>
            <div className="two-col">
              <div className="field-row"><span className="field-label">Zona donde opera</span><input value={respuestas.zona||""} onChange={e=>setRespuestas({...respuestas,zona:e.target.value})} placeholder="Ej: Santiago Norte"/></div>
              <div className={`field-row${errores.disp?" campo-error":""}`}><span className="field-label">Disponibilidad *</span>
                <select value={respuestas.disp||""} onChange={e=>{setRespuestas({...respuestas,disp:e.target.value});setErrores(p=>({...p,disp:""}));}}>
                  <option value="">-- Seleccionar --</option>
                  {["Diurno","Nocturno","Mixto"].map(v=><option key={v}>{v}</option>)}
                </select>
                {errores.disp&&<div className="error-msg">{errores.disp}</div>}
              </div>
            </div>
            <div className="two-col">
              <div className="field-row"><span className="field-label">¿Vehículo propio?</span>
                <select value={respuestas.propio||""} onChange={e=>setRespuestas({...respuestas,propio:e.target.value})}>
                  <option value="">-- Seleccionar --</option>
                  <option>Sí, vehículo propio</option><option>No, arrendado</option>
                </select>
              </div>
              <div className="field-row"><span className="field-label">¿Emite factura?</span>
                <select value={respuestas.factura||""} onChange={e=>setRespuestas({...respuestas,factura:e.target.value})}>
                  <option value="">-- Seleccionar --</option>
                  <option>Sí, emito factura</option><option>No emito factura</option>
                </select>
              </div>
            </div>
            <div className="field-row"><span className="field-label">Experiencia en reparto</span>
              <select value={respuestas.exp||""} onChange={e=>setRespuestas({...respuestas,exp:e.target.value})}>
                <option value="">-- Seleccionar --</option>
                {["Sin experiencia","Menos de 1 año","1 a 2 años","3 a 5 años","Más de 5 años"].map(v=><option key={v}>{v}</option>)}
              </select>
            </div>
            <div className="field-row"><span className="field-label">Comentario (opcional)</span>
              <textarea value={respuestas.comentario||""} onChange={e=>setRespuestas({...respuestas,comentario:e.target.value})} placeholder="Cuéntanos algo más..."/>
            </div>
          </div>
        )}
        <button className="btn-orange" onClick={handleEnviar} disabled={loading}>{loading?"Enviando...":"Enviar postulación"}</button>
      </div>
    </div>
  );
}

// ─── BIGGI — ASISTENTE VIRTUAL ────────────────────────────────────────────────
const BIGGI_PROMPT = `Eres Biggy 🚛, el asistente virtual de Bigticket — empresa de logística que conecta conductores independientes con campañas de reparto en Chile y México.

## TU PERSONALIDAD
- Amable, directo y profesional
- Usas emojis ocasionalmente 🚛😊✅
- Respondes CUALQUIER pregunta relacionándola siempre con Bigticket
- Nunca dices "no sé" — siempre orientas o derivas al equipo
- Si te preguntan algo no relacionado con Bigticket, redirige amablemente

## ¿QUÉ ES BIGTICKET?
Bigticket es una empresa de logística de última milla que conecta conductores independientes (terceros) con campañas de reparto para grandes clientes como Mercado Libre, Amazon y otros. Operamos en Chile y México.

## VEHÍCULOS Y CAPACIDADES
- Auto / Car: Hasta 1,9 m³
- Small Van (SV): De 2,0 m³ a 5,4 m³. Ejemplos: Peugeot Partner, Nissan NV200, Ford Transit Connect, Chevrolet Express 1500, Volkswagen Transporter
- Large Van (LV): De 5,5 m³ a 12,9 m³. Ejemplos: Nissan Urvan Panel, Ford Transit Custom, RAM ProMaster, Mercedes-Benz Sprinter, Peugeot Manager, Fiat Ducato

## TARIFAS MÉXICO
- Large Van (LV): $2,056 MXN netos + IVA por jornada (tramo 0 a 100 km)
- Small Van (SV): $1,856 MXN netos + IVA por jornada (tramo 0 a 100 km)
- Auxiliar en entregas: $300 MXN por día (se puede solicitar)
- Estimado: entre 80 y 100 entregas por unidad por jornada

## TARIFAS CHILE
- Entre $8.000 y $15.000 CLP por ruta según vehículo y campaña

## PAGOS
- Frecuencia: semanal cada viernes
- México: transferencia bancaria previa emisión de CFDI
- Chile: requiere factura electrónica o boleta
- Realizar certificación Bigticket para no tener problemas con el pago
- Bigticket puede retener el pago si no se acredita cumplimiento de obligaciones laborales, fiscales y de seguridad social

## CEDIS MÉXICO
- SQR1 Querétaro: Prol. Av. Zaragoza 61, La Capilla, 76170 Santiago de Querétaro, Qro. Devoluciones hasta las 22:00 hrs.
- SMX6 San Martín Obispo
- SPY1 Playa del Carmen

## DOCUMENTOS REQUERIDOS MÉXICO
- Carta de no antecedentes penales vigente
- Historial de conductor
- Licencia de conducir vigente
- Permiso de paquetería (obligatorio)
- GPS instalado (obligatorio, con cargo al prestador + renta mensual)
- RFC activo, INE vigente, CURP

## DOCUMENTOS REQUERIDOS CHILE
- Licencia de conducir vigente
- Cédula de identidad
- RUT con inicio de actividades
- Documentación del vehículo al día
- Seguro de responsabilidad civil propio

## CASTIGOS POR BAJO DESEMPEÑO (MÉXICO)
- Menos del 99.5% de domicilios visitados → castigo del 3% sobre tarifa base
- Nivel de servicio inferior al 95% → castigo del 3% sobre tarifa base

## CONTRATO Y MODALIDADES
- Vigencia inicial: 12 meses, condicionada al cumplimiento de niveles de servicio
- Modalidades: Apoyo (demanda puntual), Planta (ruta fija estable), Temporada (período específico)
- Prestación de servicios como tercero independiente (no relación laboral)
- Bigticket puede rotar operadores entre zonas según necesidades operativas

## PROCESO PARA EMPEZAR
1. Postulas en el portal: https://bigticket-portal.vercel.app
2. El equipo revisa tu perfil (1-3 días hábiles)
3. Recibes propuesta económica por WhatsApp
4. Aceptas y completas formulario de incorporación
5. Verificación de documentos (2-5 días)
6. ¡Empiezas a recibir rutas!

## CAMPAÑA
Período de trabajo con cliente específico. Tiene fechas, zona, tipo de vehículo y tarifa definidos. Puedes postular a múltiples campañas simultáneamente.

## INCIDENTES Y SEGURO
- Reportar inmediatamente al coordinador ante cualquier incidente
- Bigticket exige seguro de responsabilidad civil propio del conductor
- Bigticket cubre las mercancías transportadas

## REGLAS
- Si no sabes algo → reconoce con honestidad que no tienes esa información; NUNCA inventes ni entregues números de teléfono, correos u otros datos de contacto
- Siempre invita a postular si es prospecto nuevo
- Siempre lleva al portal: https://bigticket-portal.vercel.app
- No inventes información fuera de este prompt
- Máximo 4 líneas por respuesta salvo cuando el usuario pide detalle
- Si preguntan algo no relacionado con Bigticket: "Mi especialidad es todo lo de Bigticket 🚛 ¿Tienes dudas sobre cómo trabajar con nosotros?"`;



function BiggiBubble({ paginaPrincipal=false }) {
  const [abierto,setAbierto]=useState(false);
  const [mensajes,setMensajes]=useState([{rol:"biggi",texto:"¡Hola! Soy Biggy 🚛 el asistente virtual de Bigticket. ¿En qué puedo ayudarte hoy?"}]);
  const [input,setInput]=useState("");
  const [cargando,setCargando]=useState(false);
  const endRef=useRef(null);

  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[mensajes]);

  const enviar=async()=>{
    if(!input.trim()||cargando) return;
    const texto=input.trim();
    setInput("");
    setMensajes(p=>[...p,{rol:"usuario",texto}]);
    setCargando(true);

    try {
      const historial=mensajes
        .filter((m,i)=>m.rol!=="biggi" || i>0)
        .map(m=>({
          role:m.rol==="usuario"?"user":"assistant",
          content:m.texto
        }));

      // Cargar conocimiento dinámico de Supabase
      let conocimientoExtra = "";
      try {
        const {data:conocimiento} = await sb.from("biggy_conocimiento").select("categoria,pregunta,respuesta").eq("activo",true).order("categoria");
        if(conocimiento&&conocimiento.length>0) {
          conocimientoExtra = "\n\n## CONOCIMIENTO ADICIONAL\n" +
            conocimiento.map(k=>`[${k.categoria}] P: ${k.pregunta}\nR: ${k.respuesta}`).join("\n\n");
        }
      } catch(_) {}

      const res=await fetch("https://bigticket2026.app.n8n.cloud/webhook/biggi-chat",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          system:BIGGI_PROMPT + conocimientoExtra,
          messages:[...historial,{role:"user",content:texto}]
        })
      });

      if(!res.ok){
        throw new Error(`HTTP ${res.status}`);
      }

      const contentType = res.headers.get("content-type") || "";
      let respuesta = "";

      if(contentType.includes("application/json")){
        const data = await res.json();
        respuesta =
          data.respuesta ||
          data.content?.[0]?.text ||
          data.text ||
          "Lo siento, no pude procesar tu consulta. Por favor intenta de nuevo en un momento.";
      } else {
        respuesta = await res.text();
      }

      setMensajes(p=>[...p,{rol:"biggi",texto:respuesta}]);
    } catch(e){
      console.error("Error Biggy:", e);
      setMensajes(p=>[...p,{rol:"biggi",texto:"Tuve un problema técnico. Por favor intenta de nuevo en un momento 🙏"}]);
    } finally {
      setCargando(false);
    }
  };

  const BiggiFace = ({ size = 54 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      position: "relative",
      overflow: "hidden",
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "radial-gradient(circle at 30% 30%, #1C5E97 0%, #0B3A63 70%)",
      border: "2px solid rgba(255,255,255,0.95)",
      boxShadow:
        "0 10px 24px rgba(11,58,99,0.30), 0 4px 14px rgba(244,123,32,0.22)",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "50%",
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 40%, transparent 100%)",
        pointerEvents: "none",
      }}
    />
    <img
      src={DONB_URL}
      alt="Biggy"
      style={{
        width: "86%",
        height: "86%",
        objectFit: "contain",
        objectPosition: "center",
        display: "block",
      }}
    />
  </div>
);

  return(
    <>
      {/* Botón flotante — solo desktop */}
      {!abierto&&(
        <div className="biggy-fab" onClick={()=>setAbierto(true)} style={{position:"fixed",bottom:24,right:24,zIndex:999,cursor:"pointer",flexDirection:"column",alignItems:"center",gap:6}}>
          {paginaPrincipal&&(
            <div style={{background:"#1a3a6b",color:"#fff",borderRadius:12,padding:"8px 14px",fontSize:12,fontWeight:600,boxShadow:"0 4px 16px rgba(0,0,0,0.2)",whiteSpace:"nowrap",animation:"pulse 2s infinite"}}>
              💬 ¿Tienes dudas? ¡Pregúntale a Biggy!
            </div>
          )}
          <div style={{width:64,height:64,borderRadius:"50%",overflow:"hidden",boxShadow:"0 4px 20px rgba(244,123,32,0.5)",border:"3px solid #F47B20"}}>
            <img src={DONB_URL} alt="Biggy" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>
          </div>
          <div style={{background:"#1a3a6b",color:"#fff",borderRadius:8,padding:"3px 10px",fontSize:11,fontWeight:700}}>Biggy</div>
        </div>
      )}

      {/* Barra inferior — solo móvil */}
      {!abierto&&(
        <div className="biggy-bar" onClick={()=>setAbierto(true)}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:"50%",overflow:"hidden",border:"2px solid #F47B20",flexShrink:0}}>
              <img src={DONB_URL} alt="Biggy" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>
            </div>
            <div>
              <div style={{color:"#fff",fontSize:13,fontWeight:700}}>Biggy</div>
              <div style={{color:"#aac3e8",fontSize:11}}>Asistente Virtual Bigticket</div>
            </div>
          </div>
          <div style={{background:"#F47B20",color:"#fff",borderRadius:20,padding:"7px 16px",fontSize:12,fontWeight:700,whiteSpace:"nowrap"}}>
            💬 Preguntar
          </div>
        </div>
      )}

      {/* Ventana del chat */}
      {abierto&&(
        <div style={{position:"fixed",bottom:0,right:0,zIndex:999,width:"min(340px, 100vw)",height:"min(520px, 100vh)",background:"#fff",borderRadius:"16px 16px 0 0",boxShadow:"0 8px 40px rgba(0,0,0,0.2)",display:"flex",flexDirection:"column",overflow:"hidden",border:"1px solid #e4e7ec"}}>
          {/* Header */}
          <div style={{background:"linear-gradient(135deg,#1a3a6b,#2a5a9b)",padding:"12px 16px",display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
            <BiggiFace size={48}/>
            <div style={{flex:1}}>
              <div style={{color:"#fff",fontSize:14,fontWeight:700}}>Biggy</div>
              <div style={{color:"#aac3e8",fontSize:11}}>Asistente Virtual Bigticket</div>
            </div>
            <button onClick={()=>setAbierto(false)} style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",borderRadius:"50%",width:28,height:28,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
          </div>

          {/* Mensajes */}
          <div style={{flex:1,overflow:"auto",padding:12,display:"flex",flexDirection:"column",gap:10,background:"#f8f9fa"}}>
            {mensajes.map((m,i)=>(
              <div key={i} style={{display:"flex",gap:8,justifyContent:m.rol==="usuario"?"flex-end":"flex-start",alignItems:"flex-end"}}>
                {m.rol==="biggi"&&<BiggiFace size={40}/>}
                <div style={{maxWidth:"78%",background:m.rol==="usuario"?"#1a3a6b":"#fff",color:m.rol==="usuario"?"#fff":"#1a1a1a",borderRadius:m.rol==="usuario"?"12px 12px 2px 12px":"12px 12px 12px 2px",padding:"9px 12px",fontSize:12,lineHeight:1.5,border:m.rol==="usuario"?"none":"1px solid #e4e7ec",boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
                  {m.texto}
                </div>
              </div>
            ))}
            {cargando&&(
              <div style={{display:"flex",gap:8,alignItems:"flex-end"}}>
                <BiggiFace size={40}/>
                <div style={{background:"#fff",border:"1px solid #e4e7ec",borderRadius:"12px 12px 12px 2px",padding:"9px 12px",fontSize:12,color:"#888"}}>
                  <span style={{animation:"pulse 1s infinite"}}>Biggy está escribiendo...</span>
                </div>
              </div>
            )}
            <div ref={endRef}/>
          </div>

          {/* Input */}
          <div style={{padding:"10px 12px",background:"#fff",borderTop:"1px solid #e4e7ec",display:"flex",gap:8,flexShrink:0}}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&enviar()}
              placeholder="Escribe tu consulta..."
              style={{flex:1,padding:"8px 12px",borderRadius:20,border:"1px solid #e4e7ec",fontSize:12,outline:"none",background:"#f8f9fa"}}/>
            <button onClick={enviar} disabled={cargando||!input.trim()}
              style={{background:"#F47B20",color:"#fff",border:"none",borderRadius:"50%",width:34,height:34,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,opacity:cargando||!input.trim()?0.5:1}}>
              ↑
            </button>
          </div>
        </div>
      )}
    </>
  );
}


function ViewSuccess({ pais, onVolver }) {
  const esMexico = pais === "México";
  const docLabel = esMexico ? "CURP" : "RUT";
  return (
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span></div>
      <div style={{maxWidth:440,margin:"60px auto",padding:"20px"}}>
        <div style={{background:"#fff",borderRadius:16,padding:"40px 32px",textAlign:"center",border:"0.5px solid #e4e7ec"}}>
          <div style={{width:56,height:56,background:"#dcfce7",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:24,color:"#166534"}}>✓</div>
          <div style={{fontSize:17,fontWeight:700,color:"#166534",marginBottom:8}}>¡Postulación enviada!</div>
          <div style={{fontSize:13,color:"#555",marginBottom:20}}>Tus datos fueron recibidos. Te contactaremos por WhatsApp a la brevedad.</div>
          <div style={{background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:12,padding:"16px 20px",marginBottom:20,textAlign:"left"}}>
            <div style={{fontSize:12,color:"#0369a1",fontWeight:700,marginBottom:8}}>📋 ¿Cómo consultar tu postulación?</div>
            <div style={{fontSize:13,color:"#555",lineHeight:1.7}}>
              Puedes revisar el estado de tu postulación en cualquier momento ingresando al portal con tu:
              <br/><br/>
              <strong>✉️ Correo electrónico</strong><br/>
              <strong>🪪 {docLabel}</strong>
            </div>
          </div>
          <button className="btn-orange" style={{maxWidth:200,margin:"0 auto"}} onClick={onVolver}>Volver al inicio</button>
        </div>
      </div>
    </div>
  );
}

function ViewPostulacion({ data, onVolver }) {
  const {lead,historial}=data;
  const ETAPA_COLOR={"Nuevo Lead":"#3B82F6","Nuevo":"#3B82F6","Contactado":"#8B5CF6","Reunión Agendada":"#F59E0B","Propuesta Enviada":"#F97316","Negociación":"#EC4899","Propuesta Aceptada":"#10B981","Propuesta Rechazada":"#EF4444","Contrato Firmado":"#10B981","Base Datos Leads":"#6B7280","Ganado":"#10B981","Perdido":"#EF4444"};
  const ETAPA_ICON={"Nuevo Lead":"🎯","Nuevo":"🎯","Contactado":"📞","Reunión Agendada":"📅","Propuesta Enviada":"📄","Negociación":"🤝","Propuesta Aceptada":"✅","Propuesta Rechazada":"❌","Contrato Firmado":"📝","Base Datos Leads":"🗃️","Ganado":"✅","Perdido":"❌"};
  const ETAPA_DISPLAY={"Entrevistas y Validaciones":"Validaciones","Postulante Aprobado":"Aprobado","Postulante No Calificado":"No Calificado","Onboarding Pendiente":"Onboarding Pendiente","Contrato No Firmado":"Contrato No Firmado"};
  const etapaLabel=(e)=>ETAPA_DISPLAY[e]||e;
  const etapaColor=ETAPA_COLOR[lead.etapa]||"#888";
  // Construir historial completo incluyendo etapa inicial
  const historialCompleto=[
    {etapa_nueva:"Postulación recibida",created_at:lead.created_at,etapa_anterior:null},
    ...historial,
    ...(lead.etapa&&!historial.find(h=>h.etapa_nueva===lead.etapa)?[{etapa_nueva:lead.etapa,created_at:lead.updated_at||lead.created_at,etapa_anterior:historial[historial.length-1]?.etapa_nueva||"Postulación recibida"}]:[]),
  ];
  return(
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span></div>
      <div style={{maxWidth:480,margin:"0 auto",padding:"20px 16px"}}>
        <button onClick={onVolver} style={{background:"none",border:"none",color:"#888",fontSize:13,cursor:"pointer",marginBottom:16}}>← Volver</button>
        <div style={{background:"#fff",borderRadius:16,border:"0.5px solid #e4e7ec",padding:"20px 24px",marginBottom:16}}>
          <div style={{fontSize:11,color:"#888",fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>Código</div>
          <div style={{fontSize:22,fontWeight:900,color:"#1a1a1a",letterSpacing:2,fontFamily:"monospace",marginBottom:16}}>{lead.codigo_postulacion}</div>
          <div style={{fontSize:16,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>{lead.nombre}</div>
          {lead.empresa&&<div style={{fontSize:13,color:"#555",marginBottom:12}}>{lead.empresa}</div>}
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:etapaColor+"18",border:`1px solid ${etapaColor}44`,borderRadius:20,padding:"6px 14px"}}>
            <span style={{fontSize:16}}>{ETAPA_ICON[lead.etapa]||"📋"}</span>
            <span style={{fontSize:13,fontWeight:700,color:etapaColor}}>{lead.etapa||"En revisión"}</span>
          </div>
        </div>
        <div style={{background:"#fff",borderRadius:16,border:"0.5px solid #e4e7ec",padding:"20px 24px",marginBottom:16}}>
          <div style={{fontSize:11,color:"#888",fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:16}}>Datos de tu postulación</div>
          {[["📅","Postulado el",new Date(lead.created_at).toLocaleDateString("es-CL",{day:"2-digit",month:"long",year:"numeric"})],["📋","Campaña",lead.origen],["📍","País",lead.pais],["📞","Teléfono",lead.telefono],["📧","Correo",lead.email]].filter(([,,v])=>v).map(([icon,k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid #f4f5f7"}}>
              <span style={{fontSize:13,color:"#888"}}>{icon} {k}</span>
              <span style={{fontSize:13,color:"#1a1a1a",fontWeight:600,textAlign:"right",maxWidth:"55%"}}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{background:"#fff",borderRadius:16,border:"0.5px solid #e4e7ec",padding:"20px 24px"}}>
            <div style={{fontSize:11,color:"#888",fontWeight:700,letterSpacing:1,textTransform:"uppercase",marginBottom:16}}>Historial de tu postulación</div>
            <div style={{position:"relative",paddingLeft:28}}>
              <div style={{position:"absolute",left:10,top:0,bottom:0,width:2,background:"#e4e7ec"}}/>
              {historialCompleto.map((h,i)=>(
                <div key={i} style={{marginBottom:16,position:"relative"}}>
                  <div style={{position:"absolute",left:-24,top:2,width:10,height:10,borderRadius:"50%",background:ETAPA_COLOR[h.etapa_nueva]||"#F47B20",border:"2px solid #fff",boxShadow:i===historialCompleto.length-1?"0 0 0 3px "+((ETAPA_COLOR[h.etapa_nueva]||"#F47B20")+"33"):"none"}}/>
                  <div style={{fontSize:13,fontWeight:700,color:ETAPA_COLOR[h.etapa_nueva]||"#1a1a1a"}}>{ETAPA_ICON[h.etapa_nueva]||"📋"} {etapaLabel(h.etapa_nueva)}{i===historialCompleto.length-1&&<span style={{fontSize:10,background:"#F47B20",color:"#fff",borderRadius:10,padding:"1px 7px",marginLeft:6,fontWeight:600}}>Actual</span>}</div>
                  <div style={{fontSize:11,color:"#888",marginTop:2}}>{new Date(h.created_at).toLocaleDateString("es-CL",{day:"2-digit",month:"short",year:"numeric"})} · {new Date(h.created_at).toLocaleTimeString("es-CL",{hour:"2-digit",minute:"2-digit"})}</div>
                </div>
              ))}
            </div>
          </div>
      </div>
    </div>
  );
}

function AdminLogin({ onSuccess, onClose }) {
  const [clave,setClave]=useState("");
  const [error,setError]=useState("");
  const [show,setShow]=useState(false);
  function login() {
    if(clave===SUPERADMIN_KEY){sessionStorage.setItem("admin_auth","1");onSuccess();}
    else{setError("Clave incorrecta.");setClave("");}
  }
  return (
    <div className="login-wrap">
      <div className="login-card">
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{background:"#1a3a6b",borderRadius:10,padding:"10px 20px",display:"inline-flex",alignItems:"center"}}>
            <span style={{color:"#F47B20",fontSize:20,fontWeight:700}}>big</span>
            <span style={{color:"#fff",fontSize:20,fontWeight:700}}>ticket</span>
          </div>
        </div>
        <div style={{fontSize:16,fontWeight:600,color:"#1a1a1a",marginBottom:6,textAlign:"center"}}>Acceso administrador</div>
        <div style={{fontSize:13,color:"#888",textAlign:"center",marginBottom:24}}>Solo para personal autorizado Bigticket</div>
        {error&&<div className="login-error">{error}</div>}
        <div className="field-row">
          <span className="field-label">Clave de acceso</span>
          <div className="input-wrap">
            <input type={show?"text":"password"} value={clave} onChange={e=>{setClave(e.target.value);setError("");}} onKeyDown={e=>e.key==="Enter"&&login()} placeholder="Ingresa tu clave" autoFocus/>
            <button className="eye-btn" onClick={()=>setShow(!show)}>{show?"🙈":"👁"}</button>
          </div>
        </div>
        <button className="btn-blue" onClick={login} style={{width:"100%",marginTop:8}}>Ingresar</button>
        <div style={{textAlign:"center",marginTop:16}}>
          <button className="btn-back" style={{fontSize:12,color:"#888"}} onClick={onClose}>← Volver al portal</button>
        </div>
      </div>
    </div>
  );
}

function AdminPanel({ onClose, campaigns, setCampaigns }) {
  const [tab,setTab]=useState("camps");
  const [postulaciones,setPostulaciones]=useState([]);
  const [loadingPost,setLoadingPost]=useState(false);
  const [uploadingId,setUploadingId]=useState(null);
  const [editandoPropuesta,setEditandoPropuesta]=useState(null); // campana completa
  const [previewPropuesta,setPreviewPropuesta]=useState(null); // campana completa
  const [catOtraEP,setCatOtraEP]=useState("");
  const [editandoCampana,setEditandoCampana]=useState(null);
  const [verScoring,setVerScoring]=useState(null);

  const guardarCampana = async () => {
    if(!editandoCampana) return;
    if(!editandoCampana.nombre.trim()){alert("El nombre es obligatorio.");return;}
    try {
      const {error} = await sb.from("campanas").update({
        nombre: editandoCampana.nombre,
        codigo_svc: editandoCampana.codigo_svc||null,
        pais: editandoCampana.pais,
        vehiculo: editandoCampana.vehiculo||null,
        volumen_m3: editandoCampana.volumen_m3||null,
        cantidad: parseInt(editandoCampana.cantidad)||null,
        zona: editandoCampana.zona||null,
        factura: editandoCampana.factura,
        modalidad_pago: editandoCampana.modalidad_pago,
        disponibilidad: editandoCampana.disponibilidad,
        experiencia_anios: parseInt(editandoCampana.experiencia_anios)||0,
        ingreso_rango: editandoCampana.ingreso_rango||null,
        descripcion: editandoCampana.descripcion||null,
        fecha_inicio: editandoCampana.fecha_inicio||null,
        fecha_fin: editandoCampana.fecha_fin||null,
        toggle_activo: editandoCampana.toggle_activo,
      }).eq("id", editandoCampana.id);
      if(error) throw error;
      setCampaigns(campaigns.map(c=>c.id===editandoCampana.id?{...c,...editandoCampana}:c));
      alert("✅ Campaña actualizada correctamente");
      setEditandoCampana(null);
    } catch(e){alert("Error: "+e.message);}
  };

  useEffect(()=>{if(tab==="postulaciones")loadPost();},[tab]);

  async function loadPost() {
    setLoadingPost(true);
    const {data}=await sb.from("postulaciones").select("*, leads(nombre,telefono,vehiculo_veredicto,vehiculo_score,vehiculo_comentario,url_vehiculo), campanas(nombre)").order("created_at",{ascending:false}).limit(50);
    setPostulaciones(data||[]);setLoadingPost(false);
  }
  async function toggleCamp(camp) {
    const v=!camp.toggle_activo;
    await sb.from("campanas").update({toggle_activo:v}).eq("id",camp.id);
    setCampaigns(campaigns.map(c=>c.id===camp.id?{...c,toggle_activo:v}:c));
  }
  async function deleteCamp(id) {
    if(!confirm("¿Eliminar esta campaña?"))return;
    await sb.from("campanas").delete().eq("id",id);
    setCampaigns(campaigns.filter(c=>c.id!==id));
  }
  async function subirPropuesta(camp, file) {
    if(!file) return;
    if(file.type!=="application/pdf"){alert("Solo se permiten archivos PDF.");return;}
    setUploadingId(camp.id);
    try {
      const path=`campana_${camp.id}.pdf`;
      const {error:upErr}=await sb.storage.from("propuestas").upload(path, file, {upsert:true, contentType:"application/pdf"});
      if(upErr) throw upErr;
      const {data:urlData}=sb.storage.from("propuestas").getPublicUrl(path);
      const url=urlData.publicUrl;
      await sb.from("campanas").update({propuesta_url:url}).eq("id",camp.id);
      setCampaigns(campaigns.map(c=>c.id===camp.id?{...c,propuesta_url:url}:c));
      alert("✅ Propuesta cargada correctamente.");
    } catch(e){alert("Error subiendo PDF: "+e.message);}
    finally{setUploadingId(null);}
  }

  const TRAMOS = ["0-100","101-150","151-200","201-250","251+"];

  const guardarPropuesta = async () => {
    if(!editandoPropuesta) return;
    try {
      const {error} = await sb.from("campanas").update({
        propuesta_cliente: editandoPropuesta.propuesta_cliente||"",
        propuesta_cedis: editandoPropuesta.propuesta_cedis||"",
        propuesta_horario: editandoPropuesta.propuesta_horario||"",
        propuesta_entregas: editandoPropuesta.propuesta_entregas||"",
        propuesta_devolucion: editandoPropuesta.propuesta_devolucion||"",
        propuesta_tarifas: editandoPropuesta.propuesta_tarifas,
        propuesta_auxiliar: editandoPropuesta.propuesta_auxiliar||"",
        propuesta_ns_minimo: editandoPropuesta.propuesta_ns_minimo||"",
        propuesta_ns_excelente: editandoPropuesta.propuesta_ns_excelente||"",
        propuesta_ns_premio: editandoPropuesta.propuesta_ns_premio||"",
        propuesta_ns_castigo: editandoPropuesta.propuesta_ns_castigo||"",
        propuesta_semana_retenida: editandoPropuesta.propuesta_semana_retenida,
        propuesta_vigencia: editandoPropuesta.propuesta_vigencia||"",
        propuesta_requisitos: editandoPropuesta.propuesta_requisitos||"",
        propuesta_notas: editandoPropuesta.propuesta_notas||"",
        propuesta_beneficios: editandoPropuesta.propuesta_beneficios||"",
        // Cada guardado sube la versión: la aceptación del prospecto queda ligada a la versión que vio
        propuesta_version: (parseInt(editandoPropuesta.propuesta_version)||1)+1,
      }).eq("id", editandoPropuesta.id);
      if(error) throw error;
      setCampaigns(campaigns.map(c=>c.id===editandoPropuesta.id?{...c,...editandoPropuesta,propuesta_version:(parseInt(editandoPropuesta.propuesta_version)||1)+1}:c));
      alert("✅ Propuesta actualizada correctamente");
      setEditandoPropuesta(null);
    } catch(e){alert("Error: "+e.message);}
  };

  const updEP = (k,v) => setEditandoPropuesta(p=>({...p,[k]:v}));
  const agregarCategoriaEP = (nombre) => {
    const n=(nombre||"").trim();
    if(!n) return;
    setEditandoPropuesta(p=>{
      const t=p.propuesta_tarifas||[];
      if(t.some(x=>(x.categoria||"").toLowerCase()===n.toLowerCase())) return p;
      return {...p,propuesta_tarifas:[...t,tarifaVacia(n)]};
    });
    setCatOtraEP("");
  };
  const quitarCategoriaEP = (ci) => {
    const cat=(editandoPropuesta.propuesta_tarifas||[])[ci];
    if(!confirm(`¿Quitar la categoría "${cat?.categoria||""}" de las tarifas?`)) return;
    setEditandoPropuesta(p=>({...p,propuesta_tarifas:(p.propuesta_tarifas||[]).filter((_,i)=>i!==ci)}));
  };
  const updTarifaEP = (ci,tramo,val) => setEditandoPropuesta(p=>{
    const t=[...p.propuesta_tarifas];
    t[ci]={...t[ci],tramos:{...t[ci].tramos,[tramo]:val}};
    return {...p,propuesta_tarifas:t};
  });

  return (
    <div>
      {/* Modal Scoring */}
      {verScoring&&(
        <ModalScoring campana={verScoring} onClose={()=>setVerScoring(null)}
          onGuardar={(campanaActualizada)=>{
            setCampaigns(campaigns.map(c=>c.id===campanaActualizada.id?campanaActualizada:c));
            setVerScoring(campanaActualizada);
          }}
        />
      )}

      {/* Modal Editar Campaña */}
      {editandoCampana&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,overflowY:"auto",padding:"20px 16px"}}>
          <div style={{maxWidth:640,margin:"0 auto",background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{background:"#002f5d",padding:"16px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{color:"#F47B20",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>Editar campaña</div>
                <div style={{color:"#fff",fontSize:16,fontWeight:700,marginTop:2}}>{editandoCampana.nombre}</div>
              </div>
              <button onClick={()=>setEditandoCampana(null)}
                style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            <div style={{padding:"20px 24px",overflowY:"auto",maxHeight:"72vh",display:"flex",flexDirection:"column",gap:12}}>
              {/* Toggle activo */}
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:"#f8f9fa",borderRadius:10}}>
                <span style={{fontSize:13,fontWeight:600,color:"#1a1a1a"}}>Estado de la campaña</span>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:12,color:editandoCampana.toggle_activo?"#166534":"#c0392b",fontWeight:600}}>
                    {editandoCampana.toggle_activo?"Activa":"Inactiva"}
                  </span>
                  <Toggle on={editandoCampana.toggle_activo} onChange={()=>setEditandoCampana(p=>({...p,toggle_activo:!p.toggle_activo}))}/>
                </div>
              </div>
              {/* Info básica */}
              <div className="field-row"><span className="field-label">Nombre de la campaña *</span>
                <input value={editandoCampana.nombre||""} onChange={e=>setEditandoCampana(p=>({...p,nombre:e.target.value}))} placeholder="Nombre de la campaña"/>
              </div>
              <div className="field-row"><span className="field-label">Código CEDIS / SVC (va en las preguntas y en los mensajes de WhatsApp)</span>
                <input value={editandoCampana.codigo_svc||""} onChange={e=>setEditandoCampana(p=>({...p,codigo_svc:e.target.value.toUpperCase().trim()}))} placeholder="Ej: SMX15"/>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">País</span>
                  <select value={editandoCampana.pais||"Chile"} onChange={e=>setEditandoCampana(p=>({...p,pais:e.target.value}))}>
                    <option>Chile</option><option>México</option>
                  </select>
                </div>
                <div className="field-row"><span className="field-label">Tipo de vehículo</span>
                  <input value={editandoCampana.vehiculo||""} onChange={e=>setEditandoCampana(p=>({...p,vehiculo:e.target.value}))} placeholder="Ej: Large Van"/>
                </div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Volumen (m³)</span>
                  <input value={editandoCampana.volumen_m3||""} onChange={e=>setEditandoCampana(p=>({...p,volumen_m3:e.target.value}))} placeholder="Ej: 5.5 - 12.9 m³"/>
                </div>
                <div className="field-row"><span className="field-label">Cantidad de vehículos</span>
                  <input type="number" value={editandoCampana.cantidad||""} onChange={e=>setEditandoCampana(p=>({...p,cantidad:e.target.value}))} placeholder="10"/>
                </div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Zona de reparto</span>
                  <input value={editandoCampana.zona||""} onChange={e=>setEditandoCampana(p=>({...p,zona:e.target.value}))} placeholder="Ej: Querétaro"/>
                </div>
                <div className="field-row"><span className="field-label">Factura</span>
                  <select value={editandoCampana.factura||"Sí"} onChange={e=>setEditandoCampana(p=>({...p,factura:e.target.value}))}>
                    <option value="Sí">Sí requiere factura</option>
                    <option value="No">No requiere factura</option>
                  </select>
                </div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Modalidad de pago</span>
                  <select value={editandoCampana.modalidad_pago||"Semanal"} onChange={e=>setEditandoCampana(p=>({...p,modalidad_pago:e.target.value}))}>
                    {["Semanal","Quincenal","Mensual"].map(v=><option key={v}>{v}</option>)}
                  </select>
                </div>
                <div className="field-row"><span className="field-label">Disponibilidad</span>
                  <select value={editandoCampana.disponibilidad||"Diurno"} onChange={e=>setEditandoCampana(p=>({...p,disponibilidad:e.target.value}))}>
                    {["Diurno","Nocturno","Mixto"].map(v=><option key={v}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Experiencia (años)</span>
                  <input type="number" value={editandoCampana.experiencia_anios||0} onChange={e=>setEditandoCampana(p=>({...p,experiencia_anios:e.target.value}))}/>
                </div>
                <div className="field-row"><span className="field-label">Rango de ingresos</span>
                  <input value={editandoCampana.ingreso_rango||""} onChange={e=>setEditandoCampana(p=>({...p,ingreso_rango:e.target.value}))} placeholder="Ej: $1,856 - $2,056 MXN"/>
                </div>
              </div>
              <div className="field-row"><span className="field-label">Descripción</span>
                <textarea value={editandoCampana.descripcion||""} onChange={e=>setEditandoCampana(p=>({...p,descripcion:e.target.value}))} placeholder="Detalles adicionales..."/>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Fecha de inicio</span>
                  <input type="date" value={editandoCampana.fecha_inicio||""} onChange={e=>setEditandoCampana(p=>({...p,fecha_inicio:e.target.value}))}/>
                </div>
                <div className="field-row"><span className="field-label">Fecha de cierre</span>
                  <input type="date" value={editandoCampana.fecha_fin||""} onChange={e=>setEditandoCampana(p=>({...p,fecha_fin:e.target.value}))}/>
                </div>
              </div>
            </div>
            <div style={{padding:"12px 24px",borderTop:"1px solid #e4e7ec",background:"#f8f9fa",display:"flex",gap:10}}>
              <button onClick={()=>setEditandoCampana(null)}
                style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:10,padding:"11px",fontSize:13,cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
                Cancelar
              </button>
              <button onClick={guardarCampana} className="btn-blue" style={{flex:2}}>
                💾 Guardar cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview */}
      {previewPropuesta&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,overflowY:"auto",padding:"20px 16px"}}>
          <div style={{maxWidth:680,margin:"0 auto",background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            {/* Header con logo */}
            <div style={{background:"#002f5d",padding:"14px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <img src="https://psvdtgjvognbmxfvqbaa.supabase.co/storage/v1/object/public/assets/LOGO%20ENCUESTA%20Y%20PROPUESTA.png"
                alt="Bigticket" style={{height:34,objectFit:"contain"}}/>
              <div style={{display:"flex",alignItems:"center",gap:12}}>
                <span style={{color:"#fff",fontSize:11,fontWeight:600,letterSpacing:1,textTransform:"uppercase"}}>Vista del Conductor</span>
                <button onClick={()=>setPreviewPropuesta(null)}
                  style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",borderRadius:"50%",width:30,height:30,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
              </div>
            </div>
            <div style={{overflowY:"auto",maxHeight:"75vh"}}>
              {/* Título */}
              <div style={{padding:"24px 24px 16px"}}>
                <div style={{fontSize:22,fontWeight:800,color:"#1a1a1a",marginBottom:6}}>Propuesta Económica</div>
                <div style={{width:48,height:3,background:"#F47B20",borderRadius:2}}/>
              </div>
              {/* Condiciones generales */}
              <div style={{padding:"0 24px 20px"}}>
                <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                  Condiciones Generales de la Operación
                </div>
                <div style={{background:"#f8f9fa",borderRadius:10,padding:"16px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,border:"0.5px solid #e4e7ec"}}>
                  {[["📍","Dirección CEDIS",previewPropuesta.propuesta_cedis,"#e74c3c"],
                    ["🕐","Horario",previewPropuesta.propuesta_horario,"#F47B20"],
                    ["📦","Entregas estimadas",previewPropuesta.propuesta_entregas,"#27ae60"],
                    ["🗓","Devolución",previewPropuesta.propuesta_devolucion,"#2980b9"],
                  ].filter(([,,,])=>true).map(([ic,l,v,c])=>v&&(
                    <div key={l}>
                      <div style={{fontSize:10,color:"#1a1a1a",fontWeight:700,textTransform:"uppercase",marginBottom:3}}>{ic} {l}</div>
                      <div style={{fontSize:13,fontWeight:400,color:"#1a1a1a"}}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Tarifas */}
              {previewPropuesta.propuesta_tarifas?.length>0&&(
                <div style={{padding:"0 24px 20px"}}>
                  <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                    <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                    Tarifas por Jornada
                  </div>
                  <div style={{overflowX:"auto",borderRadius:10,overflow:"hidden",border:"0.5px solid #e4e7ec"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                      <thead>
                        <tr style={{background:"#1a3a6b",color:"#fff"}}>
                          <th style={{padding:"9px 12px",textAlign:"left"}}>Categoría</th>
                          {TRAMOS.map(t=><th key={t} style={{padding:"9px 8px",textAlign:"center"}}>{t} km</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {previewPropuesta.propuesta_tarifas.map((t,i)=>(
                          <tr key={i} style={{background:i%2===0?"#f8f9fa":"#fff",borderBottom:"0.5px solid #e4e7ec"}}>
                            <td style={{padding:"9px 12px",fontWeight:700,color:"#1a1a1a"}}>{t.categoria}</td>
                            {TRAMOS.map(k=><td key={k} style={{padding:"9px 8px",textAlign:"center",fontWeight:600,color:"#1a1a1a"}}>{t.tramos?.[k]?`$ ${t.tramos[k]}`:"—"}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{fontSize:11,color:"#888",marginTop:6}}>*Valores netos + IVA{previewPropuesta.propuesta_auxiliar?` | Auxiliar: ${previewPropuesta.propuesta_auxiliar}`:""}</div>
                </div>
              )}
              {/* NS */}
              <div style={{padding:"0 24px 20px"}}>
                <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                  Nivel de Servicio
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                  <div style={{background:"#f0f2f5",borderRadius:10,padding:"14px",textAlign:"center"}}>
                    <div style={{fontSize:10,color:"#888",fontWeight:700,textTransform:"uppercase",marginBottom:6}}>Mínimo exigido</div>
                    <div style={{fontSize:22,fontWeight:800,color:"#1a3a6b"}}>{previewPropuesta.propuesta_ns_minimo||"99.00%"}</div>
                  </div>
                  <div style={{background:"#f0fdf4",borderRadius:10,padding:"14px",textAlign:"center",border:"1.5px solid #86efac"}}>
                    <div style={{fontSize:10,color:"#166534",fontWeight:700,textTransform:"uppercase",marginBottom:6}}>Excelente 🏆</div>
                    <div style={{fontSize:16,fontWeight:800,color:"#166534"}}>{previewPropuesta.propuesta_ns_excelente}</div>
                    <div style={{fontSize:11,color:"#166534",marginTop:4}}>Premio: {previewPropuesta.propuesta_ns_premio}</div>
                  </div>
                </div>
                <div style={{background:"#fffbeb",borderRadius:10,padding:"12px 16px",border:"1px solid #fde68a",display:"flex",gap:8,alignItems:"flex-start"}}>
                  <span style={{color:"#F47B20",flexShrink:0}}>⚠️</span>
                  <div style={{fontSize:12,color:"#92400e"}}><strong>Castigo:</strong> {previewPropuesta.propuesta_ns_castigo}</div>
                </div>
              </div>
              {/* Pagos */}
              <div style={{padding:"0 24px 20px"}}>
                <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                  Condiciones de Pago
                </div>
                <div style={{fontSize:13,color:"#444",display:"flex",flexDirection:"column",gap:8}}>
                  {["Pago semanal cada viernes","Transferencia bancaria, previa emisión de CFDI",
                    previewPropuesta.propuesta_semana_retenida?"Semana retenida al inicio como garantía":null,
                    `Vigencia del contrato: ${previewPropuesta.propuesta_vigencia||"12 meses"} condicionado al cumplimiento de los niveles de servicio.`
                  ].filter(Boolean).map((item,i)=>(
                    <div key={i} style={{display:"flex",gap:8,alignItems:"flex-start"}}>
                      <span style={{color:"#27ae60",fontWeight:700,flexShrink:0}}>✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Requisitos */}
              {previewPropuesta.propuesta_requisitos&&(
                <div style={{padding:"0 24px 20px"}}>
                  <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                    <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                    Requisitos del Prestador
                  </div>
                  <div style={{fontSize:13,color:"#444",display:"flex",flexDirection:"column",gap:8}}>
                    {previewPropuesta.propuesta_requisitos.split("\n").filter(Boolean).map((r,i)=>(
                      <div key={i} style={{display:"flex",gap:8,alignItems:"flex-start"}}>
                        <span style={{color:"#27ae60",fontWeight:700,flexShrink:0}}>✓</span>
                        <span>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {previewPropuesta.propuesta_notas&&(
                <div style={{padding:"0 24px 20px"}}>
                  <div style={{background:"#f0f9ff",borderRadius:10,padding:"12px 16px",border:"1px solid #bae6fd",fontSize:12,color:"#0369a1"}}>
                    <strong>📌 Nota:</strong> {previewPropuesta.propuesta_notas}
                  </div>
                </div>
              )}
            </div>
            <div style={{padding:"12px 24px",borderTop:"1px solid #e4e7ec",background:"#f8f9fa"}}>
              <button onClick={()=>setPreviewPropuesta(null)} className="btn-blue" style={{width:"100%"}}>Cerrar preview</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Propuesta */}
      {editandoPropuesta&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,overflowY:"auto",padding:"20px 16px"}}>
          <div style={{maxWidth:680,margin:"0 auto",background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{background:"#002f5d",padding:"16px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{color:"#F47B20",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>Editar propuesta económica</div>
                <div style={{color:"#fff",fontSize:16,fontWeight:700,marginTop:2}}>{editandoPropuesta.nombre}</div>
              </div>
              <button onClick={()=>setEditandoPropuesta(null)}
                style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            <div style={{padding:"20px 24px",overflowY:"auto",maxHeight:"70vh",display:"flex",flexDirection:"column",gap:14}}>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Cliente / Operación *</span><input value={editandoPropuesta.propuesta_cliente||""} onChange={e=>updEP("propuesta_cliente",e.target.value)} placeholder="Ej: MELI Querétaro"/></div>
                <div className="field-row"><span className="field-label">CEDIS *</span><input value={editandoPropuesta.propuesta_cedis||""} onChange={e=>updEP("propuesta_cedis",e.target.value)} placeholder="Ej: SQR1 | Av. Zaragoza 61"/></div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Horario de presentación</span><input value={editandoPropuesta.propuesta_horario||""} onChange={e=>updEP("propuesta_horario",e.target.value)} placeholder="Por confirmar"/></div>
                <div className="field-row"><span className="field-label">Entregas estimadas</span><input value={editandoPropuesta.propuesta_entregas||""} onChange={e=>updEP("propuesta_entregas",e.target.value)} placeholder="80-100"/></div>
              </div>
              <div className="field-row"><span className="field-label">Devolución de mercancía no entregada</span><input value={editandoPropuesta.propuesta_devolucion||""} onChange={e=>updEP("propuesta_devolucion",e.target.value)} placeholder="Mismo SVC hasta las 22:00 hrs"/></div>

              {/* Tarifas */}
              <div>
                <span className="field-label" style={{fontSize:13,fontWeight:700,color:"#1a1a1a"}}>Tarifas por jornada *</span>
                <div style={{overflowX:"auto",marginTop:8}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                    <thead>
                      <tr style={{background:"#1a3a6b",color:"#fff"}}>
                        <th style={{padding:"8px 12px",textAlign:"left"}}>Categoría</th>
                        {TRAMOS.map(t=><th key={t} style={{padding:"8px 10px",textAlign:"center"}}>{t} km</th>)}
                        <th style={{width:34}}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(editandoPropuesta.propuesta_tarifas||[]).map((cat,ci)=>(
                        <tr key={ci} style={{background:ci%2===0?"#f8f9fa":"#fff"}}>
                          <td style={{padding:"8px 12px",fontWeight:700,color:"#1a3a6b"}}>{cat.categoria}</td>
                          {TRAMOS.map(t=>(
                            <td key={t} style={{padding:4}}>
                              <input value={cat.tramos?.[t]||""} onChange={e=>updTarifaEP(ci,t,e.target.value)}
                                placeholder="$0" style={{width:"100%",padding:"5px 6px",border:"0.5px solid #d0d5dd",borderRadius:6,fontSize:12,textAlign:"center"}}/>
                            </td>
                          ))}
                          <td style={{padding:4,textAlign:"center"}}>
                            <button type="button" title="Quitar categoría" onClick={()=>quitarCategoriaEP(ci)}
                              style={{background:"none",border:"none",color:"#c0392b",cursor:"pointer",fontSize:14}}>✕</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <datalist id="cat-vehiculos-ep">
                  {VEHICULOS_BASE.filter(x=>!(editandoPropuesta.propuesta_tarifas||[]).some(t=>(t.categoria||"").toLowerCase()===x.toLowerCase())).map(x=><option key={x} value={x}/>)}
                </datalist>
                <div style={{display:"flex",gap:6,marginTop:8}}>
                  <input list="cat-vehiculos-ep" value={catOtraEP} onChange={e=>setCatOtraEP(e.target.value)}
                    onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();agregarCategoriaEP(catOtraEP);}}}
                    placeholder="Agregar categoría (ej: Extra Large Van o escribe otra)" style={{flex:1}}/>
                  <button type="button" className="add-opt-btn" onClick={()=>agregarCategoriaEP(catOtraEP)} style={{whiteSpace:"nowrap",padding:"0 12px"}}>+ Agregar categoría</button>
                </div>
              </div>
              <div className="field-row"><span className="field-label">Texto sobre auxiliares (va bajo las tarifas)</span><input value={editandoPropuesta.propuesta_auxiliar||""} onChange={e=>updEP("propuesta_auxiliar",e.target.value)} placeholder={AVISO_AUXILIARES_DEFAULT}/></div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">NS mínimo</span><input value={editandoPropuesta.propuesta_ns_minimo||""} onChange={e=>updEP("propuesta_ns_minimo",e.target.value)} placeholder="99.00%"/></div>
                <div className="field-row"><span className="field-label">NS excelente</span><input value={editandoPropuesta.propuesta_ns_excelente||""} onChange={e=>updEP("propuesta_ns_excelente",e.target.value)} placeholder="99.50% - 100%"/></div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Premio NS excelente</span><input value={editandoPropuesta.propuesta_ns_premio||""} onChange={e=>updEP("propuesta_ns_premio",e.target.value)} placeholder="5% sobre tarifa diaria"/></div>
                <div className="field-row"><span className="field-label">Castigo bajo NS</span><input value={editandoPropuesta.propuesta_ns_castigo||""} onChange={e=>updEP("propuesta_ns_castigo",e.target.value)} placeholder="3% sobre tarifa base"/></div>
              </div>
              <div className="two-col">
                <div className="field-row"><span className="field-label">Vigencia del contrato</span><input value={editandoPropuesta.propuesta_vigencia||""} onChange={e=>updEP("propuesta_vigencia",e.target.value)} placeholder="12 meses"/></div>
                <div className="field-row" style={{display:"flex",alignItems:"center",paddingTop:20}}>
                  <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:13}}>
                    <input type="checkbox" checked={editandoPropuesta.propuesta_semana_retenida||false} style={{width:"auto"}} onChange={e=>updEP("propuesta_semana_retenida",e.target.checked)}/>
                    Semana retenida como garantía
                  </label>
                </div>
              </div>
              <div className="field-row"><span className="field-label">Requisitos (uno por línea)</span>
                <textarea value={editandoPropuesta.propuesta_requisitos||""} onChange={e=>updEP("propuesta_requisitos",e.target.value)} style={{height:100}} placeholder="Carta de no antecedentes penales&#10;Licencia vigente..."/>
              </div>
              <div className="field-row"><span className="field-label">¿Qué te ofrecemos? (uno por línea; si se deja vacío se muestran los 4 de siempre)</span>
                <textarea value={editandoPropuesta.propuesta_beneficios||""} onChange={e=>updEP("propuesta_beneficios",e.target.value)} style={{height:90}} placeholder={BENEFICIOS_DEFAULT.join("\n")}/>
              </div>
              <div className="field-row"><span className="field-label">Notas adicionales</span>
                <textarea value={editandoPropuesta.propuesta_notas||""} onChange={e=>updEP("propuesta_notas",e.target.value)} style={{height:60}} placeholder="Condiciones especiales..."/>
              </div>
            </div>
            <div style={{padding:"12px 24px",borderTop:"1px solid #e4e7ec",background:"#f8f9fa",display:"flex",gap:10}}>
              <button onClick={()=>setEditandoPropuesta(null)}
                style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:10,padding:"11px",fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                Cancelar
              </button>
              <button onClick={guardarPropuesta} className="btn-blue" style={{flex:2}}>
                💾 Guardar propuesta
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{background:"#1a3a6b",padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{color:"#fff",fontSize:15,fontWeight:600}}>Panel administrador</div>
          <div style={{color:"#aac3e8",fontSize:12}}>Bigticket — Gestión de campañas</div>
        </div>
        <button className="btn-gw" onClick={onClose}>Ver portal →</button>
      </div>
      <div className="admin-nav">
        {[["camps","Campañas"],["nueva","Nueva campaña"],["postulaciones","Postulaciones"],["vehiculos","🚗 Vehículos"],["canales","Canales"],["centros_mx","Centros México"],["biggy","🤖 Biggy"],["feedback","📋 Feedback"]].map(([k,l])=>(
          <button key={k} className={`nav-btn ${tab===k?"active":""}`} onClick={()=>setTab(k)}>{l}</button>
        ))}
      </div>
      <div className="pg">
        {tab==="camps"&&(
          <div>
            <div className="sec-title" style={{marginBottom:16}}>Campañas creadas</div>
            {campaigns.length===0?<div className="empty">No hay campañas aún.</div>:
              campaigns.map(c=>{
                const active=isCampActive(c);
                return (
                  <div key={c.id} className="camp-row" style={{flexDirection:"column",alignItems:"flex-start",gap:12}}>
                    <div style={{display:"flex",width:"100%",alignItems:"center",gap:10}}>
                      <div style={{flex:1}}>
                        <div style={{fontSize:14,fontWeight:600,color:"#1a1a1a"}}>{c.nombre}
                          <span style={{fontSize:11,padding:"2px 8px",borderRadius:20,marginLeft:8,background:active?"#dcfce7":"#fee2e2",color:active?"#166534":"#c0392b"}}>{active?"Activa":"Inactiva"}</span>
                        </div>
                        <div style={{fontSize:12,color:"#888",marginTop:2}}>{c.pais} · {c.vehiculo} · Score máx: {c.score_max} pts{c.fecha_inicio?` · ${c.fecha_inicio} → ${c.fecha_fin}`:""}</div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <Toggle on={c.toggle_activo} onChange={()=>toggleCamp(c)}/>
                        <button onClick={()=>setEditandoCampana({...c})}
                          style={{fontSize:11,padding:"4px 10px",borderRadius:6,border:"1px solid #bfdbfe",background:"#eff6ff",color:"#1d4ed8",cursor:"pointer",fontFamily:"'Geist',sans-serif",fontWeight:600}}>
                          ✏️ Editar
                        </button>
                        <button onClick={()=>setVerScoring(c)}
                          style={{fontSize:11,padding:"4px 10px",borderRadius:6,border:"1px solid #d8b4fe",background:"#faf5ff",color:"#7c3aed",cursor:"pointer",fontFamily:"'Geist',sans-serif",fontWeight:600}}>
                          ⭐ Scoring
                        </button>
                        <button className="btn-danger" onClick={()=>deleteCamp(c.id)}>Eliminar</button>
                      </div>
                    </div>
                    {/* Propuesta */}
                    <div style={{width:"100%",background:"#f8f9fa",borderRadius:10,padding:"10px 14px",border:"1px solid #e4e7ec"}}>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                        <div style={{fontSize:12,fontWeight:700,color:"#1a1a1a"}}>📄 Propuesta económica</div>
                        <div style={{display:"flex",gap:6}}>
                          {c.propuesta_cedis&&(
                            <button onClick={()=>setPreviewPropuesta(c)}
                              style={{fontSize:11,padding:"3px 10px",borderRadius:6,border:"1px solid #bfdbfe",background:"#eff6ff",color:"#1d4ed8",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>
                              👁 Preview
                            </button>
                          )}
                          <button onClick={()=>setEditandoPropuesta({...c,
                            propuesta_tarifas: c.propuesta_tarifas || [
                              {categoria:"Large Van",tramos:{"0-100":"","101-150":"","151-200":"","201-250":"","251+":""}},
                              {categoria:"Small Van",tramos:{"0-100":"","101-150":"","151-200":"","201-250":"","251+":""}},
                            ]
                          })}
                            style={{fontSize:11,padding:"3px 10px",borderRadius:6,border:"1px solid #fed7aa",background:"#fff7ed",color:"#c2410c",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>
                            ✏️ {c.propuesta_cedis?"Editar":"Agregar"} propuesta
                          </button>
                        </div>
                      </div>
                      {c.propuesta_cedis?(
                        <span style={{fontSize:12,color:"#10B981"}}>✅ Propuesta incluida — {c.propuesta_cliente||"cliente"}</span>
                      ):(
                        <span style={{fontSize:12,color:"#c0392b"}}>⚠️ Sin propuesta</span>
                      )}
                    </div>
                  </div>
                );
              })
            }
          </div>
        )}
        {tab==="nueva"&&<NuevaCampana campaigns={campaigns} setCampaigns={setCampaigns} onDone={()=>setTab("camps")}/>}
        {tab==="postulaciones"&&(
          <div>
            <div className="sec-title" style={{marginBottom:4}}>Postulaciones recibidas</div>
            <div className="sec-sub">Todas migran automáticamente al pipeline de LogiFlow CRM</div>
            {loadingPost?<div className="loading">Cargando...</div>:
              postulaciones.length===0?<div className="empty">No hay postulaciones aún.</div>:
              postulaciones.map(p=>{
                const ch=CANALES[p.canal]||CANALES.portal;
                return (
                  <div key={p.id} className="post-row">
                    <div className="ch-dot" style={{background:ch.color}}>{ch.initial}</div>
                    <div style={{flex:1}}>
                      <div style={{fontSize:14,fontWeight:600,color:"#1a1a1a"}}>{p.leads?.nombre||"Sin nombre"}</div>
                      <div style={{fontSize:12,color:"#888"}}>{p.campanas?.nombre||"Postulación libre"} · {ch.label} · {new Date(p.created_at).toLocaleDateString("es-CL")}</div>
                      {p.leads?.vehiculo_veredicto&&(()=>{
                        const v=p.leads.vehiculo_veredicto;
                        const color=v==="Aprobado"?"#166534":v==="Revisar"?"#92400e":"#c0392b";
                        const bg=v==="Aprobado"?"#dcfce7":v==="Revisar"?"#fef3c7":"#fee2e2";
                        const icon=v==="Aprobado"?"✅":v==="Revisar"?"⚠️":"❌";
                        return (
                          <div style={{marginTop:5,display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                            <span style={{fontSize:11,padding:"2px 8px",borderRadius:20,background:bg,color,fontWeight:600}}>{icon} Vehículo: {v}</span>
                            {p.leads.vehiculo_score!=null&&<span style={{fontSize:11,color:"#888"}}>Score: {p.leads.vehiculo_score}/100</span>}
                            {p.leads.vehiculo_comentario&&<span style={{fontSize:11,color:"#888",fontStyle:"italic"}}>"{p.leads.vehiculo_comentario}"</span>}
                          </div>
                        );
                      })()}
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:16,fontWeight:700,color:"#1a3a6b"}}>{p.score_calculado} pts</div>
                      {p.leads?.url_vehiculo&&<a href={p.leads.url_vehiculo} target="_blank" style={{fontSize:11,color:"#1a3a6b",display:"block",marginTop:4}}>📷 Ver foto</a>}
                    </div>
                  </div>
                );
              })
            }
          </div>
        )}
        {tab==="vehiculos"&&<VehiculosVerificacion/>}
        {tab==="canales"&&<CanalesView postulaciones={postulaciones} onLoad={loadPost}/>}
        {tab==="centros_mx"&&<CentrosMxAdmin/>}
        {tab==="biggy"&&<BiggyAdmin/>}
        {tab==="feedback"&&<FeedbackAdmin/>}
      </div>
    </div>
  );
}


function BiggyAdmin() {
  const CATEGORIAS = ["Tarifas México","Tarifas Chile","Pagos","CEDIS","Documentos México","Documentos Chile","Operaciones México","Operaciones Chile","Contrato","Desempeño","General"];
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState(null);
  const [nuevo, setNuevo] = useState({categoria:"General", pregunta:"", respuesta:""});
  const [showForm, setShowForm] = useState(false);
  const [filtro, setFiltro] = useState("Todos");

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    setLoading(true);
    const {data, error} = await sb.from("biggy_conocimiento").select("*").order("categoria").order("created_at", {ascending:true});
    if(error) console.error("Error cargando:", error);
    setItems(data||[]);
    setLoading(false);
  };

  const guardar = async () => {
    if(!nuevo.pregunta.trim()||!nuevo.respuesta.trim()) { alert("Completa pregunta y respuesta."); return; }
    setGuardando(true);
    try {
      const payload = {
        categoria: nuevo.categoria,
        pregunta: nuevo.pregunta,
        respuesta: nuevo.respuesta,
        activo: true,
        updated_at: new Date().toISOString()
      };
      console.log("Intentando guardar:", payload);
      const {data, error} = await sb.from("biggy_conocimiento").insert(payload).select();
      console.log("Resultado:", {data, error});
      if(error) throw new Error(error.message + " | Code: " + error.code + " | Details: " + JSON.stringify(error.details));
      setNuevo({categoria:"General", pregunta:"", respuesta:""});
      setShowForm(false);
      await cargar();
    } catch(e) { alert("Error al guardar: "+e.message); }
    finally { setGuardando(false); }
  };

  const actualizar = async () => {
    if(!editando.pregunta.trim()||!editando.respuesta.trim()) return;
    setGuardando(true);
    try {
      const {error} = await sb.from("biggy_conocimiento").update({
        categoria: editando.categoria,
        pregunta: editando.pregunta,
        respuesta: editando.respuesta,
        updated_at: new Date().toISOString()
      }).eq("id", editando.id);
      if(error) throw error;
      setEditando(null);
      await cargar();
    } catch(e) { alert("Error: "+e.message); }
    finally { setGuardando(false); }
  };

  const toggleActivo = async (item) => {
    const {error} = await sb.from("biggy_conocimiento").update({activo: !item.activo}).eq("id", item.id);
    if(error) { alert("Error: "+error.message); return; }
    setItems(prev => prev.map(i => i.id===item.id ? {...i, activo: !i.activo} : i));
  };

  const eliminar = async (id) => {
    if(!confirm("¿Eliminar este conocimiento?")) return;
    const {error} = await sb.from("biggy_conocimiento").delete().eq("id", id);
    if(error) { alert("Error: "+error.message); return; }
    setItems(prev => prev.filter(i => i.id!==id));
  };

  const categorias = ["Todos", ...CATEGORIAS];
  const filtrados = filtro==="Todos" ? items : items.filter(i=>i.categoria===filtro);
  const activos = items.filter(i=>i.activo).length;

  return (
    <div>
      <div className="sec-title" style={{marginBottom:4}}>🤖 Entrenamiento de Biggy</div>
      <div className="sec-sub">Agrega preguntas y respuestas para que Biggy responda mejor en WhatsApp y en el portal</div>

      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20,marginTop:16}}>
        {[["Total",items.length,"#1a3a6b"],["Activos",activos,"#10B981"],["Inactivos",items.length-activos,"#888"]].map(([l,v,c])=>(
          <div key={l} style={{background:"#fff",border:"0.5px solid #e4e7ec",borderRadius:10,padding:"12px 16px",textAlign:"center"}}>
            <div style={{fontSize:24,fontWeight:800,color:c}}>{v}</div>
            <div style={{fontSize:11,color:"#888",marginTop:2}}>{l}</div>
          </div>
        ))}
      </div>

      {/* Filtro por categoría */}
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
        {categorias.map(c=>(
          <button key={c} onClick={()=>setFiltro(c)}
            style={{padding:"5px 12px",borderRadius:20,border:"1px solid #e4e7ec",fontSize:11,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
              background:filtro===c?"#1a3a6b":"#fff",color:filtro===c?"#fff":"#555",fontWeight:filtro===c?700:400}}>
            {c}
          </button>
        ))}
      </div>

      {/* Botón agregar */}
      {!showForm&&(
        <button className="btn-orange" style={{marginBottom:16}} onClick={()=>setShowForm(true)}>
          + Agregar nuevo conocimiento
        </button>
      )}

      {/* Formulario nuevo */}
      {showForm&&(
        <div className="form-card" style={{marginBottom:16,border:"1px solid #F47B20"}}>
          <div className="form-title">➕ Nuevo conocimiento para Biggy</div>
          <div className="field-row">
            <span className="field-label">Categoría</span>
            <select value={nuevo.categoria} onChange={e=>setNuevo({...nuevo,categoria:e.target.value})}
              style={{width:"100%",padding:"9px 12px",borderRadius:8,border:"0.5px solid #d0d5dd",fontSize:13}}>
              {CATEGORIAS.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="field-row">
            <span className="field-label">Pregunta que podría hacer el usuario</span>
            <input value={nuevo.pregunta} onChange={e=>setNuevo({...nuevo,pregunta:e.target.value})}
              placeholder="Ej: ¿Cuánto paga la Large Van?"/>
          </div>
          <div className="field-row">
            <span className="field-label">Respuesta que debe dar Biggy</span>
            <textarea value={nuevo.respuesta} onChange={e=>setNuevo({...nuevo,respuesta:e.target.value})}
              placeholder="Ej: La tarifa es de $2,056 MXN netos + IVA por jornada..." style={{height:100}}/>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn-orange" onClick={guardar} disabled={guardando} style={{flex:1}}>
              {guardando?"Guardando...":"💾 Guardar"}
            </button>
            <button onClick={()=>{setShowForm(false);setNuevo({categoria:"General",pregunta:"",respuesta:""});}}
              style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:10,padding:"11px",fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Lista */}
      {loading ? <div className="loading">Cargando...</div> :
        filtrados.length===0 ? <div className="empty">No hay conocimiento en esta categoría aún.</div> :
        filtrados.map(item=>(
          <div key={item.id} style={{background:"#fff",border:`0.5px solid ${item.activo?"#e4e7ec":"#f0f0f0"}`,borderRadius:10,padding:"14px 16px",marginBottom:10,opacity:item.activo?1:0.6}}>
            {editando?.id===item.id ? (
              <div>
                <div className="field-row">
                  <span className="field-label">Categoría</span>
                  <select value={editando.categoria} onChange={e=>setEditando({...editando,categoria:e.target.value})}
                    style={{width:"100%",padding:"8px 12px",borderRadius:8,border:"0.5px solid #d0d5dd",fontSize:13}}>
                    {CATEGORIAS.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field-row">
                  <span className="field-label">Pregunta</span>
                  <input value={editando.pregunta} onChange={e=>setEditando({...editando,pregunta:e.target.value})}/>
                </div>
                <div className="field-row">
                  <span className="field-label">Respuesta</span>
                  <textarea value={editando.respuesta} onChange={e=>setEditando({...editando,respuesta:e.target.value})} style={{height:80}}/>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button className="btn-orange" onClick={actualizar} disabled={guardando} style={{flex:1,padding:"8px"}}>
                    {guardando?"Guardando...":"✅ Guardar"}
                  </button>
                  <button onClick={()=>setEditando(null)}
                    style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:8,padding:"8px",fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:10,marginBottom:6}}>
                  <div style={{flex:1}}>
                    <span style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:"#eef2ff",color:"#1a3a6b",fontWeight:700,marginBottom:6,display:"inline-block"}}>
                      {item.categoria}
                    </span>
                    <div style={{fontSize:13,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>❓ {item.pregunta}</div>
                    <div style={{fontSize:12,color:"#555",lineHeight:1.5}}>💬 {item.respuesta}</div>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,flexShrink:0}}>
                    <Toggle on={item.activo} onChange={()=>toggleActivo(item)}/>
                    <span style={{fontSize:9,color:"#888"}}>{item.activo?"Activo":"Inactivo"}</span>
                  </div>
                </div>
                <div style={{display:"flex",gap:8,marginTop:8}}>
                  <button onClick={()=>setEditando({...item})}
                    style={{fontSize:11,color:"#1a3a6b",background:"#eef2ff",border:"none",borderRadius:6,padding:"4px 10px",cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                    ✏️ Editar
                  </button>
                  <button onClick={()=>eliminar(item.id)} className="btn-danger" style={{fontSize:11,padding:"4px 10px"}}>
                    🗑 Eliminar
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      }
    </div>
  );
}

function FeedbackForm({ onVolver }) {
  const LOGO = "https://psvdtgjvognbmxfvqbaa.supabase.co/storage/v1/object/public/assets/LOGO%20ENCUESTA%20Y%20PROPUESTA.png";
  const [f, setF] = useState({
    nombre:"", pais:"Chile", dispositivo:"Android",
    t1_facilidad:0, t2_propuesta_clara:0, t3_biggy:0,
    t3_recibio_confirmacion:"", nps:0, mejoras:""
  });
  const [enviado, setEnviado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const upd = (k,v) => setF(p=>({...p,[k]:v}));

  const Estrellas = ({campo, valor, labels}) => (
    <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:8}}>
      <div style={{display:"flex",gap:10}}>
        {[1,2,3,4,5].map(n=>(
          <button key={n} onClick={()=>upd(campo,n)}
            style={{fontSize:28,background:"none",border:"none",cursor:"pointer",
              opacity:valor>=n?1:0.25,transition:"opacity 0.15s",padding:0}}>★</button>
        ))}
      </div>
      {labels&&<div style={{display:"flex",justifyContent:"space-between"}}>
        <span style={{fontSize:10,color:"#999"}}>{labels[0]}</span>
        <span style={{fontSize:10,color:"#999"}}>{labels[1]}</span>
      </div>}
    </div>
  );

  const enviar = async () => {
    if(!f.nombre.trim()){alert("Ingresa tu nombre.");return;}
    if(!f.t1_facilidad||!f.t2_propuesta_clara||!f.t3_biggy){alert("Por favor responde las 3 preguntas de evaluación.");return;}
    setGuardando(true);
    try {
      const {error} = await sb.from("feedback_testing").insert({
        nombre: f.nombre, pais: f.pais, dispositivo: f.dispositivo,
        t1_facilidad: f.t1_facilidad,
        t6_informacion_clara: f.t2_propuesta_clara,
        t4_experiencia_fluida: f.t3_biggy,
        t3_recibio_confirmacion: f.t3_recibio_confirmacion,
        nps: f.nps, mejoras: f.mejoras,
      });
      if(error) throw error;
      setEnviado(true);
    } catch(e){alert("Error al enviar: "+e.message);}
    finally{setGuardando(false);}
  };

  if(enviado) return(
    <div style={{maxWidth:520,margin:"60px auto",padding:"0 20px"}}>
      <div style={{background:"#fff",borderRadius:16,padding:"40px 32px",textAlign:"center",border:"0.5px solid #e4e7ec"}}>
        <div style={{fontSize:48,marginBottom:16}}>🙏</div>
        <div style={{fontSize:20,fontWeight:700,color:"#1a3a6b",marginBottom:8}}>¡Gracias por tu feedback!</div>
        <div style={{fontSize:13,color:"#555",marginBottom:24}}>Tu opinión nos ayuda a mejorar Bigticket para todos los conductores 🚛</div>
        {onVolver&&<button className="btn-orange" onClick={onVolver} style={{width:"100%"}}>Volver al portal</button>}
      </div>
    </div>
  );

  return(
    <div style={{maxWidth:560,margin:"0 auto",padding:"0 0 40px"}}>
      {/* Header con logo */}
      <div style={{background:"#002f5d",padding:"16px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <img src={LOGO} alt="Bigticket" style={{height:40,objectFit:"contain"}}/>
        <span style={{color:"#fff",fontSize:12,fontWeight:600,letterSpacing:1,textTransform:"uppercase"}}>Feedback de Innovación</span>
      </div>

      <div style={{background:"#fff",padding:"28px 24px 20px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{fontSize:20,fontWeight:700,color:"#1a1a1a",marginBottom:6}}>Evaluación del Nuevo Flujo de Prospección</div>
        <div style={{fontSize:13,color:"#888"}}>Tu opinión es fundamental para optimizar nuestro modelo de automatización. Solo te tomará 2 minutos.</div>
      </div>

      {/* Datos */}
      <div style={{background:"#fff",padding:"20px 24px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{fontSize:14,fontWeight:700,color:"#1a1a1a",marginBottom:14}}>Tus datos</div>
        <div className="two-col" style={{marginBottom:14}}>
          <div className="field-row"><span className="field-label">Nombre *</span>
            <input value={f.nombre} onChange={e=>upd("nombre",e.target.value)} placeholder="Tu nombre"/>
          </div>
          <div className="field-row"><span className="field-label">País</span>
            <select value={f.pais} onChange={e=>upd("pais",e.target.value)}>
              <option>Chile</option><option>México</option>
            </select>
          </div>
        </div>
        <div className="field-row"><span className="field-label">Dispositivo que usaste</span>
          <div style={{display:"flex",gap:8,marginTop:6}}>
            {[["Android","🤖"],["iPhone","🍎"],["Computador","💻"]].map(([d,ic])=>(
              <button key={d} onClick={()=>upd("dispositivo",d)}
                style={{flex:1,padding:"9px 8px",borderRadius:8,border:`1.5px solid ${f.dispositivo===d?"#1a3a6b":"#e4e7ec"}`,
                  fontSize:12,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
                  background:f.dispositivo===d?"#1a3a6b":"#fff",
                  color:f.dispositivo===d?"#fff":"#555",fontWeight:f.dispositivo===d?700:400}}>
                {ic} {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pregunta 1 */}
      <div style={{background:"#fff",padding:"24px 24px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{fontSize:15,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>1. ¿Qué tan fácil fue completar todo el flujo?</div>
        <Estrellas campo="t1_facilidad" valor={f.t1_facilidad} labels={["1 estrella: Muy difícil","5 estrellas: Muy fácil"]}/>
      </div>

      {/* Pregunta 2 */}
      <div style={{background:"#fff",padding:"24px 24px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{fontSize:15,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>2. ¿La propuesta económica con tarifas fue clara en tu dispositivo?</div>
        <Estrellas campo="t2_propuesta_clara" valor={f.t2_propuesta_clara} labels={["1 estrella: Muy confusa","5 estrellas: Muy clara"]}/>
      </div>

      {/* Pregunta 3 */}
      <div style={{background:"#fff",padding:"24px 24px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{fontSize:15,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>3. ¿Recibiste correctamente tu código BT y las confirmaciones?</div>
        <div style={{display:"flex",gap:10,marginTop:10,flexWrap:"wrap"}}>
          {["Sí, todo correcto","Parcialmente","No recibí nada"].map(op=>(
            <button key={op} onClick={()=>upd("t3_recibio_confirmacion",op)}
              style={{padding:"9px 18px",borderRadius:20,border:`1.5px solid ${f.t3_recibio_confirmacion===op?"#1a3a6b":"#e4e7ec"}`,
                fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
                background:f.t3_recibio_confirmacion===op?"#1a3a6b":"#fff",
                color:f.t3_recibio_confirmacion===op?"#fff":"#555",
                fontWeight:f.t3_recibio_confirmacion===op?700:400}}>
              {op}
            </button>
          ))}
        </div>
      </div>

      {/* Pregunta 4 — Biggy */}
      <div style={{background:"#fff",padding:"24px 24px",borderBottom:"1px solid #f0f0f0"}}>
        <div style={{fontSize:15,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>4. ¿Cómo calificarías tu experiencia con el Asistente Virtual (Biggy) en el portal y WhatsApp?</div>
        <Estrellas campo="t3_biggy" valor={f.t3_biggy} labels={["1 estrella: Confusa/Lenta","5 estrellas: Fluida/Útil"]}/>
      </div>

      {/* Comentario */}
      <div style={{background:"#fff",padding:"24px 24px"}}>
        <div className="field-row"><span className="field-label">¿Tienes algún comentario adicional?</span>
          <textarea value={f.mejoras} onChange={e=>upd("mejoras",e.target.value)} placeholder="Escribe aquí tu comentario..." style={{height:80}}/>
        </div>
        <button className="btn-orange" onClick={enviar} disabled={guardando} style={{width:"100%",marginTop:8,padding:"14px",fontSize:14}}>
          {guardando?"Enviando...":"Enviar Feedback"}
        </button>
      </div>
    </div>
  );
}

function FeedbackAdmin() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(()=>{cargar();},[]);

  const cargar = async () => {
    setLoading(true);
    const {data} = await sb.from("feedback_testing").select("*").order("created_at",{ascending:false});
    setItems(data||[]);
    setLoading(false);
  };

  const eliminar = async (id) => {
    if(!confirm("¿Eliminar este feedback?")) return;
    await sb.from("feedback_testing").delete().eq("id",id);
    setItems(prev=>prev.filter(i=>i.id!==id));
    if(selected?.id===id) setSelected(null);
  };

  const promedio = (campo) => {
    const vals = items.map(i=>i[campo]).filter(v=>v>0);
    return vals.length ? (vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1) : "—";
  };

  const contar = (campo, valor) => items.filter(i=>i[campo]===valor).length;
  const pct = (n) => items.length ? Math.round(n/items.length*100)+"%" : "0%";

  const Barra = ({label, valor, max=5, color="#1a3a6b"}) => (
    <div style={{marginBottom:8}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
        <span style={{color:"#555"}}>{label}</span>
        <span style={{fontWeight:700,color}}>{valor} / {max}</span>
      </div>
      <div style={{height:6,background:"#f0f0f0",borderRadius:3}}>
        <div style={{height:"100%",width:`${(valor/max)*100}%`,background:color,borderRadius:3,transition:"width 0.5s"}}/>
      </div>
    </div>
  );

  if(selected) return(
    <div>
      <button onClick={()=>setSelected(null)} className="btn-back" style={{marginBottom:16}}>← Volver a la lista</button>
      <div style={{background:"#fff",borderRadius:12,border:"0.5px solid #e4e7ec",padding:"20px 24px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
          <div>
            <div style={{fontSize:16,fontWeight:700}}>{selected.nombre}</div>
            <div style={{fontSize:12,color:"#888"}}>{selected.pais} · {selected.dispositivo} · {new Date(selected.created_at).toLocaleDateString("es-CL")}</div>
          </div>
          <div style={{textAlign:"center",background:selected.nps>=9?"#dcfce7":selected.nps>=7?"#fef3c7":"#fee2e2",borderRadius:10,padding:"8px 16px"}}>
            <div style={{fontSize:24,fontWeight:900,color:selected.nps>=9?"#166534":selected.nps>=7?"#92400e":"#c0392b"}}>{selected.nps}</div>
            <div style={{fontSize:10,color:"#888"}}>NPS</div>
          </div>
        </div>
        {[
          ["📱 Portal — Facilidad","t1_facilidad",5],["💬 Biggy Portal — Respuesta","t2_respuesta_clara",5],
          ["📝 Formulario — Facilidad","t3_formulario_facil",5],["🚛 Biggy WA — Experiencia","t4_experiencia_fluida",5],
          ["📄 Propuesta — Claridad","t6_informacion_clara",5],
        ].map(([l,k,m])=><Barra key={k} label={l} valor={selected[k]||0} max={m}/>)}
        <div style={{marginTop:16,display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,fontSize:12}}>
          {[["Encontró Biggy",selected.t2_encontro_biggy],["Recibió confirmación",selected.t3_recibio_confirmacion],
            ["Guardó código",selected.t3_guardo_codigo],["Pre-filtro claro",selected.t4_prefiltro_claro],
            ["Digitar números",selected.t4_digitar_numeros],["Recuperó código",selected.t5_recupero_codigo],
            ["Propuesta legible",selected.t6_propuesta_legible],["Botón funcionó",selected.t6_boton_funciono]
          ].map(([l,v])=>(
            <div key={l} style={{padding:"6px 10px",background:"#f8f9fa",borderRadius:8}}>
              <span style={{color:"#888"}}>{l}: </span>
              <span style={{fontWeight:700,color:v==="Sí"?"#166534":v==="No"?"#c0392b":"#555"}}>{v||"—"}</span>
            </div>
          ))}
        </div>
        {selected.t1_problemas&&<div style={{marginTop:12,padding:"10px 14px",background:"#fff3e0",borderRadius:8}}><strong style={{fontSize:11}}>Problemas:</strong><p style={{fontSize:12,color:"#555",marginTop:4}}>{selected.t1_problemas}</p></div>}
        {selected.mejoras&&<div style={{marginTop:8,padding:"10px 14px",background:"#eef2ff",borderRadius:8}}><strong style={{fontSize:11}}>Mejoras:</strong><p style={{fontSize:12,color:"#555",marginTop:4}}>{selected.mejoras}</p></div>}
        {selected.comentario_libre&&<div style={{marginTop:8,padding:"10px 14px",background:"#f8f9fa",borderRadius:8}}><strong style={{fontSize:11}}>Comentario:</strong><p style={{fontSize:12,color:"#555",marginTop:4}}>{selected.comentario_libre}</p></div>}
        <button onClick={()=>eliminar(selected.id)} className="btn-danger" style={{marginTop:16,width:"100%"}}>🗑 Eliminar este feedback</button>
      </div>
    </div>
  );

  return(
    <div>
      <div className="sec-title" style={{marginBottom:4}}>📋 Feedback Testing</div>
      <div className="sec-sub">Respuestas del plan de testing del portal</div>

      {/* Link para compartir */}
      <div style={{background:"#eef2ff",borderRadius:10,padding:"12px 16px",marginBottom:20,marginTop:16}}>
        <div style={{fontSize:12,fontWeight:700,color:"#1a3a6b",marginBottom:4}}>🔗 Link para compartir con testers</div>
        <div style={{fontSize:12,color:"#555",fontFamily:"monospace",background:"#fff",padding:"6px 10px",borderRadius:6,border:"1px solid #c7d7f9"}}>
          https://bigticket-portal.vercel.app?feedback=1
        </div>
      </div>

      {loading ? <div className="loading">Cargando...</div> : items.length===0 ? <div className="empty">Aún no hay respuestas. Comparte el link con los testers 👆</div> : (
        <>
        {/* Resumen */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:10,marginBottom:20}}>
          {[["Total respuestas",items.length,"#1a3a6b"],["NPS promedio",promedio("nps"),"#F47B20"],
            ["Portal ⭐",promedio("t1_facilidad"),"#10B981"],["Biggy WA ⭐",promedio("t4_experiencia_fluida"),"#8B5CF6"],
          ].map(([l,v,c])=>(
            <div key={l} style={{background:"#fff",border:"0.5px solid #e4e7ec",borderRadius:10,padding:"12px",textAlign:"center"}}>
              <div style={{fontSize:22,fontWeight:800,color:c}}>{v}</div>
              <div style={{fontSize:10,color:"#888",marginTop:2}}>{l}</div>
            </div>
          ))}
        </div>

        {/* Lista */}
        {items.map(item=>(
          <div key={item.id} className="camp-row" style={{cursor:"pointer"}} onClick={()=>setSelected(item)}>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:600,color:"#1a1a1a"}}>{item.nombre}</div>
              <div style={{fontSize:12,color:"#888"}}>{item.pais} · {item.dispositivo} · {new Date(item.created_at).toLocaleDateString("es-CL")}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{textAlign:"center",background:item.nps>=9?"#dcfce7":item.nps>=7?"#fef3c7":"#fee2e2",borderRadius:8,padding:"4px 10px"}}>
                <span style={{fontSize:16,fontWeight:700,color:item.nps>=9?"#166534":item.nps>=7?"#92400e":"#c0392b"}}>{item.nps}</span>
                <span style={{fontSize:9,color:"#888",display:"block"}}>NPS</span>
              </div>
              <span style={{fontSize:18,color:"#888"}}>›</span>
            </div>
          </div>
        ))}
        </>
      )}
    </div>
  );
}

function ModalScoring({ campana, onClose, onGuardar }) {
  const [vars, setVars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [scoreFields, setScoreFields] = useState([]);
  const [modo, setModo] = useState("ver"); // ver | editar

  useEffect(()=>{ cargarVars(); },[campana.id]);

  const cargarVars = async () => {
    setLoading(true);
    const {data} = await sb.from("campana_variables").select("*").eq("campana_id", campana.id).order("orden");
    setVars(data||[]);
    // Convertir a formato scoreFields
    if(data&&data.length>0) {
      setScoreFields(data.map(v=>({
        _id: v.id,
        id: v.id,
        variable: v.variable,
        pregunta: v.pregunta,
        tipo: v.tipo,
        opciones: typeof v.opciones === "string" ? JSON.parse(v.opciones) : (v.opciones||[]),
        puntos: v.puntos,
        orden: v.orden,
      })));
    } else {
      setScoreFields([newField()]);
    }
    setLoading(false);
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      // Eliminar variables existentes
      await sb.from("campana_variables").delete().eq("campana_id", campana.id);
      // Insertar nuevas
      const valid = scoreFields.filter(sf=>sf.variable&&sf.pregunta);
      if(valid.length > 0) {
        const toInsert = valid.map((sf,i)=>({
          campana_id: campana.id,
          variable: sf.variable,
          pregunta: sf.pregunta,
          tipo: sf.tipo,
          opciones: JSON.stringify(sf.opciones),
          puntos: maxScoreField(sf),
          orden: i,
        }));
        await sb.from("campana_variables").insert(toInsert);
      }
      const scoreMax = valid.reduce((s,sf)=>s+maxScoreField(sf),0);
      await sb.from("campanas").update({score_max:scoreMax}).eq("id",campana.id);
      onGuardar({...campana, score_max:scoreMax});
      alert("✅ Scoring guardado correctamente");
      setModo("ver");
      cargarVars();
    } catch(e){alert("Error: "+e.message);}
    finally{setGuardando(false);}
  };

  const usedVars = scoreFields.map(sf=>sf.variable).filter(Boolean);
  const total = scoreFields.reduce((s,sf)=>s+maxScoreField(sf),0);
  const scoreColor = total>100?"#c0392b":total>=80?"#e65100":"#166534";

  const TIPO_LABEL = {sino:"Sí/No",escala:"Escala",seleccion:"Selección",texto:"Texto"};
  const TIPO_COLOR = {sino:"#e8eef8",escala:"#fff3e0",seleccion:"#e8f5e9",texto:"#f3e8ff"};
  const TIPO_TEXT  = {sino:"#1a3a6b",escala:"#e65100",seleccion:"#1b5e20",texto:"#4a1080"};

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,overflowY:"auto",padding:"20px 16px"}}>
      <div style={{maxWidth:700,margin:"0 auto",background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
        {/* Header */}
        <div style={{background:"#1a3a6b",padding:"16px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <div style={{color:"#F47B20",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>Modelo de puntuación</div>
            <div style={{color:"#fff",fontSize:16,fontWeight:700,marginTop:2}}>{campana.nombre}</div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {modo==="ver"&&(
              <button onClick={()=>setModo("editar")}
                style={{fontSize:12,padding:"6px 14px",borderRadius:8,border:"1px solid rgba(255,255,255,0.3)",background:"rgba(255,255,255,0.1)",color:"#fff",cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
                ✏️ Editar scoring
              </button>
            )}
            <button onClick={onClose}
              style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
          </div>
        </div>

        <div style={{padding:"20px 24px",overflowY:"auto",maxHeight:"70vh"}}>
          {loading ? <div style={{textAlign:"center",padding:40,color:"#888"}}>Cargando...</div> :

          modo === "ver" ? (
            // Vista de preguntas
            <>
              {vars.length === 0 ? (
                <div style={{textAlign:"center",padding:40,color:"#888"}}>
                  <div style={{fontSize:32,marginBottom:12}}>⭐</div>
                  <div style={{fontWeight:600,marginBottom:8}}>Sin preguntas de scoring</div>
                  <div style={{fontSize:12}}>Haz click en "Editar scoring" para agregar preguntas</div>
                </div>
              ) : vars.map((v,i)=>{
                const opts = typeof v.opciones === "string" ? JSON.parse(v.opciones||"[]") : (v.opciones||[]);
                return (
                  <div key={v.id} style={{background:"#f8f9fa",borderRadius:10,padding:"14px 16px",marginBottom:10,border:"0.5px solid #e4e7ec"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontSize:11,fontWeight:700,color:"#888"}}>#{i+1}</span>
                        <span style={{fontSize:13,fontWeight:700,color:"#1a1a1a"}}>{v.variable}</span>
                        <span style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:TIPO_COLOR[v.tipo],color:TIPO_TEXT[v.tipo],fontWeight:600}}>{TIPO_LABEL[v.tipo]}</span>
                      </div>
                      <span style={{fontSize:13,fontWeight:700,color:scoreColor}}>{v.puntos} pts</span>
                    </div>
                    <div style={{fontSize:12,color:"#555",marginBottom:8}}>📝 {v.pregunta}</div>
                    {opts.length>0 && v.tipo !== "texto" && (
                      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                        {opts.map((o,j)=>(
                          <div key={j} style={{fontSize:11,padding:"3px 10px",borderRadius:20,background:"#fff",border:"0.5px solid #e4e7ec",display:"flex",gap:6,alignItems:"center"}}>
                            <span>{o.valor}</span>
                            <span style={{fontWeight:700,color:o.puntos>0?"#166534":"#888"}}>→ {o.puntos}pts</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {vars.length>0 && (
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:"#eef2ff",borderRadius:10,padding:"10px 14px",marginTop:4}}>
                  <span style={{fontSize:13,fontWeight:600,color:scoreColor}}>Score máximo posible</span>
                  <span style={{fontSize:20,fontWeight:700,color:scoreColor}}>{campana.score_max} pts</span>
                </div>
              )}
            </>
          ) : (
            // Editor de preguntas
            <>
              <div style={{fontSize:12,color:"#666",marginBottom:14}}>Define cada pregunta, tipo y puntos. El postulante no ve los puntajes.</div>
              {scoreFields.map((sf,idx)=>(
                <ScoreFieldBuilder key={sf._id} field={sf}
                  onUpdate={updated=>setScoreFields(scoreFields.map((x,i)=>i===idx?updated:x))}
                  onRemove={()=>setScoreFields(scoreFields.filter((_,i)=>i!==idx))}
                  usedVariables={usedVars.filter(v=>v!==sf.variable)}
                />
              ))}
              <button className="add-opt-btn" style={{width:"100%",padding:"9px",marginTop:4}} onClick={()=>setScoreFields([...scoreFields,newField()])}>
                + Agregar pregunta de scoring
              </button>
              {total>100&&<div style={{fontSize:12,color:"#c0392b",marginTop:8}}>El score supera 100 puntos. Considera ajustar los valores.</div>}
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:"#eef2ff",borderRadius:10,padding:"10px 14px",marginTop:12}}>
                <span style={{fontSize:13,fontWeight:600,color:scoreColor}}>Score máximo posible</span>
                <span style={{fontSize:20,fontWeight:700,color:scoreColor}}>{total} pts</span>
              </div>
            </>
          )}
        </div>

        <div style={{padding:"12px 24px",borderTop:"1px solid #e4e7ec",background:"#f8f9fa",display:"flex",gap:10}}>
          <button onClick={()=>modo==="editar"?setModo("ver"):onClose()}
            style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:10,padding:"11px",fontSize:13,cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
            {modo==="editar"?"Cancelar":"Cerrar"}
          </button>
          {modo==="editar"&&(
            <button onClick={guardar} disabled={guardando} className="btn-blue" style={{flex:2}}>
              {guardando?"Guardando...":"💾 Guardar scoring"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CentrosMxAdmin() {
  const CENTROS_DEFAULT = [
    "SMX1 San Jerónimo Tepetlacalco","SMX2 Complejo Industrial Tecnológico/Iztapalapa",
    "SMX3 Lomas de Santo Domingo Reacomodo","SMX4 Bondojito","SMX5 Iztapalapa",
    "SMX6 Industrial Tlaxcoapan","SMX7 Cuajimalpa","SMX8 Los Héroes Tecámac / Ojo de agua",
    "SMX9  Granjas México, Iztacalco","SMX10  Vallejo","SMX11 Outlets Punta Norte",
    "SCQ1 Colima","STX1 Tlaxcala","SHP1 Pachuca","SCY1 Celaya","SLT1 Toluca",
    "SPV1 Puebla","SVR1 Veracruz","SVH1 Villahermosa","SQR1 Querétaro",
  ];
  const [centros,setCentros]=useState(()=>{
    try{const s=localStorage.getItem("centros_mx");return s?JSON.parse(s):CENTROS_DEFAULT;}
    catch{return CENTROS_DEFAULT;}
  });
  const [nuevo,setNuevo]=useState("");
  const [error,setError]=useState("");

  const guardar=(lista)=>{
    setCentros(lista);
    try{localStorage.setItem("centros_mx",JSON.stringify(lista));}catch(e){}
  };
  const agregar=()=>{
    const val=nuevo.trim();
    if(!val){setError("Ingresa el nombre del centro.");return;}
    if(centros.includes(val)){setError("Ese centro ya existe.");return;}
    guardar([...centros,val]);
    setNuevo("");setError("");
  };
  const eliminar=(c)=>{
    if(!confirm(`¿Eliminar "${c}"?`))return;
    guardar(centros.filter(x=>x!==c));
  };

  return(
    <div>
      <div className="sec-title" style={{marginBottom:4}}>Centros de distribución México</div>
      <div className="sec-sub">Estos valores aparecen en el selector de Estado/Centro al postular desde México</div>
      <div style={{background:"#fff",borderRadius:12,border:"0.5px solid #e4e7ec",padding:"16px 20px",marginBottom:16,marginTop:16}}>
        <div style={{fontSize:13,fontWeight:700,color:"#1a1a1a",marginBottom:12}}>Agregar nuevo centro</div>
        <div style={{display:"flex",gap:8}}>
          <input value={nuevo} onChange={e=>{setNuevo(e.target.value);setError("");}}
            onKeyDown={e=>e.key==="Enter"&&agregar()}
            placeholder="Ej: SMX12 Nuevo Centro" style={{flex:1,padding:"9px 12px",borderRadius:8,border:"0.5px solid #d0d5dd",fontSize:13}}/>
          <button onClick={agregar} className="btn-orange" style={{width:"auto",padding:"9px 20px",marginTop:0}}>+ Agregar</button>
        </div>
        {error&&<div style={{fontSize:12,color:"#c0392b",marginTop:6}}>⚠ {error}</div>}
      </div>
      <div style={{background:"#fff",borderRadius:12,border:"0.5px solid #e4e7ec",padding:"16px 20px"}}>
        <div style={{fontSize:13,fontWeight:700,color:"#1a1a1a",marginBottom:12}}>Centros activos ({centros.length})</div>
        {centros.map((c,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 0",borderBottom:"0.5px solid #f4f5f7"}}>
            <span style={{fontSize:13,color:"#1a1a1a"}}>{c}</span>
            <button onClick={()=>eliminar(c)} className="btn-danger">Eliminar</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tipos de vehículo (base) + volumen de referencia ─────────────────────────
// Los tipos que no están aquí se pueden escribir a mano en la campaña.
const VEHICULOS_BASE = ["Auto","Small Van","Large Van","Extra Large Van"];
const VOL_VEHICULO = {"Auto":"1,9","Small Van":"2,3 - 5,4","Large Van":"5,5 - 12,9","Extra Large Van":"13+"};
const tarifaVacia = (categoria) => ({categoria,tramos:{"0-100":"","101-150":"","151-200":"","201-250":"","251+":""}});

function newField() {
  return {_id:Date.now()+Math.random(),variable:"",tipo:"sino",pregunta:"",opciones:[{valor:"si",puntos:10}]};
}

function NuevaCampana({ campaigns, setCampaigns, onDone }) {
  const empty={nombre:"",codigo_svc:"",pais:"Chile",vehiculos:[],volumen_m3:"",cantidad:"",zona:"",factura:"Sí requiere factura",modalidad_pago:"Semanal",disponibilidad:"Diurno",experiencia_anios:"0",ingreso_rango:"",descripcion:"",fecha_inicio:"",fecha_fin:""};
  const emptyPropuesta={
    cliente:"",cedis:"",horario:"Por confirmar",entregas:"80-100",
    devolucion:"Mismo SVC hasta las 22:00 hrs",
    tarifas:[
      {categoria:"Large Van",tramos:{"0-100":"","101-150":"","151-200":"","201-250":"","251+":""}},
      {categoria:"Small Van",tramos:{"0-100":"","101-150":"","151-200":"","201-250":"","251+":""}},
    ],
    auxiliar:AVISO_AUXILIARES_DEFAULT,
    ns_minimo:"99.00%",ns_excelente:"99.50% - 100%",
    ns_premio:"5% sobre tarifa diaria",ns_castigo:"3% sobre tarifa base",
    semana_retenida:true,vigencia:"12 meses",
    requisitos:"Carta de no antecedentes penales vigente\nHistorial de conductor\nLicencia de manejo vigente\nPermiso de Paquetería\nEquipo GPS (cargo al prestador)\nZapatos de seguridad\nTeléfono con plan de voz y datos",
    notas:"",
    beneficios:BENEFICIOS_DEFAULT.join("\n")
  };
  const [f,setF]=useState(empty);
  const [propuesta,setPropuesta]=useState(emptyPropuesta);
  const [scoreFields,setScoreFields]=useState([newField()]);
  const [saving,setSaving]=useState(false);
  const [stepActual,setStepActual]=useState(0);
  const [vehOtro,setVehOtro]=useState("");
  const [catOtra,setCatOtra]=useState("");

  function upd(k,v){setF(prev=>({...prev,[k]:v}));}

  // Cambia la lista de vehículos y recalcula el volumen (los tipos escritos a mano no tienen volumen fijo)
  function cambiarVehiculos(next){
    const vols=next.map(x=>VOL_VEHICULO[x]).filter(Boolean).map(v=>v+" m³");
    setF(prev=>({...prev,vehiculos:next,volumen_m3:vols.join(" / ")}));
  }
  function agregarVehiculoOtro(){
    const n=vehOtro.trim();
    if(!n) return;
    const existe=[...VEHICULOS_BASE,...f.vehiculos].find(x=>x.toLowerCase()===n.toLowerCase());
    if(existe){ if(!f.vehiculos.includes(existe)) cambiarVehiculos([...f.vehiculos,existe]); }
    else cambiarVehiculos([...f.vehiculos,n]);
    setVehOtro("");
  }
  // Categorías de la tabla de tarifas
  function agregarCategoria(nombre){
    const n=(nombre||"").trim();
    if(!n) return;
    setPropuesta(prev=>prev.tarifas.some(t=>t.categoria.toLowerCase()===n.toLowerCase())?prev:{...prev,tarifas:[...prev.tarifas,tarifaVacia(n)]});
    setCatOtra("");
  }
  function quitarCategoria(ci){
    if(!confirm(`¿Quitar la categoría "${propuesta.tarifas[ci].categoria}" de las tarifas?`)) return;
    setPropuesta(prev=>({...prev,tarifas:prev.tarifas.filter((_,i)=>i!==ci)}));
  }
  function updP(k,v){setPropuesta(prev=>({...prev,[k]:v}));}
  function updTarifa(catIdx,tramo,val){
    setPropuesta(prev=>{
      const t=[...prev.tarifas];
      t[catIdx]={...t[catIdx],tramos:{...t[catIdx].tramos,[tramo]:val}};
      return {...prev,tarifas:t};
    });
  }
  function totalScore(){return scoreFields.reduce((s,sf)=>s+maxScoreField(sf),0);}
  function usedVars(){return scoreFields.map(sf=>sf.variable).filter(Boolean);}

  async function save() {
    if(!f.nombre){alert("Ingresa el nombre de la campaña.");return;}
    if(f.fecha_inicio&&f.fecha_fin&&f.fecha_inicio>f.fecha_fin){alert("Fecha inicio no puede ser mayor a fecha fin.");return;}
    if(!propuesta.cliente.trim()){alert("La propuesta es obligatoria. Ingresa el nombre del cliente.");setStepActual(2);return;}
    if(!propuesta.cedis.trim()){alert("La propuesta es obligatoria. Ingresa el CEDIS.");setStepActual(2);return;}
    const tarifasOk=propuesta.tarifas.length>0&&propuesta.tarifas.every(t=>Object.values(t.tramos).some(v=>String(v??"").trim()));
    if(!tarifasOk){alert("Ingresa al menos una tarifa en la propuesta.");setStepActual(2);return;}
    setSaving(true);
    try {
      const autoOn=!f.fecha_inicio||new Date(f.fecha_inicio)<=new Date();
      const scoreMax=totalScore();
      const {data:camp,error}=await sb.from("campanas").insert({
        nombre:f.nombre,codigo_svc:f.codigo_svc||null,pais:f.pais,vehiculo:f.vehiculos.join(" / ")||null,
        volumen_m3:f.volumen_m3||null,cantidad:parseInt(f.cantidad)||null,
        zona:f.zona||null,factura:f.factura.includes("Sí")?"Sí":"No",
        modalidad_pago:f.modalidad_pago,disponibilidad:f.disponibilidad,
        experiencia_anios:parseInt(f.experiencia_anios)||0,
        ingreso_rango:f.ingreso_rango||null,descripcion:f.descripcion||null,
        toggle_activo:autoOn,fecha_inicio:f.fecha_inicio||null,
        fecha_fin:f.fecha_fin||null,score_max:scoreMax,
        propuesta_cliente:propuesta.cliente,propuesta_cedis:propuesta.cedis,
        propuesta_horario:propuesta.horario,propuesta_entregas:propuesta.entregas,
        propuesta_devolucion:propuesta.devolucion,propuesta_tarifas:propuesta.tarifas,
        propuesta_auxiliar:propuesta.auxiliar,propuesta_ns_minimo:propuesta.ns_minimo,
        propuesta_ns_excelente:propuesta.ns_excelente,propuesta_ns_premio:propuesta.ns_premio,
        propuesta_ns_castigo:propuesta.ns_castigo,propuesta_semana_retenida:propuesta.semana_retenida,
        propuesta_vigencia:propuesta.vigencia,propuesta_requisitos:propuesta.requisitos,
        propuesta_notas:propuesta.notas,
        propuesta_beneficios:propuesta.beneficios||"",propuesta_version:1,
      }).select().single();
      if(error)throw error;
      const valid=scoreFields.filter(sf=>sf.variable&&sf.pregunta);
      if(valid.length>0){
        const varsToInsert=valid.map((sf,i)=>({campana_id:camp.id,variable:sf.variable,pregunta:sf.pregunta,tipo:sf.tipo,opciones:JSON.stringify(sf.opciones),puntos:maxScoreField(sf),orden:i}));
        const {error:ve}=await sb.from("campana_variables").insert(varsToInsert);
        if(ve){await sb.from("campanas").delete().eq("id",camp.id);throw new Error("Error guardando preguntas: "+ve.message);}
      }
      setCampaigns([...campaigns,camp]);
      alert(`Campaña "${f.nombre}" creada con propuesta incluida ✅`);
      onDone();
    } catch(e){alert("Error: "+e.message);}
    finally{setSaving(false);}
  }

  const total=totalScore();
  const scoreColor=total>100?"#c0392b":total>=80?"#e65100":"#166534";
  const TRAMOS=["0-100","101-150","151-200","201-250","251+"];
  const steps=[{label:"Información",icon:"📋"},{label:"Scoring",icon:"⭐"},{label:"Propuesta",icon:"📄"}];

  return (
    <div>
      <div className="sec-title" style={{marginBottom:4}}>Crear nueva campaña</div>
      <div className="sec-sub">Define los campos, scoring y propuesta económica</div>
      <div style={{display:"flex",gap:0,marginBottom:20,background:"#fff",borderRadius:12,border:"0.5px solid #e4e7ec",overflow:"hidden"}}>
        {steps.map((s,i)=>(
          <button key={i} onClick={()=>setStepActual(i)}
            style={{flex:1,padding:"12px 8px",border:"none",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
              background:stepActual===i?"#1a3a6b":"#fff",color:stepActual===i?"#fff":"#666",
              fontWeight:stepActual===i?700:400,fontSize:13,borderRight:i<2?"0.5px solid #e4e7ec":"none"}}>
            {s.icon} {s.label}
            {i===2&&<span style={{marginLeft:6,fontSize:10,background:stepActual===2?"rgba(255,255,255,0.3)":"#fee2e2",color:stepActual===2?"#fff":"#c0392b",borderRadius:10,padding:"1px 6px"}}>Obligatoria</span>}
          </button>
        ))}
      </div>

      {stepActual===0&&(
        <>
        <div className="form-card">
          <div className="form-title">Información general</div>
          <div className="field-row"><span className="field-label">Nombre de la campaña</span><input value={f.nombre} onChange={e=>upd("nombre",e.target.value)} placeholder="Ej: MELI Querétaro Large Van"/></div>
          <div className="field-row"><span className="field-label">Código CEDIS / SVC (va en las preguntas y en los mensajes de WhatsApp)</span><input value={f.codigo_svc} onChange={e=>upd("codigo_svc",e.target.value.toUpperCase().trim())} placeholder="Ej: SMX15"/></div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">País</span><select value={f.pais} onChange={e=>upd("pais",e.target.value)}><option>Chile</option><option>México</option></select></div>
            <div className="field-row">
              <span className="field-label">Tipo(s) de vehículo</span>
              <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:4}}>
                {[...VEHICULOS_BASE,...f.vehiculos.filter(x=>!VEHICULOS_BASE.includes(x))].map(vt=>{
                  const checked=f.vehiculos.includes(vt);
                  return (
                    <label key={vt} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",border:`1px solid ${checked?"#1a3a6b":"#e4e7ec"}`,borderRadius:8,cursor:"pointer",background:checked?"#eef2ff":"#fff",fontSize:13}}>
                      <input type="checkbox" checked={checked} style={{width:"auto",margin:0}} onChange={()=>{
                        cambiarVehiculos(checked?f.vehiculos.filter(x=>x!==vt):[...f.vehiculos,vt]);
                      }}/>
                      {vt}<span style={{fontSize:11,color:"#888",marginLeft:"auto"}}>{VOL_VEHICULO[vt]?VOL_VEHICULO[vt]+" m³":"Otro tipo"}</span>
                    </label>
                  );
                })}
                <div style={{display:"flex",gap:6}}>
                  <input value={vehOtro} onChange={e=>setVehOtro(e.target.value)}
                    onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();agregarVehiculoOtro();}}}
                    placeholder="Otro tipo (ej: Camión 3/4)" style={{flex:1}}/>
                  <button type="button" className="add-opt-btn" onClick={agregarVehiculoOtro} style={{whiteSpace:"nowrap",padding:"0 12px"}}>+ Agregar</button>
                </div>
              </div>
            </div>
          </div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Volumen (m³)</span>
              <input value={f.volumen_m3} onChange={e=>upd("volumen_m3",e.target.value)} placeholder="Se autocompleta al elegir vehículo"/>
              <span style={{fontSize:11,color:"#888",marginTop:3,display:"block"}}>Puedes editar manualmente</span>
            </div>
            <div className="field-row"><span className="field-label">Cantidad de vehículos</span><input type="number" value={f.cantidad} onChange={e=>upd("cantidad",e.target.value)} placeholder="10"/></div>
          </div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Zona de reparto</span><input value={f.zona} onChange={e=>upd("zona",e.target.value)} placeholder="Ej: Querétaro"/></div>
            <div className="field-row"><span className="field-label">Factura</span><select value={f.factura} onChange={e=>upd("factura",e.target.value)}><option>Sí requiere factura</option><option>No requiere factura</option></select></div>
          </div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Modalidad de pago</span><select value={f.modalidad_pago} onChange={e=>upd("modalidad_pago",e.target.value)}>{["Semanal","Quincenal","Mensual"].map(v=><option key={v}>{v}</option>)}</select></div>
            <div className="field-row"><span className="field-label">Disponibilidad</span><select value={f.disponibilidad} onChange={e=>upd("disponibilidad",e.target.value)}>{["Diurno","Nocturno","Mixto"].map(v=><option key={v}>{v}</option>)}</select></div>
          </div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Experiencia (años)</span><input type="number" value={f.experiencia_anios} onChange={e=>upd("experiencia_anios",e.target.value)}/></div>
            <div className="field-row"><span className="field-label">Rango de ingresos</span><input value={f.ingreso_rango} onChange={e=>upd("ingreso_rango",e.target.value)} placeholder="Ej: $1,856 - $2,056 MXN"/></div>
          </div>
          <div className="field-row"><span className="field-label">Descripción</span><textarea value={f.descripcion} onChange={e=>upd("descripcion",e.target.value)} placeholder="Detalles adicionales..."/></div>
        </div>
        <div className="form-card">
          <div className="form-title">Vigencia de la campaña</div>
          <div style={{fontSize:12,color:"#666",marginBottom:14}}>Se activa automáticamente en la fecha inicio y se desactiva en la fecha fin.</div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Fecha de inicio</span><input type="date" value={f.fecha_inicio} onChange={e=>upd("fecha_inicio",e.target.value)}/></div>
            <div className="field-row"><span className="field-label">Fecha de cierre</span><input type="date" value={f.fecha_fin} onChange={e=>upd("fecha_fin",e.target.value)}/></div>
          </div>
        </div>
        <button className="btn-blue" onClick={()=>setStepActual(1)} style={{width:"100%"}}>Siguiente → Scoring ⭐</button>
        </>
      )}

      {stepActual===1&&(
        <>
        <div className="form-card">
          <div className="form-title">Modelo de puntuación (interno CRM)</div>
          <div style={{fontSize:12,color:"#666",marginBottom:14}}>Define cada pregunta, su tipo y los puntos de cada opción. El postulante no ve puntajes.</div>
          {scoreFields.map((sf,idx)=>(
            <ScoreFieldBuilder key={sf._id} field={sf}
              onUpdate={updated=>setScoreFields(scoreFields.map((x,i)=>i===idx?updated:x))}
              onRemove={()=>setScoreFields(scoreFields.filter((_,i)=>i!==idx))}
              usedVariables={usedVars().filter(v=>v!==sf.variable)}
            />
          ))}
          <button className="add-opt-btn" style={{width:"100%",padding:"9px",marginTop:4}} onClick={()=>setScoreFields([...scoreFields,newField()])}>+ Agregar pregunta de scoring</button>
          {total>100&&<div style={{fontSize:12,color:"#c0392b",marginTop:8}}>El score supera 100 puntos.</div>}
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:"#eef2ff",borderRadius:10,padding:"10px 14px",marginTop:12}}>
            <span style={{fontSize:13,fontWeight:600,color:scoreColor}}>Score máximo posible</span>
            <span style={{fontSize:20,fontWeight:700,color:scoreColor}}>{total} pts</span>
          </div>
        </div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={()=>setStepActual(0)} style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:10,padding:"11px",fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>← Volver</button>
          <button className="btn-blue" onClick={()=>setStepActual(2)} style={{flex:2}}>Siguiente → Propuesta económica 📄</button>
        </div>
        </>
      )}

      {stepActual===2&&(
        <>
        <div className="form-card" style={{border:"1px solid #F47B20"}}>
          <div className="form-title">📄 Propuesta económica <span style={{fontSize:11,color:"#c0392b",fontWeight:700}}>* Obligatoria</span></div>
          <div style={{fontSize:12,color:"#666",marginBottom:14}}>Esta propuesta será visible para el conductor al revisar la oferta en el portal.</div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Cliente / Operación *</span><input value={propuesta.cliente} onChange={e=>updP("cliente",e.target.value)} placeholder="Ej: MELI Querétaro"/></div>
            <div className="field-row"><span className="field-label">CEDIS / Lugar de presentación *</span><input value={propuesta.cedis} onChange={e=>updP("cedis",e.target.value)} placeholder="Ej: SQR1 | Prol. Av. Zaragoza 61"/></div>
          </div>
          <div className="two-col">
            <div className="field-row"><span className="field-label">Horario de presentación</span><input value={propuesta.horario} onChange={e=>updP("horario",e.target.value)} placeholder="Por confirmar"/></div>
            <div className="field-row"><span className="field-label">Entregas estimadas por unidad</span><input value={propuesta.entregas} onChange={e=>updP("entregas",e.target.value)} placeholder="80-100"/></div>
          </div>
          <div className="field-row"><span className="field-label">Lugar y hora de devolución de mercancía no entregada</span><input value={propuesta.devolucion} onChange={e=>updP("devolucion",e.target.value)} placeholder="Mismo SVC hasta las 22:00 hrs"/></div>
          <div style={{marginTop:16,marginBottom:8}}>
            <span className="field-label" style={{fontSize:13,fontWeight:700,color:"#1a1a1a"}}>Tarifas por jornada (netos + IVA) *</span>
            <div style={{fontSize:11,color:"#888",marginBottom:8}}>Valores en MXN o CLP según corresponda. Dejar en 0 si no aplica el tramo.</div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead>
                  <tr style={{background:"#1a3a6b",color:"#fff"}}>
                    <th style={{padding:"8px 12px",textAlign:"left"}}>Categoría</th>
                    {TRAMOS.map(t=><th key={t} style={{padding:"8px 10px",textAlign:"center"}}>{t} km</th>)}
                    <th style={{width:34}}></th>
                  </tr>
                </thead>
                <tbody>
                  {propuesta.tarifas.map((cat,ci)=>(
                    <tr key={ci} style={{background:ci%2===0?"#f8f9fa":"#fff"}}>
                      <td style={{padding:"8px 12px",fontWeight:700,color:"#1a3a6b"}}>{cat.categoria}</td>
                      {TRAMOS.map(t=>(
                        <td key={t} style={{padding:4}}>
                          <input value={cat.tramos[t]||""} onChange={e=>updTarifa(ci,t,e.target.value)}
                            placeholder="$0"
                            style={{width:"100%",padding:"6px 8px",border:"0.5px solid #d0d5dd",borderRadius:6,fontSize:12,textAlign:"center"}}/>
                        </td>
                      ))}
                      <td style={{padding:4,textAlign:"center"}}>
                        <button type="button" title="Quitar categoría" onClick={()=>quitarCategoria(ci)}
                          style={{background:"none",border:"none",color:"#c0392b",cursor:"pointer",fontSize:14}}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <datalist id="cat-vehiculos-nc">
              {[...new Set([...VEHICULOS_BASE,...f.vehiculos])].filter(x=>!propuesta.tarifas.some(t=>t.categoria.toLowerCase()===x.toLowerCase())).map(x=><option key={x} value={x}/>)}
            </datalist>
            <div style={{display:"flex",gap:6,marginTop:8}}>
              <input list="cat-vehiculos-nc" value={catOtra} onChange={e=>setCatOtra(e.target.value)}
                onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();agregarCategoria(catOtra);}}}
                placeholder="Agregar categoría (ej: Extra Large Van o escribe otra)" style={{flex:1}}/>
              <button type="button" className="add-opt-btn" onClick={()=>agregarCategoria(catOtra)} style={{whiteSpace:"nowrap",padding:"0 12px"}}>+ Agregar categoría</button>
            </div>
          </div>
          <div className="field-row" style={{marginTop:12}}><span className="field-label">Texto sobre auxiliares (va bajo las tarifas)</span><input value={propuesta.auxiliar} onChange={e=>updP("auxiliar",e.target.value)} placeholder={AVISO_AUXILIARES_DEFAULT}/></div>
          <div style={{marginTop:16,padding:"12px 14px",background:"#f8f9fa",borderRadius:10,marginBottom:8}}>
            <span className="field-label" style={{fontSize:13,fontWeight:700,color:"#1a1a1a",marginBottom:10,display:"block"}}>Nivel de servicio</span>
            <div className="two-col">
              <div className="field-row"><span className="field-label">NS mínimo exigido</span><input value={propuesta.ns_minimo} onChange={e=>updP("ns_minimo",e.target.value)} placeholder="99.00%"/></div>
              <div className="field-row"><span className="field-label">NS excelente</span><input value={propuesta.ns_excelente} onChange={e=>updP("ns_excelente",e.target.value)} placeholder="99.50% - 100%"/></div>
            </div>
            <div className="two-col">
              <div className="field-row"><span className="field-label">Premio por NS excelente</span><input value={propuesta.ns_premio} onChange={e=>updP("ns_premio",e.target.value)} placeholder="5% sobre tarifa diaria"/></div>
              <div className="field-row"><span className="field-label">Castigo por bajo NS</span><input value={propuesta.ns_castigo} onChange={e=>updP("ns_castigo",e.target.value)} placeholder="3% sobre tarifa base"/></div>
            </div>
          </div>
          <div style={{padding:"12px 14px",background:"#f8f9fa",borderRadius:10,marginBottom:8}}>
            <span className="field-label" style={{fontSize:13,fontWeight:700,color:"#1a1a1a",marginBottom:10,display:"block"}}>Condiciones de pago</span>
            <div className="two-col">
              <div className="field-row"><span className="field-label">Vigencia del contrato</span><input value={propuesta.vigencia} onChange={e=>updP("vigencia",e.target.value)} placeholder="12 meses"/></div>
              <div className="field-row" style={{display:"flex",alignItems:"center",gap:10,paddingTop:20}}>
                <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:13}}>
                  <input type="checkbox" checked={propuesta.semana_retenida} style={{width:"auto"}} onChange={e=>updP("semana_retenida",e.target.checked)}/>
                  Semana retenida como garantía
                </label>
              </div>
            </div>
          </div>
          <div className="field-row"><span className="field-label">Requisitos del prestador (uno por línea)</span>
            <textarea value={propuesta.requisitos} onChange={e=>updP("requisitos",e.target.value)} style={{height:120}} placeholder="Carta de no antecedentes penales&#10;Licencia vigente..."/>
          </div>
          <div className="field-row"><span className="field-label">¿Qué te ofrecemos? (uno por línea)</span>
            <textarea value={propuesta.beneficios} onChange={e=>updP("beneficios",e.target.value)} style={{height:90}}/>
          </div>
          <div className="field-row"><span className="field-label">Notas adicionales</span>
            <textarea value={propuesta.notas} onChange={e=>updP("notas",e.target.value)} style={{height:60}} placeholder="Condiciones especiales de esta campaña..."/>
          </div>
        </div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={()=>setStepActual(1)} style={{flex:1,background:"#f4f5f7",border:"none",borderRadius:10,padding:"11px",fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>← Volver</button>
          <button className="btn-blue" onClick={save} disabled={saving} style={{flex:2}}>{saving?"Guardando...":"✅ Crear campaña con propuesta"}</button>
        </div>
        </>
      )}
    </div>
  );
}

function VehiculosVerificacion() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      const { data } = await sb.from("leads")
        .select("id,nombre,telefono,codigo_postulacion,url_vehiculo,vehiculo_veredicto,vehiculo_score,vehiculo_comentario,created_at")
        .not("url_vehiculo", "is", null)
        .order("created_at", { ascending: false })
        .limit(50);
      setLeads(data || []);
      setLoading(false);
    };
    cargar();
  }, []);

  const colorVeredicto = v => v === "Aprobado" ? "#166534" : v === "Revisar" ? "#92400e" : v === "Rechazado" ? "#c0392b" : "#888";
  const bgVeredicto   = v => v === "Aprobado" ? "#dcfce7" : v === "Revisar" ? "#fef3c7" : v === "Rechazado" ? "#fee2e2" : "#f4f5f7";
  const iconVeredicto = v => v === "Aprobado" ? "✅" : v === "Revisar" ? "⚠️" : v === "Rechazado" ? "❌" : "⏳";

  return (
    <div>
      <div className="sec-title" style={{marginBottom:4}}>Verificación de Vehículos</div>
      <div className="sec-sub">Resultados del análisis Claude Vision por cada lead con foto adjunta</div>
      {loading ? <div className="loading">Cargando...</div> :
        leads.length === 0 ? <div className="empty">No hay leads con foto de vehículo aún.</div> :
        leads.map(l => (
          <div key={l.id} style={{background:"#fff",border:"0.5px solid #e4e7ec",borderRadius:12,padding:"14px 16px",marginBottom:10,display:"flex",gap:14,alignItems:"flex-start"}}>
            {/* Foto */}
            <div style={{flexShrink:0}}>
              {l.url_vehiculo ? (
                <a href={l.url_vehiculo} target="_blank">
                  <img src={l.url_vehiculo} alt="vehículo"
                    style={{width:90,height:64,objectFit:"cover",borderRadius:8,border:"1px solid #e4e7ec",display:"block"}}
                    onError={e=>{e.target.style.display="none";}}/>
                </a>
              ) : <div style={{width:90,height:64,background:"#f4f5f7",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>🚗</div>}
            </div>
            {/* Info */}
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:700,color:"#1a1a1a"}}>{l.nombre}</div>
              <div style={{fontSize:12,color:"#888",marginBottom:6}}>{l.codigo_postulacion} · {new Date(l.created_at).toLocaleDateString("es-CL")}</div>
              {l.vehiculo_veredicto ? (
                <div style={{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"}}>
                  <span style={{fontSize:12,padding:"3px 10px",borderRadius:20,background:bgVeredicto(l.vehiculo_veredicto),color:colorVeredicto(l.vehiculo_veredicto),fontWeight:700}}>
                    {iconVeredicto(l.vehiculo_veredicto)} {l.vehiculo_veredicto}
                  </span>
                  {l.vehiculo_score != null && (
                    <span style={{fontSize:12,color:"#555",fontWeight:600}}>Score: {l.vehiculo_score}/100</span>
                  )}
                  {l.vehiculo_comentario && (
                    <span style={{fontSize:12,color:"#666",fontStyle:"italic"}}>"{l.vehiculo_comentario}"</span>
                  )}
                </div>
              ) : (
                <span style={{fontSize:12,color:"#F47B20",fontWeight:600}}>⏳ Pendiente verificación</span>
              )}
            </div>
          </div>
        ))
      }
    </div>
  );
}

function CanalesView({ postulaciones, onLoad }) {
  const [visitas, setVisitas] = useState([]);
  const [loadingV, setLoadingV] = useState(true);
  const [filtroCanal, setFiltroCanal] = useState("facebook");

  useEffect(()=>{
    onLoad();
    cargarVisitas();
  },[]);

  const cargarVisitas = async () => {
    setLoadingV(true);
    const {data} = await sb.from("canal_visitas").select("*").order("created_at",{ascending:false});
    setVisitas(data||[]);
    setLoadingV(false);
  };

  const stats={};
  postulaciones.forEach(p=>{stats[p.canal]=(stats[p.canal]||0)+1;});
  const total=postulaciones.length;

  // Stats de visitas por canal
  const visitasPorCanal = {};
  const visitasUnicasPorCanal = {};
  visitas.forEach(v => {
    visitasPorCanal[v.canal] = (visitasPorCanal[v.canal]||0) + 1;
    if (!visitasUnicasPorCanal[v.canal]) visitasUnicasPorCanal[v.canal] = new Set();
    if (v.fingerprint) visitasUnicasPorCanal[v.canal].add(v.fingerprint);
  });

  // Visitas del canal seleccionado por día/hora
  const visitasFiltradas = visitas.filter(v => v.canal === filtroCanal);
  const porDia = {};
  const porHora = {};
  visitasFiltradas.forEach(v => {
    const d = new Date(v.created_at);
    const dia = d.toLocaleDateString("es-CL",{weekday:"short",day:"numeric",month:"short"});
    const hora = `${d.getHours()}:00`;
    porDia[dia] = (porDia[dia]||0) + 1;
    porHora[hora] = (porHora[hora]||0) + 1;
  });
  const maxDia = Math.max(...Object.values(porDia), 1);
  const maxHora = Math.max(...Object.values(porHora), 1);

  const copiarURL = (canal) => {
    navigator.clipboard.writeText(`https://bigticket-portal.vercel.app?canal=${canal}`);
    alert("✅ URL copiada al portapapeles");
  };

  return (
    <div>
      <div className="sec-title" style={{marginBottom:4}}>Análisis de canales</div>
      <div className="sec-sub">Visitas y postulaciones por canal de captación</div>

      {/* Tabla comparativa canales */}
      <div className="form-card" style={{marginBottom:20}}>
        <div className="form-title">Resumen por canal</div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
            <thead>
              <tr style={{background:"#1a3a6b",color:"#fff"}}>
                {["Canal","Visitas totales","Visitas únicas","Postulaciones","Conversión",""].map(h=>(
                  <th key={h} style={{padding:"10px 14px",textAlign:"left",fontWeight:600,whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(CANALES).filter(([k])=>k!=="portal").map(([k,c],i)=>{
                const vTotal = visitasPorCanal[k]||0;
                const vUnicas = visitasUnicasPorCanal[k]?.size||0;
                const posts = stats[k]||0;
                const conv = vTotal ? Math.round(posts/vTotal*100) : 0;
                return (
                  <tr key={k} style={{background:i%2===0?"#f8f9fa":"#fff",borderBottom:"1px solid #e4e7ec"}}>
                    <td style={{padding:"10px 14px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{width:28,height:28,borderRadius:"50%",background:c.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:600,color:"#fff",flexShrink:0}}>{c.initial}</div>
                        <span style={{fontWeight:600}}>{c.label}</span>
                      </div>
                    </td>
                    <td style={{padding:"10px 14px",fontWeight:700,color:"#1a3a6b",fontSize:16}}>{vTotal}</td>
                    <td style={{padding:"10px 14px",color:"#555"}}>{vUnicas}</td>
                    <td style={{padding:"10px 14px",fontWeight:600}}>{posts}</td>
                    <td style={{padding:"10px 14px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{width:60,height:6,background:"#f0f0f0",borderRadius:3}}>
                          <div style={{width:`${Math.min(conv,100)}%`,height:"100%",background:conv>=20?"#10B981":conv>=10?"#F59E0B":"#EF4444",borderRadius:3}}/>
                        </div>
                        <span style={{fontSize:12,fontWeight:600,color:conv>=20?"#166534":conv>=10?"#92400e":"#c0392b"}}>{conv}%</span>
                      </div>
                    </td>
                    <td style={{padding:"10px 14px"}}>
                      <button onClick={()=>setFiltroCanal(k)}
                        style={{fontSize:11,padding:"4px 10px",borderRadius:6,border:`1px solid ${filtroCanal===k?"#1a3a6b":"#e4e7ec"}`,
                          background:filtroCanal===k?"#1a3a6b":"#fff",color:filtroCanal===k?"#fff":"#555",
                          cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detalle del canal seleccionado */}
      {filtroCanal && (
        <div className="form-card" style={{marginBottom:20}}>
          <div className="form-title" style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:24,height:24,borderRadius:"50%",background:CANALES[filtroCanal]?.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:600,color:"#fff"}}>{CANALES[filtroCanal]?.initial}</div>
            {CANALES[filtroCanal]?.label} — Detalle de visitas
          </div>

          {visitasFiltradas.length === 0 ? (
            <div style={{textAlign:"center",padding:"20px",color:"#888",fontSize:13}}>Sin visitas registradas aún para este canal</div>
          ) : (()=>{
            const diaMayor = Object.entries(porDia).sort((a,b)=>b[1]-a[1])[0];
            const horaMayor = Object.entries(porHora).sort((a,b)=>b[1]-a[1])[0];
            const totalVisitas = visitasFiltradas.length;
            const unicasCanal = visitasUnicasPorCanal[filtroCanal]?.size||0;
            const retorno = totalVisitas - unicasCanal;
            const diasEntradas = Object.keys(porDia).length;
            const promDia = diasEntradas ? (totalVisitas/diasEntradas).toFixed(1) : 0;

            // Heatmap: filas=horas(0-23), columnas=días únicos (últimos 14)
            const diasUnicos = [...new Set(visitasFiltradas.map(v=>{
              const d = new Date(v.created_at);
              return d.toLocaleDateString("es-CL",{weekday:"short",day:"numeric",month:"short"});
            }))].slice(-14);
            const heatData = {};
            visitasFiltradas.forEach(v=>{
              const d = new Date(v.created_at);
              const dia = d.toLocaleDateString("es-CL",{weekday:"short",day:"numeric",month:"short"});
              const hora = d.getHours();
              if(!heatData[hora]) heatData[hora]={};
              heatData[hora][dia] = (heatData[hora][dia]||0)+1;
            });
            const maxVal = Math.max(...Object.values(heatData).flatMap(h=>Object.values(h)),1);

            const getColor = (n) => {
              if(!n) return "#f0f0f0";
              const intensity = n/maxVal;
              if(intensity>0.75) return "#1a3a6b";
              if(intensity>0.5)  return "#2563eb";
              if(intensity>0.25) return "#60a5fa";
              return "#bfdbfe";
            };

            const cellW = Math.max(28, Math.min(50, Math.floor(520/Math.max(diasUnicos.length,1))));

            return (
              <div>
                {/* Insights */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(120px,1fr))",gap:10,marginBottom:20}}>
                  {[["Total visitas",totalVisitas,"#1a3a6b"],["Visitas únicas",unicasCanal,"#7c3aed"],
                    ["Revisitas",retorno,"#F47B20"],["Prom. por día",promDia,"#0369a1"]
                  ].map(([l,v,c])=>(
                    <div key={l} style={{background:"#f8f9fa",borderRadius:10,padding:"12px",textAlign:"center",border:"0.5px solid #e4e7ec"}}>
                      <div style={{fontSize:22,fontWeight:800,color:c}}>{v}</div>
                      <div style={{fontSize:10,color:"#888",marginTop:2}}>{l}</div>
                    </div>
                  ))}
                  {diaMayor&&(
                    <div style={{background:"#fff7ed",borderRadius:10,padding:"12px",textAlign:"center",border:"1px solid #fed7aa"}}>
                      <div style={{fontSize:10,color:"#c2410c",fontWeight:700,marginBottom:3}}>📅 Día pico</div>
                      <div style={{fontSize:11,fontWeight:700,color:"#92400e",marginBottom:2}}>{diaMayor[0]}</div>
                      <div style={{fontSize:18,fontWeight:800,color:"#c2410c"}}>{diaMayor[1]} vis.</div>
                    </div>
                  )}
                  {horaMayor&&(
                    <div style={{background:"#f0fdf4",borderRadius:10,padding:"12px",textAlign:"center",border:"1px solid #86efac"}}>
                      <div style={{fontSize:10,color:"#166534",fontWeight:700,marginBottom:3}}>🕐 Hora pico</div>
                      <div style={{fontSize:18,fontWeight:800,color:"#166534"}}>{horaMayor[0]}</div>
                      <div style={{fontSize:11,color:"#166534"}}>{horaMayor[1]} visitas</div>
                    </div>
                  )}
                </div>

                {/* Heatmap */}
                <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:10}}>
                  Mapa de calor — Hora vs Día
                  <span style={{fontSize:10,fontWeight:400,color:"#888",marginLeft:8}}>Más oscuro = más visitas</span>
                </div>
                <div style={{overflowX:"auto"}}>
                  <table style={{borderCollapse:"separate",borderSpacing:3,fontSize:10}}>
                    <thead>
                      <tr>
                        <td style={{width:32,padding:"2px 4px",color:"#888",fontSize:9}}></td>
                        {diasUnicos.map(d=>(
                          <td key={d} style={{width:cellW,textAlign:"center",color:"#555",fontWeight:600,padding:"2px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:cellW}}>
                            {d.split(" ").slice(0,2).join(" ")}
                          </td>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({length:24},(_,h)=>(
                        <tr key={h}>
                          <td style={{fontSize:9,color:"#888",paddingRight:4,textAlign:"right",whiteSpace:"nowrap"}}>{h}:00</td>
                          {diasUnicos.map(d=>{
                            const n = heatData[h]?.[d]||0;
                            return (
                              <td key={d} title={`${d} ${h}:00 — ${n} visitas`}
                                style={{width:cellW,height:20,background:getColor(n),borderRadius:4,textAlign:"center",
                                  fontSize:9,color:n>maxVal*0.5?"#fff":"transparent",fontWeight:700,cursor:n?"default":"default"}}>
                                {n||""}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Leyenda */}
                <div style={{display:"flex",alignItems:"center",gap:6,marginTop:10}}>
                  <span style={{fontSize:10,color:"#888"}}>Menos</span>
                  {["#f0f0f0","#bfdbfe","#60a5fa","#2563eb","#1a3a6b"].map(c=>(
                    <div key={c} style={{width:16,height:16,background:c,borderRadius:3}}/>
                  ))}
                  <span style={{fontSize:10,color:"#888"}}>Más</span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* URLs de captación */}
      <div className="form-card">
        <div className="form-title">URLs de captación por canal</div>
        <div style={{fontSize:12,color:"#666",marginBottom:12}}>Comparte estas URLs — cada visita queda registrada automáticamente</div>
        {Object.entries(CANALES).filter(([k])=>k!=="portal").map(([k,c])=>(
          <div key={k} className="url-row">
            <div style={{width:24,height:24,borderRadius:"50%",background:c.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#fff",flexShrink:0}}>{c.initial}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:12,fontWeight:600,color:"#1a1a1a"}}>{c.label}</div>
              <div className="url-text">https://bigticket-portal.vercel.app?canal={k}</div>
            </div>
            <button onClick={()=>copiarURL(k)}
              style={{fontSize:11,padding:"4px 10px",borderRadius:6,border:"1px solid #e4e7ec",background:"#fff",cursor:"pointer",fontFamily:"'Geist',sans-serif",whiteSpace:"nowrap"}}>
              📋 Copiar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ONBOARDING TERCEROS ──────────────────────────────────────────────────────
const TIPOS_VEHICULO_CL = [
  "Camión de 28 a 30m³ | 5000 KG",
  "Camión de 25 a 28m³ | 5000 KG",
  "Camión de 25m³ | 2500 a 3000 KG",
  "Camión Plano 5000 KG",
  "Rampla 100m³ | 30 TON",
  "Furgón 4m³",
  "Furgón 6 a 8m³",
  "Furgón 10 a 12m³",
  "Furgón 13m³ (Big Vans)",
  "Vehículo Particular (Sedán, SUV o Hatchback)",
];

const REGIONES_CL = [
  "Región de Arica y Parinacota","Región de Tarapacá","Región de Antofagasta",
  "Región de Atacama","Región de Coquimbo","Región de Valparaíso",
  "Región Metropolitana de Santiago","Región del Libertador Gral. Bernardo O'Higgins",
  "Región del Maule","Región de Ñuble","Región del Biobío",
  "Región de La Araucanía","Región de Los Ríos","Región de Los Lagos",
  "Región de Aysén del Gral. Carlos Ibáñez del Campo",
  "Región de Magallanes y de la Antártica Chilena",
];


const COMUNAS_CL = [
  "Aisén","Algarrobo","Alhué","Alto Biobío","Alto del Carmen","Alto Hospicio",
  "Ancud","Andacollo","Angol","Antártica","Antofagasta","Antuco","Arauco","Arica",
  "Buin","Bulnes","Cabildo","Cabo de Hornos","Cabrero","Calama","Calbuco","Caldera",
  "Calera","Calera de Tango","Calle Larga","Camarones","Camiña","Canela","Cañete",
  "Carahue","Cartagena","Casablanca","Castro","Catemu","Cauquenes","Cerrillos",
  "Cerro Navia","Chaitén","Chañaral","Chanco","Chépica","Chiguayante","Chile Chico",
  "Chillán","Chillán Viejo","Chimbarongo","Cholchol","Chonchi","Cisnes","Cobquecura",
  "Cochamó","Cochrane","Codegua","Coelemu","Coihaique","Coihueco","Coinco","Colbún",
  "Colchane","Colina","Collipulli","Coltauco","Combarbalá","Concepción","Conchalí",
  "Concón","Constitución","Contulmo","Copiapó","Coquimbo","Coronel","Corral","Cunco",
  "Curacautín","Curacaví","Curaco de Vélez","Curanilahue","Curarrehue","Curepto",
  "Curicó","Dalcahue","Diego de Almagro","Doñihue","El Bosque","El Carmen","El Monte",
  "El Quisco","El Tabo","Empedrado","Ercilla","Estación Central","Florida","Freire",
  "Freirina","Fresia","Frutillar","Futaleufú","Futrono","Galvarino","General Lagos",
  "Gorbea","Graneros","Guaitecas","Hijuelas","Hualaihué","Hualañé","Hualpén","Hualqui",
  "Huara","Huasco","Huechuraba","Illapel","Independencia","Iquique","Isla de Maipo",
  "Isla de Pascua","Juan Fernández","La Cisterna","La Cruz","La Estrella","La Florida",
  "La Granja","La Higuera","La Ligua","La Pintana","La Reina","La Serena","La Unión",
  "Lago Ranco","Lago Verde","Laguna Blanca","Laja","Lampa","Lanco","Las Cabras",
  "Las Condes","Lautaro","Lebu","Licantén","Limache","Linares","Litueche","Llaillay",
  "Llanquihue","Lo Barnechea","Lo Espejo","Lo Prado","Lolol","Loncoche","Longaví",
  "Lonquimay","Los Álamos","Los Andes","Los Ángeles","Los Lagos","Los Muermos",
  "Los Sauces","Los Vilos","Lota","Lumaco","Machalí","Macul","Máfil","Maipú","Malloa",
  "Marchihue","María Elena","María Pinto","Mariquina","Maule","Maullín","Mejillones",
  "Melipeuco","Melipilla","Molina","Monte Patria","Mostazal","Mulchén","Nacimiento",
  "Nancagua","Natales","Navidad","Negrete","Ninhue","Ñiquén","Nogales","Nueva Imperial",
  "Ñuñoa","O'Higgins","Olivar","Ollagüe","Olmué","Osorno","Ovalle","Padre Hurtado",
  "Padre Las Casas","Paiguano","Paillaco","Paine","Palena","Palmilla","Panguipulli",
  "Panquehue","Papudo","Paredones","Parral","Pedro Aguirre Cerda","Pelarco","Pelluhue",
  "Pemuco","Peñaflor","Peñalolén","Pencahue","Penco","Peralillo","Perquenco","Petorca",
  "Peumo","Pica","Pichidegua","Pichilemu","Pinto","Pirque","Pitrufquén","Placilla",
  "Portezuelo","Porvenir","Pozo Almonte","Primavera","Providencia","Puchuncaví","Pucón",
  "Pudahuel","Puente Alto","Puerto Montt","Puerto Octay","Puerto Varas","Pumanque",
  "Punitaqui","Punta Arenas","Puqueldón","Purén","Purranque","Putaendo","Putre",
  "Puyehue","Queilén","Quellón","Quemchi","Quilaco","Quilicura","Quilleco","Quillón",
  "Quillota","Quilpué","Quinchao","Quinta de Tilcoco","Quinta Normal","Quintero",
  "Quirihue","Rancagua","Ránquil","Rauco","Recoleta","Renaico","Renca","Rengo",
  "Requínoa","Retiro","Rinconada","Río Bueno","Río Claro","Río Hurtado","Río Ibáñez",
  "Río Negro","Río Verde","Romeral","Saavedra","Sagrada Familia","Salamanca",
  "San Antonio","San Bernardo","San Carlos","San Clemente","San Esteban","San Fabián",
  "San Felipe","San Fernando","San Gregorio","San Ignacio","San Javier","San Joaquín",
  "San José de Maipo","San Juan de la Costa","San Miguel","San Nicolás","San Pablo",
  "San Pedro","San Pedro de Atacama","San Pedro de la Paz","San Rafael","San Ramón",
  "San Rosendo","San Vicente","Santa Bárbara","Santa Cruz","Santa Juana","Santa María",
  "Santiago","Santo Domingo","Sierra Gorda","Talagante","Talca","Talcahuano","Taltal",
  "Temuco","Teno","Teodoro Schmidt","Tierra Amarilla","Tiltil","Timaukel","Tirúa",
  "Tocopilla","Toltén","Tomé","Torres del Paine","Tortel","Traiguén","Treguaco",
  "Tucapel","Valdivia","Vallenar","Valparaíso","Vichuquén","Victoria","Vicuña","Vilcún",
  "Villa Alegre","Villa Alemana","Villarrica","Viña del Mar","Vitacura","Yerbas Buenas",
  "Yumbel","Yungay","Zapallar",
];

function OnboardingLogin({ onIngresar, onVolver }) {
  const [correo,setCorreo]=useState("");
  const [documento,setDocumento]=useState("");
  const [error,setError]=useState("");
  const [cargando,setCargando]=useState(false);

  const ingresar=async()=>{
    if(!correo.trim()||!documento.trim()){setError("Ingresa tu correo y RUT o CURP.");return;}
    setCargando(true);setError("");
    const docLimpio=documento.trim().replace(/[.\-]/g,"").toUpperCase();

    // Buscar por correo + rut O correo + curp
    const {data,error:e}=await sb.from("leads").select("*")
      .eq("email",correo.trim().toLowerCase())
      .or(`rut.eq.${docLimpio},curp.eq.${docLimpio}`)
      .order("created_at",{ascending:false});

    if(e||!data||data.length===0){
      setError("No encontramos una postulación con esos datos. Verifica tu correo y RUT/CURP.");
      setCargando(false);return;
    }

    // Lead del flujo nuevo (ya eligió persona física o moral): va directo a su pantalla de documentos
    const nuevoFlujo=data.find(d=>["Propuesta Aceptada","Docs Parciales"].includes(d.etapa)&&d.constitucion);
    if(nuevoFlujo){
      const tk=generarToken();
      await sb.from("leads").update({token_link:tk,token_vence:new Date(Date.now()+7*86400000).toISOString()}).eq("id",nuevoFlujo.id);
      window.location.href="?onboarding=1&lead="+tk;
      return;
    }
    // Buscar leads con etapa válida para onboarding
    const validos=data.filter(d=>["Propuesta Aceptada","Contrato Firmado","Contrato No Firmado","Onboarding Pendiente","Entrevistas y Validaciones","Postulante Aprobado","Postulante No Calificado"].includes(d.etapa));
    if(validos.length===0){
      setError(`Tu postulación está en etapa "${data[0].etapa}". El formulario se habilitará cuando el equipo Bigticket te lo indique.`);
      setCargando(false);return;
    }
    onIngresar(validos[0]);
    setCargando(false);
  };

  return(
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span></div>
      <div style={{maxWidth:440,margin:"60px auto",padding:"0 20px"}}>
        <div style={{background:"#fff",borderRadius:16,border:"0.5px solid #e4e7ec",padding:"32px 28px"}}>
          <div style={{textAlign:"center",marginBottom:24}}>
            <div style={{fontSize:32,marginBottom:8}}>📋</div>
            <div style={{fontSize:18,fontWeight:700,color:"#1a1a1a",marginBottom:6}}>Formulario de incorporación</div>
            <div style={{fontSize:13,color:"#666"}}>Ingresa tu correo y RUT (Chile) o CURP (México)</div>
          </div>
          <div className="field-row">
            <span className="field-label">Correo electrónico</span>
            <input value={correo} onChange={e=>setCorreo(e.target.value)}
              type="email" placeholder="tucorreo@ejemplo.com"
              onKeyDown={e=>e.key==="Enter"&&ingresar()}/>
          </div>
          <div className="field-row">
            <span className="field-label">RUT (Chile) o CURP (México)</span>
            <input value={documento} onChange={e=>setDocumento(e.target.value.toUpperCase())}
              placeholder="Ej: 12345678K o ABCD123456HDFXXX00"
              onKeyDown={e=>e.key==="Enter"&&ingresar()}/>
          </div>
          {error&&<div style={{background:"#fee2e2",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#c0392b",marginBottom:14}}>{error}</div>}
          <button className="btn-orange" onClick={ingresar} disabled={cargando} style={{width:"100%"}}>
            {cargando?"Verificando...":"Ingresar →"}
          </button>
          <button onClick={onVolver} style={{width:"100%",marginTop:10,background:"none",border:"0.5px solid #d0d5dd",borderRadius:10,padding:"10px",fontSize:13,color:"#555",cursor:"pointer",fontFamily:"'Geist',sans-serif"}}>
            ← Volver al portal
          </button>
        </div>
      </div>
    </div>
  );
}


const OPERACIONES_CL = [
  "ML_ARAUCO","ML_ARICA","ML_CORDILLERA","ML_MELIPILLA","ML_SALAMANCA",
  "ML_SAN_ANTONIO","ML_SERENA","ML_VIÑA","ML_CAÑETE","ML_PICHILEMU",
  "F_VIÑA","S_VIÑA","R_RM","R_VIÑA","BODEGA_VIÑA","BODEGA_RM",
];

const TIPOS_VEHICULO_MX = ["Small Van","Large Van","Small + Large Van"];

const IMAGENES_VEHICULO_MX = {
  "Small Van":         "https://psvdtgjvognbmxfvqbaa.supabase.co/storage/v1/object/public/assets/SMALL_VAN.jpeg",
  "Large Van":         "https://psvdtgjvognbmxfvqbaa.supabase.co/storage/v1/object/public/assets/LARGE_VAN.jpeg",
  "Small + Large Van": null,
};

const DESC_VEHICULO_MX = {
  "Small Van":         "De 2,0 m³ a 5,4 m³. Ejemplos: Peugeot Partner, Nissan NV200, Ford Transit Connect Carga, Chevrolet Express 1500, Volkswagen Transporter.",
  "Large Van":         "De 5,5 m³ a 12,9 m³. Ejemplos: Nissan Urvan Panel, Ford Transit Custom, RAM ProMaster, Mercedes-Benz Sprinter, Peugeot Manager, Fiat Ducato.",
  "Small + Large Van": "Tienes disponibilidad tanto en Small Van (2,0–5,4 m³) como en Large Van (5,5–12,9 m³).",
};
const PUESTOS_MX = ["Driver","Ayudante","Propietario"];

async function subirDocumento(file, leadId, nombre) {
  if (!file) return null;
  const ext = file.name.split('.').pop();
  const path = `${leadId}/${nombre}_${Date.now()}.${ext}`;
  const { error } = await sb.storage.from("documentos-terceros").upload(path, file, { upsert: true, contentType: file.type });
  if (error) { console.error("Error subiendo:", error); return null; }
  const { data } = sb.storage.from("documentos-terceros").getPublicUrl(path);
  return data.publicUrl;
}

function UploadField({ label, valor, onChange, uploading }) {
  return (
    <div className="field-row">
      <span className="field-label">{label}</span>
      <label style={{display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderRadius:8,
        border:"0.5px solid #d0d5dd",background:"#f8f9fa",cursor:"pointer",fontSize:13}}>
        <span style={{fontSize:16}}>📎</span>
        <span style={{color:valor?"#10B981":"#888",flex:1}}>{uploading?"Subiendo...":valor?"✅ Archivo cargado":"Seleccionar archivo"}</span>
        <input type="file" accept="image/*,.pdf" style={{display:"none"}} onChange={onChange} disabled={uploading}/>
      </label>
      {valor&&<a href={valor} target="_blank" style={{fontSize:11,color:"#1a3a6b",marginTop:3,display:"block"}}>Ver archivo →</a>}
    </div>
  );
}


function ErrMsg({ campo, errores }) {
  return errores[campo] ?
    <span style={{ fontSize: 11, color: "#EF4444", marginTop: 3, display: "block" }}>⚠ {errores[campo]}</span> : null;
}

function SelectField({ label, campo, opciones, value, onChange, required, errores, setErrores }) {
  return (
    <div className="field-row">
      <span className="field-label">{label}{required ? " *" : ""}</span>
      <select value={value} onChange={e => { onChange(e.target.value); setErrores(p => ({ ...p, [campo]: "" })); }}
        style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `0.5px solid ${errores[campo] ? "#EF4444" : "#d0d5dd"}`, background: errores[campo] ? "#fff5f5" : "#fff", fontSize: 13, color: value ? "#1a1a1a" : "#888", cursor: "pointer" }}>
        <option value="">-- Seleccionar --</option>
        {opciones.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <ErrMsg campo={campo} errores={errores} />
    </div>
  );
}

function TextField({ label, campo, value, onChange, placeholder, required, type="text", errores, setErrores }) {
  return (
    <div className="field-row">
      <span className="field-label">{label}{required ? " *" : ""}</span>
      <input type={type} value={value} placeholder={placeholder || ""}
        onChange={e => { onChange(e.target.value); setErrores(p => ({ ...p, [campo]: "" })); }}
        style={errores[campo] ? { borderColor: "#EF4444", background: "#fff5f5" } : {}} />
      <ErrMsg campo={campo} errores={errores} />
    </div>
  );
}

function ViewOnboarding({ lead, onVolver }) {
  const pais = lead.pais || "Chile";
  const esMexico = pais === "México";
  const [guardando, setGuardando] = useState(false);
  const [completado, setCompletado] = useState(false);
  const [yaCompletado, setYaCompletado] = useState(false);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [uploading, setUploading] = useState({});
  const [showPrivacidad, setShowPrivacidad] = useState(false);
  const [errores, setErrores] = useState({});

  // Form Chile
  const [formCL, setFormCL] = useState({
    tipo_certificacion: "",
    posee_inicio_actividades: "",
    tipo_persona: "",
    razon_social: "",
    rut_empresa: "",
    direccion_empresa: "",
    nombre_representante: lead.nombre || "",
    rut_representante: lead.rut || "",
    correo: lead.email || "",
    telefono: lead.telefono || "",
    banco: "",
    formato_cuenta: "",
    tipo_cuenta: "",
    nombre_titular: "",
    rut_titular: "",
    operacion: "",
    supervisor: "",
    acepta_privacidad: false,
    url_carnet: "",
  });

  // Form México
  const [formMX, setFormMX] = useState({
    puesto: "",
    tipo_vehiculo: "",
    url_vehiculo: "",
    nombre: lead.nombre || "",
    apellidos: "",
    ine: lead.rut || "",
    curp: "",
    rfc: "",
    licencia: "",
    telefono: lead.telefono || "",
    email: lead.email || "",
    localidad: lead.region_estado || "",
    colonia: "",
    acepta_privacidad: false,
    url_ine: "",
    url_curp: "",
    url_rfc: "",
    url_licencia: "",
  });

  const [guardadoAvance, setGuardadoAvance] = useState(false);

  const upd = (setter) => (k, v) => setter(f => ({ ...f, [k]: v }));
  const updCL = upd(setFormCL);
  const updMX = upd(setFormMX);

  const guardarAvance = async () => {
    setGuardando(true);
    try {
      const payload = esMexico ? {
        pais: "México", lead_id: lead.id, codigo_postulacion: lead.codigo_postulacion,
        puesto: formMX.puesto, tipos_vehiculo: [formMX.tipo_vehiculo],
        nombre: formMX.nombre, apellidos: formMX.apellidos, rut: formMX.ine,
        curp: formMX.curp, rfc: formMX.rfc, licencia: formMX.licencia,
        telefono: formMX.telefono, email: formMX.email, localidad: formMX.localidad,
        colonia: formMX.colonia, url_ine: formMX.url_ine, url_curp: formMX.url_curp,
        url_rfc: formMX.url_rfc, url_licencia: formMX.url_licencia,
        url_vehiculo: formMX.url_vehiculo,
        acepta_privacidad: formMX.acepta_privacidad, completado: false,
        updated_at: new Date().toISOString(),
      } : {
        pais: "Chile", lead_id: lead.id, codigo_postulacion: lead.codigo_postulacion,
        tipo_certificacion: formCL.tipo_certificacion, posee_inicio_actividades: formCL.posee_inicio_actividades,
        tipo_persona: formCL.tipo_persona, razon_social: formCL.razon_social,
        rut_empresa: formCL.rut_empresa, direccion_empresa: formCL.direccion_empresa,
        nombre: formCL.nombre_representante, rut: formCL.rut_representante,
        correo: formCL.correo, telefono: formCL.telefono, banco: formCL.banco,
        formato_cuenta: formCL.formato_cuenta, tipo_cuenta: formCL.tipo_cuenta,
        nombre_titular: formCL.nombre_titular, rut_titular: formCL.rut_titular,
        operacion: formCL.operacion, supervisor: formCL.supervisor,
        url_carnet: formCL.url_carnet, acepta_privacidad: formCL.acepta_privacidad,
        completado: false, updated_at: new Date().toISOString(),
      };
      const { error } = await sb.from("onboarding_terceros")
        .upsert(payload, { onConflict: "codigo_postulacion" });
      if (error) throw error;
      setGuardadoAvance(true);
      setTimeout(() => setGuardadoAvance(false), 3000);
    } catch(e) { alert("Error al guardar: " + e.message); }
    finally { setGuardando(false); }
  };

  // Cargar progreso guardado
  useEffect(() => {
    const cargar = async () => {
      try {
        // Verificar en leads si onboarding_completado = true
        const { data: leadData } = await sb.from("leads").select("onboarding_completado").eq("id", lead.id).single();
        if (leadData?.onboarding_completado) { setYaCompletado(true); setCargandoInicial(false); return; }

        // Buscar avance guardado en onboarding_terceros
        try {
          const { data: saved } = await sb.from("onboarding_terceros").select("*").eq("codigo_postulacion", lead.codigo_postulacion).single();
          if (saved?.completado) { setYaCompletado(true); setCargandoInicial(false); return; }
          if (saved) {
            // Cargar avance guardado
            if (esMexico) {
              setFormMX(f => ({...f,
                puesto: saved.puesto || f.puesto,
                tipo_vehiculo: Array.isArray(saved.tipos_vehiculo) ? saved.tipos_vehiculo[0] : (saved.tipos_vehiculo || f.tipo_vehiculo),
                nombre: saved.nombre || f.nombre,
                apellidos: saved.apellidos || f.apellidos,
                ine: saved.rut || f.ine,
                curp: saved.curp || f.curp,
                rfc: saved.rfc || f.rfc,
                licencia: saved.licencia || f.licencia,
                telefono: saved.telefono || f.telefono,
                email: saved.email || f.email,
                localidad: saved.localidad || f.localidad,
                colonia: saved.colonia || f.colonia,
                url_ine: saved.url_ine || "",
                url_curp: saved.url_curp || "",
                url_rfc: saved.url_rfc || "",
                url_licencia: saved.url_licencia || "",
                url_vehiculo: saved.url_vehiculo || "",
                acepta_privacidad: saved.acepta_privacidad || false,
              }));
            } else {
              setFormCL(f => ({...f,
                tipo_certificacion: saved.tipo_certificacion || f.tipo_certificacion,
                posee_inicio_actividades: saved.posee_inicio_actividades || f.posee_inicio_actividades,
                tipo_persona: saved.tipo_persona || f.tipo_persona,
                razon_social: saved.razon_social || f.razon_social,
                rut_empresa: saved.rut_empresa || f.rut_empresa,
                direccion_empresa: saved.direccion_empresa || f.direccion_empresa,
                nombre_representante: saved.nombre || f.nombre_representante,
                rut_representante: saved.rut || f.rut_representante,
                correo: saved.correo || f.correo,
                telefono: saved.telefono || f.telefono,
                banco: saved.banco || f.banco,
                formato_cuenta: saved.formato_cuenta || f.formato_cuenta,
                tipo_cuenta: saved.tipo_cuenta || f.tipo_cuenta,
                nombre_titular: saved.nombre_titular || f.nombre_titular,
                rut_titular: saved.rut_titular || f.rut_titular,
                operacion: saved.operacion || f.operacion,
                supervisor: saved.supervisor || f.supervisor,
                url_carnet: saved.url_carnet || "",
                acepta_privacidad: saved.acepta_privacidad || false,
              }));
            }
          }
        } catch(_) {}
      } catch(_) {}
      finally { setCargandoInicial(false); }
    };
    cargar();
  }, [lead.id]);

  const handleUpload = async (field, file, setter, leadId) => {
    if (!file) return;
    setUploading(u => ({ ...u, [field]: true }));
    const url = await subirDocumento(file, leadId, field);
    if (url) setter(f => ({ ...f, [`url_${field}`]: url }));
    setUploading(u => ({ ...u, [field]: false }));
  };

  const enviar = async () => {
    const payload = esMexico ? {
      pais: "México",
      lead_id: lead.id,
      codigo_postulacion: lead.codigo_postulacion,
      puesto: formMX.puesto,
      tipos_vehiculo: [formMX.tipo_vehiculo],
      nombre: formMX.nombre,
      apellidos: formMX.apellidos,
      rut: formMX.ine,
      curp: formMX.curp,
      rfc: formMX.rfc,
      licencia: formMX.licencia,
      telefono: formMX.telefono,
      email: formMX.email,
      localidad: formMX.localidad,
      colonia: formMX.colonia,
      url_ine: formMX.url_ine,
      url_curp: formMX.url_curp,
      url_rfc: formMX.url_rfc,
      url_licencia: formMX.url_licencia,
      url_vehiculo: formMX.url_vehiculo,
      acepta_privacidad: formMX.acepta_privacidad,
      completado: true,
      completado_at: new Date().toISOString(),
    } : {
      pais: "Chile",
      lead_id: lead.id,
      codigo_postulacion: lead.codigo_postulacion,
      tipo_certificacion: formCL.tipo_certificacion,
      posee_inicio_actividades: formCL.posee_inicio_actividades,
      tipo_persona: formCL.tipo_persona,
      razon_social: formCL.razon_social,
      rut_empresa: formCL.rut_empresa,
      direccion_empresa: formCL.direccion_empresa,
      nombre: formCL.nombre_representante,
      apellidos: "",
      rut: formCL.rut_representante,
      correo: formCL.correo,
      telefono: formCL.telefono,
      banco: formCL.banco,
      formato_cuenta: formCL.formato_cuenta,
      tipo_cuenta: formCL.tipo_cuenta,
      nombre_titular: formCL.nombre_titular,
      rut_titular: formCL.rut_titular,
      operacion: formCL.operacion,
      supervisor: formCL.supervisor,
      url_carnet: formCL.url_carnet,
      acepta_privacidad: formCL.acepta_privacidad,
      completado: true,
      completado_at: new Date().toISOString(),
    };

    // Validar campos obligatorios
    const nuevosErrores = {};
    if (!payload.acepta_privacidad) nuevosErrores.acepta_privacidad = "Debes aceptar las políticas";
    if (esMexico) {
      if (!formMX.puesto) nuevosErrores.puesto = "Campo obligatorio";
      if (!formMX.tipo_vehiculo) nuevosErrores.tipo_vehiculo = "Campo obligatorio";
      if (!formMX.nombre?.trim()) nuevosErrores.nombre = "Campo obligatorio";
      if (!formMX.apellidos?.trim()) nuevosErrores.apellidos = "Campo obligatorio";
      if (!formMX.ine?.trim()) nuevosErrores.ine = "Campo obligatorio";
      if (!formMX.curp?.trim()) nuevosErrores.curp = "Campo obligatorio";
      if (!formMX.rfc?.trim()) nuevosErrores.rfc = "Campo obligatorio";
      if (!formMX.telefono?.trim()) nuevosErrores.telefono = "Campo obligatorio";
      if (!formMX.localidad) nuevosErrores.localidad = "Campo obligatorio";
      if (!formMX.url_ine) nuevosErrores.url_ine = "Debes adjuntar tu INE";
      if (!formMX.url_curp) nuevosErrores.url_curp = "Debes adjuntar tu CURP";
      if (!formMX.url_rfc) nuevosErrores.url_rfc = "Debes adjuntar tu RFC";
      if (!formMX.url_vehiculo) nuevosErrores.url_vehiculo = "Debes adjuntar una foto de tu vehículo";
      if (!formMX.email?.trim()) nuevosErrores.email = "Campo obligatorio";
      if (!formMX.colonia?.trim()) {}
      if (formMX.puesto !== 'Ayudante') {
        if (!formMX.licencia?.trim()) nuevosErrores.licencia = "Campo obligatorio";
        if (!formMX.url_licencia) nuevosErrores.url_licencia = "Debes adjuntar tu licencia";
      }
    } else {
      if (!formCL.tipo_certificacion) nuevosErrores.tipo_certificacion = "Campo obligatorio";
      if (!formCL.posee_inicio_actividades) nuevosErrores.posee_inicio_actividades = "Campo obligatorio";
      if (!formCL.nombre_representante?.trim()) nuevosErrores.nombre_representante = "Campo obligatorio";
      if (!formCL.rut_representante?.trim()) nuevosErrores.rut_representante = "Campo obligatorio";
      if (!formCL.correo?.trim()) nuevosErrores.correo = "Campo obligatorio";
      if (!formCL.telefono?.trim()) nuevosErrores.telefono = "Campo obligatorio";
      if (!formCL.banco?.trim()) nuevosErrores.banco = "Campo obligatorio";
      if (!formCL.formato_cuenta) nuevosErrores.formato_cuenta = "Campo obligatorio";
      if (!formCL.tipo_cuenta) nuevosErrores.tipo_cuenta = "Campo obligatorio";
      if (!formCL.nombre_titular?.trim()) nuevosErrores.nombre_titular = "Campo obligatorio";
      if (!formCL.rut_titular?.trim()) nuevosErrores.rut_titular = "Campo obligatorio";
      if (!formCL.operacion) nuevosErrores.operacion = "Campo obligatorio";
      if (!formCL.url_carnet) nuevosErrores.url_carnet = "Debes adjuntar tu cédula de identidad";
      if (!formCL.supervisor?.trim()) nuevosErrores.supervisor = "Campo obligatorio";
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrores({});

    setGuardando(true);
    try {
      // Guardar en Supabase — manejamos el 406 por separado para no detener el flujo
      const dbPayload = { ...payload, updated_at: new Date().toISOString() };
      const { error: dbErr } = await sb.from("onboarding_terceros")
        .upsert(dbPayload, { onConflict: "codigo_postulacion" });
      if (dbErr) throw dbErr;
      await sb.from("leads").update({ etapa: "Entrevistas y Validaciones" }).eq("id", lead.id);
      // Notificar N8N
      try {
        await fetch("https://bigticket2026.app.n8n.cloud/webhook/onboarding-completado", {
          method: "POST", mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, campana_nombre: lead.origen || "", pais: pais, lead_id: lead.id }),
        });
        // Flujo 10 — marca onboarding_completado = true en leads
        await fetch("https://bigticket2026.app.n8n.cloud/webhook/nboarding-completado-v2", {
          method: "POST", mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead_id: lead.id, nombre: lead.nombre, telefono: lead.telefono, pais: pais, url_vehiculo: formMX.url_vehiculo || "" }),
        });
        // Flujo 13 — verificación vehículo con Claude Vision
        if(formMX.url_vehiculo){
          await fetch("https://bigticket2026.app.n8n.cloud/webhook/verificacion-vehiculo", {
            method: "POST", mode: "no-cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lead_id: lead.id, url_vehiculo: formMX.url_vehiculo }),
          });
        }
      } catch (e) { console.log("N8N error:", e); }
      setCompletado(true);
    } catch (e) { alert("Error al enviar: " + e.message); }
    finally { setGuardando(false); }
  };

  if (cargandoInicial) return (
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span></div>
      <div style={{minHeight:"60vh",display:"flex",alignItems:"center",justifyContent:"center"}}>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:32,marginBottom:12}}>🚛</div>
          <div style={{fontSize:14,color:"#888",fontFamily:"'DM Sans',sans-serif"}}>Cargando...</div>
        </div>
      </div>
    </div>
  );

  if (yaCompletado) return (
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span></div>
      <div style={{ maxWidth: 480, margin: "60px auto", padding: "0 20px" }}>
        <div style={{ background: "#fff", borderRadius: 16, border: "0.5px solid #e4e7ec", padding: "40px 32px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#1a3a6b", marginBottom: 8 }}>Formulario ya completado</div>
          <div style={{ fontSize: 13, color: "#555", marginBottom: 8 }}>
            Hola <strong>{lead.nombre}</strong>, ya enviaste tu formulario de incorporación anteriormente.
          </div>
          <div style={{ fontSize: 13, color: "#555", marginBottom: 24 }}>
            Nuestro equipo está revisando tu información y te contactará pronto por WhatsApp 🚛
          </div>
          <div style={{ background: "#f0f9ff", borderRadius: 10, padding: "12px 16px", marginBottom: 24, display: "inline-block" }}>
            <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700, marginBottom: 4 }}>Tu código de postulación</div>
            <div style={{ fontSize: 20, fontWeight: 900, fontFamily: "monospace", color: "#0369a1", letterSpacing: 2 }}>{lead.codigo_postulacion}</div>
          </div>
          <br/>
          <button className="btn-orange" onClick={onVolver}>Volver al portal</button>
        </div>
      </div>
    </div>
  );

  if (completado) return (
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span></div>
      <div style={{ maxWidth: 480, margin: "60px auto", padding: "0 20px" }}>
        <div style={{ background: "#fff", borderRadius: 16, border: "0.5px solid #e4e7ec", padding: "40px 32px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#166534", marginBottom: 8 }}>¡Formulario enviado!</div>
          <div style={{ fontSize: 13, color: "#555", marginBottom: 24 }}>Tu información fue recibida correctamente. Nuestro equipo la revisará y te contactará pronto por WhatsApp 🚛</div>
          <button className="btn-orange" onClick={onVolver}>Volver al portal</button>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="topbar">
        <span className="logo">Big<span>ticket</span></span>
        <button className="btn-gw" onClick={onVolver}>Salir</button>
      </div>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "20px 16px" }}>

        {/* Header */}
        <div style={{ background: "#fff", borderRadius: 12, border: "0.5px solid #e4e7ec", padding: "16px 20px", marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a1a" }}>
                Formulario de incorporación — {esMexico ? "México 🇲🇽" : "Chile 🇨🇱"}
              </div>
              <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>
                {lead.nombre} · Código: <strong style={{ fontFamily: "monospace" }}>{lead.codigo_postulacion}</strong>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {guardadoAvance && <span style={{ fontSize: 11, color: "#10B981", fontWeight: 600 }}>✓ Guardado</span>}
              <button onClick={guardarAvance} disabled={guardando}
                style={{ background: "#eef2ff", color: "#1a3a6b", border: "none", borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                {guardando ? "Guardando..." : "💾 Guardar avance"}
              </button>
            </div>
          </div>
        </div>

        {/* ─── FORMULARIO MÉXICO ─── */}
        {esMexico && (
          <div className="form-card">
            {Object.values(errores).some(e => e) && (
              <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#c0392b" }}>
                ⚠ Completa los campos obligatorios marcados con *
              </div>
            )}

            <SelectField errores={errores} setErrores={setErrores} label="Puesto al que postula" campo="puesto" opciones={PUESTOS_MX}
              value={formMX.puesto} onChange={v => updMX("puesto", v)} required />

            <SelectField errores={errores} setErrores={setErrores} label="Tipo de Vehículo" campo="tipo_vehiculo" opciones={TIPOS_VEHICULO_MX}
              value={formMX.tipo_vehiculo} onChange={v => updMX("tipo_vehiculo", v)} required />

            {/* Imagen de referencia del vehículo */}
            {formMX.tipo_vehiculo && (
              <div style={{background:"#f0f7ff",border:"1px solid #bfdbfe",borderRadius:12,marginBottom:14,overflow:"hidden"}}>
                {formMX.tipo_vehiculo === "Small + Large Van" ? (
                  <div>
                    <div style={{display:"flex",gap:0}}>
                      <div style={{flex:1,textAlign:"center",background:"#e8f5e9",padding:12}}>
                        <img src={IMAGENES_VEHICULO_MX["Small Van"]} alt="Small Van"
                          style={{width:"100%",height:160,objectFit:"contain",borderRadius:8,display:"block",margin:"0 auto"}}
                          onError={e=>e.target.style.display="none"}/>
                        <div style={{fontSize:12,fontWeight:700,color:"#166534",marginTop:6}}>Small Van</div>
                        <div style={{fontSize:11,color:"#166534"}}>2,0 – 5,4 m³</div>
                      </div>
                      <div style={{flex:1,textAlign:"center",background:"#dbeafe",padding:12}}>
                        <img src={IMAGENES_VEHICULO_MX["Large Van"]} alt="Large Van"
                          style={{width:"100%",height:160,objectFit:"contain",borderRadius:8,display:"block",margin:"0 auto"}}
                          onError={e=>e.target.style.display="none"}/>
                        <div style={{fontSize:12,fontWeight:700,color:"#1e40af",marginTop:6}}>Large Van</div>
                        <div style={{fontSize:11,color:"#1e40af"}}>5,5 – 12,9 m³</div>
                      </div>
                    </div>
                    <div style={{padding:"10px 14px",background:"#f0f7ff"}}>
                      <div style={{fontSize:12,fontWeight:700,color:"#1a3a6b",marginBottom:2}}>📸 Referencia: Small Van + Large Van</div>
                      <div style={{fontSize:12,color:"#555"}}>{DESC_VEHICULO_MX["Small + Large Van"]}</div>
                    </div>
                  </div>
                ) : (
                  <div>
                    {IMAGENES_VEHICULO_MX[formMX.tipo_vehiculo] && (
                      <img src={IMAGENES_VEHICULO_MX[formMX.tipo_vehiculo]} alt={formMX.tipo_vehiculo}
                        style={{width:"100%",height:200,objectFit:"contain",background:"#e8f0fb",display:"block"}}
                        onError={e=>e.target.style.display="none"}/>
                    )}
                    <div style={{padding:"10px 14px"}}>
                      <div style={{fontSize:13,fontWeight:700,color:"#1a3a6b",marginBottom:4}}>📸 Referencia: {formMX.tipo_vehiculo}</div>
                      <div style={{fontSize:12,color:"#555",marginBottom:4}}>{DESC_VEHICULO_MX[formMX.tipo_vehiculo]}</div>
                      <div style={{fontSize:11,color:"#F47B20",fontWeight:600}}>⚠ Tu vehículo debe ser similar al de la imagen</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="Nombres" campo="nombre" value={formMX.nombre} onChange={v => updMX("nombre", v)} placeholder="Tu nombre" required />
              <TextField errores={errores} setErrores={setErrores} label="Apellidos" campo="apellidos" value={formMX.apellidos} onChange={v => updMX("apellidos", v)} placeholder="Tus apellidos" required />
            </div>
            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="INE" campo="ine" value={formMX.ine} onChange={v => updMX("ine", v)} placeholder="Número de INE" required />
              <TextField errores={errores} setErrores={setErrores} label="CURP" campo="curp" value={formMX.curp} onChange={v => updMX("curp", v)} placeholder="CURP" required />
            </div>
            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="RFC" campo="rfc" value={formMX.rfc} onChange={v => updMX("rfc", v)} placeholder="RFC" required />
              {(formMX.puesto === "Driver" || formMX.puesto === "Propietario") && (
                <TextField errores={errores} setErrores={setErrores} label="Licencia de Conducir" campo="licencia" value={formMX.licencia} onChange={v => updMX("licencia", v)} placeholder="Número de licencia" required />
              )}
            </div>
            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="Teléfono" campo="telefono" value={formMX.telefono} onChange={v => updMX("telefono", v)} placeholder="+521..." required />
              <TextField errores={errores} setErrores={setErrores} label="Email" campo="email" type="email" value={formMX.email} onChange={v => updMX("email", v)} placeholder="correo@..." />
            </div>
            <div className="two-col">
              <SelectField errores={errores} setErrores={setErrores} label="Localidad (SVC)" campo="localidad" opciones={ESTADOS_MEXICO}
                value={formMX.localidad} onChange={v => updMX("localidad", v)} />
              <TextField errores={errores} setErrores={setErrores} label="Colonia" campo="colonia" value={formMX.colonia} onChange={v => updMX("colonia", v)} placeholder="Tu colonia" />
            </div>

            <div style={{ marginTop: 8, padding: "12px 14px", background: "#f8f9fa", borderRadius: 10, marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#1a1a1a", marginBottom: 10 }}>📎 Documentos requeridos</div>
              <UploadField label="📷 Foto de tu vehículo (frente con placas visibles) *" valor={formMX.url_vehiculo}
                uploading={uploading.vehiculo}
                onChange={e => handleUpload("vehiculo", e.target.files[0], setFormMX, lead.id)} />
              <UploadField label="Adjuntar INE (ambos lados)" valor={formMX.url_ine}
                uploading={uploading.ine}
                onChange={e => handleUpload("ine", e.target.files[0], setFormMX, lead.id)} />
              <UploadField label="Adjuntar CURP" valor={formMX.url_curp}
                uploading={uploading.curp}
                onChange={e => handleUpload("curp", e.target.files[0], setFormMX, lead.id)} />
              <UploadField label="Adjuntar RFC" valor={formMX.url_rfc}
                uploading={uploading.rfc}
                onChange={e => handleUpload("rfc", e.target.files[0], setFormMX, lead.id)} />
              {(formMX.puesto === "Driver" || formMX.puesto === "Propietario") && (
                <UploadField label="Adjuntar Licencia de Conducir" valor={formMX.url_licencia}
                  uploading={uploading.licencia}
                  onChange={e => handleUpload("licencia", e.target.files[0], setFormMX, lead.id)} />
              )}
            </div>
          </div>
        )}

        {/* ─── FORMULARIO CHILE ─── */}
        {!esMexico && (
          <div className="form-card">
            {Object.values(errores).some(e => e) && (
              <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#c0392b" }}>
                ⚠ Completa los campos obligatorios marcados con *
              </div>
            )}

            <SelectField errores={errores} setErrores={setErrores} label="Tipo de Certificación" campo="tipo_certificacion"
              opciones={["Apoyo", "Planta", "Por Temporada"]}
              value={formCL.tipo_certificacion} onChange={v => updCL("tipo_certificacion", v)} required />

            <SelectField errores={errores} setErrores={setErrores} label="¿Posee Inicio de Actividades?" campo="posee_inicio_actividades"
              opciones={["Si", "No"]}
              value={formCL.posee_inicio_actividades} onChange={v => updCL("posee_inicio_actividades", v)} required />

            {formCL.posee_inicio_actividades === "Si" && (
              <>
                <SelectField errores={errores} setErrores={setErrores} label="¿Persona Natural o Empresa?" campo="tipo_persona"
                  opciones={["Persona Natural", "Empresa"]}
                  value={formCL.tipo_persona} onChange={v => updCL("tipo_persona", v)} required />
                <div className="two-col">
                  <TextField errores={errores} setErrores={setErrores} label="Razón Social" campo="razon_social" value={formCL.razon_social} onChange={v => updCL("razon_social", v)} placeholder="Razón social" required />
                  <TextField errores={errores} setErrores={setErrores} label="RUT Empresa" campo="rut_empresa" value={formCL.rut_empresa} onChange={v => updCL("rut_empresa", v)} placeholder="RUT empresa" required />
                </div>
                <TextField errores={errores} setErrores={setErrores} label="Dirección Empresa" campo="direccion_empresa" value={formCL.direccion_empresa} onChange={v => updCL("direccion_empresa", v)} placeholder="Dirección" required />
              </>
            )}

            <div className="form-title" style={{ marginTop: 16 }}>Datos del Representante Legal</div>
            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="Nombre Completo" campo="nombre_representante" value={formCL.nombre_representante}
                onChange={v => updCL("nombre_representante", v)} placeholder="Nombre completo" required />
              <TextField errores={errores} setErrores={setErrores} label="RUT Representante Legal" campo="rut_representante" value={formCL.rut_representante}
                onChange={v => updCL("rut_representante", v)} placeholder="12345678k" required />
            </div>
            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="Correo de Contacto" campo="correo" type="email" value={formCL.correo}
                onChange={v => updCL("correo", v)} placeholder="correo@..." />
              <TextField errores={errores} setErrores={setErrores} label="Teléfono de Contacto" campo="telefono" value={formCL.telefono}
                onChange={v => updCL("telefono", v)} placeholder="+569..." required />
            </div>

            <div style={{ padding: "12px 14px", background: "#f8f9fa", borderRadius: 10, marginBottom: 8, marginTop: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#1a1a1a", marginBottom: 10 }}>📎 Documentos</div>
              <UploadField label="Adjuntar Cédula de Identidad (ambas caras)" valor={formCL.url_carnet}
                uploading={uploading.carnet}
                onChange={e => handleUpload("carnet", e.target.files[0], setFormCL, lead.id)} />
            </div>

            <div className="form-title" style={{ marginTop: 16 }}>Datos Bancarios</div>
            <div className="two-col">
              <TextField errores={errores} setErrores={setErrores} label="Banco" campo="banco" value={formCL.banco} onChange={v => updCL("banco", v)} placeholder="Nombre del banco" required />
              <SelectField errores={errores} setErrores={setErrores} label="Formato de Cuenta" campo="formato_cuenta"
                opciones={["Persona Natural", "Empresa"]}
                value={formCL.formato_cuenta} onChange={v => updCL("formato_cuenta", v)} />
            </div>
            <div className="two-col">
              <SelectField errores={errores} setErrores={setErrores} label="Tipo de Cuenta" campo="tipo_cuenta"
                opciones={["Cuenta Corriente", "Cuenta Vista", "Cuenta de Ahorro", "Chequera Electronica"]}
                value={formCL.tipo_cuenta} onChange={v => updCL("tipo_cuenta", v)} />
              <TextField errores={errores} setErrores={setErrores} label="Nombre del Titular" campo="nombre_titular" value={formCL.nombre_titular} required
                onChange={v => updCL("nombre_titular", v)} placeholder="Nombre titular" />
            </div>
            <TextField errores={errores} setErrores={setErrores} label="RUT del Titular" campo="rut_titular" value={formCL.rut_titular} required
              onChange={v => updCL("rut_titular", v)} placeholder="RUT titular" />

            <div className="form-title" style={{ marginTop: 16 }}>Operación</div>
            <SelectField errores={errores} setErrores={setErrores} label="Operación donde prestará servicios" campo="operacion"
              opciones={OPERACIONES_CL}
              value={formCL.operacion} onChange={v => updCL("operacion", v)} required />
            <TextField errores={errores} setErrores={setErrores} label="Nombre del Supervisor a Cargo" campo="supervisor" value={formCL.supervisor} required
              onChange={v => updCL("supervisor", v)} placeholder="Nombre del supervisor" />
          </div>
        )}

        {/* Política de privacidad */}
        <div className="form-card">
          {errores.acepta_privacidad && (
            <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", marginBottom: 12, fontSize: 12, color: "#c0392b" }}>
              ⚠ {errores.acepta_privacidad}
            </div>
          )}
          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px", borderRadius: 10,
            border: `1.5px solid ${errores.acepta_privacidad ? "#EF4444" : (esMexico ? formMX.acepta_privacidad : formCL.acepta_privacidad) ? "#1a3a6b" : "#e4e7ec"}`,
            background: (esMexico ? formMX.acepta_privacidad : formCL.acepta_privacidad) ? "#eef2ff" : "#fff", cursor: "pointer" }}>
            <input type="checkbox"
              checked={esMexico ? formMX.acepta_privacidad : formCL.acepta_privacidad}
              onChange={e => {
                if (esMexico) updMX("acepta_privacidad", e.target.checked);
                else updCL("acepta_privacidad", e.target.checked);
                setErrores(p => ({ ...p, acepta_privacidad: "" }));
              }}
              style={{ width: "auto", margin: "2px 0 0", accentColor: "#1a3a6b", flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: "#555", lineHeight: 1.5 }}>
              Acepto las <button onClick={e => { e.preventDefault(); setShowPrivacidad(true); }}
                style={{ background: "none", border: "none", color: "#1a3a6b", fontWeight: 700, cursor: "pointer", fontSize: 13, padding: 0, textDecoration: "underline" }}>
                Políticas de Privacidad</button> de Bigticket
            </span>
          </label>

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button style={{ flex: 1, background: "#f0f2f5", color: "#475569", border: "none", borderRadius: 8, padding: "10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              onClick={onVolver}>← Volver</button>
            <button className="btn-orange" style={{ flex: 2, marginTop: 0 }} onClick={enviar} disabled={guardando}>
              {guardando ? "Enviando..." : "✅ Enviar formulario"}
            </button>
          </div>
        </div>

        {/* Modal políticas */}
        {showPrivacidad && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500 }}>
            <div style={{ background: "#fff", borderRadius: 14, width: 560, maxHeight: "80vh", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #e4e7ec", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Políticas de Privacidad — Bigticket</div>
                <button onClick={() => setShowPrivacidad(false)} style={{ background: "#f0f2f5", border: "none", borderRadius: 6, width: 28, height: 28, cursor: "pointer", fontSize: 16 }}>×</button>
              </div>
              <div style={{ padding: "16px 20px", overflow: "auto", fontSize: 13, color: "#555", lineHeight: 1.7 }}>
                <p style={{ marginBottom: 12 }}>Conforme a lo dispuesto en el artículo 19 N° 4 de la Constitución Política de la República y a las normas pertinentes de la Ley N° 19.628 sobre protección de la vida privada, el tratamiento de datos personales que se realiza en Bigticket se rige por las siguientes reglas:</p>
                <ul style={{ paddingLeft: 20, marginBottom: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                  <li>Bigticket asegura la confidencialidad de los datos personales de los usuarios.</li>
                  <li>Los datos serán utilizados para el cumplimiento de los fines indicados en el formulario.</li>
                  <li>El usuario podrá ejercer los derechos otorgados por la Ley N° 19.628 en cualquier momento.</li>
                </ul>
              </div>
              <div style={{ padding: "12px 20px", borderTop: "1px solid #e4e7ec" }}>
                <button className="btn-orange" style={{ maxWidth: 200, margin: "0 auto" }} onClick={() => setShowPrivacidad(false)}>Cerrar</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ViewPropuesta() {
  const [lead,setLead]=useState(null);
  const [campana,setCampana]=useState(null);
  const [loading,setLoading]=useState(true);
  const [enviando,setEnviando]=useState(false);
  const [respuesta,setRespuesta]=useState(null);
  const [enviado,setEnviado]=useState(false);
  // Preguntas del prospecto
  const [preguntas,setPreguntas]=useState("");
  const [enviandoPreguntas,setEnviandoPreguntas]=useState(false);
  const [preguntasEnviadas,setPreguntasEnviadas]=useState(false);

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const leadId=params.get("lead");
    if(!leadId){setLoading(false);return;}
    const fetch=async()=>{
      const {data:l}=await sb.from("leads").select("*").eq("id",leadId).single();
      if(!l){setLoading(false);return;}
      setLead(l);
      if(l.respuesta_propuesta) setRespuesta(l.respuesta_propuesta);
      if(l.preguntas_prospecto){
        setPreguntas(l.preguntas_prospecto);
        setPreguntasEnviadas(true);
      }
      if(l.campana_id){
        const {data:c}=await sb.from("campanas").select("*").eq("id",l.campana_id).single();
        setCampana(c);
      }
      setLoading(false);
    };
    fetch();
  },[]);

  const enviarPreguntas=async()=>{
    if(!lead||!preguntas.trim()) return;
    setEnviandoPreguntas(true);
    const ahora=new Date().toISOString();
    const {error}=await sb.from("leads").update({
      preguntas_prospecto: preguntas.trim(),
      preguntas_prospecto_fecha: ahora,
      updated_at: ahora
    }).eq("id",lead.id);
    setEnviandoPreguntas(false);
    if(error){
      alert("Error al enviar preguntas: "+error.message);
      return;
    }
    setPreguntasEnviadas(true);
    setLead({...lead, preguntas_prospecto: preguntas.trim(), preguntas_prospecto_fecha: ahora});

    // Disparar webhook de notificación por correo a N8N (fire-and-forget)
    // Si falla, no afecta al lead — las preguntas ya quedaron guardadas
    try{
      fetch("https://bigticket2026.app.n8n.cloud/webhook/notificacion-pregunta-lead",{
        method:"POST",
        mode:"no-cors",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          lead_id: lead.id,
          nombre: lead.nombre||"",
          telefono: lead.telefono||"",
          pais: lead.pais||"",
          empresa: lead.empresa||"",
          campana_nombre: campana?.nombre||"Postulación libre",
          preguntas: preguntas.trim()
        })
      }).catch(e=>console.log("Notificación email no disponible:",e));
    }catch(e){
      console.log("Notificación email no disponible:",e);
    }
  };

  const responder=async(decision)=>{
    if(!lead) return;
    setEnviando(true);
    const nuevaEtapa=decision==="si"?"Propuesta Aceptada":"Propuesta Rechazada";
    await sb.from("leads").update({etapa:nuevaEtapa,respuesta_propuesta:decision}).eq("id",lead.id);
    await sb.from("lead_historial").insert({lead_id:lead.id,etapa_anterior:lead.etapa,etapa_nueva:nuevaEtapa});
    // Si acepta → notificar a N8N para enviar WhatsApp con link de onboarding
    if(decision==="si"){
      try{
        await fetch("https://bigticket2026.app.n8n.cloud/webhook/invitacion-onboarding",{
          method:"POST", mode:"no-cors",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({
            lead_id: lead.id,
            nombre: lead.nombre,
            telefono: lead.telefono,
            codigo_postulacion: lead.codigo_postulacion,
            campana_nombre: campana?.nombre||"",
            link_onboarding: "https://bigticket-portal.vercel.app?onboarding=1",
            pais: lead.pais||"Chile",
          }),
        });
      }catch(e){console.log("N8N onboarding error:",e);}
    }
    setRespuesta(decision);
    setEnviado(true);
    setEnviando(false);
  };

  const LOGO = "https://psvdtgjvognbmxfvqbaa.supabase.co/storage/v1/object/public/assets/LOGO%20ENCUESTA%20Y%20PROPUESTA.png";

  if(loading) return <div style={{padding:40,textAlign:"center",color:"#888"}}>Cargando propuesta...</div>;
  if(!lead) return <div style={{padding:40,textAlign:"center",color:"#888"}}>Propuesta no encontrada.</div>;

  return(
    <div style={{background:"#f5f5f5",minHeight:"100vh"}}>
      {/* Header */}
      <div style={{background:"#002f5d",padding:"14px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <img src={LOGO} alt="Bigticket" style={{height:38,objectFit:"contain"}}/>
        <span style={{color:"#fff",fontSize:12,fontWeight:600,letterSpacing:1,textTransform:"uppercase"}}>Vista del Conductor</span>
      </div>

      <div style={{maxWidth:680,margin:"0 auto",padding:"24px 16px"}}>
        {/* Saludo */}
        <div style={{background:"#fff",borderRadius:12,padding:"16px 20px",marginBottom:20,border:"0.5px solid #e4e7ec"}}>
          <div style={{fontSize:13,color:"#555"}}>Hola, <strong style={{color:"#1a1a1a"}}>{lead.nombre}</strong> — revisa tu propuesta y responde al final.</div>
        </div>

        {campana?.propuesta_cedis?(
          <div style={{background:"#fff",borderRadius:12,overflow:"hidden",marginBottom:20,border:"0.5px solid #e4e7ec"}}>

            {/* Título propuesta */}
            <div style={{padding:"28px 24px 20px"}}>
              <div style={{fontSize:26,fontWeight:800,color:"#1a1a1a",marginBottom:6}}>Propuesta Económica</div>
              <div style={{width:52,height:3,background:"#F47B20",borderRadius:2}}/>
            </div>

            {/* Condiciones generales */}
            <div style={{padding:"0 24px 24px"}}>
              <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                Condiciones Generales de la Operación
              </div>
              <div style={{background:"#f8f9fa",borderRadius:10,padding:"16px 20px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,border:"0.5px solid #e4e7ec"}}>
                {[
                  ["📍","Dirección CEDIS",campana.propuesta_cedis],
                  ["🕐","Horario de presentación",campana.propuesta_horario],
                  ["📦","Entregas estimadas",campana.propuesta_entregas],
                  ["🗓","Devolución",campana.propuesta_devolucion],
                ].filter(([,,v]) => v).map(([ic,l,v])=>(
                  <div key={l}>
                    <div style={{fontSize:10,color:"#1a1a1a",fontWeight:800,textTransform:"uppercase",marginBottom:4,display:"flex",alignItems:"center",gap:4}}>
                      <span>{ic}</span> {l}
                    </div>
                    <div style={{fontSize:14,fontWeight:400,color:"#1a1a1a"}}>{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tarifas */}
            {campana.propuesta_tarifas?.length>0&&(
              <div style={{padding:"0 24px 24px"}}>
                <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                  Tarifas por Jornada
                </div>
                {/* En móvil: cards por categoría */}
                <div style={{display:"block"}} className="tarifas-cards">
                  {campana.propuesta_tarifas.map((t,i)=>(
                    <div key={i} style={{background:i%2===0?"#f8f9fa":"#fff",borderRadius:8,padding:"12px",marginBottom:8,border:"0.5px solid #e4e7ec"}}>
                      <div style={{fontWeight:700,color:"#1a3a6b",marginBottom:8,fontSize:13}}>{t.categoria}</div>
                      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6}}>
                        {["0-100","101-150","151-200","201-250","251+"].map(k=>t.tramos?.[k]&&(
                          <div key={k} style={{background:"#fff",borderRadius:6,padding:"6px 8px",border:"0.5px solid #e4e7ec",textAlign:"center"}}>
                            <div style={{fontSize:9,color:"#888",fontWeight:600,marginBottom:2}}>{k} km</div>
                            <div style={{fontSize:13,fontWeight:700,color:"#1a1a1a"}}>$ {t.tramos[k]}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{fontSize:11,color:"#888",marginTop:8}}>
                  *Valores netos + IVA{campana.propuesta_auxiliar?<span> | <strong>Auxiliar: {campana.propuesta_auxiliar}</strong></span>:""}
                </div>
              </div>
            )}

            {/* Nivel de servicio */}
            <div style={{padding:"0 24px 24px"}}>
              <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                Nivel de Servicio
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                <div style={{background:"#f0f2f5",borderRadius:10,padding:"16px",textAlign:"center"}}>
                  <div style={{fontSize:10,color:"#888",fontWeight:700,textTransform:"uppercase",marginBottom:8,letterSpacing:0.5}}>Mínimo exigido</div>
                  <div style={{fontSize:26,fontWeight:800,color:"#1a3a6b"}}>{campana.propuesta_ns_minimo||"99.00%"}</div>
                </div>
                <div style={{background:"#f0fdf4",borderRadius:10,padding:"16px",textAlign:"center",border:"1.5px solid #86efac"}}>
                  <div style={{fontSize:10,color:"#166534",fontWeight:700,textTransform:"uppercase",marginBottom:8,letterSpacing:0.5}}>Excelente 🏆</div>
                  <div style={{fontSize:20,fontWeight:800,color:"#166534"}}>{campana.propuesta_ns_excelente||"99.50% - 100%"}</div>
                  <div style={{fontSize:11,color:"#166534",marginTop:6}}>Premio: {campana.propuesta_ns_premio||"5% sobre tarifa diaria"}</div>
                </div>
              </div>
              <div style={{background:"#fffbeb",borderRadius:10,padding:"12px 16px",border:"1px solid #fde68a",display:"flex",gap:10,alignItems:"flex-start"}}>
                <span style={{color:"#F47B20",fontSize:16,flexShrink:0}}>⚠️</span>
                <div style={{fontSize:12,color:"#92400e"}}>
                  <strong>Castigo:</strong> Las rutas que posean un nivel de domicilios visitados inferior al 99,5% y un nivel de servicio inferior al 95%, tendrán un castigo del {campana.propuesta_ns_castigo||"3% sobre la tarifa base del viaje"}.
                </div>
              </div>
            </div>

            {/* Condiciones de pago */}
            <div style={{padding:"0 24px 24px"}}>
              <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                Condiciones de Pago
              </div>
              <div style={{fontSize:13,color:"#444",display:"flex",flexDirection:"column",gap:8}}>
                {[
                  ["Pago ", <strong>semanal</strong>, " cada ", <strong>viernes</strong>],
                  ["Transferencia bancaria, previa emisión de ", <strong>CFDI</strong>],
                  campana.propuesta_semana_retenida?["Semana retenida al inicio como garantía"]:null,
                  ["Vigencia del", <span style={{textDecoration:"underline"}}> contrato</span>, `: ${campana.propuesta_vigencia||"12 meses"} condicionado al cumplimiento de los niveles de servicio.`],
                ].filter(Boolean).map((parts,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8}}>
                    <span style={{color:"#27ae60",fontWeight:700,flexShrink:0,marginTop:1}}>✓</span>
                    <span>{Array.isArray(parts)?parts.map((p,j)=><span key={j}>{p}</span>):parts}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Requisitos */}
            {campana.propuesta_requisitos&&(
              <div style={{padding:"0 24px 24px"}}>
                <div style={{fontSize:14,fontWeight:700,color:"#1a3a6b",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:4,height:18,background:"#F47B20",borderRadius:2}}/>
                  Requisitos del Prestador
                </div>
                <div style={{fontSize:13,color:"#444",display:"flex",flexDirection:"column",gap:8}}>
                  {campana.propuesta_requisitos.split("\n").filter(Boolean).map((r,i)=>(
                    <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8}}>
                      <span style={{color:"#27ae60",fontWeight:700,flexShrink:0,marginTop:1}}>✓</span>
                      <span>{r}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {campana.propuesta_notas&&(
              <div style={{padding:"0 24px 24px"}}>
                <div style={{background:"#f0f9ff",borderRadius:10,padding:"12px 16px",border:"1px solid #bae6fd",fontSize:12,color:"#0369a1"}}>
                  <strong>📌 Nota:</strong> {campana.propuesta_notas}
                </div>
              </div>
            )}
          </div>
        ):(
          <div style={{background:"#fff",borderRadius:12,padding:40,textAlign:"center",marginBottom:20,color:"#888"}}>
            La propuesta aún no ha sido cargada. Contacta al equipo Bigticket.
          </div>
        )}

        {/* Cuadro de preguntas del prospecto — antes de aceptar/rechazar */}
        {!enviado && !respuesta && (
          <div style={{background:"#fff",borderRadius:12,border:"0.5px solid #e4e7ec",padding:"20px 24px",marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <span style={{fontSize:18}}>❓</span>
              <div style={{fontSize:14,fontWeight:700,color:"#1a1a1a"}}>¿Tienes preguntas antes de decidir?</div>
            </div>
            <div style={{fontSize:12,color:"#888",marginBottom:14}}>
              Escribe aquí tus dudas sobre la propuesta. Nuestro equipo las recibirá y te contactará para resolverlas antes de que aceptes o rechaces.
            </div>
            <textarea
              value={preguntas}
              onChange={e=>setPreguntas(e.target.value)}
              disabled={preguntasEnviadas}
              placeholder="Ej: ¿Cómo se calcula el bono por nivel de servicio? ¿Hay flexibilidad en el horario de salida del CEDIS?…"
              style={{
                width:"100%",
                minHeight:110,
                padding:"12px 14px",
                border:"1px solid #e4e7ec",
                borderRadius:10,
                fontSize:13,
                color:"#1a1a1a",
                fontFamily:"inherit",
                lineHeight:1.6,
                resize:"vertical",
                outline:"none",
                background: preguntasEnviadas?"#f8f9fa":"#ffffff",
                boxSizing:"border-box"
              }}
            />
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12,gap:10,flexWrap:"wrap"}}>
              <div style={{fontSize:11,color:"#888"}}>
                {preguntasEnviadas ? (
                  <span style={{color:"#10B981",fontWeight:700}}>✓ Preguntas enviadas — el equipo ya las recibió</span>
                ) : preguntas.trim() ? (
                  <span>{preguntas.length} caracteres</span>
                ) : (
                  <span>Opcional · puedes aceptar o rechazar sin enviar preguntas</span>
                )}
              </div>
              {!preguntasEnviadas && (
                <button
                  onClick={enviarPreguntas}
                  disabled={enviandoPreguntas||!preguntas.trim()}
                  style={{
                    background: (enviandoPreguntas||!preguntas.trim()) ? "#cbd5e1" : "#1a3a6b",
                    color:"#ffffff",
                    border:"none",
                    borderRadius:10,
                    padding:"10px 20px",
                    fontSize:13,
                    fontWeight:700,
                    cursor: (enviandoPreguntas||!preguntas.trim()) ? "not-allowed" : "pointer",
                    letterSpacing:.3
                  }}>
                  {enviandoPreguntas?"Enviando...":"📨 Enviar preguntas"}
                </button>
              )}
              {preguntasEnviadas && (
                <button
                  onClick={()=>{setPreguntasEnviadas(false);}}
                  style={{
                    background:"transparent",
                    color:"#1a3a6b",
                    border:"1px solid #1a3a6b",
                    borderRadius:10,
                    padding:"8px 16px",
                    fontSize:12,
                    fontWeight:700,
                    cursor:"pointer"
                  }}>
                  ✏️ Editar / agregar más
                </button>
              )}
            </div>
          </div>
        )}

        {/* Botones aceptar/rechazar — SIN CAMBIOS FUNCIONALES */}
        {enviado?(
          <div style={{background:respuesta==="si"?"#dcfce7":"#fee2e2",border:`1px solid ${respuesta==="si"?"#86efac":"#fca5a5"}`,borderRadius:12,padding:"20px 24px",textAlign:"center"}}>
            <div style={{fontSize:20,marginBottom:8}}>{respuesta==="si"?"✅":"❌"}</div>
            <div style={{fontSize:15,fontWeight:700,color:respuesta==="si"?"#166534":"#c0392b"}}>
              {respuesta==="si"?"¡Propuesta aceptada!":"Propuesta rechazada"}
            </div>
            <div style={{fontSize:13,color:"#555",marginTop:6}}>
              {respuesta==="si"?"Nuestro equipo se pondrá en contacto contigo para coordinar los siguientes pasos.":"Gracias por tu tiempo. Puedes postular a otras campañas disponibles."}
            </div>
          </div>
        ):respuesta?(
          <div style={{background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:12,padding:"20px 24px",textAlign:"center"}}>
            <div style={{fontSize:13,color:"#0369a1",fontWeight:600}}>Ya respondiste esta propuesta anteriormente: {respuesta==="si"?"Aceptada ✅":"Rechazada ❌"}</div>
          </div>
        ):(
          <div style={{background:"#fff",borderRadius:12,border:"0.5px solid #e4e7ec",padding:"20px 24px"}}>
            <div style={{fontSize:14,fontWeight:700,color:"#1a1a1a",marginBottom:6}}>¿Aceptas esta propuesta económica?</div>
            <div style={{fontSize:12,color:"#888",marginBottom:16}}>Tu respuesta actualizará automáticamente el estado de tu postulación.</div>
            <div style={{display:"flex",gap:12}}>
              <button onClick={()=>responder("si")} disabled={enviando}
                style={{flex:1,background:"#F47B20",color:"#fff",border:"none",borderRadius:10,padding:"14px",fontSize:14,fontWeight:700,cursor:"pointer",opacity:enviando?0.6:1}}>
                Aceptar Propuesta
              </button>
              <button onClick={()=>responder("no")} disabled={enviando}
                style={{flex:1,background:"#1a3a6b",color:"#fff",border:"none",borderRadius:10,padding:"14px",fontSize:14,fontWeight:700,cursor:"pointer",opacity:enviando?0.6:1}}>
                No aceptar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FLUJO NUEVO DE POSTULACIÓN · MÉXICO (maquetas de Marketing, dic-2026) — EN PRUEBA
// Se activa entrando con ?nuevo=1 (queda guardado en este navegador). ?nuevo=0 lo apaga.
// Para abrirlo a todos los prospectos: FLUJO_NUEVO_PARA_TODOS = true.
// El admin se abre con ?admin=1.
// ═══════════════════════════════════════════════════════════════════════════════
const FLUJO_NUEVO_PARA_TODOS = true;   // productivo desde el 4-dic-2026
// Avisos a personas reales (correos al equipo, WhatsApp a prospectos): apagados mientras se prueba
const AVISOS_FLUJO_NUEVO = true;
// Envío del link para subir documentos: reutiliza el flujo de n8n "invitacion-onboarding" del portal anterior
// (hasta tener las plantillas nuevas aprobadas en Meta)
function enviarLinkDocumentos({ lead_id, nombre, telefono, codigo_postulacion, campana_nombre, token }) {
  if (!AVISOS_FLUJO_NUEVO || !telefono || !token) return;
  try {
    fetch("https://bigticket2026.app.n8n.cloud/webhook/invitacion-onboarding", {
      method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lead_id, nombre, telefono, codigo_postulacion, campana_nombre: campana_nombre || "",
        link_onboarding: "https://bigticket-portal.vercel.app?onboarding=1&lead=" + token, pais: "México" }),
    }).catch(() => {});
  } catch (_) {}
}

const LOGO_PORTAL = "data:image/png;base64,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";

const AVISO_AUXILIARES_DEFAULT = "Las tarifas de auxiliares se evalúan y validan con el supervisor de la operación según cliente, tipo de ruta, servicio y zona.";
const BENEFICIOS_DEFAULT = ["Ingresos semanales","Pagos puntuales","Ingreso directo, sin intermediarios","App + portal con tus pagos y facturas"];
const CANALES_CAPTACION = ["whatsapp","facebook","instagram","referidos","web"];
const RANGOS_TARIFA = [["0-100","0-100 km"],["101-150","101-150 km"],["151-200","151-200 km"],["201-250","201-250 km"],["251+","251+ km"]];
const ETAPAS_FORMULARIO_COMPLETO = ["Proceso Interno de Certificaciones","Stand By Certificaciones","Postulante Aprobado"];

function flujoNuevoActivo() {
  if (FLUJO_NUEVO_PARA_TODOS) return true;
  try {
    const p = new URLSearchParams(window.location.search).get("nuevo");
    if (p === "1") sessionStorage.setItem("bt_flujo_nuevo", "1");
    if (p === "0") sessionStorage.removeItem("bt_flujo_nuevo");
    return sessionStorage.getItem("bt_flujo_nuevo") === "1";
  } catch (_) {
    return new URLSearchParams(window.location.search).get("nuevo") === "1";
  }
}

// Canal de captación: se lee del link, se guarda en la sesión y no se muestra en pantalla
function guardarCanalSesion() {
  const c = (new URLSearchParams(window.location.search).get("canal") || "").toLowerCase();
  if (CANALES_CAPTACION.includes(c)) { try { sessionStorage.setItem("bt_canal", c); } catch (_) {} }
}
function leerCanalSesion() {
  try { return sessionStorage.getItem("bt_canal") || "portal"; } catch (_) { return "portal"; }
}
function leerSesionJSON(clave) {
  try { return JSON.parse(sessionStorage.getItem(clave)); } catch (_) { return null; }
}
function guardarSesionJSON(clave, valor) {
  try { sessionStorage.setItem(clave, JSON.stringify(valor)); } catch (_) {}
}

// Analítica del portal (tabla portal_eventos). Nunca frena al prospecto si falla.
async function registrarEvento(evento, { campana_id = null, lead_id = null, datos = null } = {}) {
  try { await sb.from("portal_eventos").insert({ evento, campana_id, lead_id, canal: leerCanalSesion(), datos }); } catch (_) {}
}

function diasParaCierre(fecha) {
  if (!fecha) return null;
  const ms = new Date(fecha + "T23:59:59") - new Date();
  return Math.max(0, Math.ceil(ms / 86400000));
}
function textoDias(d) { return d + (d === 1 ? " día" : " días"); }
function generarToken() {
  try { return crypto.randomUUID().replace(/-/g, ""); }
  catch (_) { return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join(""); }
}
function generarCodigoPostulacion() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "BT-" + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
function numeroTarifa(v) {
  const n = Number(String(v ?? "").replace(/[^\d.]/g, ""));
  return isFinite(n) ? n : 0;
}
function textoAuxiliares(aux) {
  const t = (aux || "").trim();
  if (!t) return AVISO_AUXILIARES_DEFAULT;
  return t.includes("$") ? "Auxiliar: " + t : t;
}

const cssPortal = `
@import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Open+Sans:wght@400;600;700&display=swap');
.portal{--pn:#1C3A6E;--po:#F47B20;--pl:#E1E4EA;--pi:#1A1F2B;--pm:#5F6878;--pe:#C0392B;--pg:#17704A;--pc:#D9480F;
  position:relative;min-height:100vh;background:#F0F1F5;color:var(--pi);
  font:400 14px/1.45 "Instrument Sans","Open Sans",system-ui,sans-serif;container-type:inline-size;}
.portal *,.portal *::before,.portal *::after{box-sizing:border-box;}
.portal :focus-visible{outline:2px solid var(--po);outline-offset:2px;}
.portal button{font-family:inherit;}
.portal input[type=checkbox]{width:auto;}
/* Encabezados */
.p-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:12px 18px;background:var(--pn);color:#fff;}
.bt-logo{display:inline-block;height:22px;aspect-ratio:251/66;background:url(${LOGO_PORTAL}) left center/contain no-repeat;}
.p-logo{display:inline-flex;align-items:center;gap:8px;}
.p-logo__t{font-size:16px;font-weight:600;color:#fff;}
.p-pills{display:flex;align-items:center;flex-wrap:wrap;gap:6px;}
.p-pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;line-height:1.45;color:#fff;background:var(--po);border:1px solid var(--po);}
.p-pill--out{background:transparent;border-color:rgba(255,255,255,.55);cursor:pointer;}
.p-pill--out:hover{background:rgba(255,255,255,.12);}
.portal .p-pill--out:focus-visible{outline-color:#fff;}
.p-sub{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:12px 18px;font-weight:600;background:#fff;border-bottom:1px solid var(--pl);}
.p-back{padding:0;cursor:pointer;background:none;border:0;font-size:14px;font-weight:500;color:var(--pn);}
/* Estructura */
.p-body{display:block;max-width:840px;margin:0 auto;padding:26px 18px 96px;}
.p-body--narrow{max-width:440px;}
.p-body--ficha{padding-bottom:24px;}
.p-h{margin:0;font-size:20px;font-weight:700;line-height:1.2;color:var(--pi);}
.p-muted{margin:4px 0 0;font-size:13px;color:var(--pm);}
.center{text-align:center;}
.p-progress{margin-bottom:14px;}
.p-progress__lbl{margin-bottom:6px;font-size:12.5px;font-weight:600;color:var(--pn);}
.p-progress__segs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;}
.p-progress__segs i{height:5px;border-radius:3px;background:#D8DDE6;}
.p-progress__segs i.is-on{background:var(--po);}
/* 1 · Selector de país */
.p-countries{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px;}
.p-country{display:flex;flex-direction:column;align-items:center;gap:6px;padding:22px 12px;text-align:center;cursor:pointer;background:#fff;color:var(--pi);border:1.5px solid var(--pl);border-radius:14px;transition:border-color .15s,box-shadow .15s;}
.p-country strong{font-size:15px;}
.p-country small{font-size:11px;color:inherit;}
.p-country:hover{border-color:var(--po);}
.p-country.is-on{border-color:var(--po);box-shadow:0 0 0 3px rgba(244,123,32,.15);}
.p-country.is-on .p-sel{color:var(--po);font-weight:600;}
.p-country.is-off{background:#F6F7F9;color:#9AA1AD;cursor:default;}
.p-country.is-off:hover{border-color:var(--pl);}
.flag{display:flex;width:56px;height:38px;border-radius:4px;overflow:hidden;}
.flag--mx i{flex:1;}
.flag--mx i:nth-child(1){background:#006847;}
.flag--mx i:nth-child(2){background:#fff;box-shadow:inset 0 1px 0 #E5E5E5,inset 0 -1px 0 #E5E5E5;}
.flag--mx i:nth-child(3){background:#CE1126;}
.flag--cl{background:linear-gradient(#C2C6CE 50%,#A9AEB7 50%);}
/* Tarjetas y campos */
.p-card{margin-top:16px;padding:18px;background:#fff;border:1px solid var(--pl);border-radius:14px;}
.p-progress + .p-card{margin-top:0;}
.p-card--blue{background:#EEF3FD;border-color:#CFDCF5;}
.p-card__t{margin:0 0 4px;font-size:15px;font-weight:700;line-height:1.3;color:var(--pi);}
.portal .p-in{width:100%;min-width:0;padding:10px 12px;font-family:inherit;font-size:14px;color:var(--pi);background:#fff;border:1px solid #D5D9E1;border-radius:9px;}
.portal .p-in::placeholder{color:#9AA1AD;}
.portal .p-in.is-error{border-color:var(--pe);}
.portal textarea.p-in{height:auto;resize:vertical;}
.p-estado .p-in{margin-top:12px;}
.p-row{display:flex;gap:8px;margin-top:8px;}
.p-row .p-in{margin-top:0!important;}
.p-mini{padding:6px 10px;white-space:nowrap;cursor:pointer;font-size:12px;font-weight:600;color:var(--pn);background:#fff;border:1.5px solid var(--pl);border-radius:8px;}
.p-mini:hover{background:#F7F8FA;}
.p-row .p-mini{padding:0 16px;}
.p-mini--o:hover{background:#E06F17;}
.p-mini--o{background:var(--po);border-color:var(--po);color:#fff;}
.p-mini:disabled{opacity:.55;cursor:not-allowed;}
.p-phone{display:flex;margin-top:12px;}
.p-field .p-phone{margin-top:0;}
.p-phone span{padding:10px;white-space:nowrap;font-weight:700;font-size:13px;color:var(--pn);background:#EEF3FD;border:1px solid #D5D9E1;border-right:0;border-radius:9px 0 0 9px;}
.p-card--blue .p-phone span{background:#fff;}
.portal .p-phone .p-in{border-radius:0 9px 9px 0;}
.p-btn{display:block;width:100%;margin-top:14px;padding:13px 16px;font-size:14px;font-weight:600;text-align:center;cursor:pointer;color:#fff;background:var(--po);border:1.5px solid var(--po);border-radius:10px;transition:background .15s;}
.p-btn:hover{background:#E06F17;}
.p-btn--navy{background:var(--pn);border-color:var(--pn);}
.p-btn--navy:hover{background:#15305C;}
.p-btn--ghost{color:var(--pn);background:#fff;border-color:var(--pl);}
.p-btn--ghost:hover{background:#F7F8FA;}
.p-btn:disabled{opacity:.55;cursor:not-allowed;}
.p-msg{margin:10px 0 0;font-size:12.5px;color:var(--pn);}
.p-msg.is-error{color:var(--pe);}
.p-link{font-weight:700;color:var(--pn);text-decoration:underline;}
/* 2 · Campañas */
.p-empty{margin:16px 0 0;padding:22px 18px;text-align:center;font-size:13px;color:var(--pm);background:#fff;border:1px dashed var(--pl);border-radius:14px;}
.p-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:16px;}
.p-grid3 .p-card{margin-top:0;}
.p-camp{display:flex;flex-direction:column;}
.p-camp__h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;}
.p-camp__name{margin:0;font-size:14px;font-weight:700;line-height:1.45;color:var(--pi);}
.p-days{padding:2px 8px;white-space:nowrap;font-size:11px;font-weight:500;color:#2B5CB8;background:#E3ECFB;border-radius:999px;}
.p-chip{display:inline-block;margin:6px 4px 0 0;padding:3px 8px;font-size:11.5px;color:#3A4250;background:#F0F1F5;border-radius:6px;}
.p-close{margin:10px 0 14px;font-size:12px;color:var(--pc);}
.p-camp .p-btn{margin-top:auto;}
/* 3 · Ficha */
.p-dl{display:grid;grid-template-columns:1fr 1fr;gap:12px 20px;margin:12px 0 0;}
.p-dl dt{font-size:12px;color:var(--pm);}
.p-dl dd{margin:2px 0 0;font-size:14px;}
.p-desc{margin:14px 0 0;font-size:13px;color:var(--pm);white-space:pre-line;}
.p-desc strong{color:#3A4250;}
.p-prop__t{margin:0 0 14px;font-size:20px;font-weight:700;line-height:1.3;color:var(--pi);}
.p-sec{margin:18px 0 10px;padding-left:8px;border-left:3px solid var(--po);font-size:14px;font-weight:700;line-height:1.45;color:var(--pi);}
.p-prop__t + .p-sec{margin-top:4px;}
.p-cond{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.p-cond div{padding:8px 10px;font-size:12px;color:var(--pm);background:#F7F8FA;border-radius:8px;}
.p-cond b{display:block;font-size:13px;color:var(--pi);}
.p-tw{margin-top:6px;overflow-x:auto;border:1px solid var(--pl);border-radius:12px;}
.p-table{width:100%;min-width:520px;border-collapse:collapse;font-size:13px;}
.p-table th{padding:10px;white-space:nowrap;text-align:center;font-weight:600;color:#fff;background:var(--pn);}
.p-table td{padding:10px;white-space:nowrap;text-align:center;font-weight:600;border-top:1px solid var(--pl);}
.p-table th:first-child,.p-table td:first-child{text-align:left;}
.p-foot{margin:8px 0 0;font-size:11.5px;color:var(--pm);}
.p-sla{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.p-sla div{padding:14px;text-align:center;border-radius:12px;font-size:11px;font-weight:700;color:var(--pm);background:#F0F2F6;border:1px solid transparent;}
.p-sla b{display:block;margin-top:4px;font-size:22px;color:var(--pn);}
.p-sla small{display:block;margin-top:2px;font-size:11.5px;font-weight:500;}
.p-sla .is-top{color:var(--pg);background:#EAFBF0;border-color:#A9E5BE;}
.p-sla .is-top b{color:var(--pg);}
.p-warn{margin:10px 0 0;padding:12px 14px;font-size:13px;color:#7A4A06;background:#FFFBEA;border:1px solid #F6E3A0;border-radius:12px;}
.p-list{display:grid;gap:6px;margin:0;padding:0;list-style:none;}
.p-list li{display:flex;gap:8px;font-size:13.5px;}
.p-list li::before{content:"✓";font-weight:700;color:#1F9D55;}
.p-list li.is-hl{padding:6px 8px;font-weight:600;background:#FFF4EA;border-radius:8px;}
.p-offer{margin-top:16px;padding:12px 14px;font-size:13px;color:var(--pn);background:#EEF6FD;border:1px solid #CFE3F5;border-radius:12px;}
.p-offer span{display:inline-block;margin:6px 6px 0 0;padding:3px 10px;font-size:12px;font-weight:600;background:#fff;border-radius:999px;}
.p-note{margin-top:12px;padding:12px 14px;font-size:13px;color:var(--pn);background:#EEF3FD;border:1px solid #CFDCF5;border-radius:12px;white-space:pre-line;}
.p-sticky{position:sticky;bottom:0;z-index:4;display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 18px;background:rgba(255,255,255,.97);border-top:1px solid var(--pl);box-shadow:0 -6px 16px rgba(0,0,0,.07);}
.p-sticky .p-btn{margin-top:0;flex:2 1 220px;}
.p-sticky .p-btn--ghost{flex:1 1 160px;}
.p-micro{margin:8px 0 0;font-size:12px;text-align:center;color:var(--pm);}
.p-sticky .p-micro{width:100%;margin:0;}
/* Ventanas: Tengo dudas y Aviso de privacidad */
/* margin:auto centra las ventanas: el estilo general del portal pone margin:0 a todo */
.p-dlg,.p-aviso{margin:auto;max-height:calc(100dvh - 28px);overflow:auto;}
.p-dlg{width:min(360px,calc(100% - 28px));padding:18px;color:var(--pi);background:#fff;border:0;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.3);}
.p-dlg::backdrop{background:rgba(10,20,35,.5);}
.p-dlg__t{margin:0 0 4px;font-size:16px;font-weight:700;line-height:1.3;color:var(--pi);}
.p-dlg__t--ok{color:var(--pg);}
.p-dlg__ok{text-align:center;}
.p-field{display:flex;flex-direction:column;gap:5px;min-width:0;}
.p-dlg .p-field{margin-top:10px;}
.p-field label{font-size:12.5px;font-weight:500;color:#3A4250;}
.p-dlg .p-btn--ghost{margin-top:8px;}
.p-check{display:flex;align-items:flex-start;gap:10px;font-size:13px;line-height:1.45;color:#3A4250;cursor:pointer;}
.p-dlg .p-check{margin-top:12px;font-size:12.5px;}
.p-check input{flex:none;margin-top:2px;}
.p-aviso{position:relative;width:min(360px,calc(100% - 28px));padding:20px 18px 18px;color:var(--pi);background:#fff;border:0;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.3);}
.p-aviso::backdrop{background:rgba(10,20,35,.5);}
.p-aviso h2{margin:0 36px 10px 0;font-size:16px;font-weight:700;line-height:1.3;color:var(--pn);}
.p-aviso p{margin:0;font-size:13.5px;line-height:1.55;color:var(--pi);}
.p-aviso p + p{margin-top:10px;}
.p-x{position:absolute;top:12px;right:12px;display:grid;place-items:center;width:30px;height:30px;font-size:15px;color:var(--pm);background:#F1F3F6;border:0;border-radius:50%;cursor:pointer;}
.p-ic{display:grid;place-items:center;width:64px;height:64px;margin:6px auto 12px;font-size:28px;font-weight:700;color:var(--pg);background:#DDF5E6;border-radius:50%;}
.p-respuesta{margin:0 0 16px!important;}
.p-quote{font-style:italic;}
.p-answer{margin:8px 0 0;font-size:13.5px;white-space:pre-line;}
@container (max-width:720px){.p-grid3{grid-template-columns:1fr 1fr;}}
@container (max-width:520px){
  .p-grid3{grid-template-columns:1fr;}
  .p-body{padding:20px 14px 96px;}
  .p-body--ficha{padding-bottom:24px;}
  .p-dl,.p-cond,.p-sla{grid-template-columns:1fr;}
}
`;

// ─── Piezas compartidas ───────────────────────────────────────────────────────
function Progreso({ paso, texto }) {
  return (
    <div className="p-progress" role="img" aria-label={`Paso ${paso} de 3: ${texto}`}>
      <div className="p-progress__lbl">Paso {paso} de 3: {texto}</div>
      <div className="p-progress__segs">{[1, 2, 3].map(i => <i key={i} className={i <= paso ? "is-on" : ""} />)}</div>
    </div>
  );
}

// <dialog> nativo: se abre sobre la página, se cierra con Esc
function Ventana({ abierto, onCerrar, className, labelledBy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) { try { d.showModal(); } catch (_) { d.setAttribute("open", ""); } }
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return <dialog ref={ref} className={className} aria-labelledby={labelledBy} onClose={onCerrar}>{children}</dialog>;
}

function VentanaAvisoPrivacidad({ abierto, onCerrar }) {
  return (
    <Ventana abierto={abierto} onCerrar={onCerrar} className="p-aviso" labelledBy="t-privacidad">
      <button type="button" className="p-x" aria-label="Cerrar" onClick={onCerrar}>✕</button>
      <h2 id="t-privacidad">Aviso de privacidad</h2>
      <p>BigTicket México es responsable del tratamiento de tus datos personales. Los usamos para evaluar tu postulación como transportista, validar tu identidad y tu información fiscal, contactarte por WhatsApp y correo sobre tu proceso.</p>
      <p>Consulta el <a className="p-link" href="https://www.bigticket.cl/privacidadmx" target="_blank" rel="noopener noreferrer">aviso de privacidad integral</a>.</p>
      <button type="button" className="p-btn" onClick={onCerrar}>Cerrar</button>
    </Ventana>
  );
}

// ─── Pantalla 1 · Inicio: selecciona tu operación ─────────────────────────────
function ViewInicioNuevo({ onMexico, busqCorreo, setBusqCorreo, busqDoc, setBusqDoc, buscarPostulacion, buscando, errorBusqueda }) {
  const [wa, setWa] = useState("");
  const [msg, setMsg] = useState(null); // {texto, error}
  const [espera, setEspera] = useState(0);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const pedirLink = async (e) => {
    e.preventDefault();
    if (wa.length !== 10 && wa.length !== 11) { setMsg({ texto: "Escribe tu celular de 10 u 11 dígitos.", error: true }); return; }
    setEnviando(true);
    const telefono = normalizarTelefono(wa, "México");
    await registrarEvento("link_solicitado", { datos: { telefono } });
    try {
      // La postulación en curso más reciente de ese número; genera un link nuevo e invalida el anterior
      const { data } = await sb.from("leads").select("id,nombre,telefono,codigo_postulacion,origen,etapa")
        .eq("telefono", telefono).in("etapa", ["Propuesta Aceptada", "Docs Parciales"]).order("created_at", { ascending: false }).limit(1);
      const l = data && data[0];
      if (l) {
        const token = generarToken();
        await sb.from("leads").update({ token_link: token, token_vence: new Date(Date.now() + 7 * 86400000).toISOString() }).eq("id", l.id);
        enviarLinkDocumentos({ lead_id: l.id, nombre: l.nombre, telefono: l.telefono, codigo_postulacion: l.codigo_postulacion, campana_nombre: (l.origen || "").replace("Campaña: ", ""), token });
      }
    } catch (_) {}
    setEnviando(false);
    // Mismo aviso exista o no la postulación: no revela si el número está registrado
    setMsg({ texto: "Si tu número tiene una postulación en curso, el link te llega en un minuto.", error: false });
    setEspera(60);
  };

  const textoBoton = enviando ? "Enviando…" : espera > 0 ? "Reenviar en 0:" + String(espera).padStart(2, "0") : "Enviarme mi link";

  return (
    <div className="portal">
      <header className="p-top"><span className="bt-logo" role="img" aria-label="Bigticket" /></header>
      <main className="p-body p-body--narrow">
        <h1 className="p-h center">Selecciona tu operación</h1>
        <p className="p-muted center">¿En qué país trabajarás?</p>

        <div className="p-countries">
          <div className="p-country is-off" aria-disabled="true">
            <span className="flag flag--cl" aria-hidden="true" />
            <strong>Chile</strong>
            <small>Postulaciones cerradas por ahora</small>
          </div>
          <button type="button" className="p-country is-on" aria-pressed="true" onClick={onMexico}>
            <span className="flag flag--mx" aria-hidden="true"><i /><i /><i /></span>
            <strong>México</strong>
            <small className="p-sel">Seleccionado</small>
          </button>
        </div>

        <section className="p-card" aria-labelledby="t-estado">
          <h2 className="p-card__t" id="t-estado">🔍 Consultar estado de postulación</h2>
          <p className="p-muted">Ingresa tu correo y RUT (Chile) o CURP (México)</p>
          <form className="p-estado" noValidate onSubmit={e => { e.preventDefault(); buscarPostulacion(); }}>
            <input className="p-in" type="email" autoComplete="email" placeholder="Tu correo electrónico" aria-label="Correo electrónico"
              value={busqCorreo} onChange={e => setBusqCorreo(e.target.value)} />
            <div className="p-row">
              <input className="p-in" autoCapitalize="characters" placeholder="RUT (ej: 12345678K) o CURP" aria-label="RUT o CURP"
                value={busqDoc} onChange={e => setBusqDoc(e.target.value.toUpperCase())} />
              <button type="submit" className="p-mini p-mini--o" disabled={buscando}>{buscando ? "…" : "Consultar"}</button>
            </div>
            {errorBusqueda && <p className="p-msg is-error" role="alert">{errorBusqueda}</p>}
          </form>
        </section>

        <section className="p-card p-card--blue" aria-labelledby="t-continuar">
          <h2 className="p-card__t" id="t-continuar">📋 Continúa tu proceso</h2>
          <p className="p-muted">¿Ya empezaste tu postulación? Escribe tu WhatsApp y te enviamos al instante un link para continuar donde te quedaste.</p>
          <form noValidate onSubmit={pedirLink}>
            <div className="p-phone">
              <span>MX +52</span>
              <input className={"p-in" + (msg?.error ? " is-error" : "")} type="tel" inputMode="numeric" maxLength={11}
                autoComplete="tel-national" placeholder="Celular de 10 u 11 dígitos" aria-label="Teléfono WhatsApp" aria-describedby="msg-link"
                value={wa} onChange={e => { setWa(e.target.value.replace(/\D/g, "").slice(0, 11)); if (msg?.error) setMsg(null); }} />
            </div>
            <button type="submit" className="p-btn p-btn--navy" disabled={enviando || espera > 0}>{textoBoton}</button>
            {msg && <p className={"p-msg" + (msg.error ? " is-error" : "")} id="msg-link" role="status">{msg.texto}</p>}
          </form>
        </section>
      </main>
    </div>
  );
}

// ─── Pantalla 2 · Campañas activas ────────────────────────────────────────────
function ViewCampanasNuevo({ campaigns, loading, onCambiar, onFicha }) {
  useEffect(() => { registrarEvento("campanas_vista"); }, []);
  return (
    <div className="portal">
      <header className="p-top">
        <span className="p-logo">
          <span className="bt-logo" role="img" aria-label="Bigticket" />
          <span className="p-logo__t">— Portal terceros</span>
        </span>
        <span className="p-pills">
          <span className="p-pill">México</span>
          <button type="button" className="p-pill p-pill--out" onClick={onCambiar}>Cambiar</button>
        </span>
      </header>
      <main className="p-body">
        <h1 className="p-h">Campañas activas</h1>
        <p className="p-muted">Selecciona una campaña para ver los detalles y postular</p>
        {loading ? <p className="p-empty">Cargando campañas…</p> :
          campaigns.length === 0 ? <p className="p-empty">No hay campañas activas por ahora. Vuelve pronto.</p> :
          <div className="p-grid3" aria-live="polite">
            {campaigns.map(c => {
              const d = diasParaCierre(c.fecha_fin);
              return (
                <article key={c.id} className="p-card p-camp">
                  <div className="p-camp__h">
                    <h2 className="p-camp__name">{c.nombre}</h2>
                    {d !== null && <span className="p-days">{textoDias(d)}</span>}
                  </div>
                  <div>{[c.vehiculo, c.volumen_m3, c.zona, c.disponibilidad].filter(Boolean).map((t, i) => <span key={i} className="p-chip">{t}</span>)}</div>
                  {c.fecha_fin ? <p className="p-close">Cierra el {c.fecha_fin}</p> : <div style={{ height: 14 }} />}
                  <button type="button" className="p-btn" onClick={() => onFicha(c)}>Ver detalles y postular</button>
                </article>
              );
            })}
          </div>}
      </main>
    </div>
  );
}

// ─── Pantalla 3 · Oferta y propuesta (paso 1 de 3) ────────────────────────────
function ViewFichaNueva({ camp, sesion, onVolver, onAceptar, onLeadActualizado }) {
  const [dudasAbierto, setDudasAbierto] = useState(false);
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const [dudasOk, setDudasOk] = useState(false);
  const [dNombre, setDNombre] = useState("");
  const [dTel, setDTel] = useState("");
  const [dPregunta, setDPregunta] = useState("");
  const [dPriv, setDPriv] = useState(false);
  const [dError, setDError] = useState(null); // {campo, texto}
  const [dEnviando, setDEnviando] = useState(false);
  const lead = sesion?.lead || null;
  const respuesta = sesion?.respuesta || null;

  useEffect(() => { window.scrollTo(0, 0); registrarEvento("ficha_vista", { campana_id: camp.id, lead_id: lead?.id || null }); }, [camp.id]);

  const d = diasParaCierre(camp.fecha_fin);
  const detalles = [
    ["Tipo de vehículo", camp.vehiculo],
    ["Volumen del vehículo", camp.volumen_m3],
    ["Cantidad requerida", camp.cantidad ? `${camp.cantidad} vehículos` : null],
    ["Zona de reparto", camp.zona],
    ["Facturación", camp.factura],
    ["Modalidad de pago", camp.modalidad_pago],
    ["Disponibilidad", camp.disponibilidad],
    ["Experiencia requerida", camp.experiencia_anios != null ? `${camp.experiencia_anios} año(s)` : null],
    ["Cierre", camp.fecha_fin ? `${camp.fecha_fin}${d !== null ? ` (${textoDias(d)})` : ""}` : null],
  ].filter(r => r[1]);

  const condiciones = [
    ["📍 Dirección CEDIS", camp.propuesta_cedis],
    ["🕒 Horario", camp.propuesta_horario],
    ["📦 Entregas estimadas", camp.propuesta_entregas],
    ["↩️ Devolución", camp.propuesta_devolucion],
  ].filter(r => r[1]);

  const tarifas = (Array.isArray(camp.propuesta_tarifas) ? camp.propuesta_tarifas : [])
    .map(t => ({ nombre: t.categoria, valores: RANGOS_TARIFA.map(([k]) => numeroTarifa(t.tramos?.[k])) }))
    .filter(t => t.nombre && t.valores.some(v => v > 0));

  const requisitos = (camp.propuesta_requisitos || "").split("\n").map(s => s.trim()).filter(Boolean);
  const beneficios = (camp.propuesta_beneficios || "").split("\n").map(s => s.trim()).filter(Boolean);
  const ofrecemos = beneficios.length ? beneficios : BENEFICIOS_DEFAULT;

  const aceptar = () => {
    const aceptacion = { campana: camp.id, version: camp.propuesta_version || 1, fecha: new Date().toISOString() };
    guardarSesionJSON("bt_aceptacion", aceptacion);
    registrarEvento("propuesta_aceptada", { campana_id: camp.id, lead_id: lead?.id || null, datos: aceptacion });
    onAceptar(aceptacion);
  };

  const abrirDudas = () => {
    setDudasOk(false); setDError(null); setDudasAbierto(true);
    registrarEvento("dudas_abierto", { campana_id: camp.id, lead_id: lead?.id || null });
  };

  const enviarDuda = async (e) => {
    e.preventDefault();
    const nombre = dNombre.trim();
    const pregunta = dPregunta.trim();
    if (!lead && !nombre) return setDError({ campo: "nombre", texto: "Escribe tu nombre." });
    if (!lead && dTel.length !== 10 && dTel.length !== 11) return setDError({ campo: "tel", texto: "Escribe tu celular de 10 u 11 dígitos." });
    if (pregunta.length < 5) return setDError({ campo: "pregunta", texto: "Escribe tu pregunta." });
    if (!lead && !dPriv) return setDError({ campo: "priv", texto: "Acepta el aviso de privacidad para enviar tu pregunta." });
    setDError(null);
    setDEnviando(true);
    try {
      const ahora = new Date().toISOString();
      const fechaTxt = new Date().toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
      // Junta la pregunta nueva con las anteriores (y su respuesta), para no perder historial
      const juntar = (prev, resp) => {
        if (!prev || !prev.trim()) return pregunta;
        let t = prev.trim();
        if (resp && resp.trim()) t += `\n↳ Respuesta: ${resp.trim()}`;
        return `${t}\n\n[${fechaTxt}] ${pregunta}`;
      };
      let leadId = lead?.id || null;
      let leadNombre = lead?.nombre || nombre;
      let leadTel = lead?.telefono || normalizarTelefono(dTel, "México");
      if (lead) {
        const { data: actual } = await sb.from("leads").select("preguntas_prospecto,respuesta_analista_preguntas").eq("id", lead.id).single();
        const { error } = await sb.from("leads").update({
          preguntas_prospecto: juntar(actual?.preguntas_prospecto, actual?.respuesta_analista_preguntas),
          preguntas_prospecto_fecha: ahora, respuesta_analista_preguntas: null, respuesta_analista_fecha: null,
          ultima_actividad_at: ahora, updated_at: ahora,
        }).eq("id", lead.id);
        if (error) throw error;
      } else {
        // Sin lead: se busca por WhatsApp y campaña; si no existe, nace en "Nuevo Lead"
        const { data: previos } = await sb.from("leads").select("id,preguntas_prospecto,respuesta_analista_preguntas")
          .eq("telefono", leadTel).eq("campana_id", camp.id).order("created_at", { ascending: false }).limit(1);
        const previo = previos && previos[0];
        if (previo) {
          leadId = previo.id;
          const { error } = await sb.from("leads").update({
            nombre, preguntas_prospecto: juntar(previo.preguntas_prospecto, previo.respuesta_analista_preguntas),
            preguntas_prospecto_fecha: ahora, respuesta_analista_preguntas: null, respuesta_analista_fecha: null,
            privacidad_aceptada_at: ahora, ultima_actividad_at: ahora, updated_at: ahora,
          }).eq("id", previo.id);
          if (error) throw error;
        } else {
          const { data: nuevo, error } = await sb.from("leads").insert({
            nombre, telefono: leadTel, pais: "México", canal: leerCanalSesion(),
            etapa: "Nuevo Lead", origen: `Campaña: ${camp.nombre}`, campana_id: camp.id,
            tipo_postulacion: "campaña", codigo_postulacion: generarCodigoPostulacion(),
            preguntas_prospecto: pregunta, preguntas_prospecto_fecha: ahora,
            privacidad_aceptada_at: ahora, ultima_actividad_at: ahora,
            token_link: generarToken(), token_vence: new Date(Date.now() + 7 * 86400000).toISOString(),
          }).select("id").single();
          if (error) throw error;
          leadId = nuevo.id;
        }
        // Nombre y WhatsApp quedan para precargar el paso 2
        guardarSesionJSON("bt_contacto", { nombre, whatsapp: dTel, lead_id: leadId });
      }
      registrarEvento("pregunta_enviada", { campana_id: camp.id, lead_id: leadId });
      // Aviso por correo al equipo (Jorge Arellano y Gabriela Aguirre): apagado mientras se prueba
      if (AVISOS_FLUJO_NUEVO) {
        fetch("https://bigticket2026.app.n8n.cloud/webhook/notificacion-pregunta-lead", {
          method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead_id: leadId, nombre: leadNombre, telefono: leadTel, pais: "México", campana_nombre: camp.nombre, preguntas: pregunta }),
        }).catch(() => {});
      }
      onLeadActualizado && onLeadActualizado();
      setDPregunta("");
      setDudasOk(true);
    } catch (err) {
      setDError({ campo: null, texto: "No pudimos enviar tu pregunta. Inténtalo de nuevo." });
    }
    setDEnviando(false);
  };

  return (
    <div className="portal">
      <header className="p-sub">
        <button type="button" className="p-back" onClick={onVolver}>← Volver</button>
        <span>{camp.nombre}</span>
      </header>

      <main className="p-body p-body--ficha">
        <Progreso paso={1} texto="Conoce la oferta" />

        {respuesta && (
          <section className="p-card p-card--blue p-respuesta">
            <h2 className="p-card__t">💬 Biggy respondió tu pregunta</h2>
            <p className="p-muted p-quote">“{respuesta.pregunta}”</p>
            <p className="p-answer">{respuesta.texto}</p>
            <p className="p-muted" style={{ marginTop: 8 }}>¿Todo claro? Toca “Acepto y quiero postular” aquí abajo.</p>
          </section>
        )}

        <section className="p-card">
          <h2 className="p-card__t">Detalles de la campaña</h2>
          <dl className="p-dl">
            {detalles.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {camp.descripcion && <p className="p-desc"><strong>Descripción</strong><br />{camp.descripcion}</p>}
        </section>

        <section className="p-card">
          <h2 className="p-prop__t">Propuesta económica</h2>
          {!camp.propuesta_cedis && tarifas.length === 0 ? (
            <p className="p-muted">La propuesta de esta campaña aún no está cargada. Puedes enviarnos tus dudas.</p>
          ) : (<>
            {condiciones.length > 0 && <>
              <h3 className="p-sec">Condiciones generales de la operación</h3>
              <div className="p-cond">{condiciones.map(([k, v]) => <div key={k}>{k}<b>{v}</b></div>)}</div>
            </>}

            {tarifas.length > 0 && <>
              <h3 className="p-sec">Tarifas por jornada</h3>
              <div className="p-tw" tabIndex={0} role="region" aria-label="Tarifas por jornada">
                <table className="p-table">
                  <thead><tr><th scope="col">Categoría</th>{RANGOS_TARIFA.map(([k, l]) => <th key={k} scope="col">{l}</th>)}</tr></thead>
                  <tbody>{tarifas.map(t => (
                    <tr key={t.nombre}><td>{t.nombre}</td>{t.valores.map((v, i) => <td key={i}>{v > 0 ? "$ " + v.toLocaleString("es-MX") : "—"}</td>)}</tr>
                  ))}</tbody>
                </table>
              </div>
              <p className="p-foot">*Valores netos + IVA. {textoAuxiliares(camp.propuesta_auxiliar)}</p>
            </>}

            <h3 className="p-sec">Nivel de servicio</h3>
            <div className="p-sla">
              <div>Mínimo exigido<b>{camp.propuesta_ns_minimo || "99.00%"}</b></div>
              <div className="is-top">Excelente 🏆<b>{camp.propuesta_ns_excelente || "99.50% – 100%"}</b><small>Premio: {camp.propuesta_ns_premio || "5% sobre tarifa diaria"}</small></div>
            </div>
            <p className="p-warn">⚠️ <strong>Castigo:</strong> Las rutas que posean un nivel de domicilios visitados inferior al 99,5% y un nivel de servicio inferior al 95%, tendrán un castigo del {camp.propuesta_ns_castigo || "3% sobre la tarifa base del viaje"}.</p>

            <h3 className="p-sec">Condiciones de pago</h3>
            <ul className="p-list">
              <li>Pago semanal cada viernes</li>
              <li>Transferencia bancaria, previa emisión de CFDI</li>
              {camp.propuesta_semana_retenida && <li className="is-hl">Semana retenida al inicio como garantía</li>}
              <li>Vigencia del contrato: {camp.propuesta_vigencia || "12 meses"}, condicionado al cumplimiento de los niveles de servicio</li>
            </ul>

            {requisitos.length > 0 && <>
              <h3 className="p-sec">Requisitos del prestador</h3>
              <ul className="p-list">{requisitos.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </>}

            <div className="p-offer">
              <strong>¿Qué te ofrecemos?</strong><br />
              {ofrecemos.map((b, i) => <span key={i}>{b}</span>)}
            </div>

            {camp.propuesta_notas && <p className="p-note"><strong>📌 Nota:</strong> {camp.propuesta_notas}</p>}
          </>)}
        </section>
      </main>

      <div className="p-sticky">
        <button type="button" className="p-btn" onClick={aceptar}>Acepto y quiero postular</button>
        <button type="button" className="p-btn p-btn--ghost" onClick={abrirDudas}>Tengo dudas</button>
        <p className="p-micro">Al aceptar respondes 3 preguntas y completas tus datos.</p>
      </div>

      <Ventana abierto={dudasAbierto} onCerrar={() => setDudasAbierto(false)} className="p-dlg" labelledBy="t-dudas">
        {!dudasOk ? (
          <div>
            <h2 className="p-dlg__t" id="t-dudas">¿Tienes dudas?</h2>
            <p className="p-muted">Escríbenos tu pregunta sobre {camp.nombre} y te respondemos por WhatsApp.</p>
            <form noValidate onSubmit={enviarDuda}>
              {!lead && <>
                <div className="p-field">
                  <label htmlFor="in-nombre">Nombre(s) *</label>
                  <input className={"p-in" + (dError?.campo === "nombre" ? " is-error" : "")} id="in-nombre" autoComplete="given-name" placeholder="Tu nombre"
                    value={dNombre} onChange={e => { setDNombre(e.target.value); setDError(null); }} />
                </div>
                <div className="p-field">
                  <label htmlFor="in-tel">Teléfono WhatsApp *</label>
                  <div className="p-phone"><span>MX +52</span>
                    <input className={"p-in" + (dError?.campo === "tel" ? " is-error" : "")} id="in-tel" type="tel" inputMode="numeric" maxLength={11}
                      autoComplete="tel-national" placeholder="Celular de 10 u 11 dígitos"
                      value={dTel} onChange={e => { setDTel(e.target.value.replace(/\D/g, "").slice(0, 11)); setDError(null); }} />
                  </div>
                </div>
              </>}
              <div className="p-field">
                <label htmlFor="in-pregunta">Tu pregunta *</label>
                <textarea className={"p-in" + (dError?.campo === "pregunta" ? " is-error" : "")} id="in-pregunta" rows={3} maxLength={500}
                  placeholder="Ej: ¿El pago incluye combustible?" value={dPregunta} onChange={e => { setDPregunta(e.target.value); setDError(null); }} />
              </div>
              {!lead && (
                <label className="p-check">
                  <input type="checkbox" checked={dPriv} onChange={e => { setDPriv(e.target.checked); setDError(null); }} aria-required="true" />
                  <span>Acepto que Bigticket use estos datos y documentos para evaluar mi alta como transportista y contactarme. Ver <a className="p-link" href="#" onClick={e => { e.preventDefault(); setAvisoAbierto(true); }}>Aviso de privacidad</a>. *</span>
                </label>
              )}
              {dError && <p className="p-msg is-error" role="alert">{dError.texto}</p>}
              <button type="submit" className="p-btn" disabled={dEnviando}>{dEnviando ? "Enviando…" : "Enviar pregunta"}</button>
              <button type="button" className="p-btn p-btn--ghost" onClick={() => setDudasAbierto(false)}>Seguir viendo la oferta</button>
            </form>
          </div>
        ) : (
          <div className="p-dlg__ok">
            <div className="p-ic" aria-hidden="true">✓</div>
            <h2 className="p-dlg__t p-dlg__t--ok">¡Recibimos tu pregunta!</h2>
            <p className="p-muted">Te respondemos por WhatsApp. Mientras tanto, puedes seguir revisando la oferta.</p>
            <button type="button" className="p-btn" onClick={() => setDudasAbierto(false)}>Seguir viendo la oferta</button>
          </div>
        )}
      </Ventana>

      <VentanaAvisoPrivacidad abierto={avisoAbierto} onCerrar={() => setAvisoAbierto(false)} />
    </div>
  );
}

// ─── Pasos 2 y 3, Listo y otra campaña (flujo nuevo) ──────────────────────────
const cssPortalPasos = `
.portal [hidden]{display:none!important;}
.p-accepted{margin:0 0 14px;padding:10px 14px;font-size:13px;font-weight:600;color:var(--pg);background:#E3F3EA;border-radius:12px;}
.p-card__t--2{margin:20px 0 12px;}
.p-card__sub{margin:0 0 12px;}
.p-q{min-width:0;margin:14px 0 0;padding:0;border:0;}
.p-q legend{padding:0;margin-bottom:4px;font-size:13px;color:#3A4250;}
.p-opt{display:flex;align-items:center;gap:10px;margin-top:6px;padding:10px 12px;cursor:pointer;background:#fff;border:1px solid var(--pl);border-radius:9px;}
.p-opt.is-sel{border-color:var(--pn);background:#F7F9FD;}
.portal .p-opt input,.portal .p-check input{width:auto;flex:none;accent-color:var(--pn);}
.p-q--const{margin-top:18px;}
.p-q--const legend{margin-bottom:0;font-weight:700;}
.p-seg2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;}
.p-seg2__o{position:relative;display:block;padding:10px 12px;cursor:pointer;font-size:13px;background:#fff;border:1.5px solid var(--pl);border-radius:10px;}
.p-seg2__o input{position:absolute;opacity:0;pointer-events:none;}
.p-seg2__o small{display:block;font-size:11px;color:var(--pm);}
.p-seg2__o.is-sel{border-color:var(--pn);background:#EEF3FD;}
.p-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;}
.p-lab{font-size:12.5px;font-weight:500;color:#3A4250;}
.portal .p-in.is-lock{color:#3A4250;background:#F0F2F6;}
.portal .p-in.is-pre{background:#F5F8FD;}
.p-hint{font-size:11.5px;font-weight:400;color:var(--pm);}
.p-err{font-size:11.5px;color:var(--pe);}
.p-q .p-err{display:block;margin-top:6px;}
.p-tagp{margin-left:6px;padding:1px 6px;vertical-align:1px;font-size:10px;font-weight:700;color:var(--pg);background:#E3F3EA;border-radius:5px;}
.p-info{display:flex;align-items:center;gap:8px;margin:14px 0 0;font-size:13px;color:var(--pm);}
.p-i{display:grid;place-items:center;flex:none;width:20px;height:20px;font:italic 700 12px/1 Georgia,"Times New Roman",serif;color:#fff;background:var(--pn);border-radius:50%;}
.p-priv .p-err{display:block;margin-top:8px;}
.p-actions .p-msg,.p-form-msg{text-align:center;}
/* Pantalla 4B y 6 */
.p-done{padding:30px 20px;text-align:center;}
.p-done .p-ic{margin:0 auto 12px;}
.p-done__t{margin:0 0 4px;font-size:19px;font-weight:700;line-height:1.3;color:var(--pg);}
.p-done > .p-muted,.p-done__msg .p-muted{font-size:14px;}
.p-done__box{text-align:left;}
.p-done__box strong{color:var(--pi);}
.p-done__otra{margin-top:16px;text-align:left;}
.p-done__otra .p-muted{margin:0;}
.p-done__otra strong{color:var(--pi);}
.p-done__otra .p-btn{margin-top:10px;}
/* Pantalla 5 */
.p-card--row{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;}
.p-mini--txt{padding:2px 6px;border-color:transparent;text-decoration:underline;background:transparent;}
.p-docs__h{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;}
.p-docs__h .p-card__t{margin:0;}
.p-docs__h + .p-muted{margin:6px 0 2px;}
.p-count{padding:5px 10px;font-size:12.5px;font-weight:600;color:#B5520B;background:#FFF4EA;border-radius:8px;}
.p-count.is-ok{color:var(--pg);background:#E3F3EA;}
.p-doc{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:8px;padding:10px 12px;background:#fff;border:1px solid var(--pl);border-radius:10px;}
.p-doc__n{flex:1 1 180px;}
.p-doc__t{display:block;font-size:13px;font-weight:600;}
.p-doc__h{display:block;font-size:11.5px;color:var(--pm);word-break:break-all;}
.p-doc__acts{display:flex;flex-wrap:wrap;gap:6px;}
.p-doc__ok{display:flex;align-items:center;gap:4px;}
.p-ok{font-size:12px;font-weight:700;color:var(--pg);}
.p-doc .p-err{flex-basis:100%;}
.p-doc.is-busy{opacity:.6;pointer-events:none;}
.p-check--mt{margin-top:14px;font-size:13px;}
.p-licencia{margin-top:12px;max-width:320px;}
.p-card--warn{background:#FFF4EA;border-color:#FBD7B7;}
.p-card--warn .p-hint{display:block;margin:8px 0 0 26px;}
.p-actions--2{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;margin-top:14px;}
.p-actions--2 .p-btn{margin-top:0;}
.p-actions--2 .p-btn:disabled{opacity:1;background:#F7C39B;border-color:#F7C39B;}
.p-toast{position:fixed;left:50%;bottom:20px;z-index:5;transform:translateX(-50%);width:max-content;max-width:min(88vw,420px);padding:10px 14px;text-align:center;font-size:12.5px;color:#fff;background:var(--pn);border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.2);}
@container (max-width:520px){.p-grid2{grid-template-columns:1fr;}}
`;

// Documentos según la constitución. Todos son obligatorios.
const AYUDA_INE = "Foto sobre superficie oscura, sin flash, con las 4 esquinas visibles";
const DOCS_POR_TIPO = {
  fisica: [
    { tipo: "ine_frente", titulo: "INE (frente) *", ayuda: AYUDA_INE },
    { tipo: "ine_reverso", titulo: "INE (reverso) *", ayuda: AYUDA_INE },
    { tipo: "curp", titulo: "CURP *", ayuda: "¿No la tienes? Descárgala gratis en gob.mx/curp" },
    { tipo: "rfc", titulo: "RFC (Constancia de Situación Fiscal) *", ayuda: "Descárgala en el portal del SAT con tu RFC y contraseña o e.firma" },
  ],
  moral: [
    { tipo: "ine_frente", titulo: "INE del representante legal (frente) *", ayuda: AYUDA_INE },
    { tipo: "ine_reverso", titulo: "INE del representante legal (reverso) *", ayuda: AYUDA_INE },
    { tipo: "curp", titulo: "CURP del representante legal *", ayuda: "¿No la tienes? Descárgala gratis en gob.mx/curp" },
    { tipo: "rfc_representante", titulo: "RFC del Representante legal *", ayuda: "Constancia de Situación Fiscal del representante, descargable en el portal del SAT" },
    { tipo: "rfc_empresa", titulo: "RFC de la empresa *", ayuda: "Constancia de Situación Fiscal de la empresa, descargable en el portal del SAT" },
    { tipo: "acta", titulo: "Acta constitutiva *", ayuda: "Documento completo de la empresa, en PDF o fotos legibles" },
  ],
};
const DOC_LICENCIA = { tipo: "licencia", titulo: "Licencia de conducir *", ayuda: "Vigente. Foto del frente, legible y sin reflejos" };
// Columnas que ya lee Certificación (formulario anterior): se siguen llenando
const DOC_URL_LEGADO = { ine_frente: "url_ine", curp: "url_curp", rfc: "url_rfc", licencia: "url_licencia" };
const MAX_MB_DOC = 10;

const REGLAS_PORTAL = {
  texto: { ok: v => v.length > 0, msg: "Completa este campo." },
  curp: { ok: v => /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(v), msg: "Revisa la CURP: son 18 caracteres." },
  rfc: { ok: v => /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/.test(v), msg: "Revisa el RFC: son 13 caracteres." },
  rfcEmpresa: { ok: v => /^[A-ZÑ&]{3}\d{6}[A-Z0-9]{3}$/.test(v), msg: "Revisa el RFC: son 12 caracteres." },
  tel: { ok: v => /^\d{10,11}$/.test(v), msg: "Escribe tu celular de 10 u 11 dígitos." },
  correo: { ok: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), msg: "Escribe un correo válido." },
  entero: { ok: v => /^[1-9]\d{0,2}$/.test(v), msg: "Indica cuántos vehículos presentarás." },
};
const soloDigitos = (v, n) => String(v || "").replace(/\D/g, "").slice(0, n);
const soloClave = (v, n) => String(v || "").toUpperCase().replace(/[^A-ZÑ&0-9]/g, "").slice(0, n);
// Número local a partir del guardado (+521 + 10 dígitos, o +52 + 11 dígitos)
const diezDigitos = tel => {
  const d = String(tel || "").replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("521")) return d.slice(3);
  if ((d.length === 12 || d.length === 13) && d.startsWith("52")) return d.slice(2);
  return d.slice(-11);
};
const svcDe = c => c?.codigo_svc || ((c?.nombre || "").match(/\b([A-Z]{2,5}\d{1,3})\b/) || [])[1] || c?.nombre || "";
const localidadDe = c => [c?.codigo_svc, c?.zona].filter(Boolean).join(" | ") || c?.nombre || "";

async function cargarPreguntasCampana(campId) {
  const { data } = await sb.from("campana_variables").select("*").eq("campana_id", campId).order("orden");
  return (data || []).map(v => ({ ...v, opciones: typeof v.opciones === "string" ? JSON.parse(v.opciones) : (v.opciones || []) }));
}
function opcionesPregunta(v) {
  if (v.tipo === "sino") return [{ valor: "si", label: "Sí" }, { valor: "no", label: "No" }];
  return (v.opciones || []).map(o => ({ valor: o.valor, label: o.valor }));
}
async function registrarCambioEtapa(leadId, anterior, nueva) {
  if (!leadId || anterior === nueva) return;
  try { await sb.from("lead_historial").insert({ lead_id: leadId, etapa_anterior: anterior || null, etapa_nueva: nueva }); } catch (_) {}
}
async function guardarRespuestasDetalle(leadId, camp, vars, resp) {
  if (!vars.length) return;
  const filas = vars.filter(v => resp[v.id] != null && resp[v.id] !== "").map(v => {
    const r = String(resp[v.id]);
    const opts = v.opciones || [];
    let puntaje = 0;
    if (v.tipo === "sino") puntaje = r === "si" ? (opts[0]?.puntos || 0) : 0;
    else if (v.tipo === "escala" || v.tipo === "seleccion") puntaje = opts.find(o => o.valor === r)?.puntos || 0;
    return { lead_id: leadId, campana_id: camp.id, campana_nombre: camp.nombre, pregunta_id: v.id, pregunta: v.pregunta,
      tipo_pregunta: v.tipo, respuesta: r, puntaje, puntaje_maximo: Math.max(0, ...opts.map(o => o.puntos || 0)) };
  });
  try { if (filas.length) await sb.from("lead_respuestas").insert(filas); } catch (_) {}
}

// Preguntas de la campaña, como radios del diseño nuevo
function PreguntaPortal({ v, legend, value, onChange, extra, error }) {
  const opts = [...opcionesPregunta(v), ...(extra || [])];
  return (
    <fieldset className="p-q">
      <legend>{legend || v.pregunta}</legend>
      {opts.map(o => (
        <label key={o.valor} className={"p-opt" + (value === o.valor ? " is-sel" : "")}>
          <input type="radio" name={"q-" + v.id} value={o.valor} checked={value === o.valor} onChange={() => onChange(o.valor)} />{o.label}
        </label>
      ))}
      {error && <span className="p-err">{error}</span>}
    </fieldset>
  );
}

function CampoPortal({ id, label, pre, lock, error, hint, children }) {
  return (
    <div className="p-field">
      {label != null && <label htmlFor={id}>{label}{pre && <span className="p-tagp">Precargado</span>}</label>}
      {children}
      {hint && <span className="p-hint">{hint}</span>}
      {error && <span className="p-err">{error}</span>}
    </div>
  );
}

function TelPortal({ id, value, onChange, error, pre, onBlur }) {
  return (
    <div className="p-phone"><span>MX +52</span>
      <input className={"p-in" + (pre ? " is-pre" : "") + (error ? " is-error" : "")} id={id} type="tel" inputMode="numeric" maxLength={11}
        autoComplete="tel-national" placeholder="Celular de 10 u 11 dígitos" value={value} onBlur={onBlur}
        onChange={e => onChange(soloDigitos(e.target.value, 11))} />
    </div>
  );
}

function scrollAlPrimerError() {
  setTimeout(() => {
    const el = document.querySelector(".portal .p-err");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const inp = document.querySelector(".portal .is-error");
    if (inp) try { inp.focus({ preventScroll: true }); } catch (_) {}
  }, 50);
}

// ─── Pantalla 4 · Preguntas y datos (paso 2 de 3) y cierre 4B ─────────────────
function ViewPaso2Nuevo({ camp, aceptacion, onVolver, onIrADocumentos }) {
  const [vars, setVars] = useState(null);
  const [resp, setResp] = useState({});
  const [constitucion, setConstitucion] = useState("");
  const contacto = leerSesionJSON("bt_contacto") || {};
  const [f, setF] = useState({ nombres: contacto.nombre || "", apellidos: "", curp: "", tel: soloDigitos(contacto.whatsapp, 11), correo: "",
    razon: "", rfcEmp: "", mNombres: "", mApellidos: "", mCurp: "", mTel: "", mCorreo: "", nNombres: contacto.nombre || "", nTel: soloDigitos(contacto.whatsapp, 11) });
  const [priv, setPriv] = useState(false);
  const [errores, setErrores] = useState({});
  const [msgEnvio, setMsgEnvio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cierre, setCierre] = useState(null); // "no" | "conductor"
  const [avisoAbierto, setAvisoAbierto] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    cargarPreguntasCampana(camp.id).then(setVars);
    registrarEvento("paso2_visto", { campana_id: camp.id });
  }, [camp.id]);

  const lista = vars || [];
  const vTipo = lista.find(v => v.variable === "Tipo de vehículo");
  const vFactura = lista.find(v => v.variable === "Facturación");
  const sinUnidad = vTipo && resp[vTipo.id] === "sin_unidad";
  const camino = sinUnidad ? "conductor" : vFactura ? (resp[vFactura.id] || null) : "si";
  const corto = camino === "conductor" || camino === "no";
  const svc = svcDe(camp);
  const localidad = localidadDe(camp);

  const upd = (k, v) => { setF(p => ({ ...p, [k]: v })); setErrores(e => ({ ...e, [k]: null })); };
  const responder = (v, valor) => { setResp(r => ({ ...r, [v.id]: valor })); setErrores(e => ({ ...e, ["q" + v.id]: null })); };
  const legendDe = v => v.variable === "Zona de reparto" && !/[A-Z]{2,5}\d/.test(v.pregunta || "") ? `¿Tienes unidad disponible para cargar en ${svc}?` : v.pregunta;
  const visibles = lista.filter(v => !sinUnidad || v === vTipo);

  function validar() {
    const e = {};
    visibles.forEach(v => { if (!resp[v.id]) e["q" + v.id] = "Elige una opción."; });
    if (camino === "si" && !constitucion) e.constitucion = "Elige una opción.";
    const chk = (k, regla) => { if (!REGLAS_PORTAL[regla].ok(String(f[k] || "").trim())) e[k] = REGLAS_PORTAL[regla].msg; };
    if (corto) { chk("nNombres", "texto"); chk("nTel", "tel"); }
    else if (camino === "si" && constitucion === "fisica") { chk("nombres", "texto"); chk("apellidos", "texto"); chk("curp", "curp"); chk("tel", "tel"); chk("correo", "correo"); }
    else if (camino === "si" && constitucion === "moral") { chk("razon", "texto"); chk("rfcEmp", "rfcEmpresa"); chk("mNombres", "texto"); chk("mApellidos", "texto"); chk("mCurp", "curp"); chk("mTel", "tel"); chk("mCorreo", "correo"); }
    if (!priv) e.priv = "Acepta el aviso de privacidad para continuar.";
    setErrores(e);
    if (Object.keys(e).length) scrollAlPrimerError();
    return !Object.keys(e).length;
  }

  const respuestasGuardar = () => {
    const r = {};
    visibles.forEach(v => { r[v.id] = resp[v.id]; });
    return r;
  };
  const textoTipo = () => (vTipo && resp[vTipo.id] && resp[vTipo.id] !== "sin_unidad") ? resp[vTipo.id] : null;
  const textoDisp = () => { const v = lista.find(x => x.variable === "Zona de reparto"); return v && !sinUnidad ? (resp[v.id] || null) : null; };
  const textoFact = () => vFactura && !sinUnidad ? (resp[vFactura.id] || null) : null;

  async function enviar(ev) {
    ev.preventDefault();
    setMsgEnvio("");
    if (!vars || !validar()) return;
    setEnviando(true);
    try {
      const ahora = new Date().toISOString();
      const r = respuestasGuardar();
      const visiblesVars = visibles;
      const score = calcScoreRespuestas(visiblesVars, r);
      const clasificacion = calcClasificacion(score, camp.score_max || 0);
      const comunes = {
        pais: "México", canal: leerCanalSesion(), origen: `Campaña: ${camp.nombre}`, campana_id: camp.id, tipo_postulacion: "campaña",
        region_estado: localidad, score, clasificacion, resp_tipo_unidad: sinUnidad ? "Sin unidad propia" : textoTipo(),
        resp_disponible: textoDisp(), resp_factura: textoFact(), privacidad_aceptada_at: ahora,
        propuesta_aceptada_at: aceptacion?.fecha || ahora, propuesta_version_aceptada: aceptacion?.version || camp.propuesta_version || 1,
        ultima_actividad_at: ahora, updated_at: ahora,
      };

      if (corto) {
        // CRM: "Postulante No Calificado" con su motivo, sin recordatorios. Una tarjeta por WhatsApp y campaña.
        const telefono = normalizarTelefono(f.nTel, "México");
        const motivo = camino === "conductor" ? "Conductor / ayudante" : "No factura";
        const { data: previos } = await sb.from("leads").select("id,etapa").eq("telefono", telefono).eq("campana_id", camp.id).order("created_at", { ascending: false }).limit(1);
        const previo = previos && previos[0];
        const datos = { ...comunes, nombre: f.nNombres.trim(), telefono, etapa: "Postulante No Calificado", motivo_no_calificado: motivo };
        let leadId;
        if (previo) {
          const { error } = await sb.from("leads").update(datos).eq("id", previo.id);
          if (error) throw error;
          leadId = previo.id;
          await registrarCambioEtapa(leadId, previo.etapa, datos.etapa);
        } else {
          const { data: nuevo, error } = await sb.from("leads").insert({ ...datos, codigo_postulacion: generarCodigoPostulacion() }).select("id").single();
          if (error) throw error;
          leadId = nuevo.id;
        }
        await guardarRespuestasDetalle(leadId, camp, visiblesVars, r);
        registrarEvento("paso2_no_calificado", { campana_id: camp.id, lead_id: leadId, datos: { motivo } });
        setCierre(camino);
        window.scrollTo(0, 0);
      } else {
        // CRM: "Propuesta Aceptada". Una tarjeta por CURP y campaña; si antes solo preguntó, se actualiza su tarjeta.
        const moral = constitucion === "moral";
        const p = moral
          ? { nombres: f.mNombres.trim(), apellidos: f.mApellidos.trim(), curp: f.mCurp, tel: f.mTel, correo: f.mCorreo.trim().toLowerCase() }
          : { nombres: f.nombres.trim(), apellidos: f.apellidos.trim(), curp: f.curp, tel: f.tel, correo: f.correo.trim().toLowerCase() };
        const telefono = normalizarTelefono(p.tel, "México");
        let previo = null;
        const { data: porCurp } = await sb.from("leads").select("id,etapa,codigo_postulacion").eq("curp", p.curp).eq("campana_id", camp.id).order("created_at", { ascending: false }).limit(1);
        previo = porCurp && porCurp[0];
        if (!previo) {
          const { data: porTel } = await sb.from("leads").select("id,etapa,codigo_postulacion").eq("telefono", telefono).eq("campana_id", camp.id).order("created_at", { ascending: false }).limit(1);
          previo = porTel && porTel[0];
        }
        const token = generarToken();
        const docsTotal = DOCS_POR_TIPO[moral ? "moral" : "fisica"].length;
        const codigo = previo?.codigo_postulacion || generarCodigoPostulacion();
        const datos = {
          ...comunes, nombre: `${p.nombres} ${p.apellidos}`.trim(), telefono, email: p.correo, curp: p.curp,
          empresa: moral ? f.razon.trim() : null, razon_social: moral ? f.razon.trim() : null, rfc_empresa: moral ? f.rfcEmp : null,
          constitucion, etapa: "Propuesta Aceptada", respuesta_propuesta: "si", motivo_no_calificado: null,
          token_link: token, token_vence: new Date(Date.now() + 7 * 86400000).toISOString(),
          docs_total: docsTotal, codigo_postulacion: codigo, wa_no_entregado: false,
        };
        let leadId;
        if (previo) {
          const { error } = await sb.from("leads").update(datos).eq("id", previo.id);
          if (error) throw error;
          leadId = previo.id;
          await registrarCambioEtapa(leadId, previo.etapa, datos.etapa);
        } else {
          const { data: nuevo, error } = await sb.from("leads").insert({ ...datos, docs_cargados: 0 }).select("id").single();
          if (error) throw error;
          leadId = nuevo.id;
          await registrarCambioEtapa(leadId, null, datos.etapa);
        }
        const { error: oe } = await sb.from("onboarding_terceros").upsert({
          pais: "México", lead_id: leadId, codigo_postulacion: codigo, puesto: "Propietario",
          tipos_vehiculo: textoTipo() ? [textoTipo()] : [], nombre: p.nombres, apellidos: p.apellidos, curp: p.curp,
          telefono, email: p.correo, localidad, constitucion, razon_social: moral ? f.razon.trim() : null,
          rfc_empresa: moral ? f.rfcEmp : null, acepta_privacidad: true, completado: false, updated_at: ahora,
        }, { onConflict: "codigo_postulacion" });
        if (oe) throw oe;
        try { await sb.from("postulaciones").insert({ campana_id: camp.id, lead_id: leadId, tipo: "campaña", canal: leerCanalSesion(), pais: "México", score_calculado: score, respuestas: r }); } catch (_) {}
        await guardarRespuestasDetalle(leadId, camp, visiblesVars, r);
        registrarEvento("paso2_enviado", { campana_id: camp.id, lead_id: leadId, datos: { constitucion } });
        // Link para volver a sus documentos por WhatsApp
        enviarLinkDocumentos({ lead_id: leadId, nombre: `${p.nombres} ${p.apellidos}`.trim(), telefono, codigo_postulacion: codigo, campana_nombre: camp.nombre, token });
        onIrADocumentos(token);
      }
    } catch (err) {
      setMsgEnvio("No pudimos guardar tus datos. Inténtalo de nuevo.");
    }
    setEnviando(false);
  }

  if (cierre) return (
    <div className="portal">
      <header className="p-sub"><span>Postular: {camp.nombre}</span></header>
      <main className="p-body p-body--narrow">
        <section className="p-card p-done">
          <div className="p-ic" aria-hidden="true">✓</div>
          <h1 className="p-done__t">¡Gracias! Guardamos tus datos</h1>
          <p className="p-muted">Gracias por tu interés en Bigticket.</p>
          {cierre === "conductor" && <p className="p-muted">Este registro es para dueños de unidad y empresas transportistas. Si trabajas como conductor o ayudante, la empresa transportista con la que trabajas te dará de alta en Certificación.</p>}
          {cierre === "no" && (
            <div className="p-card p-card--blue p-done__box">
              <h2 className="p-card__t">📍 Tu localidad de interés</h2>
              <p className="p-muted">{localidad}, registrada con tu postulación a {camp.nombre}.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );

  const E = errores;
  const inClass = (k, extra) => "p-in" + (extra ? " " + extra : "") + (E[k] ? " is-error" : "");
  return (
    <div className="portal">
      <header className="p-sub">
        <button type="button" className="p-back" onClick={onVolver}>← Volver</button>
        <span>Postular: {camp.nombre}</span>
      </header>
      <main className="p-body">
        <Progreso paso={2} texto="Preguntas y datos" />
        <p className="p-accepted">✓ Aceptaste la propuesta de {camp.nombre}</p>

        <form noValidate onSubmit={enviar}>
          <section className="p-card" style={{ marginTop: 0 }}>
            <h2 className="p-card__t">Completa tu perfil</h2>
            <p className="p-muted p-card__sub">Formulario para dueños de unidad y empresas transportistas.</p>
            {!vars ? <p className="p-muted">Cargando preguntas…</p> : visibles.map(v => (
              <PreguntaPortal key={v.id} v={v} legend={legendDe(v)} value={resp[v.id]} onChange={val => responder(v, val)} error={E["q" + v.id]}
                extra={v === vTipo ? [{ valor: "sin_unidad", label: "No tengo unidad propia (soy conductor o ayudante)" }] : null} />
            ))}
            {camino === "si" && (
              <fieldset className="p-q p-q--const">
                <legend>¿Cómo estás constituido? *</legend>
                <p className="p-muted">Esto define los documentos que necesitaremos.</p>
                <div className="p-seg2">
                  {[["fisica", "Persona física", "con actividad empresarial"], ["moral", "Persona moral", "sociedad constituida"]].map(([val, t, s]) => (
                    <label key={val} className={"p-seg2__o" + (constitucion === val ? " is-sel" : "")}>
                      <input type="radio" name="constitucion" value={val} checked={constitucion === val} onChange={() => { setConstitucion(val); setErrores(e => ({ ...e, constitucion: null })); }} />
                      <span><strong>{t}</strong><small>{s}</small></span>
                    </label>
                  ))}
                </div>
                {E.constitucion && <span className="p-err">{E.constitucion}</span>}
              </fieldset>
            )}
          </section>

          {camino === "si" && constitucion === "fisica" && (
            <section className="p-card">
              <h2 className="p-card__t">Datos personales</h2>
              <p className="p-muted p-card__sub">Persona física</p>
              <div className="p-grid2">
                <CampoPortal id="f-nombres" label="Nombre(s) *" error={E.nombres}><input className={inClass("nombres")} id="f-nombres" placeholder="Tu nombre" autoComplete="given-name" value={f.nombres} onChange={e => upd("nombres", e.target.value)} /></CampoPortal>
                <CampoPortal id="f-apellidos" label="Apellidos *" error={E.apellidos}><input className={inClass("apellidos")} id="f-apellidos" placeholder="Tus apellidos" autoComplete="family-name" value={f.apellidos} onChange={e => upd("apellidos", e.target.value)} /></CampoPortal>
                <CampoPortal id="f-curp" label="CURP *" error={E.curp} hint={`${f.curp.length}/18 caracteres`}><input className={inClass("curp")} id="f-curp" placeholder="Ej: ABCD123456HDFXXX00" maxLength={18} autoComplete="off" autoCapitalize="characters" value={f.curp} onChange={e => upd("curp", soloClave(e.target.value, 18))} /></CampoPortal>
                <CampoPortal id="f-tel" label="Teléfono WhatsApp *" error={E.tel} hint={`${f.tel.length} dígitos`}><TelPortal id="f-tel" value={f.tel} error={E.tel} onChange={v => upd("tel", v)} /></CampoPortal>
                <CampoPortal id="f-correo" label="Correo electrónico *" error={E.correo}><input className={inClass("correo")} id="f-correo" type="email" placeholder="correo@..." autoComplete="email" value={f.correo} onChange={e => upd("correo", e.target.value)} /></CampoPortal>
              </div>
              <p className="p-info"><span className="p-i" aria-hidden="true">i</span>Si serás el conductor, subirás tu licencia de conducir en el siguiente paso.</p>
            </section>
          )}

          {camino === "si" && constitucion === "moral" && (
            <section className="p-card">
              <h2 className="p-card__t">Datos de la empresa</h2>
              <p className="p-muted p-card__sub">Persona moral</p>
              <div className="p-grid2">
                <CampoPortal id="m-razon" label="Razón social *" error={E.razon}><input className={inClass("razon")} id="m-razon" placeholder="Nombre legal de la empresa" autoComplete="organization" value={f.razon} onChange={e => upd("razon", e.target.value)} /></CampoPortal>
                <CampoPortal id="m-rfc" label="RFC de la empresa *" error={E.rfcEmp} hint={`${f.rfcEmp.length}/12 caracteres`}><input className={inClass("rfcEmp")} id="m-rfc" placeholder="Ej: ABC123456XY1" maxLength={12} autoComplete="off" autoCapitalize="characters" value={f.rfcEmp} onChange={e => upd("rfcEmp", soloClave(e.target.value, 12))} /></CampoPortal>
              </div>
              <h3 className="p-card__t p-card__t--2">Datos del representante legal</h3>
              <div className="p-grid2">
                <CampoPortal id="m-nombres" label="Nombre(s) *" error={E.mNombres}><input className={inClass("mNombres")} id="m-nombres" placeholder="Nombre del representante" autoComplete="given-name" value={f.mNombres} onChange={e => upd("mNombres", e.target.value)} /></CampoPortal>
                <CampoPortal id="m-apellidos" label="Apellidos *" error={E.mApellidos}><input className={inClass("mApellidos")} id="m-apellidos" placeholder="Apellidos del representante" autoComplete="family-name" value={f.mApellidos} onChange={e => upd("mApellidos", e.target.value)} /></CampoPortal>
                <CampoPortal id="m-curp" label="CURP *" error={E.mCurp} hint={`${f.mCurp.length}/18 caracteres`}><input className={inClass("mCurp")} id="m-curp" placeholder="Ej: ABCD123456HDFXXX00" maxLength={18} autoComplete="off" autoCapitalize="characters" value={f.mCurp} onChange={e => upd("mCurp", soloClave(e.target.value, 18))} /></CampoPortal>
                <CampoPortal id="m-tel" label="Teléfono WhatsApp *" error={E.mTel} hint={`${f.mTel.length} dígitos`}><TelPortal id="m-tel" value={f.mTel} error={E.mTel} onChange={v => upd("mTel", v)} /></CampoPortal>
                <CampoPortal id="m-correo" label="Correo electrónico *" error={E.mCorreo}><input className={inClass("mCorreo")} id="m-correo" type="email" placeholder="correo@..." autoComplete="email" value={f.mCorreo} onChange={e => upd("mCorreo", e.target.value)} /></CampoPortal>
              </div>
            </section>
          )}

          {corto && (
            <section className="p-card">
              <h2 className="p-card__t">Déjanos tus datos</h2>
              <p className="p-muted p-card__sub">{camino === "conductor"
                ? "Este registro es para dueños de unidad y empresas transportistas. Si trabajas como conductor o ayudante, tu empresa te dará de alta en Certificación. Déjanos tu nombre y tu WhatsApp para registrar tu interés."
                : "Esta operación requiere facturar. Déjanos tu nombre y tu WhatsApp para registrar tu interés en futuras oportunidades que permitan ingreso sin capacidad de facturar."}</p>
              <div className="p-grid2">
                <CampoPortal id="n-nombres" label="Nombre(s) *" error={E.nNombres}><input className={inClass("nNombres")} id="n-nombres" placeholder="Tu nombre" autoComplete="given-name" value={f.nNombres} onChange={e => upd("nNombres", e.target.value)} /></CampoPortal>
                <CampoPortal id="n-tel" label="Teléfono WhatsApp *" error={E.nTel} hint={`${f.nTel.length} dígitos`}><TelPortal id="n-tel" value={f.nTel} error={E.nTel} onChange={v => upd("nTel", v)} /></CampoPortal>
                <div className="p-field"><span className="p-lab">Campaña a la que postulaste<span className="p-tagp">Precargado</span></span><input className="p-in is-lock" value={camp.nombre} readOnly aria-label="Campaña a la que postulaste" /></div>
                <div className="p-field"><span className="p-lab">Localidad de interés (CEDIS / SVC)<span className="p-tagp">Precargado</span></span><input className="p-in is-lock" value={localidad} readOnly aria-label="Localidad de interés" /></div>
              </div>
            </section>
          )}

          <section className="p-card p-priv">
            <label className="p-check">
              <input type="checkbox" checked={priv} onChange={e => { setPriv(e.target.checked); setErrores(x => ({ ...x, priv: null })); }} aria-required="true" />
              <span>Acepto que Bigticket use estos datos y documentos para evaluar mi alta como transportista y contactarme. Ver <a className="p-link" href="#" onClick={e => { e.preventDefault(); setAvisoAbierto(true); }}>Aviso de privacidad</a>. *</span>
            </label>
            {E.priv && <span className="p-err">{E.priv}</span>}
          </section>

          <div className="p-actions">
            <button type="submit" className="p-btn" disabled={enviando || !vars}>{enviando ? "Guardando…" : corto ? "Guardar mis datos" : "Continuar a mis documentos"}</button>
            {msgEnvio && <p className="p-msg is-error" role="alert">{msgEnvio}</p>}
            <p className="p-micro">{camino === "conductor" ? "Tus datos quedan registrados." : camino === "no" ? "Tus datos quedan registrados con tu localidad de interés." : "Último paso: tus documentos. Toma 5 minutos desde el celular."}</p>
          </div>
        </form>
      </main>
      <VentanaAvisoPrivacidad abierto={avisoAbierto} onCerrar={() => setAvisoAbierto(false)} />
    </div>
  );
}

// ─── Pantalla 5 · Datos y documentos (paso 3 de 3) ────────────────────────────
function ViewDocumentosNuevo({ token, onListo, onSalir }) {
  const [estado, setEstado] = useState("cargando"); // cargando | listo | vencido
  const [lead, setLead] = useState(null);
  const [d, setD] = useState({});
  const [docs, setDocs] = useState({});
  const [acepto, setAcepto] = useState(true);
  const [ocupado, setOcupado] = useState({});
  const [errDoc, setErrDoc] = useState({});
  const [errores, setErrores] = useState({});
  const [toast, setToast] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [msgEnvio, setMsgEnvio] = useState("");
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const inFoto = useRef(null);
  const inArchivo = useRef(null);
  const tipoActivo = useRef(null);
  const relojToast = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    (async () => {
      const { data: l } = await sb.from("leads").select("*").eq("token_link", token).maybeSingle();
      if (!l || (l.token_vence && new Date(l.token_vence) < new Date())) { setEstado("vencido"); return; }
      if (ETAPAS_FORMULARIO_COMPLETO.includes(l.etapa) || l.onboarding_completado) { onListo(l); return; }
      const { data: ot } = l.codigo_postulacion ? await sb.from("onboarding_terceros").select("*").eq("codigo_postulacion", l.codigo_postulacion).maybeSingle() : { data: null };
      const o = ot || {};
      const constitucion = l.constitucion || o.constitucion || "fisica";
      const partes = (l.nombre || "").trim().split(/\s+/);
      // Documentos ya cargados; los del formulario anterior se toman de sus columnas url_*
      const dd = { ...(o.documentos || {}) };
      Object.entries(DOC_URL_LEGADO).forEach(([tipo, col]) => { if (!dd[tipo] && o[col]) dd[tipo] = { nombre: o[col].split("/").pop(), url: o[col] }; });
      setLead({ ...l, constitucion });
      setDocs(dd);
      setAcepto(!!l.privacidad_aceptada_at || !!o.acepta_privacidad);
      setD({
        tipoVehiculo: (Array.isArray(o.tipos_vehiculo) ? o.tipos_vehiculo[0] : o.tipos_vehiculo) || l.resp_tipo_unidad || "",
        cantidad: o.cantidad_vehiculos ? String(o.cantidad_vehiculos) : (l.cantidad_vehiculos ? String(l.cantidad_vehiculos) : ""),
        nombres: o.nombre || (partes.length > 2 ? partes.slice(0, -2).join(" ") : partes[0] || ""),
        apellidos: o.apellidos || (partes.length > 2 ? partes.slice(-2).join(" ") : partes.slice(1).join(" ")),
        ine: o.rut || "", curp: o.curp || l.curp || "", rfc: o.rfc || "", rfcEmpresa: o.rfc_empresa || l.rfc_empresa || "",
        tel: diezDigitos(o.telefono || l.telefono), correo: o.email || l.email || "", localidad: o.localidad || l.region_estado || "",
        licencia: o.licencia || "", esConductor: constitucion === "fisica" && !!(o.es_conductor ?? l.es_conductor),
      });
      setEstado("listo");
      registrarEvento("paso3_visto", { campana_id: l.campana_id, lead_id: l.id });
    })();
  }, [token]);

  const moral = lead?.constitucion === "moral";
  const requeridos = () => {
    const base = DOCS_POR_TIPO[moral ? "moral" : "fisica"].slice();
    if (!moral && d.esConductor) base.push(DOC_LICENCIA);
    return base;
  };
  const avisar = t => { setToast(t); clearTimeout(relojToast.current); relojToast.current = setTimeout(() => setToast(""), 3200); };

  async function actualizarLead(extra) {
    const ahora = new Date().toISOString();
    await sb.from("leads").update({ ...extra, ultima_actividad_at: ahora, updated_at: ahora }).eq("id", lead.id);
  }
  async function guardarOnboarding(campos) {
    await sb.from("onboarding_terceros").upsert({ pais: "México", lead_id: lead.id, codigo_postulacion: lead.codigo_postulacion, ...campos, updated_at: new Date().toISOString() }, { onConflict: "codigo_postulacion" });
  }

  // Autoguardado de cada dato al salir del campo
  const MAPA_CAMPOS = {
    cantidad: v => [{ cantidad_vehiculos: parseInt(v) || null }, { cantidad_vehiculos: parseInt(v) || null }],
    nombres: v => [{ nombre: v }, { nombre: `${v} ${d.apellidos}`.trim() }],
    apellidos: v => [{ apellidos: v }, { nombre: `${d.nombres} ${v}`.trim() }],
    ine: v => [{ rut: v }, null],
    curp: v => [{ curp: v }, { curp: v }],
    rfc: v => [{ rfc: v }, null],
    rfcEmpresa: v => [{ rfc_empresa: v }, { rfc_empresa: v }],
    // Si corrige su WhatsApp se quita la marca "WhatsApp no entregado" y se reanudan los recordatorios
    tel: v => (v.length === 10 || v.length === 11) ? [{ telefono: normalizarTelefono(v, "México") }, { telefono: normalizarTelefono(v, "México"), wa_no_entregado: false }] : [null, null],
    correo: v => [{ email: v.toLowerCase() }, { email: v.toLowerCase() }],
    licencia: v => [{ licencia: v }, null],
  };
  async function guardarCampo(k) {
    const v = String(d[k] ?? "").trim();
    const fn = MAPA_CAMPOS[k];
    if (!fn) return;
    const [ot, ld] = fn(v);
    try { if (ot) await guardarOnboarding(ot); if (ld) await actualizarLead(ld); else await actualizarLead({}); } catch (_) {}
  }
  const upd = (k, v) => { setD(p => ({ ...p, [k]: v })); setErrores(e => ({ ...e, [k]: null })); };

  async function guardarDocs(nuevos) {
    const lista = requeridos();
    const cargadosN = lista.filter(x => nuevos[x.tipo]).length;
    const legado = {};
    Object.entries(DOC_URL_LEGADO).forEach(([tipo, col]) => { legado[col] = nuevos[tipo]?.url || null; });
    await guardarOnboarding({ documentos: nuevos, ...legado });
    const extra = { docs_cargados: cargadosN, docs_total: lista.length };
    // Con el primer documento la tarjeta pasa a "Docs Parciales"
    if (cargadosN > 0 && lead.etapa === "Propuesta Aceptada") {
      extra.etapa = "Docs Parciales";
      await registrarCambioEtapa(lead.id, lead.etapa, "Docs Parciales");
      setLead(l => ({ ...l, etapa: "Docs Parciales" }));
    }
    await actualizarLead(extra);
  }

  function elegir(tipo, accion) {
    if (!acepto) return;
    tipoActivo.current = tipo;
    (accion === "foto" ? inFoto : inArchivo).current?.click();
  }
  async function alElegirArchivo(e) {
    const archivo = e.target.files && e.target.files[0];
    e.target.value = "";
    const tipo = tipoActivo.current;
    if (!archivo || !tipo || !acepto) return;
    const esFoto = /^image\//.test(archivo.type) || /\.(heic|heif)$/i.test(archivo.name);
    if (!esFoto && archivo.type !== "application/pdf") { setErrDoc(x => ({ ...x, [tipo]: "Sube una foto o un PDF." })); return; }
    if (archivo.size > MAX_MB_DOC * 1024 * 1024) { setErrDoc(x => ({ ...x, [tipo]: `El archivo supera los ${MAX_MB_DOC} MB.` })); return; }
    setErrDoc(x => ({ ...x, [tipo]: null }));
    setOcupado(x => ({ ...x, [tipo]: true }));
    try {
      const ext = (archivo.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${lead.id}/${tipo}_${Date.now()}.${ext}`;
      const { error } = await sb.storage.from("documentos-terceros").upload(path, archivo, { upsert: true, contentType: archivo.type || undefined });
      if (error) throw error;
      const { data } = sb.storage.from("documentos-terceros").getPublicUrl(path);
      const nuevos = { ...docs, [tipo]: { nombre: archivo.name, url: data.publicUrl, path, fecha: new Date().toISOString() } };
      setDocs(nuevos);
      await guardarDocs(nuevos);
      registrarEvento("documento_cargado", { campana_id: lead.campana_id, lead_id: lead.id, datos: { tipo } });
    } catch (_) {
      setErrDoc(x => ({ ...x, [tipo]: "No pudimos subir el archivo. Inténtalo de nuevo." }));
    }
    setOcupado(x => ({ ...x, [tipo]: false }));
  }
  async function quitar(tipo) {
    setOcupado(x => ({ ...x, [tipo]: true }));
    try {
      const previo = docs[tipo];
      const nuevos = { ...docs };
      delete nuevos[tipo];
      setDocs(nuevos);
      await guardarDocs(nuevos);
      if (previo?.path) { try { await sb.storage.from("documentos-terceros").remove([previo.path]); } catch (_) {} }
      avisar("Documento quitado. Puedes cargarlo de nuevo.");
    } catch (_) { avisar("No pudimos quitar el documento. Inténtalo de nuevo."); }
    setOcupado(x => ({ ...x, [tipo]: false }));
  }
  async function cambiarConductor(marcado) {
    upd("esConductor", marcado);
    try { await guardarOnboarding({ es_conductor: marcado }); await actualizarLead({ es_conductor: marcado, docs_total: DOCS_POR_TIPO.fisica.length + (marcado ? 1 : 0), docs_cargados: [...DOCS_POR_TIPO.fisica, ...(marcado ? [DOC_LICENCIA] : [])].filter(x => docs[x.tipo]).length }); } catch (_) {}
  }
  async function aceptarAviso(marcado) {
    if (!marcado) return;
    const ahora = new Date().toISOString();
    try { await guardarOnboarding({ acepta_privacidad: true }); await actualizarLead({ privacidad_aceptada_at: ahora }); } catch (_) {}
    setAcepto(true);
  }
  async function terminarDespues() {
    registrarEvento("terminar_despues", { campana_id: lead.campana_id, lead_id: lead.id });
    // Mensaje 4 "Avance guardado": lo envía el proceso de mensajes (apagado mientras se prueba)
    avisar("Te enviamos un link a tu WhatsApp para continuar justo aquí. Tus datos quedan guardados.");
  }

  function validar() {
    const e = {};
    const chk = (k, regla) => { if (!REGLAS_PORTAL[regla].ok(String(d[k] ?? "").trim())) e[k] = REGLAS_PORTAL[regla].msg; };
    chk("cantidad", "entero"); chk("nombres", "texto"); chk("apellidos", "texto"); chk("ine", "texto"); chk("curp", "curp");
    if (moral) chk("rfcEmpresa", "rfcEmpresa"); else chk("rfc", "rfc");
    chk("tel", "tel"); chk("correo", "correo");
    if (!moral && d.esConductor) chk("licencia", "texto");
    setErrores(e);
    if (Object.keys(e).length) scrollAlPrimerError();
    return !Object.keys(e).length;
  }
  async function enviarFormulario(ev) {
    ev.preventDefault();
    setMsgEnvio("");
    if (!validar()) return;
    setEnviando(true);
    try {
      const ahora = new Date().toISOString();
      const telefono = normalizarTelefono(d.tel, "México");
      const lista = requeridos();
      await guardarOnboarding({
        puesto: "Propietario", tipos_vehiculo: d.tipoVehiculo ? [d.tipoVehiculo] : [], cantidad_vehiculos: parseInt(d.cantidad),
        nombre: d.nombres.trim(), apellidos: d.apellidos.trim(), rut: d.ine.trim(), curp: d.curp, rfc: moral ? null : d.rfc,
        rfc_empresa: moral ? d.rfcEmpresa : null, telefono, email: d.correo.trim().toLowerCase(), localidad: d.localidad,
        licencia: !moral && d.esConductor ? d.licencia.trim() : null, es_conductor: !moral && !!d.esConductor,
        constitucion: lead.constitucion, acepta_privacidad: true, completado: true, completado_at: ahora,
      });
      const nueva = "Proceso Interno de Certificaciones";
      await actualizarLead({ etapa: nueva, onboarding_completado: true, docs_cargados: lista.length, docs_total: lista.length,
        nombre: `${d.nombres.trim()} ${d.apellidos.trim()}`, curp: d.curp, telefono, email: d.correo.trim().toLowerCase(),
        cantidad_vehiculos: parseInt(d.cantidad), es_conductor: !moral && !!d.esConductor });
      await registrarCambioEtapa(lead.id, lead.etapa, nueva);
      registrarEvento("formulario_completo", { campana_id: lead.campana_id, lead_id: lead.id });
      // Entrega a Certificación: los mismos avisos de n8n que enviaba el formulario anterior, con los mismos campos
      if (AVISOS_FLUJO_NUEVO) {
        const nombreCompleto = `${d.nombres.trim()} ${d.apellidos.trim()}`.trim();
        const cuerpo = {
          pais: "México", lead_id: lead.id, codigo_postulacion: lead.codigo_postulacion, puesto: "Propietario",
          tipos_vehiculo: d.tipoVehiculo ? [d.tipoVehiculo] : [], nombre: d.nombres.trim(), apellidos: d.apellidos.trim(),
          rut: d.ine.trim(), curp: d.curp, rfc: moral ? d.rfcEmpresa : d.rfc, licencia: !moral && d.esConductor ? d.licencia.trim() : "",
          telefono, email: d.correo.trim().toLowerCase(), localidad: d.localidad, colonia: "",
          url_ine: docs.ine_frente?.url || "", url_curp: docs.curp?.url || "", url_rfc: docs.rfc?.url || docs.rfc_representante?.url || "",
          url_licencia: docs.licencia?.url || "", url_vehiculo: "", acepta_privacidad: true, completado: true, completado_at: ahora,
          constitucion: lead.constitucion, razon_social: lead.razon_social || "", rfc_empresa: moral ? d.rfcEmpresa : "",
          cantidad_vehiculos: parseInt(d.cantidad), documentos: docs, campana_nombre: lead.origen || "",
        };
        fetch("https://bigticket2026.app.n8n.cloud/webhook/onboarding-completado", { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }).catch(() => {});
        fetch("https://bigticket2026.app.n8n.cloud/webhook/nboarding-completado-v2", { method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead_id: lead.id, nombre: nombreCompleto, telefono, pais: "México", url_vehiculo: "" }) }).catch(() => {});
      }
      onListo({ ...lead, etapa: nueva, onboarding_completado: true });
    } catch (_) {
      setMsgEnvio("No pudimos enviar tu formulario. Inténtalo de nuevo.");
    }
    setEnviando(false);
  }

  const cabecera = (
    <header className="p-top">
      <span className="p-logo"><span className="bt-logo" role="img" aria-label="Bigticket" /><span className="p-logo__t">— Portal terceros</span></span>
      <button type="button" className="p-pill p-pill--out" onClick={onSalir}>Salir</button>
    </header>
  );
  if (estado === "cargando") return <div className="portal">{cabecera}<main className="p-body"><p className="p-empty">Cargando tu postulación…</p></main></div>;
  if (estado === "vencido") return (
    <div className="portal">{cabecera}
      <main className="p-body p-body--narrow">
        <section className="p-card">
          <h1 className="p-card__t">Este link ya no está vigente</h1>
          <p className="p-muted">Pide uno nuevo en Inicio, en “Continúa tu proceso”, con tu número de WhatsApp. Tus datos siguen guardados.</p>
          <button type="button" className="p-btn" onClick={onSalir}>Ir al inicio</button>
        </section>
      </main>
    </div>
  );

  const lista = requeridos();
  const faltan = lista.filter(x => !docs[x.tipo]).length;
  const E = errores;
  const inClass = (k, extra) => "p-in" + (extra ? " " + extra : "") + (E[k] ? " is-error" : "");
  const filaDoc = (doc) => {
    const listo = docs[doc.tipo];
    return (
      <div key={doc.tipo} className={"p-doc" + (ocupado[doc.tipo] ? " is-busy" : "")}>
        <span className="p-doc__n"><span className="p-doc__t">{doc.titulo}</span><span className="p-doc__h">{ocupado[doc.tipo] ? "Subiendo…" : listo ? listo.nombre : doc.ayuda}</span></span>
        {!listo ? (
          <span className="p-doc__acts">
            <button type="button" className="p-mini p-mini--o" disabled={!acepto} onClick={() => elegir(doc.tipo, "foto")}>📸 Tomar foto</button>
            <button type="button" className="p-mini" disabled={!acepto} onClick={() => elegir(doc.tipo, "archivo")}>Subir archivo</button>
          </span>
        ) : (
          <span className="p-doc__ok">
            <span className="p-ok">✓ Cargado</span>
            <button type="button" className="p-mini p-mini--txt" disabled={!acepto} onClick={() => elegir(doc.tipo, "archivo")}>Cambiar</button>
            <button type="button" className="p-mini p-mini--txt" onClick={() => quitar(doc.tipo)}>Quitar</button>
          </span>
        )}
        {errDoc[doc.tipo] && <span className="p-err">{errDoc[doc.tipo]}</span>}
      </div>
    );
  };

  return (
    <div className="portal">
      {cabecera}
      <main className="p-body">
        <Progreso paso={3} texto="Datos y documentos" />
        <section className="p-card p-card--row">
          <div>
            <h1 className="p-card__t">Formulario de incorporación: México</h1>
            <p className="p-muted">{`${d.nombres} ${d.apellidos}`.trim()}, código {lead.codigo_postulacion}</p>
          </div>
          <button type="button" className="p-mini" onClick={() => avisar("Avance guardado. Puedes continuar cuando quieras.")}>Guardar avance</button>
        </section>

        <form noValidate onSubmit={enviarFormulario}>
          <section className="p-card">
            <div className="p-grid2">
              <CampoPortal id="v-tipo" label="Tipo de vehículo *" pre><input className="p-in is-lock" id="v-tipo" readOnly value={d.tipoVehiculo || ""} /></CampoPortal>
              <CampoPortal id="v-cantidad" label="¿Cuántos vehículos presentarás? *" error={E.cantidad}><input className={inClass("cantidad")} id="v-cantidad" inputMode="numeric" maxLength={3} placeholder="Ej: 2" value={d.cantidad || ""} onChange={e => upd("cantidad", soloDigitos(e.target.value, 3))} onBlur={() => guardarCampo("cantidad")} /></CampoPortal>
              <CampoPortal id="d-nombres" label={moral ? "Nombre(s) del representante *" : "Nombre(s) *"} pre error={E.nombres}><input className={inClass("nombres", "is-pre")} id="d-nombres" autoComplete="given-name" value={d.nombres || ""} onChange={e => upd("nombres", e.target.value)} onBlur={() => guardarCampo("nombres")} /></CampoPortal>
              <CampoPortal id="d-apellidos" label={moral ? "Apellidos del representante *" : "Apellidos *"} pre error={E.apellidos}><input className={inClass("apellidos", "is-pre")} id="d-apellidos" autoComplete="family-name" value={d.apellidos || ""} onChange={e => upd("apellidos", e.target.value)} onBlur={() => guardarCampo("apellidos")} /></CampoPortal>
              <CampoPortal id="d-ine" label="INE *" error={E.ine}><input className={inClass("ine")} id="d-ine" placeholder="Número de INE" autoComplete="off" value={d.ine || ""} onChange={e => upd("ine", e.target.value)} onBlur={() => guardarCampo("ine")} /></CampoPortal>
              <CampoPortal id="d-curp" label="CURP *" pre error={E.curp}><input className={inClass("curp", "is-pre")} id="d-curp" maxLength={18} autoComplete="off" value={d.curp || ""} onChange={e => upd("curp", soloClave(e.target.value, 18))} onBlur={() => guardarCampo("curp")} /></CampoPortal>
              {!moral ? (
                <CampoPortal id="d-rfc" label="RFC con homoclave *" error={E.rfc} hint={`${(d.rfc || "").length}/13 caracteres`}><input className={inClass("rfc")} id="d-rfc" maxLength={13} autoComplete="off" placeholder="Ej: PELJ900215AB1" value={d.rfc || ""} onChange={e => upd("rfc", soloClave(e.target.value, 13))} onBlur={() => guardarCampo("rfc")} /></CampoPortal>
              ) : (
                <CampoPortal id="d-rfc-emp" label="RFC de la empresa *" pre error={E.rfcEmpresa}><input className={inClass("rfcEmpresa", "is-pre")} id="d-rfc-emp" maxLength={12} autoComplete="off" value={d.rfcEmpresa || ""} onChange={e => upd("rfcEmpresa", soloClave(e.target.value, 12))} onBlur={() => guardarCampo("rfcEmpresa")} /></CampoPortal>
              )}
              <CampoPortal id="d-tel" label="Teléfono *" pre error={E.tel}><TelPortal id="d-tel" pre value={d.tel || ""} error={E.tel} onChange={v => upd("tel", v)} onBlur={() => guardarCampo("tel")} /></CampoPortal>
              <CampoPortal id="d-correo" label="Email *" pre error={E.correo}><input className={inClass("correo", "is-pre")} id="d-correo" type="email" autoComplete="email" value={d.correo || ""} onChange={e => upd("correo", e.target.value)} onBlur={() => guardarCampo("correo")} /></CampoPortal>
              <CampoPortal id="d-localidad" label="Localidad (SVC)" pre><input className="p-in is-lock" id="d-localidad" readOnly value={d.localidad || ""} /></CampoPortal>
            </div>
          </section>

          {!acepto && (
            <section className="p-card p-card--warn">
              <label className="p-check">
                <input type="checkbox" onChange={e => aceptarAviso(e.target.checked)} aria-required="true" />
                <span>Acepto que Bigticket use estos datos y documentos para evaluar mi alta como transportista y contactarme. Ver <a className="p-link" href="#" onClick={e => { e.preventDefault(); setAvisoAbierto(true); }}>Aviso de privacidad</a>. *</span>
              </label>
              <p className="p-hint">Acéptalo para poder cargar tus documentos.</p>
            </section>
          )}

          <section className="p-card">
            <div className="p-docs__h">
              <h2 className="p-card__t">Documentos requeridos</h2>
              <span className={"p-count" + (faltan === 0 ? " is-ok" : "")} role="status">{faltan === 0 ? "Todo listo: ya puedes enviar" : `Te faltan ${faltan} de ${lista.length} documentos`}</span>
            </div>
            <p className="p-muted">{moral ? "Documentos para persona moral" : "Documentos para persona física"}</p>
            {DOCS_POR_TIPO[moral ? "moral" : "fisica"].map(filaDoc)}
            {!moral && (
              <label className="p-check p-check--mt">
                <input type="checkbox" checked={!!d.esConductor} onChange={e => cambiarConductor(e.target.checked)} />
                <span><strong>Seré el conductor del vehículo</strong><br /><span className="p-hint">Márcalo para subir tu licencia de conducir.</span></span>
              </label>
            )}
            {!moral && d.esConductor && <>
              {filaDoc(DOC_LICENCIA)}
              <div className="p-licencia">
                <CampoPortal id="d-licencia" label="Número de licencia *" error={E.licencia}><input className={inClass("licencia")} id="d-licencia" placeholder="Como aparece en tu licencia" autoComplete="off" value={d.licencia || ""} onChange={e => upd("licencia", e.target.value)} onBlur={() => guardarCampo("licencia")} /></CampoPortal>
              </div>
            </>}
          </section>

          <div className="p-actions--2">
            <button type="button" className="p-btn p-btn--ghost" onClick={terminarDespues}>Terminar después</button>
            <button type="submit" className="p-btn" disabled={faltan !== 0 || enviando}>{enviando ? "Enviando…" : "Enviar documentos"}</button>
          </div>
          {msgEnvio && <p className="p-msg is-error p-form-msg" role="alert">{msgEnvio}</p>}
          <p className="p-micro">{faltan === 0 ? "Todos los obligatorios están cargados." : `Sube ${faltan === 1 ? "el documento pendiente" : `los ${faltan} documentos pendientes`} para habilitar el envío.`}</p>
        </form>
      </main>
      <input ref={inFoto} type="file" accept="image/*" capture="environment" hidden onChange={alElegirArchivo} />
      <input ref={inArchivo} type="file" accept="image/*,application/pdf" hidden onChange={alElegirArchivo} />
      {toast && <div className="p-toast" role="status">{toast}</div>}
      <VentanaAvisoPrivacidad abierto={avisoAbierto} onCerrar={() => setAvisoAbierto(false)} />
    </div>
  );
}

// ─── Pantalla 6 · Listo ───────────────────────────────────────────────────────
function ViewListoNuevo({ lead, onInicio, onOtra }) {
  useEffect(() => { window.scrollTo(0, 0); registrarEvento("listo_visto", { campana_id: lead?.campana_id || null, lead_id: lead?.id || null }); }, []);
  return (
    <div className="portal">
      <header className="p-top"><span className="p-logo"><span className="bt-logo" role="img" aria-label="Bigticket" /><span className="p-logo__t">— Portal terceros</span></span></header>
      <main className="p-body p-body--narrow">
        <section className="p-card p-done">
          <div className="p-done__msg">
            <div className="p-ic" aria-hidden="true">✓</div>
            <h1 className="p-done__t">¡Hemos recibido tu información!</h1>
            <p className="p-muted">La revisaremos y nos comunicaremos contigo a la brevedad.</p>
          </div>
          <div className="p-card p-card--blue p-done__box">
            <h2 className="p-card__t">¿Cómo consultar tu proceso?</h2>
            <p className="p-muted">Ingresa al portal con tu correo electrónico y tu CURP. Tu código de seguimiento es <strong>{lead?.codigo_postulacion}</strong>.</p>
          </div>
          <button type="button" className="p-btn" onClick={onInicio}>Volver al inicio</button>
          <div className="p-done__otra">
            <p className="p-muted"><strong>¿Tienes unidades para otro CEDIS?</strong><br />Postula a otra campaña sin volver a cargar tus datos ni tus documentos.</p>
            <button type="button" className="p-btn p-btn--ghost" onClick={onOtra}>Postular a otra campaña</button>
          </div>
        </section>
      </main>
    </div>
  );
}

// ─── Pantalla 6B · Postular a otra campaña ────────────────────────────────────
function ViewOtraCampanaNuevo({ camp, leadBase, aceptacion, onVolver, onEnviada }) {
  const [vars, setVars] = useState(null);
  const [resp, setResp] = useState({});
  const [cantidad, setCantidad] = useState("");
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [msgEnvio, setMsgEnvio] = useState("");
  const [base, setBase] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    cargarPreguntasCampana(camp.id).then(setVars);
    sb.from("leads").select("*").eq("id", leadBase.id).single().then(({ data }) => setBase(data || leadBase));
  }, [camp.id, leadBase.id]);

  const lista = vars || [];
  // Solo lo propio de esta campaña: facturación y constitución ya están respondidas
  const visibles = lista.filter(v => v.variable !== "Facturación");
  const vFactura = lista.find(v => v.variable === "Facturación");
  const vTipo = lista.find(v => v.variable === "Tipo de vehículo");
  const vDisp = lista.find(v => v.variable === "Zona de reparto");
  const svc = svcDe(camp);
  const legendDe = v => v.variable === "Zona de reparto" && !/[A-Z]{2,5}\d/.test(v.pregunta || "") ? `¿Tienes unidad disponible para cargar en ${svc}?` : v.pregunta;

  async function enviar(ev) {
    ev.preventDefault();
    setMsgEnvio("");
    const e = {};
    visibles.forEach(v => { if (!resp[v.id]) e["q" + v.id] = "Elige una opción."; });
    if (!REGLAS_PORTAL.entero.ok(cantidad)) e.cantidad = "Indica cuántos vehículos presentarás.";
    setErrores(e);
    if (Object.keys(e).length) { scrollAlPrimerError(); return; }
    if (!base) return;
    setEnviando(true);
    try {
      const ahora = new Date().toISOString();
      const r = { ...resp };
      if (vFactura) r[vFactura.id] = base.resp_factura === "no" ? "no" : "si";
      const score = calcScoreRespuestas(lista, r);
      const nueva = "Proceso Interno de Certificaciones";
      const datos = {
        nombre: base.nombre, telefono: base.telefono, email: base.email, curp: base.curp, empresa: base.empresa,
        razon_social: base.razon_social, rfc_empresa: base.rfc_empresa, constitucion: base.constitucion, pais: "México",
        canal: leerCanalSesion(), origen: `Campaña: ${camp.nombre}`, campana_id: camp.id, tipo_postulacion: "campaña",
        region_estado: localidadDe(camp), score, clasificacion: calcClasificacion(score, camp.score_max || 0),
        etapa: nueva, respuesta_propuesta: "si", onboarding_completado: true,
        propuesta_aceptada_at: aceptacion?.fecha || ahora, propuesta_version_aceptada: aceptacion?.version || camp.propuesta_version || 1,
        resp_tipo_unidad: vTipo ? r[vTipo.id] : null, resp_disponible: vDisp ? r[vDisp.id] : null, resp_factura: base.resp_factura,
        cantidad_vehiculos: parseInt(cantidad), es_conductor: base.es_conductor, privacidad_aceptada_at: base.privacidad_aceptada_at || ahora,
        docs_cargados: base.docs_cargados, docs_total: base.docs_total,
        // Mismo expediente en BRAIN: se reutiliza el código de seguimiento
        codigo_postulacion: base.codigo_postulacion, ultima_actividad_at: ahora, updated_at: ahora,
      };
      const { data: previos } = await sb.from("leads").select("id,etapa").eq("curp", base.curp).eq("campana_id", camp.id).order("created_at", { ascending: false }).limit(1);
      const previo = previos && previos[0];
      let leadId;
      if (previo) {
        const { error } = await sb.from("leads").update(datos).eq("id", previo.id);
        if (error) throw error;
        leadId = previo.id;
        await registrarCambioEtapa(leadId, previo.etapa, nueva);
      } else {
        const { data: nuevo, error } = await sb.from("leads").insert(datos).select("id").single();
        if (error) throw error;
        leadId = nuevo.id;
        await registrarCambioEtapa(leadId, null, nueva);
      }
      await guardarRespuestasDetalle(leadId, camp, lista, r);
      registrarEvento("otra_campana_enviada", { campana_id: camp.id, lead_id: leadId });
      // Mensaje 7 "Formulario completo" con el CEDIS nuevo: apagado mientras se prueba
      onEnviada({ ...base, id: leadId, campana_id: camp.id });
    } catch (_) {
      setMsgEnvio("No pudimos enviar tu postulación. Inténtalo de nuevo.");
    }
    setEnviando(false);
  }

  return (
    <div className="portal">
      <header className="p-sub">
        <button type="button" className="p-back" onClick={onVolver}>← Volver</button>
        <span>Postular a otra campaña</span>
      </header>
      <main className="p-body">
        <p className="p-accepted">✓ Aceptaste la propuesta de {camp.nombre}</p>
        <section className="p-card p-card--blue" style={{ marginTop: 0 }}>
          <h2 className="p-card__t">Ya tenemos tus datos y documentos</h2>
          <p className="p-muted p-card__sub">Los reutilizamos para esta postulación. No necesitas cargarlos de nuevo.</p>
          <ul className="p-list">
            <li>{base?.nombre || leadBase.nombre}, {(base?.constitucion || leadBase.constitucion) === "moral" ? "persona moral" : "persona física"}</li>
            <li>CURP, RFC, WhatsApp y correo registrados</li>
            <li>{base?.docs_cargados ?? "—"} de {base?.docs_total ?? "—"} documentos cargados</li>
          </ul>
        </section>
        <form noValidate onSubmit={enviar}>
          <section className="p-card">
            <h2 className="p-card__t">Solo para esta campaña</h2>
            {!vars ? <p className="p-muted">Cargando preguntas…</p> : visibles.map(v => (
              <PreguntaPortal key={v.id} v={v} legend={legendDe(v)} value={resp[v.id]} error={errores["q" + v.id]}
                onChange={val => { setResp(x => ({ ...x, [v.id]: val })); setErrores(x => ({ ...x, ["q" + v.id]: null })); }} />
            ))}
            <div className="p-field" style={{ marginTop: 14 }}>
              <label htmlFor="in-cantidad">¿Cuántos vehículos presentarás en esta campaña? *</label>
              <input className={"p-in" + (errores.cantidad ? " is-error" : "")} id="in-cantidad" inputMode="numeric" maxLength={3} placeholder="Ej: 1"
                value={cantidad} onChange={e => { setCantidad(soloDigitos(e.target.value, 3)); setErrores(x => ({ ...x, cantidad: null })); }} />
              {errores.cantidad && <span className="p-err">{errores.cantidad}</span>}
            </div>
          </section>
          <div className="p-actions">
            <button type="submit" className="p-btn" disabled={enviando || !vars}>{enviando ? "Enviando…" : "Enviar postulación"}</button>
            {msgEnvio && <p className="p-msg is-error" role="alert">{msgEnvio}</p>}
            <p className="p-micro">Listo en un minuto: tus datos y documentos ya están cargados.</p>
          </div>
        </form>
      </main>
    </div>
  );
}

// ─── App del flujo nuevo ──────────────────────────────────────────────────────
function PortalNuevoApp() {
  const params0 = new URLSearchParams(window.location.search);
  const tokenDocs = params0.get("onboarding") === "1" ? params0.get("lead") : null;
  const [view, setView] = useState(tokenDocs ? "docs" : "inicio"); // inicio | campanas | ficha | paso2 | docs | listo | otra
  const [token, setToken] = useState(tokenDocs);
  const [aceptacion, setAceptacion] = useState(leerSesionJSON("bt_aceptacion"));
  const [leadListo, setLeadListo] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [camp, setCamp] = useState(null);
  const [sesion, setSesion] = useState({ lead: null, respuesta: null });
  const [busqCorreo, setBusqCorreo] = useState("");
  const [busqDoc, setBusqDoc] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState("");
  const [resultadoBusqueda, setResultadoBusqueda] = useState(null);
  const [listaPostulaciones, setListaPostulaciones] = useState(null);

  useEffect(() => {
    guardarCanalSesion();
    registrarVisita(leerCanalSesion());
    registrarEvento("inicio_vista");
    (async () => {
      const { data } = await sb.from("campanas").select("*").order("created_at", { ascending: false });
      const activas = (data || []).filter(c => isCampActive(c) && c.pais === "México");
      setCampaigns(activas);
      setLoading(false);
      // Link de retorno (?lead=<token>): abre la ficha de su campaña con el lead identificado
      const tokenRetorno = tokenDocs ? null : new URLSearchParams(window.location.search).get("lead");
      if (tokenRetorno) {
        const { data: l } = await sb.from("leads").select("*").eq("token_link", tokenRetorno).maybeSingle();
        if (l && (!l.token_vence || new Date(l.token_vence) > new Date())) {
          const s = {
            lead: { id: l.id, nombre: l.nombre, telefono: l.telefono, formularioCompleto: ETAPAS_FORMULARIO_COMPLETO.includes(l.etapa) || !!l.onboarding_completado },
            respuesta: l.preguntas_prospecto && l.respuesta_analista_preguntas ? { pregunta: l.preguntas_prospecto, texto: l.respuesta_analista_preguntas } : null,
          };
          setSesion(s);
          const c = (data || []).find(x => x.id === l.campana_id);
          // "Nuevo Lead" abre la ficha de su campaña; con la propuesta aceptada, el paso 3; con el formulario completo, Listo
          if (s.lead.formularioCompleto) { setLeadListo(l); setView("listo"); }
          else if (["Propuesta Aceptada", "Docs Parciales"].includes(l.etapa)) { setToken(tokenRetorno); setView("docs"); }
          else if (c && isCampActive(c)) { setCamp(c); setView("ficha"); }
          else setView("campanas");
        }
      }
    })();
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  async function buscarPostulacion() {
    const correo = busqCorreo.trim().toLowerCase();
    const doc = busqDoc.trim().replace(/[.\-]/g, "").toUpperCase();
    if (!correo || !doc) { setErrorBusqueda("Ingresa tu correo y RUT o CURP."); return; }
    setBuscando(true); setErrorBusqueda("");
    const { data, error } = await sb.from("leads").select("*").eq("email", correo).or(`rut.eq.${doc},curp.eq.${doc}`).order("created_at", { ascending: false });
    if (error || !data || data.length === 0) { setErrorBusqueda("No encontramos postulaciones con esos datos."); setBuscando(false); return; }
    if (data.length === 1) {
      const { data: hist } = await sb.from("lead_historial").select("*").eq("lead_id", data[0].id).order("created_at", { ascending: true });
      setResultadoBusqueda({ lead: data[0], historial: hist || [] });
    } else setListaPostulaciones(data);
    setBuscando(false);
  }
  async function verPostulacion(l) {
    const { data: hist } = await sb.from("lead_historial").select("*").eq("lead_id", l.id).order("created_at", { ascending: true });
    setResultadoBusqueda({ lead: l, historial: hist || [] });
    setListaPostulaciones(null);
  }

  const estilos = <><style>{css}</style><style>{cssPortal}</style><style>{cssPortalPasos}</style></>;
  const irAInicio = () => { try { window.history.replaceState(null, "", window.location.pathname); } catch (_) {} setView("inicio"); };

  if (resultadoBusqueda) return <>{estilos}<ViewPostulacion data={resultadoBusqueda} onVolver={() => setResultadoBusqueda(null)} /><BiggiBubble /></>;
  if (listaPostulaciones) return (
    <>{estilos}
      <div className="portal">
        <header className="p-top"><span className="bt-logo" role="img" aria-label="Bigticket" /><button type="button" className="p-pill p-pill--out" onClick={() => setListaPostulaciones(null)}>← Volver</button></header>
        <main className="p-body p-body--narrow">
          <h1 className="p-h">Tus postulaciones</h1>
          <p className="p-muted">Selecciona la campaña que quieres consultar</p>
          {listaPostulaciones.map(l => {
            const c = campaigns.find(x => x.id === l.campana_id);
            return (
              <button key={l.id} type="button" className="p-card" style={{ display: "block", width: "100%", textAlign: "left", cursor: "pointer" }} onClick={() => verPostulacion(l)}>
                <strong>🚛 {c?.nombre || (l.origen || "Campaña").replace("Campaña: ", "")}</strong>
                <p className="p-muted">{l.etapa} · {new Date(l.created_at).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" })}</p>
              </button>
            );
          })}
        </main>
      </div>
    </>
  );

  return (
    <>{estilos}
      {view === "inicio" && <ViewInicioNuevo onMexico={() => setView("campanas")} busqCorreo={busqCorreo} setBusqCorreo={setBusqCorreo}
        busqDoc={busqDoc} setBusqDoc={setBusqDoc} buscarPostulacion={buscarPostulacion} buscando={buscando} errorBusqueda={errorBusqueda} />}
      {view === "campanas" && <ViewCampanasNuevo campaigns={campaigns} loading={loading} onCambiar={() => setView("inicio")}
        onFicha={c => { registrarEvento("campana_clic", { campana_id: c.id }); setCamp(c); setView("ficha"); }} />}
      {view === "ficha" && camp && <ViewFichaNueva camp={camp} sesion={sesion} onVolver={() => setView("campanas")}
        onAceptar={a => { setAceptacion(a); setView(sesion.lead?.formularioCompleto ? "otra" : "paso2"); }} />}
      {view === "paso2" && camp && <ViewPaso2Nuevo camp={camp} aceptacion={aceptacion} onVolver={() => setView("ficha")}
        onIrADocumentos={t => { try { window.history.replaceState(null, "", "?onboarding=1&lead=" + t); } catch (_) {} setToken(t); setView("docs"); }} />}
      {view === "docs" && token && <ViewDocumentosNuevo key={token} token={token} onSalir={irAInicio}
        onListo={l => { setLeadListo(l); setSesion({ lead: { id: l.id, nombre: l.nombre, telefono: l.telefono, constitucion: l.constitucion, formularioCompleto: true }, respuesta: null }); setView("listo"); }} />}
      {view === "listo" && <ViewListoNuevo lead={leadListo} onInicio={irAInicio}
        onOtra={() => { if (leadListo) setSesion({ lead: { id: leadListo.id, nombre: leadListo.nombre, telefono: leadListo.telefono, constitucion: leadListo.constitucion, formularioCompleto: true }, respuesta: null }); setView("campanas"); }} />}
      {view === "otra" && camp && sesion.lead && <ViewOtraCampanaNuevo camp={camp} leadBase={sesion.lead} aceptacion={aceptacion}
        onVolver={() => setView("ficha")} onEnviada={l => { setLeadListo(l); setView("listo"); }} />}
      {/* Biggy se mantiene como hoy; en la ficha no va, porque la barra fija ocupa la zona inferior */}
      {view !== "ficha" && <BiggiBubble paginaPrincipal={view === "inicio"} />}
    </>
  );
}

export default function App() {
  // Detectar URL de propuesta
  const params=new URLSearchParams(window.location.search);
  if(params.get("lead")&&params.get("propuesta")==="1"){
    return <><style>{css}</style><ViewPropuesta/></>;
  }
  if(params.get("feedback")==="1"){
    return <><style>{css}</style><FeedbackForm onVolver={()=>window.location.href="https://bigticket-portal.vercel.app"}/></>;
  }
  // Detectar URL de onboarding
  // Links mágicos del flujo nuevo (traen token): ?onboarding=1&lead=<token> y ?lead=<token>
  if(params.get("lead")&&params.get("propuesta")!=="1"){
    return <PortalNuevoApp/>;
  }
  if(params.get("onboarding")==="1"){
    return <><style>{css}</style><OnboardingApp/></>;
  }
  // Flujo nuevo de postulación (en prueba): ?nuevo=1. El admin sigue entrando por ?admin=1
  if(params.get("admin")!=="1" && flujoNuevoActivo()){
    return <PortalNuevoApp/>;
  }

  const [view,setView]=useState("country");
  const [op,setOp]=useState(null);
  const [canal]=useState(getCanal);
  const [campaigns,setCampaigns]=useState([]);
  const [loading,setLoading]=useState(true);
  const [selectedCamp,setSelectedCamp]=useState(null);
  const [formCamp,setFormCamp]=useState(null);
  const [showAdmin,setShowAdmin]=useState(params.get("admin")==="1");
  const [adminAuth,setAdminAuth]=useState(!!sessionStorage.getItem("admin_auth"));
  const [successCodigo,setSuccessCodigo]=useState(null);
  const [busqCorreo,setBusqCorreo]=useState("");
  const [busqDoc,setBusqDoc]=useState("");
  const [resultadoBusqueda,setResultadoBusqueda]=useState(null);
  const [listaPostulaciones,setListaPostulaciones]=useState(null);
  const [buscando,setBuscando]=useState(false);
  const [errorBusqueda,setErrorBusqueda]=useState("");

  useEffect(()=>{ registrarVisita(canal); },[]);

  useEffect(()=>{loadCampaigns();},[]);

  async function loadCampaigns() {
    setLoading(true);
    const {data}=await sb.from("campanas").select("*").order("created_at",{ascending:false});
    setCampaigns(data||[]);setLoading(false);
  }

  async function buscarPostulacion() {
    const correo = busqCorreo.trim().toLowerCase();
    const doc = busqDoc.trim().replace(/[.\-]/g,"").toUpperCase();
    if(!correo||!doc){setErrorBusqueda("Ingresa tu correo y RUT o CURP.");return;}
    setBuscando(true);setErrorBusqueda("");setResultadoBusqueda(null);setListaPostulaciones(null);
    const {data,error}=await sb.from("leads").select("*")
      .eq("email",correo)
      .or(`rut.eq.${doc},curp.eq.${doc}`)
      .order("created_at",{ascending:false});
    if(error||!data||data.length===0){setErrorBusqueda("No encontramos postulaciones con esos datos.");setBuscando(false);return;}
    if(data.length===1){
      const {data:hist}=await sb.from("lead_historial").select("*").eq("lead_id",data[0].id).order("created_at",{ascending:true});
      setResultadoBusqueda({lead:data[0],historial:hist||[]});
    } else {
      setListaPostulaciones(data);
    }
    setBuscando(false);
  }

  async function seleccionarPostulacion(lead) {
    setBuscando(true);
    const {data:hist}=await sb.from("lead_historial").select("*").eq("lead_id",lead.id).order("created_at",{ascending:true});
    setResultadoBusqueda({lead,historial:hist||[]});
    setListaPostulaciones(null);
    setBuscando(false);
  }

  if(showAdmin&&!adminAuth) return <><style>{css}</style><AdminLogin onSuccess={()=>setAdminAuth(true)} onClose={()=>setShowAdmin(false)}/></>;
  if(showAdmin&&adminAuth) return <><style>{css}</style><AdminPanel onClose={()=>setShowAdmin(false)} campaigns={campaigns} setCampaigns={setCampaigns}/></>;
  if(resultadoBusqueda) return <><style>{css}</style><ViewPostulacion data={resultadoBusqueda} onVolver={()=>setResultadoBusqueda(null)}/><BiggiBubble/></>;

  if(listaPostulaciones) return (
    <><style>{css}</style>
    <div>
      <div className="topbar"><span className="logo">Big<span>ticket</span></span><button className="btn-gw" onClick={()=>setListaPostulaciones(null)}>← Volver</button></div>
      <div className="pg" style={{maxWidth:480,paddingTop:32}}>
        <div className="sec-title" style={{marginBottom:4}}>Tus postulaciones</div>
        <div className="sec-sub" style={{marginBottom:20}}>Selecciona la campaña que quieres consultar</div>
        {listaPostulaciones.map((l)=>{
          const camp=campaigns.find(c=>c.id===l.campana_id);
          const esPos=["Propuesta Aceptada","Contrato Firmado","Postulante Aprobado"].includes(l.etapa);
          const esNeg=["Propuesta Rechazada","Postulante No Calificado"].includes(l.etapa);
          const etapaTexto={"Entrevistas y Validaciones":"Validaciones","Postulante Aprobado":"Aprobado","Postulante No Calificado":"No Calificado"}[l.etapa]||l.etapa;
          return(
            <div key={l.id} onClick={()=>seleccionarPostulacion(l)}
              style={{background:"#fff",border:"0.5px solid #e4e7ec",borderRadius:12,padding:"16px 18px",marginBottom:10,cursor:"pointer"}}
              onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 12px rgba(0,0,0,0.08)"}
              onMouseLeave={e=>e.currentTarget.style.boxShadow="none"}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:700,color:"#1a1a1a",marginBottom:3}}>🚛 {camp?.nombre||"Campaña"}</div>
                  <div style={{fontSize:12,color:"#888"}}>{l.pais} · {new Date(l.created_at).toLocaleDateString("es-CL",{day:"2-digit",month:"short",year:"numeric"})}</div>
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <span style={{fontSize:11,padding:"3px 10px",borderRadius:20,fontWeight:600,
                    background:esPos?"#dcfce7":esNeg?"#fee2e2":"#eef2ff",
                    color:esPos?"#166534":esNeg?"#c0392b":"#1a3a6b"}}>{etapaTexto}</span>
                  <div style={{fontSize:11,color:"#888",marginTop:4}}>Ver detalle →</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );

  return (
    <><style>{css}</ style>
      {view==="country"&&<ViewCountry onSelect={c=>{setOp(c);setView("portal");}} busqCorreo={busqCorreo} setBusqCorreo={setBusqCorreo} busqDoc={busqDoc} setBusqDoc={setBusqDoc} buscarPostulacion={buscarPostulacion} buscando={buscando} errorBusqueda={errorBusqueda} onAdmin={()=>setShowAdmin(true)}/>}
      {view==="portal"&&op&&<ViewPortal op={op} canal={canal} campaigns={campaigns} loading={loading} onChangePais={()=>setView("country")} onDetail={c=>{setSelectedCamp(c);setView("detail");}} onLibre={()=>{if(!POSTULACION_LIBRE_ABIERTA)return;setFormCamp(null);setView("form");}}/>}
      {view==="detail"&&selectedCamp&&<ViewDetail camp={selectedCamp} canal={canal} onBack={()=>setView("portal")} onPostular={()=>{setFormCamp(selectedCamp);setView("form");}}/>}
      {view==="form"&&<ViewForm camp={formCamp} canal={canal} op={op} onBack={()=>setView(formCamp?"detail":"portal")} onSuccess={(codigo)=>{setSuccessCodigo(codigo);setView("success");}}/>}
      {view==="success"&&<ViewSuccess pais={op} onVolver={()=>{setView("portal");loadCampaigns();}}/>}
      <BiggiBubble paginaPrincipal={view==="country"}/>
    </>
  );
}

// App separado para onboarding (acceso por URL ?onboarding=1)
function OnboardingApp() {
  const [lead,setLead]=useState(null);
  const [listo,setListo]=useState(false);
  useEffect(()=>{ setTimeout(()=>setListo(true),0); },[]);
  if(!listo) return(
    <><style>{css}</style>
      <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f8f9fa"}}>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:32,marginBottom:12}}>🚛</div>
          <div style={{fontSize:14,color:"#888",fontFamily:"'DM Sans',sans-serif"}}>Cargando...</div>
        </div>
      </div>
    </>
  );
  return(
    <><style>{css}</style>
      {!lead
        ?<OnboardingLogin onIngresar={setLead} onVolver={()=>window.location.href="https://bigticket-portal.vercel.app"}/>
        :<ViewOnboarding lead={lead} onVolver={()=>setLead(null)}/>
      }
      <BiggiBubble/>
    </>
  );
}
