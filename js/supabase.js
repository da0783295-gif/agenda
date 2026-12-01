
const SUPABASE_URL = "https://vwbjihftkxvlkkzadwti.supabase.co";

const SUPABASE_KEY = "sb_publishable_Ynmkty340UdRBhqM2ftThw_Qnja84v_";

if (!window.supabase || !window.supabase.createClient) {
    throw new Error("No se pudo cargar la librería de Supabase");
}

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase conectado correctamente");
