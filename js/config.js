// Decero · configuración de conexión a Supabase
//
// Estos dos valores son PÚBLICOS por diseño (viajan al navegador de cada
// persona). La seguridad real la dan: (1) el login por código de 4 dígitos y
// (2) las políticas RLS de la base de datos (supabase/schema.sql).
// La clave secreta (service_role / sb_secret_...) NUNCA va aquí.
//
// Para obtenerlos: Supabase → Project Settings → API.

export const SUPABASE_URL = "https://xpcuffcyrnixnhzgipys.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhwY3VmZmN5cm5peG5oemdpcHlzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTgzNDYsImV4cCI6MjEwMjM5NDM0Nn0.yjCsSdghcqX-2I288bPFRCkctWA9o5Ngp6HE59TzXms";
