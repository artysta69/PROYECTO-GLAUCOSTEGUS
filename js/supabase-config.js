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

export function getSupabaseHeaders(extra = {}) {
  const headers = {
    apikey: SUPABASE_CONFIG.anonKey,
    ...extra,
  };
  // Solo enviar Authorization Bearer si es una clave JWT clásica (eyJ...);
  // las nuevas claves sb_publishable_ se autentican directamente con el header apikey.
  if (SUPABASE_CONFIG.anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_CONFIG.anonKey}`;
  }
  return headers;
}
