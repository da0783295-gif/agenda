
let db = null;
let usuarioActual = null;

const $ = (id) => document.getElementById(id);

// ESCAPAR TEXTO
function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[c]);
}

// MOSTRAR ERRORES
function mostrarError(titulo, error) {
    console.error(titulo, error);

    const mensaje =
        titulo +
        "\nCódigo: " + (error?.code || "") +
        "\nMensaje: " + (error?.message || "Error desconocido") +
        "\nDetalles: " + (error?.details || "") +
        "\nSugerencia: " + (error?.hint || "");

    alert(mensaje);
}

// MOSTRAR LOGIN O PANEL
function mostrarPanel(mostrar) {
    const login = $("loginSeccion");
    const panel = $("panelSeccion");

    if (login) {
        login.style.display = mostrar ? "none" : "flex";
    }

    if (panel) {
        panel.style.display = mostrar ? "flex" : "none";
    }
}

// NAVEGACIÓN
function mostrarSeccion(id) {
    document.querySelectorAll(".contenido").forEach(seccion => {
        seccion.classList.add("oculto");
    });

    const destino = $(id);

    if (destino) {
        destino.classList.remove("oculto");
    }

    document.querySelectorAll("[data-seccion]").forEach(boton => {
        boton.classList.toggle(
            "activo",
            boton.dataset.seccion === id
        );
    });
}

function configurarNavegacion() {
    document.querySelectorAll("[data-seccion]").forEach(boton => {
        boton.addEventListener("click", () => {
            mostrarSeccion(boton.dataset.seccion);
        });
    });

    mostrarSeccion("inicio");
}

// INICIAR SESIÓN
async function iniciarSesion(evento) {
    evento.preventDefault();

    if (!db) {
        $("loginMensaje").textContent =
            "No se pudo conectar con Supabase. Revisa la conexión.";
        return;
    }

    const correo = $("correo").value.trim();
    const contrasena = $("contrasena").value;

    $("loginMensaje").textContent = "Iniciando sesión...";

    try {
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
        mostrarSeccion("inicio");

        await cargarTodo();

    } catch (error) {
        mostrarError("Error al iniciar sesión", error);
        $("loginMensaje").textContent =
            "No se pudo iniciar sesión.";
    }
}

// CERRAR SESIÓN
async function cerrarSesion() {
    if (!db) return;

    try {
        const { error } = await db.auth.signOut();

        if (error) {
            mostrarError("Error al cerrar sesión", error);
            return;
        }

        usuarioActual = null;
        mostrarPanel(false);

    } catch (error) {
        mostrarError("Error al cerrar sesión", error);
    }
}

// GUARDAR MATERIA
async function guardarMateria(evento) {
    evento.preventDefault();

    if (!usuarioActual) return;

    const materia = {
        nombre: $("nombreMateria").value.trim(),
        docente: $("docenteMateria").value.trim(),
        user_id: usuarioActual.id
    };

    if (!materia.nombre) {
        alert("Escribe el nombre de la materia.");
        return;
    }

    try {
        const { error } = await db
            .from("materias")
            .insert(materia);

        if (error) {
            mostrarError("Error al guardar materia", error);
            return;
        }

        $("materiaForm").reset();

        alert("Materia guardada correctamente.");

        await cargarTodo();

    } catch (error) {
        mostrarError("Error al guardar materia", error);
    }
}

// CARGAR MATERIAS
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

    const lista = $("listaMaterias");
    lista.innerHTML = "";

    data.forEach(materia => {
        lista.innerHTML += `
            <div class="elemento-lista">
                <h3>${escapar(materia.nombre)}</h3>
                <p>Docente: ${escapar(
                    materia.docente || materia.profesor || "Sin asignar"
                )}</p>
                <button onclick="eliminarRegistro('materias', ${Number(materia.id)})">
                    Eliminar
                </button>
            </div>
        `;
    });

    $("totalMaterias").textContent = data.length;

    const selector = $("materiaActividad");
    const anterior = selector.value;

    selector.innerHTML =
        '<option value="">Selecciona una materia</option>';

    data.forEach(materia => {
        selector.innerHTML += `
            <option value="${Number(materia.id)}">
                ${escapar(materia.nombre)}
            </option>
        `;
    });

    if (data.some(m => String(m.id) === anterior)) {
        selector.value = anterior;
    }
}

// GUARDAR ACTIVIDAD
async function guardarActividad(evento) {
    evento.preventDefault();

    if (!usuarioActual) return;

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

    try {
        const { error } = await db
            .from("actividades")
            .insert(actividad);

        if (error) {
            mostrarError("Error al guardar actividad", error);
            return;
        }

        $("actividadForm").reset();

        alert("Actividad guardada correctamente.");

        await cargarTodo();

    } catch (error) {
        mostrarError("Error al guardar actividad", error);
    }
}

// CARGAR ACTIVIDADES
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

    data.forEach(actividad => {
        $("listaActividades").innerHTML += `
            <div class="elemento-lista">
                <h3>${escapar(actividad.tarea || actividad.nombre)}</h3>
                <p>Fecha: ${escapar(
                    actividad.fecha_entrega || actividad.fecha
                )}</p>
                <p>Estado: ${escapar(actividad.estado || "Pendiente")}</p>
                <p>Prioridad: ${escapar(actividad.prioridad || "Normal")}</p>
                <button onclick="eliminarRegistro('actividades', ${Number(actividad.id)})">
                    Eliminar
                </button>
            </div>
        `;
    });

    $("totalActividades").textContent = data.length;
}

// GUARDAR RECORDATORIO
async function guardarRecordatorio(evento) {
    evento.preventDefault();

    if (!usuarioActual) return;

    const nombre = $("nombreRecordatorio").value.trim();
    const fecha = $("fechaRecordatorio").value;

    if (!nombre || !fecha) {
        alert("Completa los datos del recordatorio.");
        return;
    }

    try {
        const { error } = await db
            .from("recordatorios")
            .insert({
                nombre: nombre,
                fecha: fecha,
                user_id: usuarioActual.id
            });

        if (error) {
            mostrarError("Error al guardar recordatorio", error);
            return;
        }

        $("recordatorioForm").reset();

        alert("Recordatorio guardado correctamente.");

        await cargarTodo();

    } catch (error) {
        mostrarError("Error al guardar recordatorio", error);
    }
}

// CARGAR RECORDATORIOS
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

    data.forEach(recordatorio => {
        $("listaRecordatorios").innerHTML += `
            <div class="elemento-lista">
                <h3>${escapar(recordatorio.nombre)}</h3>
                <p>Fecha: ${escapar(recordatorio.fecha)}</p>
                <button onclick="eliminarRegistro('recordatorios', ${Number(recordatorio.id)})">
                    Eliminar
                </button>
            </div>
        `;
    });

    $("totalRecordatorios").textContent = data.length;
}

// ELIMINAR REGISTROS
async function eliminarRegistro(tabla, id) {
    if (!usuarioActual) return;

    const tablasPermitidas = [
        "materias",
        "actividades",
        "recordatorios"
    ];

    if (!tablasPermitidas.includes(tabla)) return;

    if (!confirm("¿Deseas eliminar este registro?")) return;

    try {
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

    } catch (error) {
        mostrarError("Error al eliminar", error);
    }
}

// HACER DISPONIBLE LA FUNCIÓN PARA LOS BOTONES
window.eliminarRegistro = eliminarRegistro;

// CARGAR TODA LA INFORMACIÓN
async function cargarTodo() {
    if (!usuarioActual || !db) return;

    try {
        await cargarMaterias();
    } catch (error) {
        mostrarError("Error al cargar materias", error);
    }

    try {
        await cargarActividades();
    } catch (error) {
        mostrarError("Error al cargar actividades", error);
    }

    try {
        await cargarRecordatorios();
    } catch (error) {
        mostrarError("Error al cargar recordatorios", error);
    }
}

// INICIALIZAR APLICACIÓN
document.addEventListener("DOMContentLoaded", async () => {

    // Mostrar primero el formulario
    mostrarPanel(false);

    configurarNavegacion();

    // Comprobar que Supabase esté disponible
    db = window.supabaseClient || null;

    if (!db) {
        $("loginMensaje").textContent =
            "No se pudo cargar Supabase. Comprueba los archivos de conexión.";
        console.error("Supabase no está inicializado.");
        return;
    }

    // Configurar formularios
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
            mostrarSeccion("inicio");

            await cargarTodo();

        } else {
            mostrarPanel(false);
        }

    } catch (error) {
        console.error("Error al comprobar sesión:", error);

        mostrarPanel(false);

        $("loginMensaje").textContent =
            "No se pudo comprobar la sesión. Puedes intentar iniciar sesión.";
    }

    // ESCUCHAR CAMBIOS DE SESIÓN
    db.auth.onAuthStateChange((evento, session) => {

        if (evento === "SIGNED_OUT") {
            usuarioActual = null;
            mostrarPanel(false);
        }

    });

});
