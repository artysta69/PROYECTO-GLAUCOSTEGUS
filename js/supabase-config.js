// Configuración de Supabase para almacenamiento en la nube (multi-usuario + fotos/vídeos)
// Clave pública (publishable/anon) protegida por políticas RLS en supabase/schema.sql.

export const SUPABASE_CONFIG = {
  url: 'https://crozwuodetcubbqjzyob.supabase.co',
  anonKey: 'sb_publishable_iqIcYJOflE9tTOPxMUDZNg_u5KLRlub',
  tableName: 'sightings',
  storageBucket: 'sightings-media',
};

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
}

const ADMIN_SESSION_KEY = 'glaucostegus_admin_session_v2';

export function getAdminSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAdminSession(session) {
  try {
    if (session) sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function isAdminSessionValid() {
  const s = getAdminSession();
  return Boolean(s?.access_token && s.expires_at && Date.now() / 1000 < s.expires_at - 30);
}

let inflightRefresh = null;

// Renueva automáticamente el token de Admin (que caduca cada 1h en Supabase Auth)
// antes de cualquier escritura/subida para evitar errores HTTP 401 / RLS 42501.
export async function ensureFreshAdminSession() {
  const s = getAdminSession();
  if (!s?.refresh_token) return isAdminSessionValid();
  if (s.access_token && s.expires_at && Date.now() / 1000 < s.expires_at - 120) {
    return true;
  }
  if (!inflightRefresh) {
    inflightRefresh = (async () => {
      try {
        const resp = await fetch(`${SUPABASE_CONFIG.url}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: { apikey: SUPABASE_CONFIG.anonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: s.refresh_token }),
        });
        if (!resp.ok) {
          setAdminSession(null);
          return false;
        }
        const data = await resp.json();
        if (data?.access_token) {
          setAdminSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token || s.refresh_token,
            expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
          });
          return true;
        }
        setAdminSession(null);
        return false;
      } catch {
        return isAdminSessionValid();
      } finally {
        inflightRefresh = null;
      }
    })();
  }
  return inflightRefresh;
}

// Cabeceras de LECTURA pública (anónimo). La política de lectura de
// sightings es "to anon": si se lee con el token admin (authenticated)
// y no hay política select para ese rol, Supabase devuelve 0 filas
// sin error. Para leer, siempre anónimo; para editar/borrar, admin.
export function getPublicHeaders(extra = {}) {
  const headers = { apikey: SUPABASE_CONFIG.anonKey, ...extra };
  if (SUPABASE_CONFIG.anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_CONFIG.anonKey}`;
  }
  return headers;
}

export function getSupabaseHeaders(extra = {}) {
  const headers = {
    apikey: SUPABASE_CONFIG.anonKey,
    ...extra,
  };
  // Con sesión admin válida, el token del usuario manda: Supabase aplica
  // las políticas de "authenticated" (editar/borrar). Sin sesión, anónimo:
  // solo leer e insertar avistamientos públicos.
  const session = getAdminSession();
  if (session?.access_token && isAdminSessionValid()) {
    headers.Authorization = `Bearer ${session.access_token}`;
  } else if (SUPABASE_CONFIG.anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_CONFIG.anonKey}`;
  }
  return headers;
}
