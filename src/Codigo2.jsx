import { useState, useEffect, useRef, useCallback } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { ADMIN_EMAIL, auth, db, formatFirebaseError, googleProvider, handleFirestoreError, OperationType, testFirestoreConnection, verifyAdminToken } from "./firebase.js";
import MiLogo from "/logo.png";

/* ─── HOOK: detect mobile ───────────────────────────────────────────────────── */
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return isMobile;
}

/* ─── GOOGLE FONTS ─────────────────────────────────────────────────────────── */
const FontLink = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600;1,700&family=DM+Sans:wght@400;500;600;700&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --crimson:       #8B1A28;
      --crimson-dark:  #5C0F1A;
      --crimson-mid:   #A82235;
      --crimson-light: #C42A42;
      --gold:          #B8833A;
      --gold-light:    #D4A055;
      --gold-pale:     #F0D9B5;
      --white:         #FFFFFF;
      --off-white:     #F8F6F2;
      --warm-gray:     #EAE6DF;
      --gray:          #7A7570;
      --gray-dark:     #2E2B28;
      --text:          #1A1612;
      --font-display:  'Playfair Display', Georgia, serif;
      --font-body:     'DM Sans', 'Segoe UI', sans-serif;
      --font-serif:    'Playfair Display', Georgia, serif;
    }

    body { font-family: var(--font-body); background: var(--off-white); color: var(--text); }
    h1, h2, h3 { font-family: var(--font-display); }
    a { text-decoration: none; }
    button { font-family: var(--font-body); }

    /* ── Animations ── */
    @keyframes fadeUp   { from { opacity:0; transform:translateY(28px) } to { opacity:1; transform:translateY(0) } }
    @keyframes fadeIn   { from { opacity:0 } to { opacity:1 } }
    @keyframes scaleIn  { from { opacity:0; transform:scale(0.96) } to { opacity:1; transform:scale(1) } }
    @keyframes pulse    { 0%,100% { transform:scale(1) } 50% { transform:scale(1.06) } }
    @keyframes ugcSlideInRight  { from { transform:translate3d(100%,0,0) } to { transform:translate3d(0,0,0) } }
    @keyframes ugcSlideInLeft   { from { transform:translate3d(-100%,0,0) } to { transform:translate3d(0,0,0) } }
    @keyframes ugcSlideOutLeft  { from { transform:translate3d(0,0,0) } to { transform:translate3d(-100%,0,0) } }
    @keyframes ugcSlideOutRight { from { transform:translate3d(0,0,0) } to { transform:translate3d(100%,0,0) } }
    @keyframes ugcHeroTextIn    { from { opacity:0; transform:translate3d(0,8px,0) } to { opacity:1; transform:translate3d(0,0,0) } }
    @keyframes waBeaconRing     {
      0%   { transform:scale(1);    opacity:0; }
      5%   { transform:scale(1.04); opacity:0.8; }
      32%  { transform:scale(1.72); opacity:0; }
      100% { transform:scale(1.72); opacity:0; }
    }
    @keyframes waBeaconRing2    {
      0%, 7% { transform:scale(1);  opacity:0; }
      12%  { transform:scale(1.04); opacity:0.55; }
      38%  { transform:scale(1.56); opacity:0; }
      100% { transform:scale(1.56); opacity:0; }
    }
    @keyframes waBeaconGlow     {
      0%, 34%, 100% { box-shadow: 0 4px 20px rgba(37,211,102,0.5); }
      14% { box-shadow: 0 6px 28px rgba(37,211,102,0.78), 0 0 0 4px rgba(37,211,102,0.2); }
    }
    @keyframes waBeaconBeat     {
      0%, 34%, 100% { transform:scale(1) rotate(0deg); }
      7%  { transform:scale(1.11) rotate(-6deg); }
      13% { transform:scale(1.08) rotate(6deg); }
      19% { transform:scale(1.1) rotate(-3deg); }
      25% { transform:scale(1.03) rotate(0deg); }
    }

    .fade-up   { animation: fadeUp   0.7s ease both; }
    .fade-in   { animation: fadeIn   0.5s ease both; }
    .scale-in  { animation: scaleIn  0.5s ease both; }
    .ugc-convenios-title { background:none; border:none; text-decoration:none; cursor:pointer; display:inline-block; padding:4px 10px; color:#FFFFFF; transition: color 0.25s ease; }
    .ugc-convenios-title:hover { color:var(--gold-light); }
    .convenios-search-input::placeholder { color: rgba(255, 255, 255, 0.48); }
    .convenio-roster-item { transition: color 0.18s ease, border-color 0.18s ease; }
    .convenio-roster-item:hover { color: var(--gold-light) !important; border-bottom-color: rgba(212, 160, 85, 0.45) !important; }
    .convenio-glass-card {
      position: absolute;
      top: 0;
      left: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.48);
      background: linear-gradient(145deg, rgba(28, 20, 22, 0.26) 0%, rgba(92, 15, 26, 0.14) 100%);
      backdrop-filter: blur(12px) saturate(170%);
      -webkit-backdrop-filter: blur(12px) saturate(170%);
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.48),
        inset 0 -1px 0 rgba(255, 255, 255, 0.14),
        0 6px 18px rgba(26, 22, 18, 0.12);
      will-change: transform;
    }
    .wa-btn-ring   { animation: waBeaconRing 5s cubic-bezier(0.16, 1, 0.3, 1) infinite; }
    .wa-btn-ring-2 { animation: waBeaconRing2 5s cubic-bezier(0.16, 1, 0.3, 1) infinite; }
    .wa-btn-glow   { animation: waBeaconGlow 5s ease-in-out infinite; }
    .wa-btn-beat   { animation: waBeaconBeat 5s cubic-bezier(0.22, 1, 0.36, 1) infinite; display:inline-flex; align-items:center; justify-content:center; }

    /* ── Cards hover ── */
    .card-hover { transition: transform 0.3s ease, box-shadow 0.3s ease; cursor: pointer; }
    .card-hover:hover { transform: translateY(-6px); box-shadow: 0 24px 48px rgba(0,0,0,0.10) !important; }

    /* ── Galería horizontal Conócenos ── */
    .ugc-gallery-track {
      scrollbar-width: none;
      -ms-overflow-style: none;
    }
    .ugc-gallery-track::-webkit-scrollbar { display: none; }

    /* ── Niveles Académicos: Liquid Glass cards ── */
    .nivel-card {
      position: relative;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.85);
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.92),
        inset 0 -1px 0 rgba(184, 131, 58, 0.14),
        0 10px 28px rgba(26, 22, 18, 0.09);
      transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.24s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease;
    }
    .nivel-card-glass {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.54) 100%);
      backdrop-filter: blur(18px) saturate(185%);
      -webkit-backdrop-filter: blur(18px) saturate(185%);
      pointer-events: none;
      z-index: 0;
      transition: background 0.24s ease;
    }
    .nivel-card:hover {
      transform: scale(1.022);
      border-color: rgba(184, 131, 58, 0.55);
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.98),
        inset 0 -1px 0 rgba(184, 131, 58, 0.24),
        0 18px 38px rgba(92, 15, 26, 0.14);
      z-index: 2;
    }
    .nivel-card:hover .nivel-card-glass,
    .nivel-card--open .nivel-card-glass {
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.88) 0%, rgba(255, 255, 255, 0.68) 100%);
    }
    .beca-card {
      border-color: rgba(255, 255, 255, 0.70);
    }
    .beca-card .nivel-card-glass {
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.30) 100%);
      backdrop-filter: blur(20px) saturate(190%);
      -webkit-backdrop-filter: blur(20px) saturate(190%);
    }
    .beca-card:hover .nivel-card-glass {
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.68) 0%, rgba(255, 255, 255, 0.42) 100%);
    }
    .nivel-card--open {
      border-color: rgba(184, 131, 58, 0.65);
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, 0.96),
        0 16px 36px rgba(92, 15, 26, 0.13);
    }
    @media (prefers-reduced-motion: reduce) {
      .nivel-card, .nivel-card:hover { transition: none; transform: none; }
      .wa-btn-ring, .wa-btn-ring-2, .wa-btn-glow, .wa-btn-beat { animation: none; }
    }

    /* ── Section label ── */
    .section-label {
      display: inline-block;
      font-family: var(--font-body);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 16px;
    }
    .section-label::before {
      content: '';
      display: inline-block;
      width: 24px;
      height: 1px;
      background: var(--gold);
      vertical-align: middle;
      margin-right: 10px;
    }

    /* ── Divider line ── */
    .gold-line {
      width: 48px; height: 2px;
      background: var(--gold);
      margin: 20px 0 32px;
    }

    /* ── Buttons ── */
    .btn-primary {
      display: inline-block;
      background: var(--crimson);
      color: #fff;
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 14px 36px;
      border: none;
      cursor: pointer;
      transition: background 0.2s, transform 0.2s;
    }
    .btn-primary:hover { background: var(--crimson-dark); transform: translateY(-1px); }

    .btn-gold {
      display: inline-block;
      background: var(--gold);
      color: #fff;
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 14px 36px;
      border: none;
      cursor: pointer;
      transition: background 0.2s, transform 0.2s;
    }
    .btn-gold:hover { background: var(--gold-light); transform: translateY(-1px); }

    .btn-outline {
      display: inline-block;
      background: transparent;
      color: #fff;
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 13px 36px;
      border: 1px solid rgba(255,255,255,0.5);
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s;
    }
    .btn-outline:hover { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.8); }

    /* ── Form inputs ── */
    .form-input {
      width: 100%;
      padding: 10px 13px;
      font-family: var(--font-body);
      font-size: 13.5px;
      border: 1px solid #D8D2C8;
      background: #FDFCFA;
      color: var(--text);
      outline: none;
      transition: border-color 0.2s;
    }
    .form-input:focus { border-color: var(--crimson); }

    .form-label {
      display: block;
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: var(--gray-dark);
      margin-bottom: 4px;
    }

    /* ── Navbar ── */
    @media(max-width:960px) {
      .nav-links { display:none !important; }
      .nav-hamburger { display:flex !important; }
    }

    /* ── MOBILE RESPONSIVE ── */
    @media(max-width:768px) {
      /* Stats: 2 columnas en móvil */
      .stats-grid { grid-template-columns: 1fr 1fr !important; }

      /* Niveles: 1 columna en móvil */
      .niveles-grid { grid-template-columns: 1fr !important; gap: 16px !important; }

      /* Historia: 1 columna */
      .historia-grid { grid-template-columns: 1fr !important; gap: 40px !important; }
      .historia-img { display: none !important; }

      /* Planteles: 1 columna */
      .planteles-grid { grid-template-columns: 1fr !important; gap: 24px !important; }

      /* Lead form: 1 columna */
      .leadform-grid { grid-template-columns: 1fr !important; gap: 0 !important; }
      .leadform-copy { padding-bottom: 22px !important; }

      /* Footer: 1 columna */
      .footer-grid { grid-template-columns: 1fr !important; gap: 40px !important; }

      /* Carrera detail: 1 columna */
      .carrera-grid { grid-template-columns: 1fr !important; }

      /* Form grid: 1 columna en móvil y campos compactos */
      .form-col2 { grid-template-columns: 1fr !important; gap: 10px !important; }
      .form-input { padding: 9px 11px !important; font-size: 13.5px !important; }
      .form-label { font-size: 10px !important; margin-bottom: 4px !important; }

      /* Secciones: menos padding */
      .section-pad { padding: 60px 16px !important; }
      .section-pad-sm { padding: 40px 16px !important; }

      /* Hero: padding reducido */
      .hero-content { padding: 0 20px !important; }

      /* Botones full width en móvil */
      .btn-hero-wrap { flex-direction: column !important; }
      .btn-hero-wrap .btn-gold,
      .btn-hero-wrap .btn-outline { width: 100% !important; text-align: center !important; padding: 15px 20px !important; }

      /* Misión/Visión: 1 columna */
      .mision-grid { grid-template-columns: 1fr !important; }

      /* Ocultar flechas del hero en móvil (se usa swipe) */
      .hero-arrow { display: none !important; }

      /* WhatsApp button más pequeño en móvil */
      .wa-btn { width: 50px !important; height: 50px !important; bottom: 16px !important; right: 16px !important; }
    }

    @media(max-width:480px) {
      .stats-grid { grid-template-columns: 1fr 1fr !important; }
      .form-col2 { grid-template-columns: 1fr !important; }
    }
  `}</style>
);

/* ─── CONSTANTS ────────────────────────────────────────────────────────────── */
const WHATSAPP_NUM = "526674722319";
const WHATSAPP_DISPLAY = "667 472 2319";
const WHATSAPP_MSG = encodeURIComponent("Hola, me interesa obtener información sobre las carreras de la UGC Campus Culiacán.");
const MOODLE_URL   = "https://ugcsinaloa.moodlecloud.com/";
const CONTACT_EMAIL_INFORMES = "promocionculiacan@ugc.mx";
const CONTACT_EMAIL_ADMIN = "administrativoculiacan@ugc.mx";
const CULIACAN_ADDRESS = "Privanzas Center, Blvd. Pedro Infante 1615, Desarrollo Urbano Tres Ríos, 80060 Culiacán Rosales, Sinaloa";
const CULIACAN_MAPS_URL = "https://maps.app.goo.gl/otbpQoM5vVBoFufE6";
const FACEBOOK_URL = "https://www.facebook.com/Universidadgolfodecaliforniaculiacan";
const INSTAGRAM_URL = "https://www.instagram.com/ugc_cln/";
const LEAD_EMAIL_ENDPOINT = (import.meta.env.VITE_LEAD_WEBHOOK_URL || `https://formsubmit.co/ajax/${CONTACT_EMAIL_INFORMES}`).trim();

async function sendLeadEmailNotification(payload) {
  if (!LEAD_EMAIL_ENDPOINT) return;
  const origenEtiqueta = {
    inicio: "Página de Inicio",
    informes: "Sección Solicitar Informes",
    carrera: "Detalle de Programa Académico",
    becas: "Sección de Becas y Convenios",
  }[payload.origen] || payload.origen || "Sitio web";

  const body = {
    Nombre: payload.nombre,
    Apellido: payload.apellido,
    "Teléfono": payload.telefono,
    "Correo electrónico": payload.email || "No proporcionado",
    "Programa de interés": payload.programa,
    "Origen en el sitio": origenEtiqueta,
    Mensaje: payload.mensaje || "Sin comentarios adicionales",
    _subject: `Nuevo prospecto UGC Culiacán: ${payload.nombre} ${payload.apellido} — ${payload.programa}`,
    ...(payload.email ? { _replyto: payload.email } : {}),
    _template: "table",
    _captcha: "false",
  };

  const res = await fetch(LEAD_EMAIL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

const NIVELES_BG_IMG = "/niveles-bg.webp?v=4";
const CLOUDINARY_CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "v1mfmsi6").trim();
const CLOUDINARY_DEFAULT_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "").trim();
const CLOUDINARY_PRESET_STORAGE_KEY = "ugc_cloudinary_upload_preset";
const MAX_RAW_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_UPLOAD_IMAGE_WIDTH = 1400;

async function compressImageForUpload(file) {
  if (!file || !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    throw new Error("Selecciona una imagen JPG, PNG o WebP válida.");
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("La imagen original supera el límite de 8 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
      el.src = objectUrl;
    });

    const scale = img.naturalWidth > MAX_UPLOAD_IMAGE_WIDTH ? MAX_UPLOAD_IMAGE_WIDTH / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tu navegador no permite optimizar imágenes.");
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(b);
          } else {
            canvas.toBlob((fallback) => resolve(fallback), "image/jpeg", 0.84);
          }
        },
        "image/webp",
        0.82
      );
    });

    if (!blob) throw new Error("No se pudo comprimir la fotografía.");
    const previewUrl = URL.createObjectURL(blob);
    const sizeKB = Math.max(1, Math.round(blob.size / 1024));
    const format = blob.type === "image/webp" ? "WebP" : "JPG";
    return { blob, previewUrl, width, height, sizeKB, format };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadImageToCloudinary(blob, cloudName, uploadPreset) {
  const preset = String(uploadPreset || "").trim();
  if (!preset) {
    throw new Error("Ingresa el nombre de tu Upload Preset (Unsigned) de Cloudinary para subir archivos.");
  }
  const formData = new FormData();
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  formData.append("file", blob, `vida-estudiantil.${ext}`);
  formData.append("upload_preset", preset);
  formData.append("folder", "ugc-culiacan/vida-estudiantil");

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.secure_url) {
    const apiMsg = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Cloudinary rechazó la subida (${apiMsg}).`);
  }

  const optimizedUrl = data.secure_url.includes("/upload/")
    ? data.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_1400/")
    : data.secure_url;

  if (optimizedUrl.length > 1000) {
    throw new Error("La URL generada excede el límite permitido.");
  }
  return optimizedUrl;
}

const licenciaturas = [
  {
    code:"LCIA", nivel:"Licenciatura", rvoe:"20263998", nombre:"Comercio Internacional y Aduanas", icono:"🌐", img:"/programas/lcia.webp?v=2",
    desc:"Prepárate en operaciones de comercio exterior, normatividad aduanera y gestión de negocios en entornos globales.",
    duracion:"9 cuatrimestres", modalidad:"Escolarizada / Mixta",
    perfilEgreso:[
      "Conocimiento de los fundamentos del comercio exterior, legislación aduanera e intercambio comercial internacional.",
      "Capacidad para apoyar operaciones de importación, exportación y coordinación logística entre organizaciones.",
      "Criterio analítico para interpretar tratados comerciales, disposiciones arancelarias y regulaciones vigentes.",
      "Habilidades de gestión y comunicación orientadas a proyectos comerciales con alcance internacional.",
    ],
  },
  {
    code:"LAE", nivel:"Licenciatura", rvoe:"20263906", nombre:"Administración de Empresas", icono:"📊", img:"/programas/lae.webp",
    desc:"Desarrolla capacidades de planeación, organización y liderazgo para gestionar recursos y proyectos empresariales.",
    duracion:"9 cuatrimestres", modalidad:"Escolarizada / Mixta",
    perfilEgreso:[
      "Comprensión integral de las áreas administrativas, financieras, operativas y de talento humano en las organizaciones.",
      "Capacidad para colaborar en la planeación presupuestal, análisis administrativo y seguimiento de proyectos.",
      "Criterio para optimizar recursos, organizar procesos internos y contribuir a la mejora organizacional.",
      "Habilidades de liderazgo, trabajo colaborativo y comunicación efectiva con sentido ético.",
    ],
  },
  {
    code:"LDER", nivel:"Licenciatura", rvoe:"20263907", nombre:"Derecho", icono:"⚖️", img:"/programas/lder.webp",
    desc:"Fórmate como profesional del derecho con criterio jurídico, sentido ético y compromiso social.",
    duracion:"9 cuatrimestres", modalidad:"Escolarizada / Mixta",
    perfilEgreso:[
      "Conocimiento del marco jurídico vigente, principios constitucionales y fundamentos de las principales áreas del derecho.",
      "Capacidad de análisis, interpretación normativa y argumentación jurídica oral y escrita con apego a la ley.",
      "Criterio para brindar orientación legal, revisar documentación jurídica y dar seguimiento a procedimientos legales.",
      "Actitud ética, sentido de justicia y disposición para el diálogo y la solución pacífica de controversias.",
    ],
  },
  {
    code:"LMER", nivel:"Licenciatura", rvoe:"20263908", nombre:"Mercadotecnia", icono:"📣", img:"/programas/lmer.webp",
    desc:"Aprende a analizar mercados, fortalecer marcas y diseñar estrategias comerciales en medios tradicionales y digitales.",
    duracion:"9 cuatrimestres", modalidad:"Escolarizada / Mixta",
    perfilEgreso:[
      "Comprensión de los principios de mercadotecnia, comunicación comercial y posicionamiento de productos o servicios.",
      "Capacidad para analizar necesidades del consumidor, estudiar mercados e identificar oportunidades comerciales.",
      "Habilidades para planear acciones promocionales, gestión de marca y comunicación en canales tradicionales y digitales.",
      "Criterio comercial orientado a fortalecer la relación entre organizaciones y clientes de forma responsable.",
    ],
  },
  {
    code:"LCON", nivel:"Licenciatura", nombre:"Contaduría", icono:"🧾", img:"/programas/lcon.webp",
    desc:"Fórmate en contabilidad, análisis financiero y cumplimiento fiscal para el entorno administrativo y empresarial.",
    duracion:"9 cuatrimestres", modalidad:"Escolarizada / Mixta",
    perfilEgreso:[
      "Conocimiento de los principios contables y la normatividad vigente para el registro de operaciones financieras.",
      "Capacidad para apoyar la elaboración de estados financieros e interpretar información contable para la toma de decisiones.",
      "Criterio para colaborar en el cumplimiento de obligaciones fiscales y procesos básicos de control interno.",
      "Responsabilidad profesional y manejo ético, ordenado y transparente de la información financiera.",
    ],
  },
];

const maestrias = [
  {
    code:"MED", nivel:"Maestría", nombre:"Maestría en Educación y Docencia", icono:"🎓", img:"/programas/med.webp",
    desc:"Fortalece tu labor educativa con fundamentos pedagógicos, prácticas de enseñanza e investigación aplicada.",
    duracion:"4 cuatrimestres", modalidad:"En línea / Mixta",
    perfilEgreso:[
      "Comprensión crítica de los fundamentos pedagógicos y los retos actuales del entorno educativo y docente.",
      "Capacidad para diseñar, aplicar y evaluar estrategias de enseñanza orientadas a fortalecer el aprendizaje.",
      "Habilidades de investigación aplicada para analizar problemáticas educativas y proponer planes de mejora.",
      "Criterio académico y compromiso ético para contribuir al desarrollo y calidad de los procesos formativos.",
    ],
  },
];

const doctorados = [
  {
    code:"DPI", nivel:"Doctorado", nombre:"Doctorado en Transformación Disruptiva con IA", icono:"🤖", img:"/programas/dpi.webp",
    desc:"Forma especialistas capaces de comprender, analizar y aplicar metodologías y tecnologías emergentes con inteligencia artificial.",
    duracion:"6 cuatrimestres", modalidad:"En línea / Mixta",
    perfilEgreso:[
      "Capacidad para comprender y analizar teorías, metodologías y tecnologías emergentes en contextos educativos y organizacionales.",
      "Habilidades de investigación aplicada para diseñar, implementar y evaluar proyectos con integración de inteligencia artificial.",
      "Visión crítica y estratégica frente a la transformación tecnológica, su impacto humano y los criterios éticos de uso.",
      "Liderazgo académico y profesional para proponer soluciones fundamentadas en evidencia dentro de su campo de acción.",
    ],
  },
];

const ALL_PROGRAMAS = [...licenciaturas, ...maestrias, ...doctorados];

const slugifyPrograma = (prog) => {
  if (!prog) return "";
  return prog.nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

const getRoutePath = (page, ofertaLevel = "licenciaturas", selectedCarrera = null) => {
  switch (page) {
    case "home": return "/";
    case "conocenos": return "/conocenos";
    case "oferta":
      if (ofertaLevel === "maestrias") return "/oferta/maestrias";
      if (ofertaLevel === "doctorados") return "/oferta/doctorado";
      return "/oferta";
    case "carrera":
      return selectedCarrera ? `/oferta/${slugifyPrograma(selectedCarrera)}` : "/oferta";
    case "moodle": return "/moodle";
    case "blog": return "/vida-estudiantil";
    case "becas": return "/becas";
    case "informes": return "/informes";
    case "privacidad": return "/aviso-de-privacidad";
    default: return "/";
  }
};

const parseRoutePath = (pathname) => {
  const clean = (pathname || "/").toLowerCase().replace(/\/+$/, "") || "/";
  if (clean === "/") return { page: "home", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/conocenos") return { page: "conocenos", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/moodle" || clean === "/plataforma") return { page: "moodle", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/vida-estudiantil" || clean === "/blog") return { page: "blog", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/becas") return { page: "becas", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/informes") return { page: "informes", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/aviso-de-privacidad" || clean === "/privacidad") return { page: "privacidad", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/oferta" || clean === "/oferta/licenciaturas") return { page: "oferta", ofertaLevel: "licenciaturas", selectedCarrera: null };
  if (clean === "/oferta/maestrias") return { page: "oferta", ofertaLevel: "maestrias", selectedCarrera: null };
  if (clean === "/oferta/doctorado" || clean === "/oferta/doctorados") return { page: "oferta", ofertaLevel: "doctorados", selectedCarrera: null };
  if (clean.startsWith("/oferta/")) {
    const slug = clean.slice("/oferta/".length);
    const matched = ALL_PROGRAMAS.find(
      (p) => slugifyPrograma(p) === slug || p.code.toLowerCase() === slug
    );
    if (matched) {
      const lvl = maestrias.some((m) => m.code === matched.code)
        ? "maestrias"
        : doctorados.some((d) => d.code === matched.code)
          ? "doctorados"
          : "licenciaturas";
      return { page: "carrera", ofertaLevel: lvl, selectedCarrera: matched };
    }
    return { page: "oferta", ofertaLevel: "licenciaturas", selectedCarrera: null };
  }
  return { page: "home", ofertaLevel: "licenciaturas", selectedCarrera: null };
};

const becas = [
  { clave:"01", tipo:"Beca de Excelencia Académica", desc:"Para estudiantes con promedio mínimo de 9.0. Cubre hasta el 30% de la colegiatura." },
  { clave:"02", tipo:"Beca por Referido",             desc:"Si recomiendas a un amigo o familiar y se inscribe, ambos reciben un descuento especial." },
  { clave:"03", tipo:"Beca Empresarial",              desc:"Para empleados de empresas con convenio activo con la UGC. Consulta si tu empresa está en el listado." },
  { clave:"04", tipo:"Beca de Continuidad",           desc:"Para alumnos que mantienen buen promedio y puntualidad en pagos a lo largo de su carrera." },
];

const empresas = [
  "COPPEL",
  "CULIACÁN ROJO",
  "DESPACHOS JURÍDICOS ASOCIADOS",
  "SINALOA FRESH",
  "GRUPO BAFAR",
  "H. AYUNTAMIENTO DE CULIACÁN",
  "FENIX CONTADORES",
  "IMPORTADORA DEL PACÍFICO",
  "CAFFENIO",
  "MAJA",
  "HEINEKEN MÉXICO",
  "VALDEZ BALUARTE",
  "CANACO",
  "AGRÍCOLA EL SABINO",
  "SALUD DIGNA",
  "AGROINDUSTRIAS DEL NORTE",
  "EMPREMMEXI",
  "GEGNETWORK",
  "CIAD",
  "VAS A VER",
  "GPF ASESORÍA DE NEGOCIOS",
  "CONFIE",
  "PREPARATORIA SIGLO XXI",
  "DEPROMIX",
  "FAMILY FITNESS",
  "CONSTRUGAR",
  "VER DE VERDAD",
  "GRUPO PANAMÁ",
  "CASA LEY",
  "INICIATIVA SINALOA A.C.",
  "LEA",
  "GC1 HOLDING",
  "JOVA",
];

const heroSlides = [
  { img: "/hero-enero2027.webp", tag:"Inscripciones Enero 2027", title:"Inicia tu licenciatura\nen Enero 2027", sub:"Desde $1,500 al mes, termínala en 3 años, sin dejar de trabajar.", pos:"center 45%", ctaLabel:"Ver carreras", ctaPage:"oferta", ctaLevel:"licenciaturas", secondaryLabel:"Becas disponibles", secondaryPage:"becas", secondaryScrollTo:"solicitar" },
  { img: "/hero1.webp?v=5", tag:"Educación con propósito",       title:"Impulsa tu\ndesarrollo profesional",        sub:"Programas académicos diseñados para el mundo laboral actual.", pos:"center 38%", ctaScrollTo:"informes" },
  { img: "/hero2.webp?v=6", tag:"Campus Culiacán",               title:"Un campus\npensado para ti",                sub:"Instalaciones modernas y un ambiente que impulsa tu desarrollo.", pos:"center 68%", ctaLabel:"Conoce más", ctaPage:"conocenos" },
  { img: "/hero3.webp?v=5", tag:"Comunidad UGC",                 title:"Forma parte de\nnuestra comunidad",         sub:"Únete a miles de egresados que ya transformaron su vida profesional.", pos:"center 20%", ctaLabel:"Nuestros alumnos", ctaScrollTo:"perfil" },
  { img: "/hero4.webp?v=5", tag:"Educación accesible",           title:"Calidad universitaria\nal alcance de todos", sub:"Licenciaturas, maestrías y doctorado con colegiaturas accesibles.", ctaLabel:"Becas y convenios", ctaPage:"becas" },
  { img: "/hero5.webp?v=5", tag:"20 años formando líderes",      title:"Tu futuro\nempieza aquí",                   sub:"Estudia sin dejar de trabajar con horarios flexibles diseñados para ti.", pos:"center 38%", ctaScrollTo:"informes" },
];

const INITIAL_POSTS = [
  {
    id: "ugc-video-perfil",
    titulo: "Así se vive UGC Campus Culiacán",
    categoria: "Informativo",
    fecha: "Campus Culiacán",
    img: "https://res.cloudinary.com/v1mfmsi6/video/upload/so_5,f_jpg,q_auto/v1794676806/UGC_Radio.jpg",
    videoUrl: "https://res.cloudinary.com/v1mfmsi6/video/upload/q_auto,vc_auto/v1794676806/UGC_Radio.mp4",
    resumen: "Conoce nuestro modelo académico con horarios flexibles, claustro docente en activo y formación universitaria diseñada para quienes trabajan y buscan seguir creciendo profesionalmente.",
    tipo: "video",
  },
  {
    id: "ugc-foto-entorno",
    titulo: "Entorno Ejecutivo y Comunidad UGC en Tres Ríos",
    categoria: "Galería",
    fecha: "Campus Culiacán",
    img: "/inst.webp",
    resumen: "Aulas ejecutivas, conectividad corporativa y espacios diseñados para conectar tu preparación universitaria con la vida profesional real en Privanzas Center, Desarrollo Urbano Tres Ríos.",
    tipo: "galeria",
  },
];

/* ─── SHARED COMPONENTS ────────────────────────────────────────────────────── */

function FacebookIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
    </svg>
  );
}

function InstagramIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function WhatsAppIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <path d="M16 2C8.268 2 2 8.268 2 16c0 2.46.666 4.76 1.822 6.74L2 30l7.494-1.788A13.934 13.934 0 0016 30c7.732 0 14-6.268 14-14S23.732 2 16 2zm0 25.5a11.44 11.44 0 01-5.87-1.615l-.42-.252-4.45 1.062 1.09-4.316-.276-.444A11.5 11.5 0 1116 27.5zm6.34-8.616c-.348-.174-2.06-1.016-2.38-1.132-.318-.116-.55-.174-.782.174-.232.348-.9 1.132-1.1 1.364-.202.232-.406.26-.754.086-.348-.174-1.47-.542-2.8-1.726-1.034-.924-1.732-2.064-1.934-2.412-.202-.348-.022-.536.152-.708.156-.156.348-.406.522-.608.174-.202.232-.348.348-.58.116-.232.058-.436-.028-.608-.086-.174-.782-1.886-1.072-2.582-.282-.678-.568-.586-.782-.596l-.666-.012c-.232 0-.608.086-.928.434-.318.348-1.216 1.188-1.216 2.9s1.244 3.364 1.418 3.596c.174.232 2.45 3.74 5.936 5.246.83.358 1.478.572 1.984.732.834.264 1.592.226 2.192.138.668-.1 2.06-.842 2.35-1.656.29-.814.29-1.512.202-1.656-.086-.144-.318-.232-.666-.406z" />
    </svg>
  );
}

function GoogleMapsIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#1A73E8" d="M14.45 2.3A7.5 7.5 0 0 0 6.1 6.4l4.15 3.48z" />
      <path fill="#EA4335" d="M6.1 6.4A7.46 7.46 0 0 0 4.5 11c0 1.8.65 3.35 1.55 4.72l4.2-5.84z" />
      <path fill="#4285F4" d="M12 6.5a3 3 0 0 1 2.27 4.95l4.23-5.05A7.5 7.5 0 0 0 14.45 2.3L10.25 9.88A2.99 2.99 0 0 1 12 6.5z" />
      <path fill="#FBBC04" d="M12 12.5a3 3 0 0 1-1.75-2.62L6.05 15.72c.92 1.32 2.02 2.52 3.12 3.98l4.76-6.25c-.54.63-1.15.99-1.93 1.05z" />
      <path fill="#34A853" d="M14.27 11.45 9.17 19.7c.98 1.29 1.98 2.65 2.83 4.3.85-1.65 1.85-3.01 2.83-4.3 1.72-2.26 4.67-5.05 4.67-8.7a7.45 7.45 0 0 0-1-3.6z" />
    </svg>
  );
}

function PhoneIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function MailIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function WhatsAppButton() {
  const isMobile = useIsMobile();
  return (
    <div
      style={{
        position:"fixed",
        bottom: isMobile ? 16 : 24,
        right: isMobile ? 16 : 24,
        zIndex:9999,
        width: isMobile ? 50 : 60,
        height: isMobile ? 50 : 60,
      }}
    >
      <span
        aria-hidden="true"
        className="wa-btn-ring"
        style={{
          position:"absolute",
          inset:0,
          borderRadius:"50%",
          border:"2px solid rgba(37, 211, 102, 0.85)",
          background:"rgba(37, 211, 102, 0.18)",
          pointerEvents:"none",
        }}
      />
      <span
        aria-hidden="true"
        className="wa-btn-ring-2"
        style={{
          position:"absolute",
          inset:0,
          borderRadius:"50%",
          border:"2px solid rgba(37, 211, 102, 0.6)",
          pointerEvents:"none",
        }}
      />
      <a
        href={`https://wa.me/${WHATSAPP_NUM}?text=${WHATSAPP_MSG}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="wa-btn wa-btn-glow"
        style={{
          position:"relative",
          width:"100%",
          height:"100%",
          borderRadius:"50%",
          background:"#25D366",
          display:"flex",
          alignItems:"center",
          justifyContent:"center",
          boxShadow:"0 4px 20px rgba(37,211,102,0.5)",
          textDecoration:"none",
          transition:"transform 0.22s ease, box-shadow 0.22s ease",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = "scale(1.1)";
          e.currentTarget.style.boxShadow = "0 8px 26px rgba(37,211,102,0.68)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = "scale(1)";
          e.currentTarget.style.boxShadow = "0 4px 20px rgba(37,211,102,0.5)";
        }}
      >
        <span className="wa-btn-beat">
          <svg width={isMobile ? 27 : 32} height={isMobile ? 27 : 32} viewBox="0 0 32 32" fill="white" aria-hidden="true">
            <path d="M16 2C8.268 2 2 8.268 2 16c0 2.46.666 4.76 1.822 6.74L2 30l7.494-1.788A13.934 13.934 0 0016 30c7.732 0 14-6.268 14-14S23.732 2 16 2zm0 25.5a11.44 11.44 0 01-5.87-1.615l-.42-.252-4.45 1.062 1.09-4.316-.276-.444A11.5 11.5 0 1116 27.5zm6.34-8.616c-.348-.174-2.06-1.016-2.38-1.132-.318-.116-.55-.174-.782.174-.232.348-.9 1.132-1.1 1.364-.202.232-.406.26-.754.086-.348-.174-1.47-.542-2.8-1.726-1.034-.924-1.732-2.064-1.934-2.412-.202-.348-.022-.536.152-.708.156-.156.348-.406.522-.608.174-.202.232-.348.348-.58.116-.232.058-.436-.028-.608-.086-.174-.782-1.886-1.072-2.582-.282-.678-.568-.586-.782-.596l-.666-.012c-.232 0-.608.086-.928.434-.318.348-1.216 1.188-1.216 2.9s1.244 3.364 1.418 3.596c.174.232 2.45 3.74 5.936 5.246.83.358 1.478.572 1.984.732.834.264 1.592.226 2.192.138.668-.1 2.06-.842 2.35-1.656.29-.814.29-1.512.202-1.656-.086-.144-.318-.232-.666-.406z"/>
          </svg>
        </span>
      </a>
    </div>
  );
}

function Navbar({ currentPage, setPage }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const navItems = [
    { label:"Inicio",           page:"home" },
    { label:"Conócenos",        page:"conocenos" },
    { label:"Oferta Educativa", page:"oferta" },
    { label:"Vida Estudiantil", page:"blog" },
    { label:"Becas",            page:"becas" },
    { label:"Plataforma",       page:"moodle" },
  ];

  return (
    <nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:1000, background: scrolled ? "rgba(92,15,26,0.98)" : "rgba(92,15,26,0.90)", backdropFilter:"blur(14px)", borderBottom: scrolled ? "1px solid rgba(184,131,58,0.25)" : "none", transition:"all 0.35s ease" }}>
      <div style={{ maxWidth:1280, margin:"0 auto", padding:"0 20px", display:"flex", alignItems:"center", justifyContent:"space-between", height:68 }}>
        <button onClick={()=>{ setPage("home"); setMenuOpen(false); }} style={{ background:"none", border:"none", cursor:"pointer", display:"flex", alignItems:"center" }}>
          <img src="/logo.png" alt="UGC" style={{ height:46, width:"auto" }} />
        </button>

        <div className="nav-links" style={{ display:"flex", gap:2, alignItems:"center" }}>
          {navItems.map(item => (
            <button key={item.page} onClick={()=>setPage(item.page)} style={{ background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-body)", fontSize:13, fontWeight:500, letterSpacing:"0.04em", padding:"8px 14px", color: currentPage===item.page ? "var(--gold-light)" : "rgba(255,255,255,0.8)", borderBottom: currentPage===item.page ? "1px solid var(--gold)" : "1px solid transparent", transition:"all 0.2s" }}
              onMouseEnter={e=>{ if(currentPage!==item.page) e.currentTarget.style.color="#fff"; }}
              onMouseLeave={e=>{ if(currentPage!==item.page) e.currentTarget.style.color="rgba(255,255,255,0.8)"; }}
            >{item.label}</button>
          ))}
          <button onClick={()=>setPage("informes")} className="btn-gold" style={{ marginLeft:12, padding:"10px 22px", fontSize:12, letterSpacing:"0.08em" }}>Solicitar Informes</button>
        </div>

        <button className="nav-hamburger" onClick={()=>setMenuOpen(!menuOpen)} style={{ display:"none", background:"none", border:"none", color:"#fff", fontSize:28, cursor:"pointer", alignItems:"center", padding:"4px 8px" }}>
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div style={{ background:"var(--crimson-dark)", padding:"8px 0 20px", borderTop:"1px solid rgba(255,255,255,0.08)" }}>
          {[...navItems, { label:"Solicitar Informes", page:"informes" }].map(item => (
            <button key={item.page} onClick={()=>{ setPage(item.page); setMenuOpen(false); }} style={{ display:"flex", width:"100%", textAlign:"left", background:"none", border:"none", cursor:"pointer", color: currentPage===item.page ? "var(--gold-light)" : "#fff", fontFamily:"var(--font-body)", fontSize:15, fontWeight: currentPage===item.page ? 600 : 400, padding:"14px 24px", borderBottom:"1px solid rgba(255,255,255,0.06)", alignItems:"center", justifyContent:"space-between" }}>
              {item.label}
              {currentPage===item.page && <span style={{ color:"var(--gold)", fontSize:12 }}>●</span>}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}

/* ── Lead Form ─────────────────────────────────────────────────────────────── */
function LeadForm({ defaultPrograma = "", defaultMensaje = "", compact = false, origen = "sitio-web", hideEmail = false }) {
  const isMobile = useIsMobile();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [form, setForm] = useState({ nombre:"", apellido:"", telefono:"", email:"", programa: defaultPrograma, mensaje: defaultMensaje });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (defaultMensaje) {
      setForm(f => ({ ...f, mensaje: defaultMensaje }));
    }
  }, [defaultMensaje]);

  const set = (k,v) => {
    setForm(f=>({...f,[k]:v}));
    if (submitError) setSubmitError("");
    if (errors[k]) {
      setErrors(e => {
        const next = { ...e };
        delete next[k];
        return next;
      });
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.nombre.trim()) {
      errs.nombre = "Ingresa tu nombre.";
    }
    if (!form.apellido.trim()) {
      errs.apellido = "Ingresa tu apellido.";
    }
    const cleanPhone = form.telefono.replace(/[\s\-\(\)]/g, "");
    if (!form.telefono.trim()) {
      errs.telefono = "Ingresa tu número de teléfono.";
    } else if (cleanPhone.length < 10 || !/^\+?\d+$/.test(cleanPhone)) {
      errs.telefono = "Ingresa un número de 10 dígitos.";
    }
    const emailTrimmed = hideEmail ? "" : form.email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (emailTrimmed && !emailPattern.test(emailTrimmed)) {
      errs.email = "Ingresa un correo electrónico válido.";
    }
    if (!form.programa.trim()) {
      errs.programa = "Selecciona un programa académico.";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    const mensajeLimpio = form.mensaje.trim().slice(0, 1500);
    const emailLimpio = hideEmail ? "" : form.email.trim().slice(0, 160);
    const payload = {
      nombre: form.nombre.trim().slice(0, 100),
      apellido: form.apellido.trim().slice(0, 100),
      telefono: form.telefono.trim().slice(0, 25),
      ...(emailLimpio ? { email: emailLimpio } : {}),
      programa: form.programa.trim().slice(0, 150),
      origen: String(origen || "sitio-web").slice(0, 80),
      createdAt: serverTimestamp(),
      ...(mensajeLimpio ? { mensaje: mensajeLimpio } : {}),
    };

    try {
      await addDoc(collection(db, "prospectos"), payload);
      try {
        await sendLeadEmailNotification(payload);
      } catch (mailError) {
        console.warn("[Lead Email Notification Error]", mailError);
      }
      setSent(true);
    } catch (error) {
      const detail = formatFirebaseError(error);
      try {
        handleFirestoreError(error, OperationType.CREATE, "prospectos");
      } catch {
        // El detalle completo quedó registrado en consola.
      }
      setSubmitError(`No se pudo registrar tu solicitud (${detail}).`);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) return (
    <div style={{ textAlign:"center", padding:"48px 24px" }}>
      <div style={{ fontSize:48, marginBottom:16 }}>✅</div>
      <h3 style={{ fontFamily:"var(--font-display)", fontSize:24, color:"var(--crimson)", marginBottom:12 }}>¡Solicitud Enviada!</h3>
      <p style={{ color:"var(--gray)", fontSize:15 }}>Un asesor académico se pondrá en contacto contigo muy pronto.</p>
    </div>
  );

  return (
    <div style={{ display:"flex", flexDirection:"column", gap: isMobile ? 10 : 12 }}>
      <div className="form-col2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap: isMobile ? 10 : 14 }}>
        <div>
          <label className="form-label">Nombre *</label>
          <input
            className="form-input"
            type="text"
            value={form.nombre}
            onChange={e=>set("nombre",e.target.value)}
            placeholder="Juan"
            style={{ borderColor: errors.nombre ? "#C0392B" : undefined }}
          />
          {errors.nombre && <span style={{ color:"#C0392B", fontSize:11, fontFamily:"var(--font-body)", marginTop:3, display:"block" }}>{errors.nombre}</span>}
        </div>
        <div>
          <label className="form-label">Apellido *</label>
          <input
            className="form-input"
            type="text"
            value={form.apellido}
            onChange={e=>set("apellido",e.target.value)}
            placeholder="García"
            style={{ borderColor: errors.apellido ? "#C0392B" : undefined }}
          />
          {errors.apellido && <span style={{ color:"#C0392B", fontSize:11, fontFamily:"var(--font-body)", marginTop:3, display:"block" }}>{errors.apellido}</span>}
        </div>
      </div>
      <div className="form-col2" style={{ display:"grid", gridTemplateColumns: hideEmail ? "1fr" : "1fr 1fr", gap: isMobile ? 10 : 14 }}>
        <div>
          <label className="form-label">Teléfono *</label>
          <input
            className="form-input"
            type="tel"
            value={form.telefono}
            onChange={e=>set("telefono",e.target.value)}
            placeholder="667 123 4567"
            style={{ borderColor: errors.telefono ? "#C0392B" : undefined }}
          />
          {errors.telefono && <span style={{ color:"#C0392B", fontSize:11, fontFamily:"var(--font-body)", marginTop:3, display:"block" }}>{errors.telefono}</span>}
        </div>
        {!hideEmail && (
          <div>
            <label className="form-label">Correo Electrónico (opcional)</label>
            <input
              className="form-input"
              type="email"
              value={form.email}
              onChange={e=>set("email",e.target.value)}
              placeholder="juan@correo.com"
              style={{ borderColor: errors.email ? "#C0392B" : undefined }}
            />
            {errors.email && <span style={{ color:"#C0392B", fontSize:11, fontFamily:"var(--font-body)", marginTop:3, display:"block" }}>{errors.email}</span>}
          </div>
        )}
      </div>
      <div>
        <label className="form-label">Programa de Interés *</label>
        <select
          className="form-input"
          value={form.programa}
          onChange={e=>set("programa",e.target.value)}
          style={{ borderColor: errors.programa ? "#C0392B" : undefined }}
        >
          <option value="">— Selecciona un programa —</option>
          <optgroup label="Licenciaturas">{licenciaturas.map(c=><option key={c.code}>{c.nombre}</option>)}</optgroup>
          <optgroup label="Maestría">{maestrias.map(c=><option key={c.code}>{c.nombre}</option>)}</optgroup>
          <optgroup label="Doctorado">{doctorados.map(c=><option key={c.code}>{c.nombre}</option>)}</optgroup>
        </select>
        {errors.programa && <span style={{ color:"#C0392B", fontSize:11, fontFamily:"var(--font-body)", marginTop:3, display:"block" }}>{errors.programa}</span>}
      </div>
      {!compact && (
        <div>
          <label className="form-label">Mensaje (opcional)</label>
          <textarea className="form-input" rows={isMobile ? 2 : 3} value={form.mensaje} onChange={e=>set("mensaje",e.target.value)} placeholder="¿Tienes alguna pregunta adicional?" style={{ resize:"vertical" }} />
        </div>
      )}
      {submitError && (
        <div style={{ padding:"9px 12px", background:"#FDF2F2", border:"1px solid #F5C6CB", color:"#C0392B", fontSize:12, fontFamily:"var(--font-body)", lineHeight:1.45 }}>
          {submitError}
        </div>
      )}
      <div style={{ paddingTop:4 }}>
        <button onClick={handleSubmit} disabled={submitting} className="btn-primary" style={{ width:"100%", padding: isMobile ? "12px" : "13px", fontSize:12.5, letterSpacing:"0.1em", opacity: submitting ? 0.7 : 1, cursor: submitting ? "wait" : "pointer" }}>
          {submitting ? "Enviando..." : "Enviar Solicitud"}
        </button>
        <p style={{ textAlign:"center", fontSize:11, color:"var(--gray)", marginTop:8, letterSpacing:"0.03em", lineHeight:1.5 }}>
          Al enviar tus datos aceptas nuestro{" "}
          <button
            type="button"
            onClick={()=>setPrivacyOpen(true)}
            style={{ background:"none", border:"none", padding:0, color:"var(--crimson)", fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, textDecoration:"underline", cursor:"pointer" }}
          >
            Aviso de Privacidad
          </button>
          .
        </p>
      </div>

      {privacyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Aviso de Privacidad"
          style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.72)", zIndex:2500, display:"flex", alignItems: isMobile ? "flex-end" : "center", justifyContent:"center", padding: isMobile ? 0 : 24 }}
          onClick={()=>setPrivacyOpen(false)}
        >
          <div
            style={{ background:"#fff", maxWidth:720, width:"100%", maxHeight: isMobile ? "88vh" : "84vh", overflowY:"auto", borderRadius: isMobile ? "16px 16px 0 0" : 0, borderTop:"3px solid var(--gold)", padding: isMobile ? "26px 20px 30px" : "36px 40px", boxShadow:"0 24px 64px rgba(0,0,0,0.22)" }}
            onClick={e=>e.stopPropagation()}
          >
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12, marginBottom:14 }}>
              <div>
                <span className="section-label" style={{ marginBottom:6 }}>Transparencia Institucional</span>
                <h3 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 22 : 26, color:"var(--crimson)", margin:0 }}>Aviso de Privacidad Integral</h3>
              </div>
              <button
                type="button"
                aria-label="Cerrar aviso de privacidad"
                onClick={()=>setPrivacyOpen(false)}
                style={{ background:"none", border:"1px solid #DDD8CF", color:"var(--gray-dark)", width:32, height:32, cursor:"pointer", fontSize:16, flexShrink:0 }}
              >
                ✕
              </button>
            </div>
            <div className="gold-line" style={{ margin:"12px 0 20px" }} />
            <AvisoPrivacidadContent />
            <div style={{ marginTop:24, textAlign:"right" }}>
              <button type="button" onClick={()=>setPrivacyOpen(false)} className="btn-primary" style={{ padding:"11px 26px", fontSize:12 }}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Unified Subpage Banner ────────────────────────────────────────────────── */
function PageBanner({ label, title, subtitle, image, slotName }) {
  const isMobile = useIsMobile();
  return (
    <div style={{ background:"var(--crimson-dark)", padding: isMobile ? "38px 20px 42px" : "52px 24px 56px", position:"relative", overflow:"hidden" }}>
      {image && (
        <div
          data-slot={slotName}
          style={{
            position:"absolute",
            inset:0,
            backgroundImage:`url(${image})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity: 0.28,
            filter: "grayscale(12%)",
          }}
        />
      )}
      <div style={{ position:"absolute", inset:0, background:"linear-gradient(110deg, rgba(92,15,26,0.88) 25%, rgba(92,15,26,0.68) 100%)" }} />
      <div style={{ maxWidth:1100, margin:"0 auto", position:"relative", zIndex:1 }}>
        <span className="section-label" style={{ color:"var(--gold-light)", marginBottom:10 }}>{label}</span>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.85rem,3.6vw,2.85rem)", color:"#fff", marginTop:4, marginBottom:14, lineHeight:1.15 }}>{title}</h1>
        <div style={{ width:48, height:2, background:"var(--gold)" }} />
        {subtitle && (
          <p style={{ fontFamily:"var(--font-body)", fontSize:14, color:"rgba(255,255,255,0.88)", maxWidth:560, marginTop:14, lineHeight:1.65 }}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

/* ─── CONVENIOS RAIN CASCADE FIELD ─────────────────────────────────────────── */
function ConveniosFloatField({ items, isMobile }) {
  const fieldRef = useRef(null);
  const cardRefs = useRef([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let drops = [];

    const setupLanes = () => {
      const W = field.clientWidth || (isMobile ? 360 : 1280);
      const H = field.clientHeight || (isMobile ? 164 : 152);
      const numLanes = W >= 1120 ? 5 : W >= 740 ? 3 : 2;
      const laneW = W / numLanes;
      const speeds = numLanes === 5
        ? [15, 21, 13, 19, 16]
        : numLanes === 3
          ? [15, 20, 14]
          : [13, 17];

      const lanes = Array.from({ length: numLanes }, () => []);
      items.forEach((_, idx) => {
        lanes[idx % numLanes].push(idx);
      });

      const nextDrops = [];
      lanes.forEach((laneItems, laneIdx) => {
        let maxH = 30;
        const sizes = laneItems.map((idx) => {
          const el = cardRefs.current[idx];
          const w = el ? el.offsetWidth : 130;
          const h = el ? el.offsetHeight : 30;
          if (h > maxH) maxH = h;
          return { w, h };
        });

        const stepY = maxH + (isMobile ? 46 : 56);
        const loopH = Math.max(H + maxH + 64, laneItems.length * stepY);
        const speed = speeds[laneIdx % speeds.length];
        const lanePhase = ((laneIdx * 0.618) % 1) * loopH;

        laneItems.forEach((idx, posInLane) => {
          const el = cardRefs.current[idx];
          if (!el) return;
          const { w } = sizes[posInLane];
          const centerX = laneW * (laneIdx + 0.5) - w * 0.5;
          const driftX = (posInLane % 2 === 0 ? 1 : -1) * (isMobile ? 6 : 16);
          const x = Math.min(Math.max(8, W - w - 8), Math.max(8, centerX + driftX));
          const baseY = (posInLane * stepY + lanePhase) % loopH;
          nextDrops.push({ el, x, baseY, loopH, maxH, speed });
        });
      });

      drops = nextDrops;
    };

    const renderFrame = (elapsed) => {
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        const y = ((d.baseY + elapsed * d.speed) % d.loopH) - d.maxH - 12;
        d.el.style.transform = `translate3d(${d.x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    };

    setupLanes();
    renderFrame(0);
    setReady(true);

    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        setupLanes();
        if (reducedMotion) renderFrame(0);
      });
      ro.observe(field);
    }

    if (reducedMotion) {
      return () => { ro?.disconnect(); };
    }

    let rafId = null;
    const startTime = performance.now();

    const step = (now) => {
      renderFrame((now - startTime) * 0.001);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [items, isMobile]);

  return (
    <div
      ref={fieldRef}
      aria-hidden="true"
      style={{
        position:"absolute",
        inset:0,
        overflow:"hidden",
        pointerEvents:"none",
        userSelect:"none",
        zIndex:1,
        opacity: ready ? 1 : 0,
        transition:"opacity 0.45s ease",
        WebkitMaskImage:"linear-gradient(to bottom, transparent 0%, #000 18%, #000 82%, transparent 100%)",
        maskImage:"linear-gradient(to bottom, transparent 0%, #000 18%, #000 82%, transparent 100%)",
      }}
    >
      {items.map((empresa, idx) => (
        <div
          key={empresa}
          ref={(el) => { cardRefs.current[idx] = el; }}
          className="convenio-glass-card"
          style={{
            padding: isMobile ? "6px 12px" : "8px 16px",
          }}
        >
          <span
            style={{
              position:"relative",
              zIndex:1,
              whiteSpace:"nowrap",
              fontFamily:"var(--font-body)",
              fontSize: isMobile ? 9.5 : 11,
              fontWeight:600,
              letterSpacing: isMobile ? "0.06em" : "0.08em",
              color:"rgba(255, 255, 255, 0.86)",
            }}
          >
            {empresa}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─── HOME PAGE ─────────────────────────────────────────────────────────────── */
function HomePage({ setPage, onSelectNivel }) {
  const isMobile = useIsMobile();
  const [slideState, setSlideState] = useState({ current: 0, prev: null, dir: 1 });
  const [videoStarted, setVideoStarted] = useState(false);
  const currentSlide = slideState.current;
  const touchStartX = useRef(null);
  const perfilSectionRef = useRef(null);
  const informesSectionRef = useRef(null);

  const goToSlide = (nextIdx, explicitDir) => {
    setSlideState(s => {
      if (nextIdx === s.current) return s;
      const dir = explicitDir !== undefined ? explicitDir : (nextIdx > s.current ? 1 : -1);
      return { current: nextIdx, prev: s.current, dir };
    });
  };

  const nextSlide = () => {
    setSlideState(s => ({
      current: (s.current + 1) % heroSlides.length,
      prev: s.current,
      dir: 1,
    }));
  };

  const prevSlideFn = () => {
    setSlideState(s => ({
      current: (s.current - 1 + heroSlides.length) % heroSlides.length,
      prev: s.current,
      dir: -1,
    }));
  };

  useEffect(() => {
    const t = setTimeout(nextSlide, 8000);
    return () => clearTimeout(t);
  }, [currentSlide]);

  // Swipe support for hero on mobile
  const handleTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) nextSlide();
      else prevSlideFn();
    }
    touchStartX.current = null;
  };

  const niveles = [
    { key:"licenciaturas", label:"Licenciaturas", desc:"Formación profesional de alto nivel con validez oficial ante la SEP." },
    { key:"maestrias",     label:"Maestrías",     desc:"Especialización y desarrollo de competencias avanzadas para profesionales." },
    { key:"doctorados",    label:"Doctorado",     desc:"Investigación de vanguardia e innovación en áreas de transformación global." },
  ];

  const stats = [
    { num:"20+", label:"Años de experiencia académica" },
    { num:"3,000+", label:"Egresados formados" },
    { num:"RVOE", label:"Validez oficial SEP" },
    { num:"100+", label:"Empresas con convenio" },
  ];

  return (
    <div>
      {/* ── HERO CAROUSEL ── */}
      <section
        style={{ height: isMobile ? "78svh" : "70vh", minHeight: isMobile ? 480 : 500, maxHeight: 620, paddingTop: 68, position:"relative", overflow:"hidden", display:"flex", alignItems:"center", color:"white" }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Flechas — ocultas en móvil via CSS */}
        <button className="hero-arrow" onClick={prevSlideFn} aria-label="Anterior"
          style={{ position:"absolute", left:20, zIndex:10, background:"rgba(0,0,0,0.22)", border:"none", color:"white", fontSize:36, cursor:"pointer", borderRadius:"50%", width:46, height:46, display:"flex", alignItems:"center", justifyContent:"center", paddingBottom:"5px", transition:"background 0.2s" }}>‹</button>
        <button className="hero-arrow" onClick={nextSlide} aria-label="Siguiente"
          style={{ position:"absolute", right:20, zIndex:10, background:"rgba(0,0,0,0.22)", border:"none", color:"white", fontSize:36, cursor:"pointer", borderRadius:"50%", width:46, height:46, display:"flex", alignItems:"center", justifyContent:"center", paddingBottom:"5px", transition:"background 0.2s" }}>›</button>

        {/* Slides pre-montados para disolvencia suave sin saltos laterales */}
        <div style={{ position:"absolute", inset:0, overflow:"hidden", background:"#2E080F" }}>
          {heroSlides.map((slide, idx) => {
            const isCurrent = idx === currentSlide;
            const isPrev = idx === slideState.prev;
            return (
              <img
                key={slide.img}
                src={slide.img}
                alt={`${slide.tag} — Universidad del Golfo de California · UGC Campus Culiacán`}
                loading="eager"
                decoding="async"
                style={{
                  position:"absolute",
                  inset:0,
                  width:"100%",
                  height:"100%",
                  objectFit:"cover",
                  objectPosition: slide.pos || "center",
                  opacity: isCurrent ? 1 : 0,
                  transform: `scale(${isCurrent ? 1 : 1.025})`,
                  transition: isCurrent
                    ? "opacity 1.05s cubic-bezier(0.4, 0, 0.2, 1), transform 1.45s cubic-bezier(0.22, 1, 0.36, 1)"
                    : isPrev
                      ? "opacity 0.75s ease 0.3s, transform 1.2s ease"
                      : "none",
                  zIndex: isCurrent ? 2 : (isPrev ? 1 : 0),
                  pointerEvents:"none",
                  willChange:"opacity, transform",
                }}
              />
            );
          })}
        </div>
        <div style={{ position:"absolute", inset:0, background: isMobile ? "linear-gradient(180deg, rgba(92,15,26,0.78) 0%, rgba(26,22,18,0.72) 100%)" : "linear-gradient(110deg, rgba(92,15,26,0.85) 45%, rgba(26,22,18,0.45) 100%)", pointerEvents:"none", zIndex:3 }} />

        <div className="hero-content" style={{ maxWidth:1280, margin:"0 auto", padding: isMobile ? "0 20px" : "0 48px", width:"100%", position:"relative", zIndex:4 }}>
          <div key={currentSlide} style={{ maxWidth: isMobile ? "100%" : 660, animation:"ugcHeroTextIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both" }}>
            <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.2em", textTransform:"uppercase", color:"var(--gold-light)", display:"block", marginBottom:12 }}>
              — {heroSlides[currentSlide].tag}
            </span>
            <h1 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? "clamp(2rem,8.5vw,2.75rem)" : "clamp(2.6rem,4.6vw,4.3rem)", fontWeight:800, lineHeight:1.08, marginBottom:16, whiteSpace:"pre-line" }}>
              {heroSlides[currentSlide].title}
            </h1>
            <p style={{ fontFamily:"var(--font-body)", fontSize: isMobile ? "0.95rem" : "clamp(0.98rem,1.5vw,1.15rem)", opacity:0.9, marginBottom:26, lineHeight:1.65, maxWidth:520 }}>
              {heroSlides[currentSlide].sub}
            </p>
            <div className="btn-hero-wrap" style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
              <button
                onClick={() => {
                  const slide = heroSlides[currentSlide];
                  if (slide.ctaScrollTo === "informes") {
                    informesSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
                  } else if (slide.ctaScrollTo === "perfil") {
                    perfilSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
                  } else if (slide.ctaPage === "oferta" && slide.ctaLevel) {
                    onSelectNivel(slide.ctaLevel);
                  } else {
                    setPage(slide.ctaPage || "informes", slide.ctaScrollTo || null);
                  }
                }}
                className="btn-gold"
                style={{ padding:"13px 34px" }}
              >
                {heroSlides[currentSlide].ctaLabel || "Solicitar Información"}
              </button>
              <button
                onClick={() => {
                  const slide = heroSlides[currentSlide];
                  setPage(slide.secondaryPage || "oferta", slide.secondaryScrollTo || null);
                }}
                className="btn-outline"
                style={{ padding:"13px 34px" }}
              >
                {heroSlides[currentSlide].secondaryLabel || "Ver Programas"}
              </button>
            </div>
          </div>
        </div>

        {/* Slide dots */}
        <div style={{ position:"absolute", bottom:20, left:"50%", transform:"translateX(-50%)", display:"flex", gap:10, zIndex:5 }}>
          {heroSlides.map((_,idx)=>(
            <button key={idx} onClick={()=>goToSlide(idx)} aria-label={`Diapositiva ${idx+1}`} style={{ width: currentSlide===idx ? 28 : 10, height:10, borderRadius:5, border:"none", background: currentSlide===idx ? "var(--gold)" : "rgba(255,255,255,0.35)", cursor:"pointer", transition:"all 0.3s" }} />
          ))}
        </div>
      </section>

      {/* ── 2. FRANJA DE CIFRAS INSTITUCIONALES ── */}
      <section style={{ padding: isMobile ? "20px 16px" : "26px 24px", background:"var(--crimson-dark)", borderBottom:"1px solid rgba(184,131,58,0.2)" }}>
        <div style={{ maxWidth:1100, margin:"0 auto" }}>
          <div className="stats-grid" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:1, background:"rgba(255,255,255,0.08)" }}>
            {stats.map((s,i) => (
              <div key={i} style={{ padding: isMobile ? "14px 10px" : "18px 20px", textAlign:"center", background:"var(--crimson-dark)" }}>
                <div style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.5rem,3vw,2.3rem)", fontWeight:800, color:"var(--gold-light)", lineHeight:1, marginBottom:4 }}>{s.num}</div>
                <div style={{ fontFamily:"var(--font-body)", fontSize: isMobile ? 11 : 12.5, color:"rgba(255,255,255,0.75)", letterSpacing:"0.03em", lineHeight:1.4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. NIVELES ACADÉMICOS ── */}
      <section style={{ padding: isMobile ? "28px 16px 32px" : "34px 24px 38px", background:"var(--off-white)", position:"relative", overflow:"hidden" }}>
        <div
          data-slot="niveles-bg"
          aria-hidden="true"
          style={{
            position:"absolute",
            inset:-6,
            backgroundImage:`url(${NIVELES_BG_IMG})`,
            backgroundSize:"cover",
            backgroundPosition:"center bottom",
            filter:"blur(1.8px)",
            transform:"scale(1.01)",
            opacity:0.96,
            pointerEvents:"none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position:"absolute",
            inset:0,
            background:"linear-gradient(180deg, rgba(248, 246, 242, 0.80) 0%, rgba(248, 246, 242, 0.32) 45%, rgba(248, 246, 242, 0.42) 100%)",
            pointerEvents:"none",
          }}
        />
        <div style={{ maxWidth:1140, margin:"0 auto", position:"relative", zIndex:1 }}>
          <div style={{ textAlign:"center", marginBottom: isMobile ? 16 : 22 }}>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.7rem,3.2vw,2.45rem)", color:"var(--crimson)", marginTop:0 }}>Niveles Académicos</h2>
            <div className="gold-line" style={{ margin:"10px auto 0" }} />
          </div>

          <div className="niveles-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap: isMobile ? 14 : 22, alignItems:"stretch" }}>
            {niveles.map((nivel) => (
              <div key={nivel.key} className="nivel-card beca-card" style={{ display:"flex" }}>
                <div className="nivel-card-glass" aria-hidden="true" />
                <button
                  onClick={()=>onSelectNivel(nivel.key)}
                  style={{
                    position:"relative",
                    zIndex:1,
                    width:"100%",
                    background:"none",
                    border:"none",
                    cursor:"pointer",
                    padding: isMobile ? "24px 18px 20px" : "28px 24px 22px",
                    textAlign:"center",
                    display:"flex",
                    flexDirection:"column",
                    alignItems:"center",
                    justifyContent:"space-between",
                  }}
                >
                  <div>
                    <h3 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 22 : 26, fontWeight:700, color:"var(--crimson)", marginBottom:8, lineHeight:1.15 }}>
                      {nivel.label}
                    </h3>
                    <p style={{ fontFamily:"var(--font-body)", fontSize: isMobile ? 13 : 13.5, color:"var(--gray-dark)", lineHeight:1.55, maxWidth:"30ch", margin:"0 auto 14px" }}>
                      {nivel.desc}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    style={{
                      display:"inline-flex",
                      alignItems:"center",
                      justifyContent:"center",
                      color:"var(--gold)",
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points={isMobile ? "9 6 15 12 9 18" : "6 9 12 15 18 9"} />
                    </svg>
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. NUESTRO PERFIL DE ALUMNO (Video opcional, sin autoplay) ── */}
      <section ref={perfilSectionRef} className="section-pad" style={{ padding: isMobile ? "44px 20px 52px" : "60px 24px 68px", background:"#FFFFFF", borderTop:"1px solid #EAE6DF", scrollMarginTop:68 }}>
        <div
          style={{
            maxWidth:1140,
            margin:"0 auto",
            display:"grid",
            gridTemplateColumns: isMobile ? "1fr" : "0.95fr 1.15fr",
            gap: isMobile ? 24 : 52,
            alignItems:"center",
          }}
        >
          <div style={{ textAlign: isMobile ? "center" : "left" }}>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.7rem,2.9vw,2.35rem)", fontWeight:700, color:"var(--crimson)", margin:0, lineHeight:1.15 }}>
              Nuestro perfil de alumno
            </h2>
            <div className="gold-line" style={{ margin: isMobile ? "14px auto 16px" : "16px 0 20px" }} />
            <p style={{ fontFamily:"var(--font-body)", fontSize: isMobile ? 14 : 15, color:"var(--gray-dark)", maxWidth: isMobile ? "44ch" : "46ch", margin: isMobile ? "0 auto" : 0, lineHeight:1.72 }}>
              Diseñado para quienes deciden superarse profesionalmente sin pausar su trabajo: un modelo de <strong>horarios flexibles</strong> respaldado por un <strong>claustro docente en activo</strong> —especialistas que ejercen su profesión y llevan la realidad del mercado al aula.
            </p>
          </div>

          <div
            style={{
              position:"relative",
              width:"100%",
              maxWidth: isMobile ? 540 : 580,
              margin: isMobile ? "0 auto" : "0 0 0 auto",
              aspectRatio:"16 / 9",
              background:"#1B060A",
              borderTop:"3px solid var(--gold)",
              boxShadow:"0 18px 46px rgba(0,0,0,0.13)",
              overflow:"hidden",
            }}
          >
            {videoStarted ? (
              <video
                controls
                autoPlay
                playsInline
                preload="metadata"
                poster="https://res.cloudinary.com/v1mfmsi6/video/upload/so_5,f_jpg,q_auto/v1794676806/UGC_Radio.jpg"
                style={{ width:"100%", height:"100%", display:"block", objectFit:"cover", background:"#000" }}
              >
                <source src="https://res.cloudinary.com/v1mfmsi6/video/upload/q_auto,vc_auto/v1794676806/UGC_Radio.mp4" type="video/mp4" />
                <source src="https://res.cloudinary.com/v1mfmsi6/video/upload/v1794676806/UGC_Radio.mp4" type="video/mp4" />
                Tu navegador no soporta la reproducción de video HTML5.
              </video>
            ) : (
              <button
                type="button"
                onClick={()=>setVideoStarted(true)}
                aria-label="Reproducir video: Nuestro perfil de alumno"
                style={{
                  position:"relative",
                  width:"100%",
                  height:"100%",
                  padding:0,
                  border:"none",
                  background:"none",
                  cursor:"pointer",
                  display:"block",
                }}
                onMouseEnter={e => {
                  const circle = e.currentTarget.querySelector("[data-play-btn]");
                  if (circle) circle.style.transform = "scale(1.08)";
                }}
                onMouseLeave={e => {
                  const circle = e.currentTarget.querySelector("[data-play-btn]");
                  if (circle) circle.style.transform = "scale(1)";
                }}
              >
                <img
                  src="https://res.cloudinary.com/v1mfmsi6/video/upload/so_5,f_jpg,q_auto/v1794676806/UGC_Radio.jpg"
                  alt="Nuestro perfil de alumno"
                  loading="lazy"
                  style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position:"absolute",
                    inset:0,
                    background:"linear-gradient(180deg, rgba(27,6,10,0.20) 0%, rgba(27,6,10,0.50) 100%)",
                  }}
                />
                <div
                  style={{
                    position:"absolute",
                    inset:0,
                    display:"flex",
                    flexDirection:"column",
                    alignItems:"center",
                    justifyContent:"center",
                    gap:10,
                  }}
                >
                  <div
                    data-play-btn="true"
                    style={{
                      width: isMobile ? 58 : 66,
                      height: isMobile ? 58 : 66,
                      borderRadius:"50%",
                      background:"rgba(139,26,40,0.92)",
                      border:"2px solid rgba(212,168,83,0.9)",
                      boxShadow:"0 12px 32px rgba(0,0,0,0.35)",
                      display:"flex",
                      alignItems:"center",
                      justifyContent:"center",
                      transition:"transform 0.25s ease, background 0.25s ease",
                    }}
                  >
                    <svg width={isMobile ? 20 : 23} height={isMobile ? 20 : 23} viewBox="0 0 24 24" fill="#fff" style={{ marginLeft:3 }}>
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  </div>
                  <span
                    style={{
                      fontFamily:"var(--font-body)",
                      fontSize:11,
                      fontWeight:600,
                      letterSpacing:"0.15em",
                      textTransform:"uppercase",
                      color:"#fff",
                      textShadow:"0 1px 8px rgba(0,0,0,0.55)",
                    }}
                  >
                    Reproducir video · 0:32
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── 5. SOLICITAR INFORMACIÓN ── */}
      <section ref={informesSectionRef} style={{ padding: isMobile ? "38px 16px 42px" : "80px 24px", background:"#5C0F1A", position:"relative", overflow:"hidden", scrollMarginTop:68 }}>
        {!isMobile && <>
          <div style={{ position:"absolute", top:0, left:0, width:"42%", height:"100%", background:"var(--crimson-dark)", zIndex:0 }} />
          <div style={{ position:"absolute", top:0, left:"42%", width:"8%", height:"100%", background:"linear-gradient(to right, var(--crimson-dark), transparent)", zIndex:0 }} />
        </>}

        <div className="leadform-grid" style={{ maxWidth:1200, margin:"0 auto", position:"relative", zIndex:1, display:"grid", gridTemplateColumns:"1fr 1fr", gap:80, alignItems:"center" }}>
          <div className="leadform-copy" style={{ color:"#fff" }}>
            <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.18em", textTransform:"uppercase", color:"var(--gold-light)", display:"block", marginBottom: isMobile ? 10 : 16 }}>— Dar el primer paso</span>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.75rem,3vw,2.65rem)", fontWeight:700, lineHeight:1.15, marginBottom: isMobile ? 14 : 20 }}>Solicita información<br/><em>sin compromiso</em></h2>
            <div style={{ width:48, height:2, background:"var(--gold)", marginBottom: isMobile ? 16 : 24 }} />
            <p style={{ fontFamily:"var(--font-body)", fontSize: isMobile ? 14 : 15, lineHeight:1.68, opacity:0.88, marginBottom: isMobile ? 0 : 26 }}>
              Un asesor académico personalizado te contactará para resolver todas tus dudas sobre costos, becas, modalidad y fechas de inicio.
            </p>
            {!isMobile && (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {["Orientación académica personalizada", "Información de costos y becas disponibles", "Sin compromisos de inscripción"].map(item => (
                  <div key={item} style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <div style={{ width:20, height:20, borderRadius:"50%", background:"rgba(184,131,58,0.2)", border:"1px solid var(--gold)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <span style={{ color:"var(--gold-light)", fontSize:11 }}>✓</span>
                    </div>
                    <span style={{ fontFamily:"var(--font-body)", fontSize:14, opacity:0.86 }}>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background:"#fff", padding: isMobile ? "24px 18px" : "38px 36px", boxShadow:"0 24px 64px rgba(0,0,0,0.12)" }}>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 20 : 22, color:"var(--crimson)", marginBottom:6 }}>Empieza tu proceso hoy</h3>
            <p style={{ fontFamily:"var(--font-body)", fontSize:13.5, color:"var(--gray)", marginBottom: isMobile ? 16 : 20 }}>Completa el formulario y nos ponemos en contacto.</p>
            <LeadForm compact={false} origen="inicio" hideEmail={true} />
          </div>
        </div>
      </section>

      {/* ── 6. CINTILLO DE CONVENIOS EMPRESARIALES ── */}
      <section aria-label="Vinculación empresarial y convenios activos" style={{ position:"relative", height: isMobile ? 168 : 156, background:"var(--off-white)", borderTop:"1px solid #EAE6DF", borderBottom:"1px solid rgba(184,131,58,0.2)", overflow:"hidden" }}>
        <div
          data-slot="convenios-bg"
          aria-hidden="true"
          style={{
            position:"absolute",
            inset:-6,
            backgroundImage:'url("/inst.webp")',
            backgroundSize:"cover",
            backgroundPosition:"center 38%",
            filter:"blur(1.8px)",
            transform:"scale(1.01)",
            opacity:0.96,
            pointerEvents:"none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position:"absolute",
            inset:0,
            background:"linear-gradient(180deg, rgba(248, 246, 242, 0.80) 0%, rgba(248, 246, 242, 0.32) 45%, rgba(248, 246, 242, 0.42) 100%)",
            pointerEvents:"none",
          }}
        />

        <ConveniosFloatField items={empresas} isMobile={isMobile} />

        <div style={{ position:"relative", zIndex:2, height:"100%", display:"flex", alignItems:"center", justifyContent:"center", padding:"0 20px", pointerEvents:"none", textAlign:"center" }}>
          <h2 style={{ margin:0, lineHeight:1.18 }}>
            <button
              type="button"
              className="ugc-convenios-title"
              style={{ pointerEvents:"auto" }}
              onClick={()=>setPage("becas", "convenios")}
            >
              <span style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? "1.28rem" : "clamp(1.42rem, 2.2vw, 1.8rem)", fontWeight:700, lineHeight:1.18, letterSpacing:"0.01em" }}>
                Vinculación empresarial y convenios activos
              </span>
            </button>
          </h2>
        </div>
      </section>
    </div>
  );
}

/* ─── CONÓCENOS ─────────────────────────────────────────────────────────────── */
function ConocenosPage() {
  const isMobile = useIsMobile();
  const [showInst2, setShowInst2] = useState(true);
  const galleryRef = useRef(null);

  const campusGallery = [
    { src: "/galeria/gal-1.webp", alt: "Estudiantes en sesión académica de licenciatura en UGC Campus Culiacán", pos: "center 45%" },
    { src: "/galeria/gal-2.webp", alt: "Tótem institucional de la Universidad del Golfo de California Campus Culiacán", pos: "center 46%" },
    { src: "/galeria/gal-4.webp", alt: "Aula ejecutiva escalonada con iluminación moderna en UGC Culiacán", pos: "center center" },
    { src: "/galeria/gal-3.webp", alt: "Salón de clases con vista panorámica hacia Desarrollo Urbano Tres Ríos", pos: "center center" },
    { src: "/galeria/gal-8.webp", alt: "Estudiante en áreas verdes y patio central de UGC Campus Culiacán", pos: "center 74%" },
    { src: "/galeria/gal-5.webp", alt: "Espacios de estudio cómodos e iluminados en UGC Campus Culiacán", pos: "center center" },
    { src: "/galeria/gal-6.webp", alt: "Generación graduada de licenciaturas y posgrados UGC Culiacán", pos: "center 28%" },
    { src: "/galeria/gal-7.webp", alt: "Ceremonia de graduación en auditorio con graduados y directivos UGC", pos: "center 35%" },
  ];

  const scrollGallery = (dir) => {
    galleryRef.current?.scrollBy({ left: dir * (isMobile ? 240 : 540), behavior: "smooth" });
  };

  const northwestStates = [
    { id: "MX-BCN", d: "M153.9,135.2L159.4,138.7L160.2,144.3L166.7,145.2L168.9,156.7L155.9,145.4L152.8,140.6L153.9,135.2ZM97.3,179.9L99.2,189L96.8,193.2L92.4,191.3L97.3,179.9ZM111,23L107.5,23.1L103.5,30.7L105.3,33.9L103.8,43.8L111.5,48.8L108.4,73.7L110.3,80L114.2,82.4L117.2,99.2L116,110.8L125.4,126.4L131.6,127.8L151.1,145.4L154.9,160.3L158.1,158L160.7,163.7L165.5,163.1L169.3,175L178.1,178.2L180.7,198.9L178.7,196.2L135.5,196.1L136.9,185.8L134.5,184.5L137.1,176.4L133.1,169.9L129.6,169.2L124.5,160.7L118.3,157.1L117.1,152.5L106.3,142.4L98.2,139.9L80.9,127L80.8,122.2L77.2,119.3L77.3,107.5L68.9,100.1L68.8,88.4L59.3,81.6L58.1,70.5L47,58.3L48.4,54.8L45.2,51.6L48,52.6L49.7,48L40.5,41.2L39.3,33.6L35.1,31L32.2,21.7L114.2,14.5L111,23Z" },
    { id: "MX-SON", d: "M197.3,147.3L200.3,155.5L196.4,165.8L187.1,161L190.2,158.2L190.6,149.8L197.3,147.3ZM317,67.3L320.4,78.7L317.6,83.6L322.8,91.5L326.8,112.4L324.2,123.9L327.4,134.8L326.4,148.2L322,155.1L320.3,168.7L320.8,175.2L326,178.8L319.1,183.7L315,181.8L308.2,185.5L310.5,187.8L309.7,191.5L315.6,197.5L315.2,203L319.7,206.2L324.3,217.1L322.1,229L332.1,232.3L323,247.8L316.9,249.7L316.1,254.3L307.6,259L303.4,254L302.7,256.9L292.7,242.2L285.9,244.8L281.4,242.1L275.5,227.9L264.8,226.6L258.8,221.5L253.7,208.6L256.8,199.9L247,196.1L245.3,199.9L242,196.1L235,194.4L225.4,180.5L216.8,176.8L208.8,165.2L211.9,164.2L201,157.3L199,144.5L193.2,143.4L194,137.9L184.3,122.3L181.4,121.3L180.6,109.7L170,92.5L169.6,73L151.6,67.5L150.5,61.3L142.8,56.8L140.4,56.4L137.6,61.3L133.7,61.2L105,45L103.5,30.7L107.5,23.1L111,23L238.5,67.5L317,67.3Z" },
    { id: "MX-CHH", d: "M500.6,155.3L497.5,160.8L500.2,162.7L499,164.8L487.3,177.6L482.8,192L479.6,191.6L481.8,195.9L478.7,197.1L478.6,204.9L482.3,227.3L485.5,229.3L479.5,233.8L484.2,242.1L471.9,242.5L465.2,239.2L463.8,240.7L466.4,243.1L459.4,246.5L456.8,253.6L451.5,254.9L439.1,249.3L435.4,252.5L427.6,252.1L406.6,238.5L402.9,241.8L399.7,253.9L401.4,256.6L395.2,262L392.1,270.7L394.2,275.5L391.3,280.2L385.3,285.9L375.5,280.1L372,282L364.3,267L351.6,264.1L339.6,231.4L326.9,231.5L322.1,229L324.3,217.1L319.7,206.2L315.2,203L315.6,197.5L309.7,191.5L309.6,183.6L315,181.8L319.1,183.7L326,178.8L320.8,175.2L320.3,168.7L322,155.1L326.4,148.2L327.4,134.8L324.2,123.9L326.8,112.4L322.8,91.5L317.6,83.6L320.4,78.7L317,67.3L336.2,67.3L336.2,50.1L397,51.4L404.5,62.3L413,66.1L431.9,85.6L441.7,89.6L449,96.5L450.5,103.3L455.5,109L456.2,120.4L461.4,130.7L477.9,143.7L494.8,150.1L500.6,155.3Z" },
    { id: "MX-COA", d: "M621.4,203.2L615.6,207L603.1,206.1L598.4,217.8L588.4,220.5L586.2,229.1L590,231.9L591.8,227.6L595.5,229.7L594.9,239.7L591.9,243.8L579.2,246.4L573.3,254.7L588.2,272.7L588.4,282.5L593.9,283.7L600.1,294.2L607.4,297.9L605.7,301L596.6,297.6L590.9,299.7L588.6,304.2L589.7,311.8L586.2,312.4L589,321L587.7,325.5L578.7,325.8L572.5,317.6L560.3,319L559.5,314.1L555.9,314.2L550.3,307.6L542.4,303.7L523.2,304.5L517.4,311.8L516.1,318.1L503,312.2L494,294.3L498.9,291.8L495.2,287.4L500.2,279L495.9,252L479.8,237L479.5,233.8L485.5,229.3L482.3,227.3L478.7,197.1L481.8,195.9L479.6,191.6L482.8,192L490.4,172.5L500.2,162.7L497.5,160.8L500.6,155.3L509.8,156.8L513.8,149.4L518.3,147.7L517.7,142.8L524.4,128.7L533.9,127L536.9,122.7L545.8,126.3L566.3,126.1L571.3,133.8L573.5,132.4L573.4,136.4L579.8,138.7L592.8,152L598.9,169L604.5,175.2L606.1,183.7L618,194.9L621.4,203.2Z" },
    { id: "MX-DUR", d: "M484.2,242.1L490.9,245.6L497,255.6L500.2,279L495.2,287.4L498.9,291.8L494,294.3L494.9,298.6L503,312.2L509.4,316L517,317.8L517.4,311.8L522.3,307.5L527.6,314.8L526.5,321.6L529.5,327.8L528.7,330.6L517.1,332.4L498.4,330L483.7,344.1L485.7,361.6L479.4,367.6L474.1,384.2L475,398.1L462.1,411.3L450.7,400.4L447.8,405.2L446,404L443.8,398.7L449.3,393.7L445.6,387.8L438.5,384.4L435,386.8L429.1,380L424.4,380.5L407.4,335.5L397.2,330.3L392.5,334.7L387.7,335.3L380.9,318.6L377.9,314.5L372.4,313.5L368.2,303.9L369.3,287.9L374.8,280L385.3,285.9L391.3,280.2L394.2,275.5L392.1,270.7L395.2,262L401.4,256.6L399.7,253.9L402.9,241.8L406.6,238.5L427.6,252.1L435.4,252.5L439.1,249.3L451.5,254.9L456.8,253.6L459.4,246.5L466.4,243.1L463.8,240.7L465.2,239.2L471.9,242.5L484.2,242.1Z" },
    { id: "MX-ZAC", d: "M587.7,325.5L582.8,333L571.6,341.6L568.7,354.4L562.2,356.6L557.5,363.9L547.7,371.5L540.5,371L538.4,373.6L538.3,390.9L551.4,399.1L554.7,404.8L561.5,403.4L568.9,396.3L572.5,399.9L567.8,412.5L569.2,420.3L565.1,429.4L548.7,420.9L546.3,414.5L536.4,407.2L525.6,414.6L518.1,429.8L522.2,440.5L526,443.1L524,448.8L516,454.9L512.1,454.9L508.6,459.8L501.6,461L493.3,458.3L487.9,453.8L494.7,448.9L489.7,442.8L494.3,439.5L494.5,433.4L508.1,424.4L510.7,415.3L503.9,410.3L501.3,411.4L502.6,415.5L498.1,420.6L490.6,421.3L495.1,409.4L490.5,404.1L484.9,405.8L484.9,415.8L482.9,417.2L481.3,409.9L487.3,398.9L484.8,397.5L478.2,400.2L479.3,410.4L476.4,411.3L477.2,406.2L469.1,413.4L467.4,409.7L468.9,403.2L475,398.1L474.1,384.2L478.7,369L485.7,361.6L483.4,344.5L498.4,330L517.1,332.4L528.7,330.6L527.6,314.8L522.7,310.2L522.4,305.3L530.6,303.1L543.4,303.9L555.9,314.2L559.5,314.1L560.3,319L572.5,317.6L578.7,325.8L587.7,325.5Z" },
    { id: "MX-NAY", d: "M422.2,401.1L424.5,415.6L420.2,403.5L422.7,404.7L422.2,401.1ZM467.3,407.5L469.4,414.1L468.3,425.3L474.4,427L475.7,433.2L481.9,434L486.5,444L485.4,451.2L471.8,455.7L468.1,469L470.9,476.5L460.2,465L452.4,460.8L446.3,464.6L441.9,464.3L435.5,472.6L433.8,470.1L427.9,469.7L437.3,459.1L439.1,444L430.2,436.9L423.4,422.3L424.6,415.8L429.2,420.2L429.1,417.4L424.6,414.7L422.4,401L430.9,402.1L427.4,393.1L430.9,383.9L435,386.8L439.3,384.5L449.1,391.9L443.8,398.7L446.8,405.1L450.7,400.4L462.1,411.3L467.3,407.5Z" },
    { id: "MX-AGU", d: "M521.4,434.8L518.1,429.8L525.6,414.6L537.4,406.9L546.3,414.5L551.4,427L537,437.1L530,433.7L521.4,434.8Z" },
    { id: "MX-JAL", d: "M521.4,434.8L530,433.7L535.3,437.2L541.1,435.6L551.4,427L548.7,420.9L563.3,428.8L559.5,448.5L556.9,449.1L543.4,469.5L548.6,476.1L545.6,485L531,487.2L519.3,495.7L513.9,493.3L511.8,495L511.2,501.8L520.9,503.7L521.7,518.9L527.1,519.8L522.9,529L517.8,529.2L507.2,538.7L504.4,536.1L497,538.7L497.1,524.6L492.8,515.8L485,521.7L465.3,525.4L457.9,529.7L447,524.8L429.5,500.6L421.9,483.4L434.7,479.4L437.6,475.6L435.5,472.6L440.9,465.1L452.4,460.8L460.2,465L470.9,476.5L468.1,469L471.8,455.7L485.4,451.2L486.5,444L481.9,434L475.7,433.2L474.4,427L467.9,423.9L469.1,413.4L472.4,412.2L472.9,407.9L477.9,406.7L476.8,412L480.7,408.7L478.2,400.2L483.5,397.4L487.3,398.9L481.3,409.9L483.6,417.6L484.9,405.8L490.5,404.1L494.3,406.6L495.1,411L490.6,421.3L498.1,420.6L502.6,415.5L501.3,411.4L503.9,410.3L510.7,415.3L508.1,424.4L494.5,433.4L494.3,439.5L489.7,442.8L494.7,448.9L487.9,453.8L493.3,458.3L501.6,461L508.6,459.8L512.1,454.9L516,454.9L524,448.8L526,443.1L522.2,440.5L521.4,434.8Z" },
    { id: "MX-SLP", d: "M612.1,375.3L617.1,394L630.3,397.3L632.5,394.5L638.6,399.1L643.9,408.3L653.2,407.3L671.2,413.2L672.9,418.3L668,419.4L668.1,423.9L664.7,425.1L668.8,431.1L662.7,435.5L665.9,445.3L662.1,446.9L659.7,452.1L655.1,453.7L651.8,448.7L647.5,449.4L640.9,439.7L638.1,440L636.7,443.9L629.9,443.8L626.1,438.7L619.9,443.2L613.8,443L600.8,434.4L598.7,439.7L592.9,440.6L582.4,433.3L567.3,429.3L565.7,428.3L569.7,418L567.8,412.5L572.6,400.9L569.9,396.2L561.5,403.4L555.5,405L551.4,399.1L538.3,390.9L539.6,371.3L547.7,371.5L557.5,363.9L562.2,356.6L568.7,354.4L571.6,341.6L582.8,333L586.9,326.1L592.6,329.8L591.2,335L598.4,348L599.8,375.1L603.6,378.2L606.7,374.3L612.1,375.3Z" },
    { id: "MX-BCS", highlight: true, d: "M202.5,298.2L199.5,314.3L204.9,326.2L201,321.8L201,317.6L196.6,316.5L202.5,298.2ZM133.7,196.1L178.7,196.2L186.7,207.6L194.7,211.3L199.6,224.2L208.5,228.7L206.4,233.3L211.2,238.7L210.1,243.1L214.5,248.9L217.9,248.1L213.2,243.2L213,236.3L221.9,243.9L222.1,249.5L225.8,250.6L230.6,279.1L236.9,288.5L240.4,288.9L244.2,303L252.7,315.8L249.9,322.8L251.9,333L256.3,338.8L263.9,339.9L260.6,340.4L260.9,342.5L264.8,339.8L265,333.2L274.9,340.6L275.5,344.9L281,344.3L285.4,359.4L293.3,363.7L294.8,367.8L294.4,375.5L291,380.6L280.1,388.7L274.5,388.4L263.6,363.1L255.2,358.5L239.3,342.3L220.3,330.1L218.7,325L213,326.9L208.8,317.6L203.4,316.9L203,309.2L201.1,315.8L204.8,285.5L201,272.6L193,261.1L183.8,258.5L170.5,247.4L167.1,240.1L164.6,240.6L167.8,238.3L167.3,232.7L163.2,241.9L156.6,239L152.1,243.3L143.2,233.2L138.7,233.4L134,227.8L123.9,225.6L121.4,216.7L113.7,212.5L108.8,205.7L104.3,205L101.8,200.1L121.5,202.9L127.5,198.9L129,204.4L135.7,209L137.2,206.4L140,207.4L143.4,211.6L142.6,201.7L140.2,199.7L139,203.8L134.7,205.5L132.5,203.8L133.7,196.1Z" },
    { id: "MX-SIN", highlight: true, d: "M301.8,258.2L304.7,261.5L306.2,260.2L303.4,254L307.6,259L316.1,254.3L316.9,249.7L322.4,248.3L327.8,242.3L332.1,231.2L339.6,231.4L351.6,264.1L364.3,267L373,282.7L369.3,287.9L368.2,303.9L372.4,313.5L377.9,314.5L380.9,318.6L387.7,335.3L392.5,334.7L397.2,330.3L404.7,333.3L409.9,340.2L424.4,380.5L429.1,380L432,383L427.4,393.1L430.1,403.4L422.8,400.8L421.5,394.9L421.7,404.8L414.8,394.6L396.8,377.2L381.1,352.7L370.9,343L372.1,341.2L370.3,342.1L350,327.8L360,334.2L359.7,328L356.9,326.9L355.5,329.2L343.8,322.3L341,317L344.4,316.6L341,305.4L318.6,293.7L314.7,287.1L312.4,287.2L311.5,291.2L310.1,289.2L307.7,290.9L305.2,288L310,286.6L311.4,283L307.3,286.3L301.2,282.5L297.9,284L299.4,280.9L294.6,278.4L294.3,270.5L300.8,258.4L299.9,264.6L301.8,258.2Z" },
  ];

  return (
    <div style={{ paddingTop:68 }}>
      <PageBanner
        label="Universidad del Golfo de California"
        title="Campus Culiacán"
        subtitle="Formando líderes con visión global, ética y excelencia académica en el corazón de Sinaloa."
        image="/hero2.webp?v=6"
        slotName="banner-conocenos-bg"
      />

      {/* Historia, Misión, Visión e Instalaciones */}
      <section style={{ padding: isMobile ? "34px 18px 36px" : "48px 24px 48px", background:"#fff" }}>
        {(() => {
          const misionVisionItems = [
            {
              tit:"Misión",
              txt:"Formar profesionales íntegros y competentes mediante programas académicos de calidad, con validez oficial, que respondan a las necesidades del entorno social y productivo.",
            },
            {
              tit:"Visión",
              txt:"Consolidarnos como la universidad referente en el noroeste de México para quienes deciden crecer profesionalmente con criterio propio, destacando por nuestro modelo flexible, claustro con experiencia práctica y alianzas estratégicas con el sector productivo.",
            },
          ];

          const misionVisionGrid = (
            <div className="mision-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap: isMobile ? 12 : 14, marginTop: isMobile ? 0 : "auto" }}>
              {misionVisionItems.map(item => (
                <div key={item.tit} style={{ background:"var(--off-white)", padding:"18px 18px", borderTop:"3px solid var(--gold)", borderLeft:"1px solid #ECE6DC", borderRight:"1px solid #ECE6DC", borderBottom:"1px solid #ECE6DC" }}>
                  <h4 style={{ fontFamily:"var(--font-display)", fontSize:17, color:"var(--crimson)", marginBottom:8 }}>{item.tit}</h4>
                  <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)", lineHeight:1.65, margin:0 }}>{item.txt}</p>
                </div>
              ))}
            </div>
          );

          const instalacionesBlock = (
            <div style={{ display:"flex", flexDirection:"column", gap:12, justifyContent:"space-between" }}>
              <div data-slot="instalaciones-foto-1" style={{ background:"var(--warm-gray)", overflow:"hidden", boxShadow:"0 8px 24px rgba(0,0,0,0.07)", borderTop:"3px solid var(--gold)" }}>
                <img
                  src="/inst.webp"
                  alt="Instalaciones UGC Campus Culiacán"
                  style={{ width:"100%", height: isMobile ? 200 : 210, objectFit:"cover", display:"block" }}
                />
              </div>

              <div data-slot="instalaciones-foto-2" style={{ background:"var(--off-white)", padding:"16px 18px", borderLeft:"3px solid var(--crimson)", borderTop:"1px solid #ECE6DC", borderRight:"1px solid #ECE6DC", borderBottom:"1px solid #ECE6DC" }}>
                <div style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:700, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--crimson)", marginBottom:4 }}>
                  Entorno Ejecutivo
                </div>
                <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)", lineHeight:1.58, margin:0 }}>
                  Espacios de primer nivel en un centro de negocios con conectividad corporativa y aulas ejecutivas. Un entorno diseñado para conectar tu preparación universitaria con la vida profesional real.
                </p>
              </div>

              {!isMobile && showInst2 && (
                <div data-slot="instalaciones-foto-3" style={{ background:"var(--warm-gray)", overflow:"hidden", boxShadow:"0 8px 24px rgba(0,0,0,0.07)", borderBottom:"3px solid var(--gold)" }}>
                  <img
                    src="/inst2.webp"
                    alt="Espacios académicos UGC Campus Culiacán"
                    onError={()=>setShowInst2(false)}
                    style={{ width:"100%", height:186, objectFit:"cover", display:"block" }}
                  />
                </div>
              )}
            </div>
          );

          if (isMobile) {
            return (
              <div style={{ maxWidth:1120, margin:"0 auto" }}>
                <span className="section-label" style={{ marginBottom:10 }}>Nuestra Historia</span>
                <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.55rem,2.5vw,2.3rem)", color:"var(--crimson)", margin:"4px 0 12px", lineHeight:1.18 }}>Más de 20 años formando profesionales de excelencia</h2>
                <div className="gold-line" style={{ margin:"10px 0 18px" }} />
                <p style={{ fontFamily:"var(--font-body)", fontSize:14.5, color:"var(--gray)", lineHeight:1.72, marginBottom:16 }}>
                  La Universidad del Golfo de California nace con la misión de brindar educación universitaria de calidad y accesible para personas que buscan superarse sin sacrificar sus responsabilidades personales y laborales.
                </p>
                {instalacionesBlock}
                <p style={{ fontFamily:"var(--font-body)", fontSize:14.5, color:"var(--gray)", lineHeight:1.72, marginTop:18, marginBottom:18 }}>
                  Desde nuestra fundación, hemos mantenido el compromiso de integrar docentes activos en sus respectivas industrias, garantizando una formación práctica, actualizada y directamente conectada con las demandas del mercado laboral.
                </p>
                {misionVisionGrid}
              </div>
            );
          }

          return (
            <div className="historia-grid" style={{ maxWidth:1120, margin:"0 auto", display:"grid", gridTemplateColumns:"1.06fr 0.94fr", gap:44, alignItems:"stretch" }}>
              <div style={{ display:"flex", flexDirection:"column" }}>
                <span className="section-label" style={{ marginBottom:10 }}>Nuestra Historia</span>
                <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.65rem,2.4vw,2.25rem)", color:"var(--crimson)", margin:"4px 0 14px", lineHeight:1.16 }}>Más de 20 años formando profesionales de excelencia</h2>
                <div className="gold-line" style={{ margin:"10px 0 20px" }} />
                <p style={{ fontFamily:"var(--font-body)", fontSize:14.5, color:"var(--gray)", lineHeight:1.75, marginBottom:14 }}>
                  La Universidad del Golfo de California nace con la misión de brindar educación universitaria de calidad y accesible para personas que buscan superarse sin sacrificar sus responsabilidades personales y laborales.
                </p>
                <p style={{ fontFamily:"var(--font-body)", fontSize:14.5, color:"var(--gray)", lineHeight:1.75, marginBottom:24 }}>
                  Desde nuestra fundación, hemos mantenido el compromiso de integrar docentes activos en sus respectivas industrias, garantizando una formación práctica, actualizada y directamente conectada con las demandas del mercado laboral.
                </p>
                {misionVisionGrid}
              </div>
              {instalacionesBlock}
            </div>
          );
        })()}
      </section>

      {/* Franja horizontal de lado a lado sin títulos ni descripciones */}
      <section aria-label="Galería de instalaciones y comunidad UGC" style={{ position:"relative", width:"100%", overflow:"hidden", background:"#FFFFFF", borderTop:"1px solid #E2DDD4", borderBottom:"1px solid #E2DDD4" }}>
        {!isMobile && (
          <>
            <button
              type="button"
              onClick={() => scrollGallery(-1)}
              aria-label="Deslizar galería hacia la izquierda"
              style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", zIndex:3, width:34, height:34, borderRadius:"50%", border:"1px solid rgba(255,255,255,0.34)", background:"rgba(26,22,18,0.52)", backdropFilter:"blur(6px)", color:"#fff", cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:20, lineHeight:1, paddingBottom:2 }}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => scrollGallery(1)}
              aria-label="Deslizar galería hacia la derecha"
              style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", zIndex:3, width:34, height:34, borderRadius:"50%", border:"1px solid rgba(255,255,255,0.34)", background:"rgba(26,22,18,0.52)", backdropFilter:"blur(6px)", color:"#fff", cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:20, lineHeight:1, paddingBottom:2 }}
            >
              ›
            </button>
          </>
        )}

        <div
          ref={galleryRef}
          className="ugc-gallery-track"
          style={{
            display:"flex",
            gap: isMobile ? 2 : 3,
            overflowX:"auto",
            scrollSnapType:"x proximity",
            WebkitOverflowScrolling:"touch",
            width:"100%",
          }}
        >
          {campusGallery.map((item) => (
            <div
              key={item.src}
              style={{
                flex:"0 0 auto",
                width: isMobile ? "66vw" : "clamp(240px, 21vw, 295px)",
                height: isMobile ? 148 : 186,
                scrollSnapAlign:"start",
                overflow:"hidden",
                background:"#FFFFFF",
              }}
            >
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                decoding="async"
                draggable={false}
                style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:item.pos, display:"block", userSelect:"none" }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Presencia en el noroeste de México — Mapa geográfico real y limpio */}
      <section style={{ padding: isMobile ? "36px 18px 48px" : "50px 24px 58px", background:"var(--off-white)" }}>
        <div style={{ maxWidth:1120, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom: isMobile ? 24 : 30 }}>
            <span className="section-label" style={{ marginBottom:8 }}>Cobertura Regional</span>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.7rem,2.8vw,2.4rem)", color:"var(--crimson)", marginTop:4 }}>
              Presencia en el noroeste de México
            </h2>
            <div className="gold-line" style={{ margin:"12px auto 14px" }} />
            <p style={{ fontFamily:"var(--font-body)", fontSize:14.5, color:"var(--gray)", maxWidth:620, margin:"0 auto", lineHeight:1.65 }}>
              Universidad del Golfo de California consolida su liderazgo académico regional con presencia en Sinaloa y en Baja California Sur.
            </p>
          </div>

          <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr" : "1.14fr 1fr", gap: isMobile ? 18 : 24, alignItems:"stretch" }}>
            {/* Mapa geográfico vectorial del noroeste de México */}
            <div style={{ background:"#fff", padding: isMobile ? "18px 14px" : "24px 24px", border:"1px solid #E6E0D6", borderTop:"3px solid var(--gold)", boxShadow:"0 10px 28px rgba(26,22,18,0.05)", display:"flex", flexDirection:"column" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <div>
                  <h3 style={{ fontFamily:"var(--font-display)", fontSize:20, color:"var(--crimson)", margin:0 }}>Noroeste de México</h3>
                  <span style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray)" }}>Sinaloa y Baja California Sur</span>
                </div>
                <span style={{ fontSize:11, fontFamily:"var(--font-body)", fontWeight:600, color:"var(--gold)", letterSpacing:"0.1em", textTransform:"uppercase" }}>
                  Presencia UGC
                </span>
              </div>

              {/* Contenedor gráfico del mapa */}
              <div style={{ flex:1, position:"relative", minHeight: isMobile ? 260 : 305, background:"#EEF4F7", border:"1px solid #DDE6EC", borderRadius:4, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg viewBox="0 0 540 480" style={{ width:"100%", height:"100%", maxHeight:385 }} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa geográfico del noroeste de México destacando Sinaloa y Baja California Sur">
                  <defs>
                    <radialGradient id="ugcSeaGrad" cx="46%" cy="46%" r="68%">
                      <stop offset="0%" stopColor="#F4F8FA" />
                      <stop offset="100%" stopColor="#DCE7ED" />
                    </radialGradient>
                    <linearGradient id="ugcStateGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="rgba(212,168,83,0.34)" />
                      <stop offset="100%" stopColor="rgba(139,26,40,0.14)" />
                    </linearGradient>
                  </defs>

                  <rect width="540" height="480" fill="url(#ugcSeaGrad)" />

                  {/* Retícula geográfica sutil */}
                  <g stroke="#CCD9E0" strokeWidth="0.55" strokeDasharray="2 6" opacity="0.55">
                    <line x1="0" y1="120" x2="540" y2="120" />
                    <line x1="0" y1="240" x2="540" y2="240" />
                    <line x1="0" y1="360" x2="540" y2="360" />
                    <line x1="135" y1="0" x2="135" y2="480" />
                    <line x1="270" y1="0" x2="270" y2="480" />
                    <line x1="405" y1="0" x2="405" y2="480" />
                  </g>

                  {/* Estados vecinos en tono piedra cálido */}
                  <g>
                    {northwestStates.filter(st => !st.highlight).map(st => (
                      <path
                        key={st.id}
                        d={st.d}
                        fill="#F1EDE5"
                        stroke="#D5CEC0"
                        strokeWidth="0.85"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>

                  {/* Estados con presencia UGC */}
                  <g>
                    {northwestStates.filter(st => st.highlight).map(st => (
                      <path
                        key={st.id}
                        d={st.d}
                        fill="url(#ugcStateGoldGrad)"
                        stroke="var(--crimson)"
                        strokeWidth="1.45"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>

                  {/* Etiquetas geográficas discretas */}
                  <text x="232" y="254" transform="rotate(52, 232, 254)" fill="#6C8491" fontSize="10" fontFamily="var(--font-serif)" fontStyle="italic" textAnchor="middle" letterSpacing="2" opacity="0.85">
                    Golfo de California
                  </text>
                  <text x="110" y="336" fill="#7C929E" fontSize="9.5" fontFamily="var(--font-serif)" fontStyle="italic" textAnchor="middle" letterSpacing="1.5" opacity="0.8">
                    Océano Pacífico
                  </text>

                  {/* Etiquetas estatales */}
                  <text x="195" y="274" fill="var(--crimson)" fontSize="9" fontFamily="var(--font-body)" fontWeight="700" letterSpacing="0.08em" textAnchor="middle" opacity="0.78">
                    B.C.S.
                  </text>
                  <text x="348" y="294" fill="var(--crimson)" fontSize="9" fontFamily="var(--font-body)" fontWeight="700" letterSpacing="0.08em" textAnchor="middle" opacity="0.78">
                    SINALOA
                  </text>

                  {/* Pin estático: Cabo San Lucas, Baja California Sur */}
                  <g transform="translate(278, 388.9)">
                    <circle r="8.5" fill="var(--gold)" opacity="0.22" />
                    <circle r="5.5" fill="var(--crimson)" stroke="#fff" strokeWidth="1.8" />
                    <circle r="2" fill="#fff" />
                    <g transform="translate(-14, 17)">
                      <rect x="-136" y="-12" width="136" height="23" rx="3" fill="rgba(255,255,255,0.94)" stroke="rgba(184,131,58,0.45)" strokeWidth="0.9" />
                      <circle cx="-124" cy="-0.5" r="2.3" fill="var(--gold)" />
                      <text x="-62" y="3" fill="var(--gray-dark)" fontSize="9.8" fontFamily="var(--font-body)" fontWeight="600" textAnchor="middle">
                        Cabo San Lucas, B.C.S.
                      </text>
                    </g>
                  </g>

                  {/* Pin con pulso: Culiacán, Sinaloa */}
                  <g transform="translate(364, 315.8)">
                    <circle r="17" fill="var(--crimson)" opacity="0.16">
                      <animate attributeName="r" values="10;21;10" dur="3s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.26;0.05;0.26" dur="3s" repeatCount="indefinite" />
                    </circle>
                    <circle r="8" fill="var(--crimson)" stroke="#fff" strokeWidth="2.2" />
                    <circle r="3" fill="var(--gold-light)" />
                    <g transform="translate(12, -22)">
                      <rect x="0" y="-12" width="128" height="24" rx="3" fill="var(--crimson)" />
                      <circle cx="11.5" cy="0" r="2.6" fill="var(--gold-light)" />
                      <text x="69" y="3.5" fill="#fff" fontSize="10" fontFamily="var(--font-body)" fontWeight="600" textAnchor="middle">
                        Culiacán, Sinaloa
                      </text>
                    </g>
                  </g>
                </svg>
              </div>

              <div style={{ marginTop:12, display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
                <span style={{ fontSize:12, fontFamily:"var(--font-body)", color:"var(--gray)" }}>
                  Sinaloa y Baja California Sur
                </span>
                <span style={{ fontSize:11, fontFamily:"var(--font-body)", color:"var(--crimson)", fontWeight:600 }}>
                  20+ años de trayectoria
                </span>
              </div>
            </div>

            {/* Tarjeta informativa Campus Culiacán y referencia peninsular */}
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ background:"#fff", border:"1px solid #E6E0D6", boxShadow:"0 10px 28px rgba(26,22,18,0.05)", flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
                <div style={{ height:3, background:"linear-gradient(90deg, var(--crimson) 0%, var(--gold) 100%)" }} />
                <div style={{ padding: isMobile ? "20px 16px" : "24px 24px", flex:1, display:"flex", flexDirection:"column" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8, gap:8, flexWrap:"wrap" }}>
                    <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:700, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold)" }}>
                      Contacto Institucional
                    </span>
                    <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, color:"var(--crimson)" }}>
                      Campus Culiacán
                    </span>
                  </div>

                  <h3 style={{ fontFamily:"var(--font-display)", fontSize:22, color:"var(--crimson)", marginBottom:14 }}>
                    Universidad del Golfo de California
                  </h3>

                  <div style={{ display:"flex", flexDirection:"column", gap:12, flex:1 }}>
                    {/* Ubicación destacada con ícono de Google Maps */}
                    <div style={{ padding:"14px 16px", background:"linear-gradient(135deg, #FAF7F2 0%, #F2EAE0 100%)", border:"1px solid rgba(184, 131, 58, 0.28)", borderRadius:6, boxShadow:"inset 0 1px 0 rgba(255,255,255,0.8)" }}>
                      <div style={{ display:"flex", gap:12, alignItems:"flex-start", marginBottom:12 }}>
                        <div style={{ width:34, height:34, borderRadius:"50%", background:"#fff", border:"1px solid rgba(139,26,40,0.14)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, boxShadow:"0 3px 10px rgba(0,0,0,0.06)" }}>
                          <GoogleMapsIcon size={17} />
                        </div>
                        <div>
                          <div style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase", color:"var(--crimson)", marginBottom:2 }}>
                            Privanzas Center · Tres Ríos
                          </div>
                          <div style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray-dark)", lineHeight:1.5 }}>
                            {CULIACAN_ADDRESS}
                          </div>
                        </div>
                      </div>
                      <a
                        href={CULIACAN_MAPS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display:"inline-flex", alignItems:"center", gap:8, fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:600, color:"var(--crimson-dark)", padding:"8px 14px", background:"#fff", border:"1px solid rgba(139,26,40,0.22)", borderRadius:4, textDecoration:"none", boxShadow:"0 2px 8px rgba(26,22,18,0.05)", transition:"transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease" }}
                        onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-1px)"; e.currentTarget.style.boxShadow="0 6px 16px rgba(139,26,40,0.14)"; e.currentTarget.style.borderColor="var(--crimson)"; }}
                        onMouseLeave={e=>{ e.currentTarget.style.transform="translateY(0)"; e.currentTarget.style.boxShadow="0 2px 8px rgba(26,22,18,0.05)"; e.currentTarget.style.borderColor="rgba(139,26,40,0.22)"; }}
                      >
                        <GoogleMapsIcon size={15} />
                        <span>Ver ubicación en Google Maps</span>
                      </a>
                    </div>

                    {/* Teléfono y WhatsApp */}
                    <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap", padding:"10px 14px", background:"var(--off-white)", border:"1px solid #EAE6DF", borderRadius:6 }}>
                      <span style={{ width:28, height:28, borderRadius:"50%", background:"rgba(139,26,40,0.08)", color:"var(--crimson)", display:"inline-flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                        <PhoneIcon size={13} />
                      </span>
                      <a href={`tel:${WHATSAPP_DISPLAY.replace(/\s+/g,'')}`} style={{ fontFamily:"var(--font-body)", fontSize:14, color:"var(--crimson)", fontWeight:600, textDecoration:"none" }}>
                        {WHATSAPP_DISPLAY}
                      </a>
                      <span style={{ color:"rgba(122,117,112,0.45)", fontSize:12 }}>·</span>
                      <a href={`https://wa.me/${WHATSAPP_NUM}?text=${WHATSAPP_MSG}`} target="_blank" rel="noopener noreferrer" style={{ fontFamily:"var(--font-body)", fontSize:13, color:"#1E9E52", fontWeight:600, textDecoration:"none", display:"inline-flex", alignItems:"center", gap:6 }}>
                        <WhatsAppIcon size={15} />
                        <span>WhatsApp directo</span>
                      </a>
                    </div>

                    {/* Correos */}
                    <div style={{ display:"flex", flexDirection:"column", gap:4, padding:"10px 14px", background:"var(--off-white)", border:"1px solid #EAE6DF", borderRadius:6 }}>
                      <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                        <span style={{ width:28, height:28, borderRadius:"50%", background:"rgba(184,131,58,0.12)", color:"var(--gold)", display:"inline-flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                          <MailIcon size={13} />
                        </span>
                        <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                          <a href={`mailto:${CONTACT_EMAIL_INFORMES}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--text)", fontWeight:500, textDecoration:"none" }}>
                            Informes: <strong style={{ color:"var(--crimson)" }}>{CONTACT_EMAIL_INFORMES}</strong>
                          </a>
                          <a href={`mailto:${CONTACT_EMAIL_ADMIN}`} style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray)", textDecoration:"none" }}>
                            Administración: {CONTACT_EMAIL_ADMIN}
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Redes sociales */}
                    <div style={{ display:"flex", gap:10, alignItems:"center", paddingTop:10, marginTop:"auto", borderTop:"1px solid #EAE6DF", flexWrap:"wrap" }}>
                      <a
                        href={FACEBOOK_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display:"inline-flex", alignItems:"center", gap:7, fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:600, color:"var(--crimson)", textDecoration:"none", padding:"7px 14px", background:"rgba(139,26,40,0.06)", borderRadius:4, transition:"background 0.2s" }}
                        onMouseEnter={e=>{ e.currentTarget.style.background="rgba(139,26,40,0.12)"; }}
                        onMouseLeave={e=>{ e.currentTarget.style.background="rgba(139,26,40,0.06)"; }}
                      >
                        <FacebookIcon size={14} />
                        <span>Facebook</span>
                      </a>
                      <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display:"inline-flex", alignItems:"center", gap:7, fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:600, color:"var(--crimson)", textDecoration:"none", padding:"7px 14px", background:"rgba(139,26,40,0.06)", borderRadius:4, transition:"background 0.2s" }}
                        onMouseEnter={e=>{ e.currentTarget.style.background="rgba(139,26,40,0.12)"; }}
                        onMouseLeave={e=>{ e.currentTarget.style.background="rgba(139,26,40,0.06)"; }}
                      >
                        <InstagramIcon size={14} />
                        <span>Instagram</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Presencia en Baja California Sur */}
              <div style={{ background:"linear-gradient(135deg, #FFFFFF 0%, #FAF7F1 100%)", padding:"16px 20px", border:"1px solid #E6DEC9", boxShadow:"0 4px 16px rgba(26,22,18,0.04)" }}>
                <div style={{ fontFamily:"var(--font-body)", fontSize:10, fontWeight:700, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold)", marginBottom:3 }}>
                  Presencia Regional
                </div>
                <div style={{ fontFamily:"var(--font-display)", fontSize:16, color:"var(--crimson)", marginBottom:3 }}>
                  Cabo San Lucas, Baja California Sur
                </div>
                <p style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray)", margin:0, lineHeight:1.5 }}>
                  Presencia de la Universidad del Golfo de California en Baja California Sur, consolidando su alcance académico en el noroeste de México.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ─── OFERTA EDUCATIVA ──────────────────────────────────────────────────────── */
function OfertaPage({ setPage, setSelectedCarrera, activeLevel, setActiveLevel }) {
  const isMobile = useIsMobile();

  const niveles = [
    { key:"licenciaturas", label:"Licenciaturas", programas: licenciaturas },
    { key:"maestrias",     label:"Maestrías",     programas: maestrias },
    { key:"doctorados",    label:"Doctorado",     programas: doctorados },
  ];

  const current = niveles.find(n=>n.key===activeLevel) || niveles[0];

  return (
    <div style={{ paddingTop:68 }}>
      <PageBanner
        label="Centro de Estudios UGC Culiacán"
        title="Oferta Educativa"
        subtitle="Programas universitarios con validez oficial SEP, diseñados con horarios flexibles para estudiar sin dejar de trabajar."
        image="/hero4.webp?v=5"
        slotName="banner-oferta-bg"
      />

      {/* Tabs */}
      <div style={{ background:"#fff", borderBottom:"1px solid #DDD8CF", position:"sticky", top:68, zIndex:100, overflowX:"auto" }}>
        <div style={{ maxWidth:1200, margin:"0 auto", padding:"0 16px", display:"flex", gap:0 }}>
          {niveles.map(nivel => (
            <button key={nivel.key} onClick={()=>setActiveLevel(nivel.key)} style={{ background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-body)", fontSize: isMobile ? 13 : 14, fontWeight:600, letterSpacing:"0.05em", padding: isMobile ? "16px 20px" : "20px 36px", color: activeLevel===nivel.key ? "var(--crimson)" : "var(--gray)", borderBottom: activeLevel===nivel.key ? "2px solid var(--crimson)" : "2px solid transparent", transition:"all 0.2s", whiteSpace:"nowrap" }}>
              {nivel.label}
            </button>
          ))}
        </div>
      </div>

      <section style={{ padding: isMobile ? "28px 16px 64px" : "48px 24px 88px", background:"var(--off-white)" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(275px,1fr))", gap: isMobile ? 14 : 20 }}>
            {current.programas.map(prog => (
              <div
                key={prog.code}
                onClick={()=>{ setSelectedCarrera(prog); setPage("carrera"); }}
                style={{ background:"#fff", border:"1px solid #E6E0D6", display:"flex", flexDirection:"column", overflow:"hidden", cursor:"pointer", transition:"box-shadow 0.25s ease, transform 0.25s ease" }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 12px 26px rgba(0,0,0,0.07)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                {/* Cintillo horizontal superior alusivo al programa */}
                <div style={{ height:88, width:"100%", overflow:"hidden", position:"relative", background:"var(--crimson-dark)", borderBottom:"2px solid var(--crimson)" }}>
                  <img
                    src={prog.img}
                    alt={prog.nombre}
                    loading="eager"
                    decoding="async"
                    style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"center", display:"block" }}
                  />
                  <div style={{ position:"absolute", inset:0, background:"linear-gradient(to top, rgba(92,15,26,0.32), rgba(92,15,26,0.06))" }} />
                </div>

                {/* Cuerpo compacto */}
                <div style={{ padding: isMobile ? "14px 16px 16px" : "16px 18px 18px", display:"flex", flexDirection:"column", flex:1 }}>
                  <span style={{ fontFamily:"var(--font-body)", fontSize:10, fontWeight:600, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--gold)", marginBottom:6 }}>
                    {prog.nivel} · {prog.code}
                  </span>

                  <h3 style={{ fontFamily:"var(--font-display)", fontSize:18, color:"var(--crimson)", margin:"0 0 10px", fontWeight:700, lineHeight:1.25, flex:1 }}>
                    {prog.nombre}
                  </h3>

                  <div style={{ fontFamily:"var(--font-body)", fontSize:11.5, color:"var(--gray)", marginBottom:14 }}>
                    ⏱ {prog.duracion} · {prog.modalidad}
                  </div>

                  <button
                    onClick={(e)=>{ e.stopPropagation(); setSelectedCarrera(prog); setPage("carrera"); }}
                    style={{ width:"100%", padding:"9px 14px", background:"transparent", color:"var(--crimson)", border:"1px solid rgba(139,26,40,0.35)", fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.08em", textTransform:"uppercase", cursor:"pointer", transition:"all 0.2s" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "var(--crimson)"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "var(--crimson)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--crimson)"; e.currentTarget.style.borderColor = "rgba(139,26,40,0.35)"; }}
                  >
                    Ver programa →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ─── CARRERA DETAIL ────────────────────────────────────────────────────────── */
function CarreraPage({ carrera, setPage }) {
  const isMobile = useIsMobile();
  if (!carrera) return <div style={{ paddingTop:150, textAlign:"center" }}>Selecciona una carrera primero.</div>;

  return (
    <div style={{ paddingTop:68 }}>
      <div style={{ background:"var(--crimson-dark)", padding: isMobile ? "28px 20px 36px" : "28px 24px 44px", position:"relative", overflow:"hidden" }}>
        {carrera.img && (
          <div
            data-slot={`banner-carrera-${carrera.id}`}
            aria-hidden="true"
            style={{
              position:"absolute",
              inset:0,
              backgroundImage:`url(${carrera.img})`,
              backgroundSize:"cover",
              backgroundPosition:"center",
              opacity: 0.28,
              filter: "grayscale(12%)",
              pointerEvents:"none",
            }}
          />
        )}
        <div
          aria-hidden="true"
          style={{
            position:"absolute",
            inset:0,
            background:"linear-gradient(110deg, rgba(92,15,26,0.88) 25%, rgba(92,15,26,0.68) 100%)",
            pointerEvents:"none",
          }}
        />
        <div style={{ maxWidth:1100, margin:"0 auto", display: isMobile ? "block" : "flex", alignItems:"flex-start", gap:18, position:"relative", zIndex:1 }}>
          {isMobile ? (
            <button onClick={()=>setPage("oferta")} style={{ background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-body)", fontSize:13, color:"var(--gold-light)", marginBottom:10, display:"inline-flex", alignItems:"center", gap:6, padding:0 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Volver</span>
            </button>
          ) : (
            <button
              onClick={()=>setPage("oferta")}
              aria-label="Volver a la oferta educativa"
              title="Volver a la oferta educativa"
              style={{
                width:38,
                height:38,
                borderRadius:"50%",
                background:"rgba(255,255,255,0.06)",
                border:"1px solid rgba(212,168,83,0.42)",
                color:"var(--gold-light)",
                display:"inline-flex",
                alignItems:"center",
                justifyContent:"center",
                cursor:"pointer",
                flexShrink:0,
                marginTop:2,
                transition:"background 0.2s ease, border-color 0.2s ease, transform 0.2s ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(184,131,58,0.22)"; e.currentTarget.style.borderColor = "var(--gold-light)"; e.currentTarget.style.transform = "translateX(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.borderColor = "rgba(212,168,83,0.42)"; e.currentTarget.style.transform = "translateX(0)"; }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
          )}
          <div style={{ flex:1, minWidth:0 }}>
            <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold-light)" }}>{carrera.nivel || "Licenciatura"}</span>
            <h1 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.6rem,3.6vw,2.9rem)", color:"#fff", margin:"6px 0 14px", lineHeight:1.12 }}>{carrera.nombre}</h1>
            <div style={{ display:"flex", gap:12, flexWrap:"wrap", alignItems:"center" }}>
              <span style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.7)", background:"rgba(255,255,255,0.08)", padding:"6px 14px" }}>⏱ {carrera.duracion}</span>
              <span style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.7)", background:"rgba(255,255,255,0.08)", padding:"6px 14px" }}>{carrera.modalidad}</span>
              {carrera.rvoe && (
                <span style={{ fontFamily:"var(--font-body)", fontSize:12, fontWeight:600, color:"var(--gold-pale)", background:"rgba(184,131,58,0.25)", border:"1px solid rgba(184,131,58,0.5)", padding:"5px 12px", borderRadius:3 }}>
                  RVOE {carrera.rvoe} · SEP
                </span>
              )}
            </div>
            {carrera.rvoe && (
              <div style={{ marginTop:10, fontFamily:"var(--font-body)", fontSize:11, color:"rgba(255,255,255,0.6)", letterSpacing:"0.05em" }}>
                Acuerdo oficial: <strong>CENTRO DE ESTUDIOS UGC CULIACÁN</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth:1100, margin: isMobile ? "0 auto 60px" : "-20px auto 100px", padding:"0 16px", position:"relative", zIndex:2 }}>
        <div className="carrera-grid" style={{ background:"#fff", boxShadow:"0 12px 48px rgba(0,0,0,0.08)", display:"grid", gridTemplateColumns:"1fr 420px", gap:0, overflow:"hidden" }}>
          <div style={{ padding: isMobile ? "32px 20px" : "60px 56px" }}>
            <span className="section-label">Descripción del Programa</span>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 22 : 28, color:"var(--crimson)", margin:"8px 0 20px" }}>Acerca de {carrera.nombre}</h2>
            <div className="gold-line" />
            <p style={{ fontFamily:"var(--font-body)", fontSize:15, color:"var(--gray)", lineHeight:1.85, marginBottom:32 }}>{carrera.desc}</p>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:20, color:"var(--text)", marginBottom:16 }}>Perfil del Egresado</h3>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {(carrera.perfilEgreso || [
                "Capacidad de liderazgo en entornos organizacionales complejos.",
                "Habilidades técnicas actualizadas según las demandas del mercado.",
                "Pensamiento crítico y resolución de problemas bajo presión.",
                "Dominio de herramientas digitales especializadas del área.",
              ]).map(item=>(
                <div key={item} style={{ display:"flex", gap:14, alignItems:"flex-start" }}>
                  <div style={{ width:6, height:6, borderRadius:"50%", background:"var(--gold)", marginTop:8, flexShrink:0 }} />
                  <p style={{ fontFamily:"var(--font-body)", fontSize:14, color:"var(--gray)", lineHeight:1.6 }}>{item}</p>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background:"var(--off-white)", borderLeft:"1px solid #EAE6DF", padding: isMobile ? "24px 18px" : "44px 36px" }}>
            <h3 style={{ fontFamily:"var(--font-display)", fontSize:20, color:"var(--crimson)", marginBottom:6 }}>¿Te interesa este programa?</h3>
            <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)", marginBottom:18, lineHeight:1.55 }}>Déjanos tus datos y un asesor académico te enviará la información del programa, horarios, costos y opciones de beca.</p>
            <LeadForm defaultPrograma={carrera.nombre} compact={false} origen="carrera" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── MOODLE PAGE ───────────────────────────────────────────────────────────── */
function MoodlePage() {
  const isMobile = useIsMobile();
  return (
    <div style={{ paddingTop:68, minHeight:"100vh", background:"linear-gradient(135deg, var(--crimson-dark) 0%, #3A0812 50%, var(--crimson-dark) 100%)", display:"flex", alignItems:"center", justifyContent:"center", position:"relative", overflow:"hidden" }}>
      {[300,500,700].map(s=>(
        <div key={s} style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", width:s, height:s, borderRadius:"50%", border:"1px solid rgba(184,131,58,0.12)", pointerEvents:"none" }} />
      ))}
      <div style={{ position:"absolute", inset:0, background:"radial-gradient(ellipse at 20% 50%, rgba(139,26,40,0.5) 0%, transparent 60%), radial-gradient(ellipse at 80% 50%, rgba(184,131,58,0.1) 0%, transparent 60%)" }} />
      <div style={{ position:"relative", zIndex:1, textAlign:"center", padding: isMobile ? "48px 24px" : "60px 40px", maxWidth:620, width:"100%" }}>
        <img src={MiLogo} alt="UGC" style={{ height: isMobile ? 60 : 80, display:"block", margin:"0 auto 32px", filter:"brightness(0) invert(1)" }} />
        <div style={{ width:1, height:48, background:"linear-gradient(to bottom, transparent, rgba(184,131,58,0.5), transparent)", margin:"0 auto 32px" }} />
        <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.2em", textTransform:"uppercase", color:"var(--gold-light)" }}>Acceso Académico</span>
        <h1 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.8rem,4vw,3.2rem)", color:"#fff", margin:"16px 0 16px" }}>Plataforma Educativa</h1>
        <p style={{ fontFamily:"var(--font-body)", fontSize:15, color:"rgba(255,255,255,0.7)", lineHeight:1.8, maxWidth:440, margin:"0 auto 40px" }}>
          Accede a tus materias, actividades, materiales de estudio y comunicación con tus docentes desde cualquier dispositivo.
        </p>
        <a href={MOODLE_URL} target="_blank" rel="noopener noreferrer" className="btn-gold" style={{ padding:"18px 48px", fontSize:14, letterSpacing:"0.1em", display:"inline-block" }}>
          Ingresar a Moodle UGC
        </a>
        <div style={{ marginTop:36, padding:"20px 24px", border:"1px solid rgba(255,255,255,0.08)", display:"inline-block", width: isMobile ? "100%" : "auto" }}>
          <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.5)", marginBottom:8 }}>¿Problemas de acceso?</p>
          <a href={`mailto:${CONTACT_EMAIL_ADMIN}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gold-light)", fontWeight:600 }}>{CONTACT_EMAIL_ADMIN}</a>
          <span style={{ color:"rgba(255,255,255,0.3)", margin:"0 10px" }}>|</span>
          <a href={`tel:${WHATSAPP_DISPLAY.replace(/\s+/g,'')}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gold-light)", fontWeight:600 }}>{WHATSAPP_DISPLAY}</a>
        </div>
      </div>
    </div>
  );
}

/* ─── BLOG / VIDA ESTUDIANTIL ───────────────────────────────────────────────── */
const CATEGORIAS = ["Todas","Graduaciones","Charlas UGC","Clases","Eventos académicos","Galería","Informativo","Otros"];

function getCloudinaryVideoPoster(url) {
  const clean = String(url || "").trim();
  if (!clean || !clean.includes("res.cloudinary.com") || !clean.includes("/video/upload/")) return "";
  return clean
    .replace("/video/upload/", "/video/upload/so_5,f_jpg,q_auto/")
    .replace(/\.(mp4|webm|mov|ogg)(\?.*)?$/i, ".jpg");
}

function FormattedPostBody({ text }) {
  const lines = String(text || "").split(/\r?\n/);

  return (
    <div style={{ fontFamily:"var(--font-body)", fontSize:15, color:"var(--gray-dark)", lineHeight:1.75 }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} style={{ height:10 }} />;
        }

        const bulletMatch = trimmed.match(/^(?:[-*•▪▸])\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} style={{ display:"flex", alignItems:"flex-start", gap:10, paddingLeft:4, marginBottom:6 }}>
              <span aria-hidden="true" style={{ width:6, height:6, borderRadius:"50%", background:"var(--gold)", marginTop:9, flexShrink:0 }} />
              <span style={{ whiteSpace:"pre-wrap" }}>{bulletMatch[1]}</span>
            </div>
          );
        }

        const orderedMatch = trimmed.match(/^(\d+[\.)])\s+(.+)$/);
        if (orderedMatch) {
          return (
            <div key={idx} style={{ display:"flex", alignItems:"flex-start", gap:8, paddingLeft:4, marginBottom:6 }}>
              <span style={{ fontWeight:700, color:"var(--crimson)", minWidth:18, flexShrink:0 }}>{orderedMatch[1]}</span>
              <span style={{ whiteSpace:"pre-wrap" }}>{orderedMatch[2]}</span>
            </div>
          );
        }

        return (
          <p key={idx} style={{ margin:"0 0 6px", whiteSpace:"pre-wrap" }}>
            {line}
          </p>
        );
      })}
    </div>
  );
}

function BlogPage() {
  const isMobile = useIsMobile();
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [firestorePosts, setFirestorePosts] = useState([]);
  const [prospectos, setProspectos] = useState([]);
  const [prospectosError, setProspectosError] = useState("");
  const [filtro, setFiltro] = useState("Todas");
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState("publicaciones");
  const [authUser, setAuthUser] = useState(null);
  const [tokenVerified, setTokenVerified] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminError, setAdminError] = useState("");
  const [postError, setPostError] = useState("");
  const [savingPost, setSavingPost] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [newPost, setNewPost] = useState({ titulo:"", categoria:"Graduaciones", img:"", videoUrl:"", resumen:"", tipo:"post" });
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [uploadPreset, setUploadPreset] = useState(() => {
    if (CLOUDINARY_DEFAULT_PRESET) return CLOUDINARY_DEFAULT_PRESET;
    try {
      return localStorage.getItem(CLOUDINARY_PRESET_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [preview, setPreview] = useState(null);
  const photoInputRef = useRef(null);

  const clearPendingPhoto = () => {
    setPendingPhoto(prev => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  useEffect(() => {
    return () => {
      if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
    };
  }, [pendingPhoto]);

  const isAuthorizedAdmin = Boolean(
    tokenVerified &&
    authUser &&
    authUser.emailVerified &&
    authUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    let active = true;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setAuthUser(null);
        setTokenVerified(false);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        const diag = await verifyAdminToken(user);
        if (!active) return;
        setAuthUser(user);
        setTokenVerified(diag.isAdmin);
      } catch (error) {
        console.error("[Firebase Token Refresh Error]", error);
        if (!active) return;
        setAuthUser(user);
        setTokenVerified(false);
      } finally {
        if (active) setAuthLoading(false);
      }
    });
    return () => {
      active = false;
      unsubAuth();
    };
  }, []);

  useEffect(() => {
    const q = query(collection(db, "publicaciones"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data(), _fromFirestore: true }));
        setFirestorePosts(docs);
        setPosts(docs.length > 0 ? docs : INITIAL_POSTS);
        setPostsLoading(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, "publicaciones");
        } catch {
          // Conserva INITIAL_POSTS como respaldo visual si ocurre un error de lectura.
        }
        setPosts(INITIAL_POSTS);
        setPostsLoading(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!adminOpen || authLoading || !isAuthorizedAdmin) {
      setProspectos([]);
      setProspectosError("");
      return;
    }
    const q = query(collection(db, "prospectos"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        setProspectos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setProspectosError("");
      },
      (error) => {
        const detail = formatFirebaseError(error);
        try {
          handleFirestoreError(error, OperationType.LIST, "prospectos");
        } catch {
          // Error completo registrado en consola.
        }
        setProspectosError(`No fue posible leer los prospectos desde Firestore: ${detail}`);
      }
    );
    return () => unsub();
  }, [adminOpen, authLoading, isAuthorizedAdmin]);

  const handleGoogleLogin = async () => {
    setAdminError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedUser = result.user;
      const diag = await verifyAdminToken(signedUser);
      if (!diag.isAdmin) {
        await signOut(auth);
        setTokenVerified(false);
        setAdminError("Acceso restringido: esta cuenta de Google no está autorizada para administrar el sitio.");
      } else {
        setAuthUser(signedUser);
        setTokenVerified(true);
      }
    } catch (error) {
      console.error("[Google Login Error]", error);
      setAdminError(error?.code === "auth/popup-closed-by-user"
        ? "Se cerró la ventana de inicio de sesión antes de completar el acceso."
        : `No se pudo iniciar sesión con Google: ${formatFirebaseError(error)}`);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setTokenVerified(false);
    setAdminError("");
    setPostError("");
  };

  const handlePhotoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPostError("");
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageForUpload(file);
      setPendingPhoto(prev => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return compressed;
      });
    } catch (error) {
      setPostError(error?.message || "No se pudo procesar la fotografía.");
      if (photoInputRef.current) photoInputRef.current.value = "";
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handleUploadPresetChange = (val) => {
    setUploadPreset(val);
    try {
      localStorage.setItem(CLOUDINARY_PRESET_STORAGE_KEY, val.trim());
    } catch {
      // Ignora si el almacenamiento local está bloqueado.
    }
  };

  const savePost = async () => {
    if (!isAuthorizedAdmin || !authUser) {
      setPostError("Debes iniciar sesión con la cuenta de administrador autorizada.");
      return;
    }
    if (newPost.titulo.trim().length < 2 || newPost.resumen.trim().length < 2) {
      setPostError("Completa el título y el resumen (mínimo 2 caracteres) antes de publicar.");
      return;
    }
    setSavingPost(true);
    setPostError("");
    let imgLimpia = newPost.img.trim().slice(0, 1000);
    if (pendingPhoto?.blob) {
      try {
        imgLimpia = await uploadImageToCloudinary(pendingPhoto.blob, CLOUDINARY_CLOUD_NAME, uploadPreset);
      } catch (error) {
        setPostError(error?.message || "No se pudo subir la imagen a Cloudinary.");
        setSavingPost(false);
        return;
      }
    }
    const videoUrlLimpia = newPost.videoUrl.trim().slice(0, 1000);
    const fechaFormateada = new Date().toLocaleDateString("es-MX", { day:"numeric", month:"short", year:"numeric" });
    const payload = {
      titulo: newPost.titulo.trim().slice(0, 180),
      categoria: newPost.categoria,
      tipo: newPost.tipo,
      resumen: newPost.resumen.trim().slice(0, 2500),
      fecha: fechaFormateada.slice(0, 40),
      authorUid: authUser.uid,
      createdAt: serverTimestamp(),
      ...(imgLimpia ? { img: imgLimpia } : {}),
      ...(videoUrlLimpia ? { videoUrl: videoUrlLimpia } : {}),
    };
    try {
      await authUser.getIdToken(true);
      await addDoc(collection(db, "publicaciones"), payload);
      setNewPost({ titulo:"", categoria:"Graduaciones", img:"", videoUrl:"", resumen:"", tipo:"post" });
      clearPendingPhoto();
    } catch (error) {
      const detail = formatFirebaseError(error);
      try {
        handleFirestoreError(error, OperationType.CREATE, "publicaciones");
      } catch {
        // Error completo registrado en consola.
      }
      setPostError(`No se pudo guardar la publicación en Firestore: ${detail}`);
    } finally {
      setSavingPost(false);
    }
  };

  const deletePost = async (id) => {
    if (!isAuthorizedAdmin) return;
    setDeletingPostId(id);
    setPostError("");
    try {
      await authUser.getIdToken(true);
      await deleteDoc(doc(db, "publicaciones", id));
      setConfirmDeleteId(null);
    } catch (error) {
      const detail = formatFirebaseError(error);
      try {
        handleFirestoreError(error, OperationType.DELETE, `publicaciones/${id}`);
      } catch {
        // Error completo registrado en consola.
      }
      setPostError(`No se pudo eliminar la publicación en Firestore: ${detail}`);
    } finally {
      setDeletingPostId(null);
    }
  };

  const formatTimestamp = (ts) => {
    if (!ts || typeof ts.toDate !== "function") return "Reciente";
    return ts.toDate().toLocaleString("es-MX", {
      day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit",
    });
  };

  const visible = filtro==="Todas" ? posts : posts.filter(p=>p.categoria===filtro);

  return (
    <div style={{ paddingTop:68 }}>
      <PageBanner
        label="Universidad del Golfo de California"
        title="Vida Estudiantil"
        subtitle="Actividades académicas, charlas, experiencias de aula y eventos de nuestra comunidad universitaria."
        image="/hero3.webp?v=5"
        slotName="banner-blog-bg"
      />

      <div style={{ background:"#fff", borderBottom:"1px solid #EAE6DF", padding:"0 16px", overflowX:"auto" }}>
        <div style={{ maxWidth:1200, margin:"0 auto", display:"flex", gap:0 }}>
          {CATEGORIAS.map(cat=>(
            <button key={cat} onClick={()=>setFiltro(cat)} style={{ background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-body)", fontSize: isMobile ? 12 : 13, fontWeight:600, padding: isMobile ? "14px 12px" : "18px 20px", color: filtro===cat ? "var(--crimson)" : "var(--gray)", borderBottom: filtro===cat ? "2px solid var(--crimson)" : "2px solid transparent", whiteSpace:"nowrap", transition:"all 0.2s" }}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <section style={{ padding: isMobile ? "40px 16px 48px" : "72px 24px 64px", background:"var(--off-white)" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          {postsLoading ? (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap: isMobile ? 20 : 32 }}>
              {[0,1,2].map(idx => (
                <div key={idx} style={{ background:"#fff", overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.04)" }}>
                  <div style={{ height:200, background:"#ECE7DF" }} />
                  <div style={{ padding:"24px 20px 28px" }}>
                    <div style={{ height:12, width:"38%", background:"#EFEAE2", marginBottom:14 }} />
                    <div style={{ height:20, width:"86%", background:"#EAE4DA", marginBottom:12 }} />
                    <div style={{ height:14, width:"100%", background:"#F3EFE9", marginBottom:8 }} />
                    <div style={{ height:14, width:"72%", background:"#F3EFE9" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {visible.length === 0 && <p style={{ textAlign:"center", color:"var(--gray)", fontFamily:"var(--font-body)" }}>No hay publicaciones en esta categoría.</p>}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap: isMobile ? 20 : 32 }}>
            {visible.map(post => {
              const cardImg = post.img || getCloudinaryVideoPoster(post.videoUrl);
              return (
              <div key={post.id} className="card-hover" style={{ background:"#fff", overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.05)", cursor:"pointer" }} onClick={()=>setPreview(post)}>
                <div style={{ height:200, overflow:"hidden", background: post.videoUrl ? "#1B060A" : "var(--warm-gray)", position:"relative" }}>
                  {cardImg ? (
                    <img src={cardImg} alt={post.titulo} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"center 25%", display:"block" }} />
                  ) : post.videoUrl ? (
                    <div style={{ width:"100%", height:"100%", background:"linear-gradient(135deg, #3A0812 0%, #1B060A 100%)", display:"flex", alignItems:"center", justifyContent:"center" }} />
                  ) : (
                    <div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:40 }}>📷</div>
                  )}
                  {post.videoUrl && (
                    <div aria-hidden="true" style={{ position:"absolute", inset:0, background:"linear-gradient(180deg, rgba(27,6,10,0.12) 0%, rgba(27,6,10,0.48) 100%)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <div style={{ width:50, height:50, borderRadius:"50%", background:"rgba(139,26,40,0.92)", border:"2px solid rgba(212,168,83,0.92)", boxShadow:"0 8px 24px rgba(0,0,0,0.35)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" style={{ marginLeft:2 }}>
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
                <div style={{ padding:"24px 20px 28px" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10, alignItems:"center" }}>
                    <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--gold)" }}>{post.categoria}</span>
                    <span style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)" }}>{post.fecha}</span>
                  </div>
                  <h3 style={{ fontFamily:"var(--font-display)", fontSize:18, color:"var(--text)", marginBottom:10, lineHeight:1.3 }}>{post.titulo}</h3>
                  <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)", lineHeight:1.65, whiteSpace:"pre-line", display:"-webkit-box", WebkitLineClamp:4, WebkitBoxOrient:"vertical", overflow:"hidden", margin:0 }}>{post.resumen}</p>
                  <div style={{ marginTop:16, fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, color:"var(--crimson)" }}>
                    {post.videoUrl ? "Ver video y detalles →" : "Leer más →"}
                  </div>
                </div>
              </div>
              );
            })}
              </div>
            </>
          )}

          {/* Acceso discreto con icono de configuración al final de la sección */}
          <div style={{ display:"flex", justifyContent:"flex-end", marginTop:36 }}>
            <button
              onClick={()=>setAdminOpen(true)}
              aria-label="Configuración de publicaciones"
              title="Configuración"
              style={{ background:"none", border:"none", padding:6, cursor:"pointer", color:"var(--gray)", opacity:0.42, display:"inline-flex", alignItems:"center", justifyContent:"center", transition:"opacity 0.2s, color 0.2s" }}
              onMouseEnter={e=>{ e.currentTarget.style.opacity="0.85"; e.currentTarget.style.color="var(--crimson)"; }}
              onMouseLeave={e=>{ e.currentTarget.style.opacity="0.42"; e.currentTarget.style.color="var(--gray)"; }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Post Preview Modal */}
      {preview && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", zIndex:2000, display:"flex", alignItems: isMobile ? "flex-end" : "center", justifyContent:"center", padding: isMobile ? 0 : 24 }} onClick={()=>setPreview(null)}>
          <div style={{ background:"#fff", maxWidth:700, width:"100%", maxHeight: isMobile ? "90vh" : "85vh", overflowY:"auto", borderRadius: isMobile ? "16px 16px 0 0" : 0 }} onClick={e=>e.stopPropagation()}>
            {preview.videoUrl ? (
              <div style={{ background:"#1B060A", borderBottom:"3px solid var(--gold)" }}>
                <video
                  key={preview.id || preview.videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  poster={preview.img || getCloudinaryVideoPoster(preview.videoUrl) || undefined}
                  style={{ width:"100%", maxHeight: isMobile ? 260 : 390, display:"block", background:"#000" }}
                >
                  <source src={preview.videoUrl} type="video/mp4" />
                  Tu navegador no soporta la reproducción de video HTML5.
                </video>
              </div>
            ) : (
              preview.img && <img src={preview.img} alt={preview.titulo || ""} style={{ width:"100%", height:"auto", display:"block" }} />
            )}
            <div style={{ padding: isMobile ? "28px 20px" : "40px 44px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:14 }}>
                <span style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--gold)" }}>{preview.categoria}</span>
                <span style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)" }}>{preview.fecha}</span>
              </div>
              <h2 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 22 : 28, color:"var(--crimson)", marginBottom:16 }}>{preview.titulo}</h2>
              <FormattedPostBody text={preview.resumen} />
              <button onClick={()=>setPreview(null)} style={{ marginTop:28, fontFamily:"var(--font-body)", fontSize:13, color:"var(--crimson)", background:"none", border:"none", cursor:"pointer", fontWeight:600 }}>← Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Modal */}
      {adminOpen && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", zIndex:2000, display:"flex", alignItems: isMobile ? "flex-end" : "center", justifyContent:"center", padding: isMobile ? 0 : 24 }} onClick={()=>{ setAdminOpen(false); setAdminError(""); setPostError(""); }}>
          <div style={{ background:"#fff", maxWidth:640, width:"100%", maxHeight:"90vh", overflowY:"auto", padding: isMobile ? "32px 20px" : "48px 44px", borderRadius: isMobile ? "16px 16px 0 0" : 0 }} onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12, marginBottom:8 }}>
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:24, color:"var(--crimson)", margin:0 }}>Panel de Administración</h2>
              {isAuthorizedAdmin && (
                <button onClick={handleLogout} style={{ background:"none", border:"1px solid #DDD8CF", padding:"5px 12px", fontSize:11, fontFamily:"var(--font-body)", color:"var(--gray-dark)", cursor:"pointer" }}>
                  Cerrar sesión
                </button>
              )}
            </div>
            <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)", marginBottom:24 }}>
              Gestiona las publicaciones de Vida Estudiantil y consulta las solicitudes recibidas.
            </p>

            {authLoading ? (
              <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)" }}>Verificando sesión...</p>
            ) : !isAuthorizedAdmin ? (
              <div>
                <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray-dark)", lineHeight:1.6, marginBottom:18 }}>
                  Acceso restringido al administrador autorizado mediante inicio de sesión de Google.
                </p>
                {adminError && <span style={{ color:"#C0392B", fontSize:12, fontFamily:"var(--font-body)", display:"block", marginBottom:14 }}>{adminError}</span>}
                <button
                  onClick={handleGoogleLogin}
                  className="btn-primary"
                  style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}
                >
                  <span>Iniciar sesión con Google</span>
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display:"flex", gap:8, borderBottom:"1px solid #EAE6DF", marginBottom:22 }}>
                  <button
                    onClick={()=>setAdminTab("publicaciones")}
                    style={{ background:"none", border:"none", cursor:"pointer", padding:"10px 14px", fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, color: adminTab==="publicaciones" ? "var(--crimson)" : "var(--gray)", borderBottom: adminTab==="publicaciones" ? "2px solid var(--crimson)" : "2px solid transparent" }}
                  >
                    Publicaciones
                  </button>
                  <button
                    onClick={()=>setAdminTab("prospectos")}
                    style={{ background:"none", border:"none", cursor:"pointer", padding:"10px 14px", fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, color: adminTab==="prospectos" ? "var(--crimson)" : "var(--gray)", borderBottom: adminTab==="prospectos" ? "2px solid var(--crimson)" : "2px solid transparent" }}
                  >
                    Prospectos ({prospectos.length})
                  </button>
                </div>

                {adminTab === "publicaciones" ? (
                  <div>
                    <h3 style={{ fontFamily:"var(--font-display)", fontSize:18, color:"var(--text)", marginBottom:16 }}>Nueva Publicación</h3>
                    <div style={{ display:"flex", flexDirection:"column", gap:14, marginBottom:18 }}>
                      <div><label className="form-label">Título *</label><input className="form-input" value={newPost.titulo} onChange={e=>{ setNewPost(p=>({...p,titulo:e.target.value})); if(postError) setPostError(""); }} /></div>
                      <div className="form-col2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                        <div><label className="form-label">Categoría</label>
                          <select className="form-input" value={newPost.categoria} onChange={e=>setNewPost(p=>({...p,categoria:e.target.value}))}>
                            {CATEGORIAS.filter(c=>c!=="Todas").map(c=><option key={c}>{c}</option>)}
                          </select>
                        </div>
                        <div><label className="form-label">Tipo</label>
                          <select className="form-input" value={newPost.tipo} onChange={e=>setNewPost(p=>({...p,tipo:e.target.value}))}>
                            <option value="post">Artículo</option>
                            <option value="galeria">Galería</option>
                            <option value="video">Video</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="form-label">Fotografía desde computadora (Cloudinary)</label>
                        <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap", marginBottom:8 }}>
                          <label style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"9px 14px", background:"var(--off-white)", border:"1px dashed rgba(139,26,40,0.4)", color:"var(--crimson)", fontFamily:"var(--font-body)", fontSize:12.5, fontWeight:600, cursor: compressingPhoto ? "wait" : "pointer" }}>
                            <span>{compressingPhoto ? "Optimizando imagen..." : "Seleccionar foto (JPG, PNG, WebP)"}</span>
                            <input
                              ref={photoInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handlePhotoFileChange}
                              disabled={compressingPhoto || savingPost}
                              style={{ display:"none" }}
                            />
                          </label>
                          <span style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)" }}>
                            Máx. 8 MB · se optimiza a WebP (1400 px)
                          </span>
                        </div>

                        {pendingPhoto && (
                          <div style={{ display:"flex", gap:12, alignItems:"center", padding:"10px 12px", background:"var(--off-white)", border:"1px solid #DDD8CF", marginBottom:10 }}>
                            <img src={pendingPhoto.previewUrl} alt="Vista previa" style={{ width:72, height:52, objectFit:"cover", flexShrink:0 }} />
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontFamily:"var(--font-body)", fontSize:12, fontWeight:600, color:"var(--text)" }}>
                                Lista para subir a Cloudinary ({CLOUDINARY_CLOUD_NAME})
                              </div>
                              <div style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)" }}>
                                {pendingPhoto.width}×{pendingPhoto.height} px · {pendingPhoto.sizeKB} KB · {pendingPhoto.format}
                              </div>
                            </div>
                            <button type="button" onClick={clearPendingPhoto} style={{ background:"none", border:"1px solid #D8D2C8", padding:"4px 10px", fontSize:11, fontFamily:"var(--font-body)", color:"#C0392B", cursor:"pointer" }}>
                              Quitar
                            </button>
                          </div>
                        )}

                        {!CLOUDINARY_DEFAULT_PRESET && (
                          <div style={{ marginBottom:10 }}>
                            <label className="form-label" style={{ fontSize:10 }}>Upload Preset (Unsigned · entorno {CLOUDINARY_CLOUD_NAME})</label>
                            <input
                              className="form-input"
                              value={uploadPreset}
                              onChange={e=>handleUploadPresetChange(e.target.value)}
                              placeholder="Nombre de tu Upload Preset Unsigned (ej. ugc_vida_estudiantil)"
                            />
                          </div>
                        )}

                        <label className="form-label" style={{ marginTop:6 }}>O pegar URL externa de imagen / portada (opcional)</label>
                        <input
                          className="form-input"
                          value={newPost.img}
                          onChange={e=>{ setNewPost(p=>({...p,img:e.target.value})); if(pendingPhoto) clearPendingPhoto(); }}
                          placeholder="https://..."
                        />
                        <label className="form-label" style={{ marginTop:12 }}>URL de video MP4 o Cloudinary (opcional)</label>
                        <input
                          className="form-input"
                          value={newPost.videoUrl}
                          onChange={e=>setNewPost(p=>({...p,videoUrl:e.target.value}))}
                          placeholder="https://res.cloudinary.com/.../video/upload/.../video.mp4"
                        />
                        <div style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)", marginTop:4 }}>
                          Si pegas un video de Cloudinary sin portada propia, generamos automáticamente una miniatura.
                        </div>
                      </div>
                      <div>
                        <label className="form-label">Resumen / Descripción *</label>
                        <textarea className="form-input" rows={6} value={newPost.resumen} onChange={e=>{ setNewPost(p=>({...p,resumen:e.target.value})); if(postError) setPostError(""); }} style={{ resize:"vertical" }} />
                        <div style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)", marginTop:4 }}>
                          Respeta saltos de línea, emojis y viñetas (puedes iniciar un renglón con - o •).
                        </div>
                      </div>
                    </div>
                    {postError && <span style={{ color:"#C0392B", fontSize:12, fontFamily:"var(--font-body)", display:"block", marginBottom:14 }}>{postError}</span>}
                    <button onClick={savePost} disabled={savingPost || compressingPhoto} className="btn-primary" style={{ width:"100%", marginBottom:28, opacity: (savingPost || compressingPhoto) ? 0.7 : 1 }}>
                      {savingPost ? (pendingPhoto ? "Subiendo foto y publicando..." : "Publicando...") : "Publicar"}
                    </button>
                    <h3 style={{ fontFamily:"var(--font-display)", fontSize:16, color:"var(--text)", marginBottom:12 }}>Publicaciones en Firestore</h3>
                    {firestorePosts.length === 0 ? (
                      <p style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray)" }}>Aún no hay publicaciones guardadas en Firestore (se muestran las publicaciones base).</p>
                    ) : (
                      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                        {firestorePosts.map(p=>(
                          <div key={p.id} style={{ padding:"12px 16px", background:"var(--off-white)", borderLeft:"3px solid var(--gold)" }}>
                            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
                              <div>
                                <div style={{ fontFamily:"var(--font-body)", fontSize:13, fontWeight:600, color:"var(--text)" }}>
                                  {p.titulo}{p.videoUrl ? " 🎬" : ""}
                                </div>
                                <div style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray)" }}>{p.categoria} · {p.fecha}</div>
                              </div>
                              {confirmDeleteId !== p.id && (
                                <button
                                  type="button"
                                  aria-label={`Eliminar publicación ${p.titulo}`}
                                  onClick={()=>setConfirmDeleteId(p.id)}
                                  style={{ background:"none", border:"none", cursor:"pointer", color:"#c0392b", fontSize:20, padding:"4px 8px" }}
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                            {confirmDeleteId === p.id && (
                              <div style={{ marginTop:10, paddingTop:10, borderTop:"1px solid #E3DDD3", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
                                <span style={{ fontFamily:"var(--font-body)", fontSize:12, color:"#8E2318", fontWeight:600 }}>
                                  ¿Realmente deseas eliminar «{p.titulo}»? Esta acción no se puede deshacer.
                                </span>
                                <div style={{ display:"flex", gap:8 }}>
                                  <button
                                    type="button"
                                    disabled={deletingPostId === p.id}
                                    onClick={()=>deletePost(p.id)}
                                    style={{ background:"#C0392B", color:"#fff", border:"none", padding:"6px 12px", fontFamily:"var(--font-body)", fontSize:11.5, fontWeight:600, cursor: deletingPostId === p.id ? "wait" : "pointer", opacity: deletingPostId === p.id ? 0.7 : 1 }}
                                  >
                                    {deletingPostId === p.id ? "Eliminando..." : "Sí, eliminar"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingPostId === p.id}
                                    onClick={()=>setConfirmDeleteId(null)}
                                    style={{ background:"#fff", color:"var(--gray-dark)", border:"1px solid #D8D2C8", padding:"6px 12px", fontFamily:"var(--font-body)", fontSize:11.5, fontWeight:600, cursor:"pointer" }}
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <h3 style={{ fontFamily:"var(--font-display)", fontSize:18, color:"var(--text)", marginBottom:12 }}>Solicitudes de Prospectos</h3>
                    {prospectosError && (
                      <div style={{ marginBottom:14, padding:"10px 12px", background:"#FDF2F2", border:"1px solid #F5C6CB", color:"#C0392B", fontSize:12, fontFamily:"var(--font-body)" }}>
                        {prospectosError}
                      </div>
                    )}
                    {prospectos.length === 0 && !prospectosError ? (
                      <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)" }}>Aún no hay prospectos registrados en Firestore.</p>
                    ) : (
                      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                        {prospectos.map(pr=>(
                          <div key={pr.id} style={{ padding:"14px 16px", background:"var(--off-white)", borderLeft:"3px solid var(--crimson)" }}>
                            <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", marginBottom:4 }}>
                              <strong style={{ fontFamily:"var(--font-body)", fontSize:14, color:"var(--text)" }}>{pr.nombre} {pr.apellido}</strong>
                              <span style={{ fontFamily:"var(--font-body)", fontSize:11, color:"var(--gray)" }}>{formatTimestamp(pr.createdAt)}</span>
                            </div>
                            <div style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--crimson)", fontWeight:600, marginBottom:4 }}>{pr.programa}</div>
                            <div style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray-dark)" }}>Tel: {pr.telefono}{pr.email ? ` · ${pr.email}` : ""}</div>
                            {pr.mensaje && <p style={{ fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray)", marginTop:6, marginBottom:0 }}>{pr.mensaje}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <button onClick={()=>{ setAdminOpen(false); setAdminError(""); setPostError(""); }} style={{ marginTop:20, fontFamily:"var(--font-body)", fontSize:13, color:"var(--gray)", background:"none", border:"none", cursor:"pointer" }}>Cerrar panel</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── BECAS ─────────────────────────────────────────────────────────────────── */
function BecasPage({ scrollTarget, onScrolled }) {
  const isMobile = useIsMobile();
  const formSectionRef = useRef(null);
  const conveniosSectionRef = useRef(null);
  const [selectedBeca, setSelectedBeca] = useState("");
  const [empresaQuery, setEmpresaQuery] = useState("");

  useEffect(() => {
    if (scrollTarget === "convenios") {
      const timer = setTimeout(() => {
        conveniosSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
        onScrolled?.();
      }, 60);
      return () => clearTimeout(timer);
    }
    if (scrollTarget === "solicitar") {
      const timer = setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
        onScrolled?.();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [scrollTarget, onScrolled]);

  const handleSelectBeca = (tipo) => {
    setSelectedBeca(tipo);
    if (tipo === "Beca Empresarial") {
      conveniosSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
      return;
    }
    formSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
  };

  const handleSelectConvenio = (empresa) => {
    setSelectedBeca(`Beca Empresarial (Convenio con ${empresa})`);
    formSectionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" });
  };

  const normalizeText = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const empresasOrdenadas = [...empresas].sort((a, b) => a.localeCompare(b, "es"));
  const cleanQuery = normalizeText(empresaQuery.trim());
  const empresasFiltradas = cleanQuery
    ? empresasOrdenadas.filter((e) => normalizeText(e).includes(cleanQuery))
    : empresasOrdenadas;

  return (
    <div style={{ paddingTop:68 }}>
      <PageBanner
        label="Apoyo Financiero"
        title="Programa de Becas"
        subtitle="Opciones de financiamiento y beneficios académicos diseñados para impulsar tu desarrollo profesional."
        image="/hero4.webp?v=5"
        slotName="banner-becas-bg"
      />

      <section className="section-pad" style={{ padding: isMobile ? "64px 20px" : "76px 24px", background:"var(--off-white)", position:"relative", overflow:"hidden" }}>
        {isMobile ? (
          <div
            aria-hidden="true"
            style={{
              position:"absolute",
              inset:0,
              background:"radial-gradient(circle at 18% 28%, rgba(184,131,58,0.16) 0%, transparent 45%), radial-gradient(circle at 82% 72%, rgba(139,26,40,0.12) 0%, transparent 48%), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.6) 0%, transparent 70%)",
              pointerEvents:"none",
            }}
          />
        ) : (
          <>
            <div
              data-slot="becas-bg"
              aria-hidden="true"
              style={{
                position:"absolute",
                inset:-8,
                backgroundImage:'url("/becas1.webp")',
                backgroundSize:"cover",
                backgroundPosition:"center",
                filter:"blur(2.5px)",
                transform:"scale(1.015)",
                opacity:0.86,
                pointerEvents:"none",
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position:"absolute",
                inset:0,
                background:"linear-gradient(180deg, rgba(248, 246, 242, 0.76) 0%, rgba(248, 246, 242, 0.34) 46%, rgba(248, 246, 242, 0.44) 100%)",
                pointerEvents:"none",
              }}
            />
          </>
        )}
        <div style={{ maxWidth:1160, margin:"0 auto", position:"relative", zIndex:1 }}>
          <div style={{ textAlign:"center", marginBottom: isMobile ? 36 : 44 }}>
            <span className="section-label">Tipos de Beca</span>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.6rem,3vw,2.4rem)", color:"var(--crimson)", marginTop:8 }}>Apoyamos tu formación profesional</h2>
            <div className="gold-line" style={{ margin:"18px auto 0" }} />
          </div>
          <div style={{ display:"grid", gridTemplateColumns: isMobile ? "repeat(auto-fill,minmax(240px,1fr))" : "repeat(4, minmax(0, 1fr))", gap: isMobile ? 14 : 18, alignItems:"stretch" }}>
            {becas.map((b,i) => (
              <div key={i} className="nivel-card beca-card" style={{ display:"flex" }}>
                <div className="nivel-card-glass" aria-hidden="true" />
                <button
                  type="button"
                  onClick={()=>handleSelectBeca(b.tipo)}
                  style={{
                    position:"relative",
                    zIndex:1,
                    width:"100%",
                    background:"none",
                    border:"none",
                    cursor:"pointer",
                    padding: isMobile ? "26px 20px" : "28px 20px 26px",
                    textAlign:"center",
                    display:"flex",
                    flexDirection:"column",
                    alignItems:"center",
                    justifyContent: isMobile ? "center" : "flex-start",
                  }}
                >
                  <h3 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 20 : 19, fontWeight:700, color:"var(--crimson)", margin:0, marginBottom:12, lineHeight:1.25, minHeight: isMobile ? "auto" : "2.6em", display:"flex", alignItems:"center", justifyContent:"center" }}>{b.tipo}</h3>
                  {!isMobile && <div style={{ width:28, height:1, background:"rgba(184,131,58,0.45)", margin:"0 auto 14px", flexShrink:0 }} />}
                  <p style={{ fontFamily:"var(--font-body)", fontSize:13.5, color:"var(--gray-dark)", lineHeight:1.65, margin:0, maxWidth:"28ch" }}>{b.desc}</p>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section ref={conveniosSectionRef} id="convenios" style={{ padding: isMobile ? "44px 16px" : "60px 24px", background:"var(--crimson-dark)", scrollMarginTop:68 }}>
        <div style={{ maxWidth:1080, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:24 }}>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.85rem,3.2vw,2.55rem)", color:"#fff", margin:0 }}>Nuestros convenios</h2>
            <div style={{ width:48, height:2, background:"var(--gold)", margin:"14px auto" }} />
            <p style={{ fontFamily:"var(--font-body)", fontSize: isMobile ? 13.5 : 14.5, color:"rgba(255,255,255,0.84)", maxWidth:640, margin:"0 auto", lineHeight:1.7 }}>
              Creemos en la vinculación empresarial como motor para la superación profesional. Conoce los beneficios exclusivos disponibles para miembros y colaboradores de las siguientes organizaciones.
            </p>
          </div>

          <div style={{ maxWidth:360, margin:"0 auto 20px", position:"relative" }}>
            <input
              type="text"
              className="convenios-search-input"
              value={empresaQuery}
              onChange={(e)=>setEmpresaQuery(e.target.value)}
              placeholder="Buscar empresa u organización..."
              aria-label="Buscar empresa u organización con convenio"
              style={{
                width:"100%",
                background:"rgba(255,255,255,0.06)",
                border:"1px solid rgba(184,131,58,0.36)",
                padding: empresaQuery ? "9px 34px 9px 14px" : "9px 14px",
                color:"#fff",
                fontFamily:"var(--font-body)",
                fontSize:12.5,
                outline:"none",
              }}
            />
            {empresaQuery && (
              <button
                type="button"
                onClick={()=>setEmpresaQuery("")}
                aria-label="Limpiar búsqueda"
                style={{
                  position:"absolute",
                  right:8,
                  top:"50%",
                  transform:"translateY(-50%)",
                  background:"none",
                  border:"none",
                  color:"rgba(255,255,255,0.65)",
                  cursor:"pointer",
                  fontSize:15,
                  lineHeight:1,
                  padding:"2px 6px",
                }}
              >
                ×
              </button>
            )}
          </div>

          <div style={{ background:"rgba(255,255,255,0.035)", border:"1px solid rgba(184,131,58,0.28)", padding: isMobile ? "12px 14px" : "20px 28px" }}>
            {empresasFiltradas.length === 0 ? (
              <p style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.7)", textAlign:"center", margin:"10px 0" }}>
                No se encontraron coincidencias. Consulta disponibilidad de convenio en el formulario inferior.
              </p>
            ) : (
              <div style={{ display:"grid", gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))", columnGap: isMobile ? 14 : 26, rowGap:0 }}>
                {empresasFiltradas.map((empresa)=>(
                  <button
                    key={empresa}
                    type="button"
                    className="convenio-roster-item"
                    onClick={()=>handleSelectConvenio(empresa)}
                    style={{
                      background:"none",
                      border:"none",
                      borderBottom:"1px solid rgba(255,255,255,0.08)",
                      padding: isMobile ? "8px 2px" : "9px 4px",
                      textAlign:"left",
                      cursor:"pointer",
                      display:"flex",
                      alignItems:"center",
                      gap:8,
                      fontFamily:"var(--font-body)",
                      fontSize: isMobile ? 10.5 : 11.5,
                      fontWeight:500,
                      letterSpacing:"0.04em",
                      lineHeight:1.3,
                      color:"rgba(255,255,255,0.9)",
                    }}
                  >
                    <span aria-hidden="true" style={{ width:4, height:4, background:"var(--gold)", transform:"rotate(45deg)", flexShrink:0, opacity:0.85 }} />
                    <span>{empresa}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <p style={{ fontFamily:"var(--font-body)", fontSize:11, color:"rgba(255,255,255,0.52)", textAlign:"center", marginTop:12, marginBottom:0, letterSpacing:"0.03em" }}>
            {empresasFiltradas.length} {empresasFiltradas.length === 1 ? "organización con convenio activo" : "organizaciones con convenio activo"} · Selecciona tu organización para solicitar información
          </p>
        </div>
      </section>

      <section ref={formSectionRef} className="section-pad" style={{ padding:"80px 24px", background:"#fff", scrollMarginTop:68 }}>
        <div style={{ maxWidth:680, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:40 }}>
            <span className="section-label">¿Quieres saber más?</span>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(1.6rem,3vw,2.4rem)", color:"var(--crimson)", marginTop:8 }}>Solicita Información sobre Becas</h2>
            <div className="gold-line" style={{ margin:"20px auto 0" }} />
          </div>
          <div style={{ background:"var(--off-white)", padding: isMobile ? "24px 18px" : "38px 36px", borderTop:"3px solid var(--gold)" }}>
            <LeadForm
              compact={false}
              origen="becas"
              defaultMensaje={selectedBeca ? `Me interesa obtener información sobre: ${selectedBeca}.` : ""}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

/* ─── INFORMES PAGE ─────────────────────────────────────────────────────────── */
function InformesPage() {
  const isMobile = useIsMobile();
  return (
    <div style={{ paddingTop:68 }}>
      <PageBanner
        label="Primer Paso"
        title="Solicitar Informes"
        subtitle="Recibe orientación personalizada sobre programas, horarios flexibles, colegiaturas y proceso de inscripción."
        image="/hero5.webp?v=5"
        slotName="banner-informes-bg"
      />
      <section style={{ padding: isMobile ? "40px 16px 80px" : "64px 24px 100px", background:"var(--off-white)" }}>
        <div style={{ maxWidth:680, margin:"0 auto" }}>
          <div style={{ background:"#fff", padding: isMobile ? "24px 18px" : "42px 38px", borderTop:"3px solid var(--gold)", boxShadow:"0 8px 32px rgba(0,0,0,0.06)" }}>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 20 : 25, color:"var(--crimson)", marginBottom:6 }}>Nos ponemos en contacto contigo</h2>
            <p style={{ fontFamily:"var(--font-body)", fontSize:13.5, color:"var(--gray)", marginBottom: isMobile ? 18 : 22, lineHeight:1.6 }}>Completa el formulario y un asesor académico te contactará para resolver todas tus preguntas.</p>
            <LeadForm compact={false} origen="informes" />
          </div>
        </div>
      </section>
    </div>
  );
}

/* ─── AVISO DE PRIVACIDAD ────────────────────────────────────────────────────── */
function AvisoPrivacidadContent() {
  const blocks = [
    {
      title: "1. Responsable del tratamiento de tus datos personales",
      body: `Centro de Estudios UGC Culiacán (Universidad del Golfo de California · Campus Culiacán), con domicilio en ${CULIACAN_ADDRESS}, es responsable del uso, resguardo y protección de los datos personales que nos proporciones a través de este sitio web y de nuestros canales digitales de contacto.`,
    },
    {
      title: "2. Datos personales que recabamos",
      body: "Para atender tus solicitudes de información académica, recabamos únicamente datos de identificación y contacto proporcionados de manera voluntaria: nombre, apellido, número telefónico, correo electrónico, programa educativo de interés y comentarios adicionales. No recabamos datos personales sensibles a través de los formularios de este sitio.",
    },
    {
      title: "3. Finalidades del tratamiento",
      body: "Finalidades primarias: (a) atender y dar seguimiento a tus solicitudes de informes sobre licenciaturas, maestrías y doctorado; (b) compartir información sobre planes académicos, modalidades, horarios flexibles, colegiaturas, becas y convenios empresariales; (c) contactarte vía telefónica, correo electrónico o WhatsApp para brindarte asesoría académica personalizada; y (d) dar seguimiento a tu proceso de admisión o inscripción. Finalidades secundarias: enviarte invitaciones a eventos académicos, charlas o convocatorias institucionales.",
    },
    {
      title: "4. Transferencia y resguardo de la información",
      body: "Tus datos personales no serán vendidos, cedidos ni comercializados con terceros ajenos a la institución. La información capturada se resguarda bajo medidas de seguridad administrativas y técnicas, utilizando únicamente infraestructura tecnológica de almacenamiento seguro en la nube y envío de notificaciones hacia el área de Promoción y Admisiones de UGC Campus Culiacán.",
    },
    {
      title: "5. Derechos ARCO y revocación del consentimiento",
      body: `En todo momento tienes derecho a conocer qué datos personales tenemos de ti, para qué los utilizamos y las condiciones de su uso (Acceso); solicitar la corrección de tu información (Rectificación); pedir su eliminación de nuestros registros (Cancelación); u oponerte al uso de tus datos para fines específicos (Oposición), así como revocar tu consentimiento o rechazar las finalidades secundarias. Para ejercer tus derechos ARCO, envía una solicitud al correo electrónico ${CONTACT_EMAIL_ADMIN} con copia a ${CONTACT_EMAIL_INFORMES}, indicando tu nombre completo, medio de contacto y la petición específica.`,
    },
    {
      title: "6. Cambios al presente Aviso de Privacidad",
      body: "El presente Aviso de Privacidad puede actualizarse por cambios normativos, institucionales o de mejora en nuestros servicios digitales. Cualquier modificación estará disponible de forma permanente en esta misma sección del sitio web.",
    },
  ];

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <p style={{ fontFamily:"var(--font-body)", fontSize:13.5, color:"var(--gray-dark)", lineHeight:1.75, margin:0 }}>
        En cumplimiento con lo dispuesto por la <strong>Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP)</strong>, ponemos a tu disposición nuestro Aviso de Privacidad Integral.
      </p>
      {blocks.map((item) => (
        <div key={item.title}>
          <h4 style={{ fontFamily:"var(--font-display)", fontSize:17, color:"var(--crimson)", margin:"0 0 6px" }}>{item.title}</h4>
          <p style={{ fontFamily:"var(--font-body)", fontSize:13.5, color:"var(--gray)", lineHeight:1.75, margin:0 }}>{item.body}</p>
        </div>
      ))}
      <div style={{ padding:"12px 16px", background:"var(--off-white)", borderLeft:"3px solid var(--gold)", fontFamily:"var(--font-body)", fontSize:12, color:"var(--gray-dark)" }}>
        Última actualización: Diciembre de 2026 · Contacto de privacidad:{" "}
        <a href={`mailto:${CONTACT_EMAIL_ADMIN}`} style={{ color:"var(--crimson)", fontWeight:600 }}>{CONTACT_EMAIL_ADMIN}</a>
      </div>
    </div>
  );
}

function PrivacidadPage() {
  const isMobile = useIsMobile();
  return (
    <div style={{ paddingTop:68 }}>
      <PageBanner
        label="Transparencia Institucional"
        title="Aviso de Privacidad"
        subtitle="Conoce cómo protegemos y tratamos tus datos personales en Centro de Estudios UGC Culiacán."
        image="/hero2.webp?v=5"
        slotName="banner-privacidad-bg"
      />
      <section style={{ padding: isMobile ? "40px 16px 72px" : "64px 24px 96px", background:"var(--off-white)" }}>
        <div style={{ maxWidth:840, margin:"0 auto", background:"#fff", padding: isMobile ? "28px 20px" : "48px 52px", borderTop:"3px solid var(--gold)", boxShadow:"0 8px 32px rgba(0,0,0,0.06)" }}>
          <span className="section-label">Protección de Datos</span>
          <h2 style={{ fontFamily:"var(--font-display)", fontSize: isMobile ? 22 : 28, color:"var(--crimson)", margin:"6px 0 18px" }}>
            Aviso de Privacidad Integral
          </h2>
          <div className="gold-line" style={{ margin:"0 0 24px" }} />
          <AvisoPrivacidadContent />
        </div>
      </section>
    </div>
  );
}

/* ─── FOOTER ────────────────────────────────────────────────────────────────── */
function Footer({ setPage }) {
  const isMobile = useIsMobile();

  const socialLinksRow = (
    <div style={{ display:"flex", gap:14, marginTop:8, alignItems:"center", flexWrap:"wrap" }}>
      <a
        href={FACEBOOK_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display:"inline-flex", alignItems:"center", gap:6, fontFamily:"var(--font-body)", fontSize:12, color:"var(--gold-light)", textDecoration:"none", transition:"opacity 0.2s" }}
      >
        <FacebookIcon size={15} />
        <span>Facebook</span>
      </a>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display:"inline-flex", alignItems:"center", gap:6, fontFamily:"var(--font-body)", fontSize:12, color:"var(--gold-light)", textDecoration:"none", transition:"opacity 0.2s" }}
      >
        <InstagramIcon size={15} />
        <span>Instagram</span>
      </a>
    </div>
  );

  return (
    <footer style={{ background:"var(--gray-dark)", color:"#fff" }}>
      <div style={{ maxWidth:1200, margin:"0 auto", padding: isMobile ? "48px 20px 0" : "80px 32px 0" }}>
        <div className="footer-grid" style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr", gap: isMobile ? 0 : 80, paddingBottom: isMobile ? 0 : 64, borderBottom: isMobile ? "none" : "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ marginBottom: isMobile ? 36 : 0 }}>
            <img src={MiLogo} alt="UGC" style={{ height:48, marginBottom:20, filter:"brightness(0) invert(1)", opacity:0.9 }} />
            <p style={{ fontFamily:"var(--font-body)", fontSize:14, color:"rgba(255,255,255,0.55)", lineHeight:1.8, maxWidth:360 }}>Formando líderes con visión global y compromiso social desde hace más de 20 años.</p>
          </div>
          {isMobile ? (
            <div style={{ gridColumn:"1 / -1", display:"grid", gridTemplateColumns:"1fr", gap:24, paddingTop:32, borderTop:"1px solid rgba(255,255,255,0.07)", marginBottom:32 }}>
              <div>
                <h4 style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold)", marginBottom:16 }}>Navegación</h4>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  {[["Inicio","home"],["Conócenos","conocenos"],["Oferta Educativa","oferta"],["Vida Estudiantil","blog"],["Becas","becas"],["Plataforma","moodle"],["Solicitar Informes","informes"]].map(([label,page])=>(
                    <button key={page} onClick={()=>setPage(page)} style={{ display:"block", textAlign:"left", background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-body)", fontSize:14, color:"rgba(255,255,255,0.5)", padding:"5px 0" }}>{label}</button>
                  ))}
                </div>
              </div>
              <div>
                <h4 style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold)", marginBottom:16 }}>Campus Culiacán</h4>
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  <a href={CULIACAN_MAPS_URL} target="_blank" rel="noopener noreferrer" style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.75)", textDecoration:"none", lineHeight:1.5 }}>
                    📍 {CULIACAN_ADDRESS} <span style={{ color:"var(--gold-light)" }}>↗</span>
                  </a>
                  <a href={`tel:${WHATSAPP_DISPLAY.replace(/\s+/g,'')}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.75)", textDecoration:"none" }}>
                    📞 {WHATSAPP_DISPLAY}
                  </a>
                  <a href={`https://wa.me/${WHATSAPP_NUM}?text=${WHATSAPP_MSG}`} target="_blank" rel="noopener noreferrer" style={{ fontFamily:"var(--font-body)", fontSize:13, color:"#25D366", textDecoration:"none", display:"inline-flex", alignItems:"center", gap:6 }}>
                    <WhatsAppIcon size={14} />
                    <span>WhatsApp: {WHATSAPP_DISPLAY}</span>
                  </a>
                  <a href={`mailto:${CONTACT_EMAIL_INFORMES}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.75)", textDecoration:"none" }}>
                    ✉️ {CONTACT_EMAIL_INFORMES}
                  </a>
                  {socialLinksRow}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h4 style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold)", marginBottom:20 }}>Navegación</h4>
                {[["Inicio","home"],["Conócenos","conocenos"],["Oferta Educativa","oferta"],["Vida Estudiantil","blog"],["Becas","becas"],["Plataforma","moodle"],["Solicitar Informes","informes"]].map(([label,page])=>(
                  <button key={page} onClick={()=>setPage(page)} style={{ display:"block", background:"none", border:"none", cursor:"pointer", fontFamily:"var(--font-body)", fontSize:14, color:"rgba(255,255,255,0.5)", padding:"6px 0", transition:"color 0.2s" }}
                    onMouseEnter={e=>e.currentTarget.style.color="#fff"}
                    onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.5)"}
                  >{label}</button>
                ))}
              </div>
              <div>
                <h4 style={{ fontFamily:"var(--font-body)", fontSize:11, fontWeight:600, letterSpacing:"0.15em", textTransform:"uppercase", color:"var(--gold)", marginBottom:20 }}>Campus Culiacán</h4>
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  <a href={CULIACAN_MAPS_URL} target="_blank" rel="noopener noreferrer" style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.7)", textDecoration:"none", lineHeight:1.5 }}>
                    📍 {CULIACAN_ADDRESS} <span style={{ color:"var(--gold-light)" }}>↗</span>
                  </a>
                  <a href={`tel:${WHATSAPP_DISPLAY.replace(/\s+/g,'')}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.7)", textDecoration:"none" }}>
                    📞 {WHATSAPP_DISPLAY}
                  </a>
                  <a href={`https://wa.me/${WHATSAPP_NUM}?text=${WHATSAPP_MSG}`} target="_blank" rel="noopener noreferrer" style={{ fontFamily:"var(--font-body)", fontSize:13, color:"#25D366", textDecoration:"none", display:"inline-flex", alignItems:"center", gap:6 }}>
                    <WhatsAppIcon size={14} />
                    <span>WhatsApp: {WHATSAPP_DISPLAY}</span>
                  </a>
                  <a href={`mailto:${CONTACT_EMAIL_INFORMES}`} style={{ fontFamily:"var(--font-body)", fontSize:13, color:"rgba(255,255,255,0.7)", textDecoration:"none" }}>
                    ✉️ {CONTACT_EMAIL_INFORMES}
                  </a>
                  {socialLinksRow}
                </div>
              </div>
            </>
          )}
        </div>
        <div style={{ padding:"24px 0", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12, borderTop: isMobile ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
          <p style={{ fontFamily:"var(--font-body)", fontSize:11, color:"rgba(255,255,255,0.35)", letterSpacing:"0.04em" }}>© 2026 Universidad del Golfo de California · Campus Culiacán.</p>
          <div style={{ display:"flex", alignItems:"center", gap:16, flexWrap:"wrap" }}>
            <button
              type="button"
              onClick={()=>setPage("privacidad")}
              style={{ background:"none", border:"none", padding:0, cursor:"pointer", fontFamily:"var(--font-body)", fontSize:11, color:"rgba(255,255,255,0.55)", textDecoration:"underline", letterSpacing:"0.03em" }}
            >
              Aviso de Privacidad
            </button>
            <span style={{ color:"rgba(255,255,255,0.2)", fontSize:11 }}>·</span>
            <p style={{ fontFamily:"var(--font-body)", fontSize:11, color:"rgba(255,255,255,0.35)" }}>Validez Oficial SEP · RVOE</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── APP ───────────────────────────────────────────────────────────────────── */
export default function App() {
  const [route, setRoute] = useState(() => ({ ...parseRoutePath(window.location.pathname), scrollTarget: null }));
  const skipNextPushRef = useRef(true);
  const { page, selectedCarrera, ofertaLevel, scrollTarget } = route;

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      skipNextPushRef.current = true;
      setRoute({ ...parseRoutePath(window.location.pathname), scrollTarget: null });
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const targetPath = getRoutePath(page, ofertaLevel, selectedCarrera);
    const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
    } else if (currentPath !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }

    const titles = {
      home: "Universidad del Golfo de California | UGC Campus Culiacán",
      conocenos: "Conócenos | Universidad del Golfo de California · UGC Culiacán",
      oferta: ofertaLevel === "maestrias"
        ? "Maestrías | UGC Culiacán · Universidad del Golfo de California"
        : ofertaLevel === "doctorados"
          ? "Doctorado | UGC Culiacán · Universidad del Golfo de California"
          : "Oferta Educativa | UGC Culiacán · Universidad del Golfo de California",
      carrera: selectedCarrera ? `${selectedCarrera.nombre} | UGC Culiacán` : "Programa Académico | UGC Campus Culiacán",
      moodle: "Plataforma Educativa Moodle | UGC Campus Culiacán",
      blog: "Vida Estudiantil | UGC Culiacán",
      becas: "Becas y Convenios | UGC Campus Culiacán",
      informes: "Solicitar Informes | Universidad del Golfo de California · UGC Culiacán",
      privacidad: "Aviso de Privacidad | Universidad del Golfo de California · UGC Culiacán",
    };
    const activeTitle = titles[page] || titles.home;
    document.title = activeTitle;

    const descriptions = {
      home: "Universidad del Golfo de California (UGC Culiacán). Licenciaturas, maestrías y doctorado con validez oficial SEP en UGC Campus Culiacán. ¡Solicita informes!",
      conocenos: "Conoce la historia, misión, visión, instalaciones y cobertura regional de la Universidad del Golfo de California · UGC Campus Culiacán.",
      oferta: ofertaLevel === "maestrias"
        ? "Conoce la Maestría en Educación y Docencia en UGC Campus Culiacán con horarios flexibles y docentes en activo."
        : ofertaLevel === "doctorados"
          ? "Doctorado en Transformación Disruptiva con IA en UGC Culiacán: liderazgo tecnológico e investigación aplicada."
          : "Licenciaturas con validez oficial SEP y horarios flexibles en UGC Campus Culiacán: Derecho, Administración, Contaduría, Mercadotecnia y Comercio Internacional.",
      carrera: selectedCarrera
        ? `${selectedCarrera.nivel} en ${selectedCarrera.nombre} en UGC Culiacán (${selectedCarrera.duracion}, ${selectedCarrera.modalidad}${selectedCarrera.rvoe ? `, RVOE ${selectedCarrera.rvoe}` : ""}). ¡Solicita información del programa!`
        : "Conoce nuestro programa académico con validez oficial SEP y horarios flexibles en UGC Campus Culiacán.",
      moodle: "Acceso a la Plataforma Educativa Moodle de UGC Campus Culiacán para materiales, actividades y comunicación docente.",
      blog: "Actividades académicas, charlas, videos, avisos informativos y vida estudiantil en UGC Campus Culiacán.",
      becas: "Programa de becas académicas y más de 30 convenios empresariales activos en UGC Campus Culiacán. ¡Solicita información!",
      informes: "Solicita información personalizada sobre licenciaturas, maestrías, doctorado, becas y horarios flexibles en UGC Campus Culiacán.",
      privacidad: "Consulta el Aviso de Privacidad Integral de Centro de Estudios UGC Culiacán (Universidad del Golfo de California) y el tratamiento de tus datos personales.",
    };
    const activeDescription = descriptions[page] || descriptions.home;

    const canonicalHref = `${window.location.origin}${targetPath}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", canonicalHref);

    const ensureMeta = (attr, key, content) => {
      let tag = document.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute("content", content);
    };
    ensureMeta("name", "description", activeDescription);
    ensureMeta("property", "og:title", activeTitle);
    ensureMeta("property", "og:description", activeDescription);
    ensureMeta("name", "twitter:title", activeTitle);
    ensureMeta("name", "twitter:description", activeDescription);
    ensureMeta("property", "og:url", canonicalHref);
    ensureMeta("property", "og:image", `${window.location.origin}/og-image.jpg`);
    ensureMeta("name", "twitter:image", `${window.location.origin}/og-image.jpg`);
  }, [page, ofertaLevel, selectedCarrera]);

  const setPageWithScroll = (p, sectionId = null) => {
    setRoute(prev => ({
      ...prev,
      page: p,
      selectedCarrera: p === "carrera" ? prev.selectedCarrera : null,
      scrollTarget: sectionId,
    }));
    if (sectionId) {
      window.scrollTo({ top:0, behavior:"auto" });
    } else {
      window.scrollTo({ top:0, behavior:"smooth" });
    }
  };

  const handleClearScrollTarget = useCallback(() => {
    setRoute(prev => (prev.scrollTarget ? { ...prev, scrollTarget: null } : prev));
  }, []);

  const setSelectedCarrera = (prog) => {
    setRoute(prev => ({ ...prev, selectedCarrera: prog }));
  };

  const setOfertaLevel = (nivelKey) => {
    setRoute(prev => ({ ...prev, ofertaLevel: nivelKey }));
  };

  const handleSelectNivel = (nivelKey) => {
    setRoute({ page: "oferta", ofertaLevel: nivelKey, selectedCarrera: null, scrollTarget: null });
    window.scrollTo({ top:0, behavior:"smooth" });
  };

  const renderPage = () => {
    switch(page) {
      case "home":      return <HomePage setPage={setPageWithScroll} onSelectNivel={handleSelectNivel} />;
      case "conocenos": return <ConocenosPage />;
      case "oferta":    return <OfertaPage setPage={setPageWithScroll} setSelectedCarrera={setSelectedCarrera} activeLevel={ofertaLevel} setActiveLevel={setOfertaLevel} />;
      case "carrera":   return <CarreraPage carrera={selectedCarrera} setPage={setPageWithScroll} />;
      case "moodle":    return <MoodlePage />;
      case "blog":      return <BlogPage />;
      case "becas":      return <BecasPage scrollTarget={scrollTarget} onScrolled={handleClearScrollTarget} />;
      case "informes":   return <InformesPage />;
      case "privacidad": return <PrivacidadPage />;
      default:           return <HomePage setPage={setPageWithScroll} onSelectNivel={handleSelectNivel} />;
    }
  };

  return (
    <>
      <FontLink />
      <div style={{ fontFamily:"var(--font-body)", background:"var(--off-white)", minHeight:"100vh" }}>
        <Navbar currentPage={page} setPage={setPageWithScroll} />
        <main>{renderPage()}</main>
        <WhatsAppButton />
        {page !== "moodle" && <Footer setPage={setPageWithScroll} />}
      </div>
    </>
  );
}
