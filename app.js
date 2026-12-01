
const login = document.getElementById("login");
const app = document.getElementById("app");

let usuarioActual = null;
let materias = [];
let actividades = [];
let recordatorios = [];

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

function mensaje(elemento, texto) {
    elemento.textContent = texto;
}

// =====================================
// INICIO DE SESION
// =====================================

document.getElementById("loginForm").addEventListener("submit", async e => {
    e.preventDefault();

    const correo = document.getElementById("correo").value;
    const contrasena = document.getElementById("contrasena").value;
    const salida = document.getElementById("loginMensaje");

    const { error } = await supabase.auth.signInWithPassword({
        email: correo,
        password: contrasena
    });

    if (error) {
        mensaje(salida, "Error: " + error.message);
        return;
    }

    await iniciarAplicacion();
});

document.getElementById("cerrarSesion").addEventListener("click", async () => {
    await supabase.auth.signOut();
    login.classList.remove("oculto");
    app.classList.add("oculto");
});

// =====================================
// COMPROBAR SESION
// =====================================

async function comprobarSesion() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error(error);
        return;
    }

    if (data.session) {
        await iniciarAplicacion();
    }
}

async function iniciarAplicacion() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        login.classList.remove("oculto");
        app.classList.add("oculto");
        return;
    }

    usuarioActual = data.user;

    login.classList.add("oculto");
    app.classList.remove("oculto");

    await cargarTodo();
}

// =====================================
// NAVEGACION
// =====================================

document.querySelectorAll(".nav-btn").forEach(boton => {
    boton.addEventListener("click", () => {
        document.querySelectorAll(".seccion").forEach(seccion => {
            seccion.classList.add("oculto");
        });

        document.querySelectorAll(".nav-btn").forEach(b => {
            b.classList.remove("activo");
        });

        document.getElementById(boton.dataset.seccion)
            .classList.remove("oculto");

        boton.classList.add("activo");
    });
});

// =====================================
// CARGAR INFORMACION
// =====================================

async function cargarTodo() {
    await cargarMaterias();
    await cargarActividades();
    await cargarRecordatorios();
    actualizarEstadisticas();
}

async function cargarMaterias() {
    const { data, error } = await supabase
        .from("materias")
        .select("*")
        .order("nombre");

    if (error) {
        console.error(error);
        return;
    }

    materias = data || [];
    mostrarMaterias();
    actualizarSelectMaterias();
}

async function cargarActividades() {
    const { data, error } = await supabase
        .from("actividades")
        .select("*")
        .order("fecha_entrega");

    if (error) {
        console.error(error);
        return;
    }

    actividades = data || [];
    mostrarActividades();
    mostrarResumen();
}

async function cargarRecordatorios() {
    const { data, error } = await supabase
        .from("recordatorios")
        .select("*")
        .order("fecha");

    if (error) {
        console.error(error);
        return;
    }

    recordatorios = data || [];
    mostrarRecordatorios();
}

// =====================================
// MATERIAS
// =====================================

document.getElementById("materiaForm").addEventListener("submit", async e => {
    e.preventDefault();

    const nombre = document.getElementById("nombreMateria").value.trim();
    const profesor = document.getElementById("profesor").value.trim();

    if (!nombre) return;

    const { error } = await supabase
        .from("materias")
        .insert({
            nombre,
            profesor
        });

    if (error) {
        alert("No se pudo guardar la materia: " + error.message);
        return;
    }

    e.target.reset();
    await cargarMaterias();
    actualizarEstadisticas();
});

function mostrarMaterias() {
    const contenedor = document.getElementById("listaMaterias");

    contenedor.innerHTML = "";

    materias.forEach(materia => {
        contenedor.innerHTML += `
            <article class="elemento">
                <h3>${escapar(materia.nombre)}</h3>
                <p>Profesor: ${escapar(materia.profesor || "No asignado")}</p>
                <button class="btn-eliminar"
                    onclick="eliminarMateria('${materia.id}')">
                    Eliminar
                </button>
            </article>
        `;
    });
}

async function eliminarMateria(id) {
    if (!confirm("¿Eliminar esta materia?")) return;

    const { error } = await supabase
        .from("materias")
        .delete()
        .eq("id", id);

    if (error) {
        alert("No se pudo eliminar. Puede tener actividades relacionadas.");
        return;
    }

    await cargarMaterias();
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

// =====================================
// ACTIVIDADES
// =====================================

document.getElementById("actividadForm").addEventListener("submit", async e => {
    e.preventDefault();

    const titulo = document.getElementById("tituloActividad").value.trim();
    const descripcion = document.getElementById("descripcionActividad").value;
    const materia_id = document.getElementById("materiaActividad").value || null;
    const fecha_entrega = document.getElementById("fechaEntrega").value;
    const hora_entrega = document.getElementById("horaEntrega").value || null;
    const prioridad = document.getElementById("prioridad").value;

    if (!titulo || !fecha_entrega) return;

    const { error } = await supabase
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

    e.target.reset();

    await cargarActividades();
    actualizarEstadisticas();
});

function mostrarActividades() {
    const contenedor = document.getElementById("listaActividades");

    contenedor.innerHTML = "";

    actividades.forEach(actividad => {
        const materia = materias.find(m => m.id === actividad.materia_id);

        contenedor.innerHTML += `
            <article class="elemento">
                <h3>${escapar(actividad.titulo)}</h3>
                <p>${escapar(actividad.descripcion || "Sin descripción")}</p>
                <p>Materia: ${escapar(materia?.nombre || "Sin materia")}</p>
                <p>Entrega: ${escapar(actividad.fecha_entrega)}</p>
                <p>Hora: ${escapar(actividad.hora_entrega || "Sin hora")}</p>
                <p>Prioridad: ${escapar(actividad.prioridad)}</p>
                <p>Estado: ${escapar(actividad.estado)}</p>

                ${actividad.estado !== "Terminada" ? `
                    <button class="btn-terminar"
                        onclick="terminarActividad('${actividad.id}')">
                        Marcar terminada
                    </button>
                ` : ""}

                <button class="btn-eliminar"
                    onclick="eliminarActividad('${actividad.id}')">
                    Eliminar
                </button>
            </article>
        `;
    });
}

async function terminarActividad(id) {
    const { error } = await supabase
        .from("actividades")
        .update({ estado: "Terminada" })
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await cargarActividades();
    actualizarEstadisticas();
}

async function eliminarActividad(id) {
    if (!confirm("¿Eliminar esta actividad?")) return;

    const { error } = await supabase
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

// =====================================
// RECORDATORIOS
// =====================================

document.getElementById("recordatorioForm").addEventListener("submit", async e => {
    e.preventDefault();

    const titulo = document.getElementById("tituloRecordatorio").value.trim();
    const descripcion = document.getElementById("descripcionRecordatorio").value;
    const fecha = document.getElementById("fechaRecordatorio").value;
    const hora = document.getElementById("horaRecordatorio").value || null;

    if (!titulo || !fecha) return;

    const { error } = await supabase
        .from("recordatorios")
        .insert({
            titulo,
            descripcion,
            fecha,
            hora
        });

    if (error) {
        alert("Error al guardar: " + error.message);
        return;
    }

    e.target.reset();

    await cargarRecordatorios();
    actualizarEstadisticas();
});

function mostrarRecordatorios() {
    const contenedor = document.getElementById("listaRecordatorios");

    contenedor.innerHTML = "";

    recordatorios.forEach(recordatorio => {
        contenedor.innerHTML += `
            <article class="elemento">
                <h3>${escapar(recordatorio.titulo)}</h3>
                <p>${escapar(recordatorio.descripcion || "Sin descripción")}</p>
                <p>Fecha: ${escapar(recordatorio.fecha)}</p>
                <p>Hora: ${escapar(recordatorio.hora || "Sin hora")}</p>

                <button class="btn-eliminar"
                    onclick="eliminarRecordatorio('${recordatorio.id}')">
                    Eliminar
                </button>
            </article>
        `;
    });
}

async function eliminarRecordatorio(id) {
    if (!confirm("¿Eliminar este recordatorio?")) return;

    const { error } = await supabase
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

// =====================================
// PANEL PRINCIPAL
// =====================================

function actualizarEstadisticas() {
    document.getElementById("totalMaterias").textContent = materias.length;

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

    if (proximas.length === 0) {
        contenedor.textContent = "No tienes actividades pendientes.";
        return;
    }

    contenedor.innerHTML = "";

    proximas.forEach(actividad => {
        contenedor.innerHTML += `
            <article class="elemento">
                <h3>${escapar(actividad.titulo)}</h3>
                <p>Fecha de entrega: ${escapar(actividad.fecha_entrega)}</p>
                <p>Prioridad: ${escapar(actividad.prioridad)}</p>
            </article>
        `;
    });
}

// =====================================
// INICIAR
// =====================================

comprobarSesion();
