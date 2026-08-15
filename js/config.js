// Decero · configuración de conexión a Supabase
//
// Estos dos valores son PÚBLICOS por diseño (viajan al navegador de cada
// persona). La seguridad real la dan: (1) el login por código de 4 dígitos y
// (2) las políticas RLS de la base de datos (supabase/schema.sql).
// La clave secreta (service_role / sb_secret_...) NUNCA va aquí.
//
// Para obtenerlos: Supabase → Project Settings → API.

export const SUPABASE_URL = "https://TU-PROYECTO.supabase.co";
export const SUPABASE_ANON_KEY = "TU-ANON-KEY";
