// Configuración opcional de Supabase para almacenamiento en la nube (multi-usuario + fotos/vídeos)
// Si se dejan vacíos, la app funciona 100% en modo local (localStorage + IndexedDB)
// y permite importar/exportar todo en Excel.
// Consulta supabase/schema.sql y README.md para activar el backend gratuito en 5 minutos.

export const SUPABASE_CONFIG = {
  url: '', // ej. 'https://tu-proyecto.supabase.co'
  anonKey: '', // ej. 'eyJhbGciOiJIUzI1NiIs...'
  tableName: 'sightings',
  storageBucket: 'sightings-media',
};

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
}
