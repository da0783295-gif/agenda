
const db = window.supabaseClient;

let usuarioActual = null;

const $ = (id) => document.getElementById(id);

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[c]);
}

function mostrarError(titulo, error) {
    console.error(titulo, error);

    alert(
        titulo +
        "\nCódigo: " + (error.code || "") +
        "\nMensaje: " + (error.message || "") +
        "\nDetalles: " + (error.details || "") +
        "\nSugerencia: " + (error.hint || "")
    );
}

function mostrarPanel(mostrar) {
    $("loginSeccion").style.display = mostrar ? "none" : "flex";
    $("panelSeccion").style.display = mostrar ? "block" : "none";
}

function mostrarSeccion(id) {
    document.querySelectorAll(".contenido").forEach(s => {
        s.style.display = "none";
    });

    const destino = $(id);

    if (destino) {
        destino.style.display = "block";
    }

    document.querySelectorAll("[data-seccion]").forEach(b => {
        b.classList.toggle("activo", b.dataset.seccion === id);
    });
}

// NAVEGACIÓN

function configurarNavegacion() {
    document.querySelectorAll("[data-seccion]").forEach(boton => {
        boton.addEventListener("click", () => {
            mostrarSeccion(boton.dataset.seccion);
        });
    });

    mostrarSeccion("inicio");
}

// SESIÓN

async function iniciarSesion(evento) {
    evento.preventDefault();

    const correo = $("correo").value.trim();
    const contrasena = $("contrasena").value;

    $("loginMensaje").textContent = "Iniciando sesión...";

    const { data, error } = await db.auth.signInWithPassword({
        email: correo,
        password: contrasena
    });

    if (error) {
        $("loginMensaje").textContent = error.message;
        return;
    }

    usuarioActual = data.user;
    mostrarPanel(true);
    await cargarTodo();
}

async function cerrarSesion() {
    const { error } = await db.auth.signOut();

    if (error) {
        mostrarError("Error al cerrar sesión", error);
        return;
    }

    usuarioActual = null;
    mostrarPanel(false);
}

// MATERIAS

async function guardarMateria(evento) {
    evento.preventDefault();

    const materia = {
        nombre: $("nombreMateria").value.trim(),
        docente: $("docenteMateria").value.trim(),
        user_id: usuarioActual.id
    };

    const { error } = await db.from("materias").insert(materia);

    if (error) {
        mostrarError("Error al guardar materia", error);
        return;
    }

    $("materiaForm").reset();
    alert("Materia guardada.");
    await cargarTodo();
}

async function cargarMaterias() {
    const { data, error } = await db
        .from("materias")
        .select("*")
        .eq("user_id", usuarioActual.id)
        .order("id");

    if (error) {
        mostrarError("Error al cargar materias", error);
        return;
    }

    $("listaMaterias").innerHTML = "";

    data.forEach(m => {
        $("listaMaterias").innerHTML += `
            <div class="elemento-lista">
                <h3>${escapar(m.nombre)}</h3>
                <p>Docente: ${escapar(m.docente || m.profesor || "Sin asignar")}</p>
                <button onclick="eliminarRegistro('materias',${m.id})">Eliminar</button>
            </div>
        `;
    });

    $("totalMaterias").textContent = data.length;

    const selector = $("materiaActividad");
    const anterior = selector.value;

    selector.innerHTML = '<option value="">Selecciona una materia</option>';

    data.forEach(m => {
        selector.innerHTML += `
            <option value="${m.id}">${escapar(m.nombre)}</option>
        `;
    });

    if (data.some(m => String(m.id) === anterior)) {
        selector.value = anterior;
    }
}

// ACTIVIDADES

async function guardarActividad(evento) {
    evento.preventDefault();

    const nombre = $("nombreActividad").value.trim();
    const fecha = $("fechaActividad").value;
    const materiaId = $("materiaActividad").value;

    if (!nombre || !fecha) {
        alert("Completa los datos de la actividad.");
        return;
    }

    const actividad = {
        tarea: nombre,
        nombre: nombre,
        materia_id: materiaId ? Number(materiaId) : null,
        fecha_entrega: fecha,
        fecha: fecha,
        hora_entrega: "23:59:00",
        prioridad: "Normal",
        estado: "Pendiente",
        user_id: usuarioActual.id
    };

    console.log("Actividad enviada:", actividad);

    const { data, error } = await db
        .from("actividades")
        .insert(actividad)
        .select();

    if (error) {
        mostrarError("Error al guardar actividad", error);
        return;
    }

    console.log("Actividad registrada:", data);

    $("actividadForm").reset();
    alert("Actividad guardada correctamente.");

    await cargarTodo();
}

async function cargarActividades() {
    const { data, error } = await db
        .from("actividades")
        .select("*")
        .eq("user_id", usuarioActual.id)
        .order("fecha_entrega");

    if (error) {
        mostrarError("Error al cargar actividades", error);
        return;
    }

    $("listaActividades").innerHTML = "";

    data.forEach(a => {
        $("listaActividades").innerHTML += `
            <div class="elemento-lista">
                <h3>${escapar(a.tarea || a.nombre)}</h3>
                <p>Fecha: ${escapar(a.fecha_entrega || a.fecha)}</p>
                <p>Estado: ${escapar(a.estado || "Pendiente")}</p>
                <p>Prioridad: ${escapar(a.prioridad || "Normal")}</p>
                <button onclick="eliminarRegistro('actividades',${a.id})">Eliminar</button>
            </div>
        `;
    });

    $("totalActividades").textContent = data.length;
}

// RECORDATORIOS

async function guardarRecordatorio(evento) {
    evento.preventDefault();

    const nombre = $("nombreRecordatorio").value.trim();
    const fecha = $("fechaRecordatorio").value;

    if (!nombre || !fecha) {
        alert("Completa los datos del recordatorio.");
        return;
    }

    const { error } = await db.from("recordatorios").insert({
        nombre: nombre,
        fecha: fecha,
        user_id: usuarioActual.id
    });

    if (error) {
        mostrarError("Error al guardar recordatorio", error);
        return;
    }

    $("recordatorioForm").reset();
    alert("Recordatorio guardado.");
    await cargarTodo();
}

async function cargarRecordatorios() {
    const { data, error } = await db
        .from("recordatorios")
        .select("*")
        .eq("user_id", usuarioActual.id)
        .order("fecha");

    if (error) {
        mostrarError("Error al cargar recordatorios", error);
        return;
    }

    $("listaRecordatorios").innerHTML = "";

    data.forEach(r => {
        $("listaRecordatorios").innerHTML += `
            <div class="elemento-lista">
                <h3>${escapar(r.nombre)}</h3>
                <p>Fecha: ${escapar(r.fecha)}</p>
                <button onclick="eliminarRegistro('recordatorios',${r.id})">Eliminar</button>
            </div>
        `;
    });

    $("totalRecordatorios").textContent = data.length;
}

// ELIMINAR

async function eliminarRegistro(tabla, id) {
    if (!confirm("¿Deseas eliminar este registro?")) return;

    const { error } = await db
        .from(tabla)
        .delete()
        .eq("id", id)
        .eq("user_id", usuarioActual.id);

    if (error) {
        mostrarError("Error al eliminar", error);
        return;
    }

    await cargarTodo();
}

// CARGAR TODO

async function cargarTodo() {
    if (!usuarioActual) return;

    try {
        await cargarMaterias();
    } catch (error) {
        console.error("Error inesperado en materias:", error);
    }

    try {
        await cargarActividades();
    } catch (error) {
        console.error("Error inesperado en actividades:", error);
    }

    try {
        await cargarRecordatorios();
    } catch (error) {
        console.error("Error inesperado en recordatorios:", error);
    }
}

// INICIO

document.addEventListener("DOMContentLoaded", async () => {

    // Mostrar el formulario por defecto
    mostrarPanel(false);

    if (!db) {
        $("loginMensaje").textContent = "No se pudo conectar con Supabase.";
        return;
    }

    configurarNavegacion();

    $("loginForm").addEventListener("submit", iniciarSesion);
    $("btnCerrarSesion").addEventListener("click", cerrarSesion);
    $("materiaForm").addEventListener("submit", guardarMateria);
    $("actividadForm").addEventListener("submit", guardarActividad);
    $("recordatorioForm").addEventListener("submit", guardarRecordatorio);

    try {
        const { data, error } = await db.auth.getSession();

        if (error) throw error;

        if (data.session) {
            usuarioActual = data.session.user;
            mostrarPanel(true);
            await cargarTodo();
        } else {
            mostrarPanel(false);
        }

    } catch (error) {
        console.error("Error al iniciar aplicación:", error);
        mostrarPanel(false);
        $("loginMensaje").textContent =
            "No se pudo comprobar la sesión. Intenta iniciar sesión.";
    }

    db.auth.onAuthStateChange((evento, session) => {
        if (evento === "SIGNED_OUT") {
            usuarioActual = null;
            mostrarPanel(false);
        }
    });
});
