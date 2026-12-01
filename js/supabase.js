
const SUPABASE_URL = "https://vwbjihftkxvlkkzadwti.supabase.co";

const SUPABASE_KEY = "PEGA_AQUI_TU_PUBLISHABLE_KEY";

if (!window.supabase || !window.supabase.createClient) {
    throw new Error("No se pudo cargar Supabase");
}

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true
        }
    }
);

console.log("Supabase conectado correctamente");
console.log("URL de Supabase:", SUPABASE_URL);
