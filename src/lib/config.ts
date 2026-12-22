/** La dirección y la clave ANÓNIMA de Supabase: públicas por diseño (ya van en la web). Ninguna clave secreta va en la app. */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://xfzpfheweqdcpmekpere.supabase.co'
export const SUPABASE_ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmenBmaGV3ZXFkY3BtZWtwZXJlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczODUyNjksImV4cCI6MjA4Mjk2MTI2OX0.WGqPSQ96wM6wc0mG04AWF6JAyoKmjgjIK5nIfn3uM8g'
/** Dónde vive el servidor de la IA (el que tiene la clave de NaN). En la web es el mismo sitio. */
export const API = process.env.EXPO_PUBLIC_API || 'https://studianta.expo.app'
