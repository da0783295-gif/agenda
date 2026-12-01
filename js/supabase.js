
// ======================================
// CONEXION DE AGENDA ACADEMICA
// ======================================

// 1. PEGA AQUI LOS DATOS DE TU PROYECTO

const SUPABASE_URL = "https://vwbjihftkxvlkkzadwti.supabase.co/rest/v1/";

const SUPABASE_KEY = "sb_publishable_Ynmkty340UdRBhqM2ftThw_Qnja84v_";

// 2. COMPROBAR LA BIBLIOTECA

if (!window.supabase || !window.supabase.createClient) {
    throw new Error("No se pudo cargar Supabase");
}

// 3. CREAR LA CONEXION UNA SOLA VEZ

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase conectado correctamente");
