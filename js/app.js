
// ======================================
// AGENDA ACADEMICA
// FUNCIONES PRINCIPALES
// ======================================

const db = window.supabaseClient;

const login = document.getElementById("login");
const app = document.getElementById("app");

const loginForm = document.getElementById("loginForm");
const loginMensaje = document.getElementById("loginMensaje");
const btnLogin = document.getElementById("btnLogin");

let usuarioActual = null;

let materias = [];
let actividades = [];
let recordatorios = [];

// ======================================
// FUNCION PARA MOSTRAR TEXTO SEGURO
// ======================================

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// ======================================
// INICIO DE SESION
// ======================================

loginForm.addEventListener("submit", async function(e) {

    e.preventDefault();

    const correo = document.getElementById("correo").value.trim();

    const contrasena = document.getElementById("contrasena").value;

    loginMensaje.textContent = "Conectando con Supabase...";

    btnLogin.disabled = true;
    btnLogin.textContent = "Ingresando...";

    try {

        const { data, error } = await db.auth.signInWithPassword({
            email: correo,
            password: contrasena
        });

        if (error) {
            throw error;
        }

        usuarioActual = data.user;

        await iniciarAplicacion();

    } catch (error) {

        console.error("Error de inicio de sesión:", error);

        loginMensaje.textContent = "No se pudo iniciar sesión: " + error.message;

    } finally {

        btnLogin.disabled = false;
        btnLogin.textContent = "Iniciar sesión";

    }

});

// ======================================
// COMPROBAR SESION ACTIVA
// ======================================

async function comprobarSesion() {

    try {

        const { data, error } = await db.auth.getSession();

        if (error) {
            throw error;
        }

        if (data.session) {

            usuarioActual = data.session.user;

            await iniciarAplicacion();

        } else {

            login.classList.remove("oculto");
            app.classList.add("oculto");

        }

    } catch (error) {

        console.error("Error al comprobar sesión:", error);

        loginMensaje.textContent = "No se pudo comprobar la sesión.";

    }

}

// ======================================
// ABRIR APLICACION
// ======================================

async function iniciarAplicacion() {

    const { data, error } = await db.auth.getUser();

    if (error || !data.user) {

        throw error || new Error("No hay un usuario autenticado.");

    }

    usuarioActual = data.user;

    login.classList.add("oculto");
    app.classList.remove("oculto");

    await cargarTodo();

}

// ======================================
// CERRAR SESION
// ======================================

document.getElementById("cerrarSesion").addEventListener("click", async function() {

    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    usuarioActual = null;

    login.classList.remove("oculto");
    app.classList.add("oculto");

    loginForm.reset();

    loginMensaje.textContent = "";

});

// ======================================
// NAVEGACION
// ======================================

document.querySelectorAll(".nav-btn").forEach(boton => {

    boton.addEventListener("click", function() {

        document.querySelectorAll(".seccion").forEach(seccion => {
            seccion.classList.add("oculto");
        });

        document.querySelectorAll(".nav-btn").forEach(btn => {
            btn.classList.remove("activo");
        });

        document.getElementById(this.dataset.seccion)
            .classList.remove("oculto");

        this.classList.add("activo");

    });

});

// ======================================
// CARGAR TODOS LOS DATOS
// ======================================

async function cargarTodo() {

    await cargarMaterias();

    await cargarActividades();

    await cargarRecordatorios();

    actualizarEstadisticas();

}

// ======================================
// MATERIAS
// ======================================

async function cargarMaterias() {

    const { data, error } = await db
        .from("materias")
        .select("*")
        .order("nombre");

    if (error) {
        console.error(error);
        alert("Error al cargar materias: " + error.message);
        return;
    }

    materias = data || [];

    mostrarMaterias();

    actualizarSelectMaterias();

}

document.getElementById("materiaForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const nombre = document.getElementById("nombreMateria").value.trim();

    const profesor = document.getElementById("profesor").value.trim();

    if (!nombre) return;

    const { error } = await db
        .from("materias")
        .insert({
            nombre,
            profesor
        });

    if (error) {

        alert("Error al guardar materia: " + error.message);
        return;

    }

    this.reset();

    await cargarMaterias();

    actualizarEstadisticas();

});

function mostrarMaterias() {

    const contenedor = document.getElementById("listaMaterias");

    contenedor.innerHTML = "";

    if (materias.length === 0) {

        contenedor.textContent = "Todavía no tienes materias registradas.";

        return;

    }

    materias.forEach(materia => {

        contenedor.innerHTML += `
            <article class="elemento">

                <h3>${escapar(materia.nombre)}</h3>

                <p>
                    Profesor:
                    ${escapar(materia.profesor || "No asignado")}
                </p>

                <button
                    class="btn-eliminar"
                    onclick="eliminarMateria('${materia.id}')">

                    Eliminar

                </button>

            </article>
        `;

    });

}

async function eliminarMateria(id) {

    if (!confirm("¿Deseas eliminar esta materia?")) return;

    const { error } = await db
        .from("materias")
        .delete()
        .eq("id", id);

    if (error) {

        alert("No se pudo eliminar: " + error.message);
        return;

    }

    await cargarMaterias();

    await cargarActividades();

    actualizarEstadisticas();

}

function actualizarSelectMaterias() {

    const select = document.getElementById("materiaActividad");

    select.innerHTML = '<option value="">Sin materia</option>';

    materias.forEach(materia => {

        select.innerHTML += `
            <option value="${materia.id}">
                ${escapar(materia.nombre)}
            </option>
        `;

    });

}

// ======================================
// ACTIVIDADES
// ======================================

async function cargarActividades() {

    const { data, error } = await db
        .from("actividades")
        .select("*")
        .order("fecha_entrega");

    if (error) {

        console.error(error);

        alert("Error al cargar actividades: " + error.message);

        return;

    }

    actividades = data || [];

    mostrarActividades();

    mostrarResumen();

}

document.getElementById("actividadForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const titulo = document.getElementById("tituloActividad").value.trim();

    const descripcion = document.getElementById("descripcionActividad").value;

    const materia_id = document.getElementById("materiaActividad").value || null;

    const fecha_entrega = document.getElementById("fechaEntrega").value;

    const hora_entrega = document.getElementById("horaEntrega").value || null;

    const prioridad = document.getElementById("prioridad").value;

    if (!titulo || !fecha_entrega) return;

    const { error } = await db
        .from("actividades")
        .insert({
            titulo,
            descripcion,
            materia_id,
            fecha_entrega,
            hora_entrega,
            prioridad
        });

    if (error) {

        alert("Error al guardar actividad: " + error.message);

        return;

    }

    this.reset();

    await cargarActividades();

    actualizarEstadisticas();

});

function mostrarActividades() {

    const contenedor = document.getElementById("listaActividades");

    contenedor.innerHTML = "";

    if (actividades.length === 0) {

        contenedor.textContent = "No tienes actividades registradas.";

        return;

    }

    actividades.forEach(actividad => {

        const materia = materias.find(m => m.id === actividad.materia_id);

        contenedor.innerHTML += `
            <article class="elemento">

                <h3>${escapar(actividad.titulo)}</h3>

                <p>${escapar(actividad.descripcion || "Sin descripción")}</p>

                <p>
                    Materia:
                    ${escapar(materia?.nombre || "Sin materia")}
                </p>

                <p>
                    Entrega:
                    ${escapar(actividad.fecha_entrega)}
                </p>

                <p>
                    Hora:
                    ${escapar(actividad.hora_entrega || "Sin hora")}
                </p>

                <p>
                    Prioridad:
                    ${escapar(actividad.prioridad)}
                </p>

                <p>
                    Estado:
                    ${escapar(actividad.estado)}
                </p>

                ${actividad.estado !== "Terminada" ? `

                    <button
                        class="btn-terminar"
                        onclick="terminarActividad('${actividad.id}')">

                        Marcar terminada

                    </button>

                ` : ""}

                <button
                    class="btn-eliminar"
                    onclick="eliminarActividad('${actividad.id}')">

                    Eliminar

                </button>

            </article>
        `;

    });

}

async function terminarActividad(id) {

    const { error } = await db
        .from("actividades")
        .update({
            estado: "Terminada"
        })
        .eq("id", id);

    if (error) {

        alert(error.message);

        return;

    }

    await cargarActividades();

    actualizarEstadisticas();

}

async function eliminarActividad(id) {

    if (!confirm("¿Deseas eliminar esta actividad?")) return;

    const { error } = await db
        .from("actividades")
        .delete()
        .eq("id", id);

    if (error) {

        alert(error.message);

        return;

    }

    await cargarActividades();

    actualizarEstadisticas();

}

// ======================================
// RECORDATORIOS
// ======================================

async function cargarRecordatorios() {

    const { data, error } = await db
        .from("recordatorios")
        .select("*")
        .order("fecha");

    if (error) {

        console.error(error);

        alert("Error al cargar recordatorios: " + error.message);

        return;

    }

    recordatorios = data || [];

    mostrarRecordatorios();

}

document.getElementById("recordatorioForm").addEventListener("submit", async function(e) {

    e.preventDefault();

    const titulo = document.getElementById("tituloRecordatorio").value.trim();

    const descripcion = document.getElementById("descripcionRecordatorio").value;

    const fecha = document.getElementById("fechaRecordatorio").value;

    const hora = document.getElementById("horaRecordatorio").value || null;

    if (!titulo || !fecha) return;

    const { error } = await db
        .from("recordatorios")
        .insert({
            titulo,
            descripcion,
            fecha,
            hora
        });

    if (error) {

        alert("Error al guardar recordatorio: " + error.message);

        return;

    }

    this.reset();

    await cargarRecordatorios();

    actualizarEstadisticas();

});

function mostrarRecordatorios() {

    const contenedor = document.getElementById("listaRecordatorios");

    contenedor.innerHTML = "";

    if (recordatorios.length === 0) {

        contenedor.textContent = "No tienes recordatorios registrados.";

        return;

    }

    recordatorios.forEach(recordatorio => {

        contenedor.innerHTML += `
            <article class="elemento">

                <h3>${escapar(recordatorio.titulo)}</h3>

                <p>
                    ${escapar(recordatorio.descripcion || "Sin descripción")}
                </p>

                <p>Fecha: ${escapar(recordatorio.fecha)}</p>

                <p>Hora: ${escapar(recordatorio.hora || "Sin hora")}</p>

                <button
                    class="btn-eliminar"
                    onclick="eliminarRecordatorio('${recordatorio.id}')">

                    Eliminar

                </button>

            </article>
        `;

    });

}

async function eliminarRecordatorio(id) {

    if (!confirm("¿Deseas eliminar este recordatorio?")) return;

    const { error } = await db
        .from("recordatorios")
        .delete()
        .eq("id", id);

    if (error) {

        alert(error.message);

        return;

    }

    await cargarRecordatorios();

    actualizarEstadisticas();

}

// ======================================
// PANEL PRINCIPAL
// ======================================

function actualizarEstadisticas() {

    document.getElementById("totalMaterias").textContent =
        materias.length;

    document.getElementById("totalActividades").textContent =
        actividades.length;

    document.getElementById("totalPendientes").textContent =
        actividades.filter(a => a.estado !== "Terminada").length;

    document.getElementById("totalRecordatorios").textContent =
        recordatorios.length;

}

function mostrarResumen() {

    const contenedor = document.getElementById("resumenActividades");

    const proximas = actividades
        .filter(a => a.estado !== "Terminada")
        .slice(0, 5);

    contenedor.innerHTML = "";

    if (proximas.length === 0) {

        contenedor.textContent = "No tienes actividades pendientes.";

        return;

    }

    proximas.forEach(actividad => {

        contenedor.innerHTML += `
            <article class="elemento">

                <h3>${escapar(actividad.titulo)}</h3>

                <p>
                    Fecha de entrega:
                    ${escapar(actividad.fecha_entrega)}
                </p>

                <p>
                    Prioridad:
                    ${escapar(actividad.prioridad)}
                </p>

            </article>
        `;

    });

}

// ======================================
// INICIAR SISTEMA
// ======================================

if (!db) {

    loginMensaje.textContent = "No se encontró la conexión con Supabase.";

    console.error("No existe window.supabaseClient.");

} else {

    comprobarSesion();

}
