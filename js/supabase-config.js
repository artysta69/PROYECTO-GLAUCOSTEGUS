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
