
const db = window.supabaseClient;

let usuarioActual = null;

const $ = (id) => document.getElementById(id);

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

function mostrarError(titulo, error) {
    console.error(titulo, error);

    alert(
        titulo +
        "\nCódigo: " + (error.code || "No disponible") +
        "\nMensaje: " + (error.message || "Sin mensaje") +
        "\nDetalles: " + (error.details || "Sin detalles") +
        "\nSugerencia: " + (error.hint || "Sin sugerencia")
    );
}

function mostrarPanel(mostrar) {
    if ($("loginSeccion")) {
        $("loginSeccion").style.display = mostrar ? "none" : "block";
    }

    if ($("panelSeccion")) {
        $("panelSeccion").style.display = mostrar ? "block" : "none";
    }
}

// INICIO DE SESIÓN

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
        $("loginMensaje").textContent = "No se pudo iniciar sesión: " + error.message;
        return;
    }

    usuarioActual = data.user;

    $("loginMensaje").textContent = "";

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

// NAVEGACIÓN

function configurarNavegacion() {
    document.querySelectorAll("[data-seccion]").forEach((boton) => {
        boton.addEventListener("click", () => {
            const destino = boton.dataset.seccion;

            document.querySelectorAll(".seccion").forEach((seccion) => {
                seccion.style.display = "none";
            });

            const seccionDestino = $(destino);

            if (seccionDestino) {
                seccionDestino.style.display = "block";
            }

            document.querySelectorAll("[data-seccion]").forEach((elemento) => {
                elemento.classList.remove("activo");
            });

            boton.classList.add("activo");
        });
    });
}

// MATERIAS

async function guardarMateria(evento) {
    evento.preventDefault();

    if (!usuarioActual) return;

    const nombre = $("nombreMateria").value.trim();
    const docente = $("docenteMateria").value.trim();

    if (!nombre) {
        alert("Escribe el nombre de la materia.");
        return;
    }

    const materia = {
        nombre: nombre,
        docente: docente,
        user_id: usuarioActual.id
    };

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
}

async function cargarMaterias() {
    if (!usuarioActual) return;

    const { data, error } = await db
        .from("materias")
        .select("*")
        .eq("user_id", usuarioActual.id)
        .order("id", { ascending: true });

    if (error) {
        mostrarError("Error al cargar materias", error);
        return;
    }

    const lista = $("listaMaterias");

    if (lista) {
        lista.innerHTML = "";

        if (!data.length) {
            lista.innerHTML = "<p>No tienes materias registradas.</p>";
        }

        data.forEach((materia) => {
            lista.innerHTML += `
                <div class="elemento-lista">
                    <h3>${escapar(materia.nombre)}</h3>
                    <p>Docente: ${escapar(materia.docente || materia.profesor || "Sin asignar")}</p>
                    <button onclick="eliminarRegistro('materias', ${materia.id})">
                        Eliminar
                    </button>
                </div>
            `;
        });
    }

    const selector = $("materiaActividad");

    if (selector) {
        const valorAnterior = selector.value;

        selector.innerHTML = '<option value="">Sin materia</option>';

        data.forEach((materia) => {
            selector.innerHTML += `
                <option value="${materia.id}">
                    ${escapar(materia.nombre)}
                </option>
            `;
        });

        if (data.some(m => String(m.id) === valorAnterior)) {
            selector.value = valorAnterior;
        }
    }

    if ($("totalMaterias")) {
        $("totalMaterias").textContent = data.length;
    }
}

// ACTIVIDADES

async function guardarActividad(evento) {
    evento.preventDefault();

    if (!usuarioActual) return;

    const nombre = $("nombreActividad").value.trim();
    const fecha = $("fechaActividad").value;
    const materiaId = $("materiaActividad").value;

    if (!nombre || !fecha) {
        alert("Completa el nombre y la fecha de entrega.");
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

    console.log("Datos enviados a actividades:", actividad);

    const { data, error } = await db
        .from("actividades")
        .insert(actividad)
        .select();

    if (error) {
        mostrarError("ERROR AL GUARDAR ACTIVIDAD", error);
        return;
    }

    console.log("Actividad guardada:", data);

    $("actividadForm").reset();

    alert("Actividad guardada correctamente.");

    await cargarTodo();
}

async function cargarActividades() {
    if (!usuarioActual) return;

    const { data, error } = await db
        .from("actividades")
        .select("*")
        .eq("user_id", usuarioActual.id)
        .order("fecha_entrega", { ascending: true });

    if (error) {
        mostrarError("Error al cargar actividades", error);
        return;
    }

    const lista = $("listaActividades");

    if (lista) {
        lista.innerHTML = "";

        if (!data.length) {
            lista.innerHTML = "<p>No tienes actividades registradas.</p>";
        }

        data.forEach((actividad) => {
            lista.innerHTML += `
                <div class="elemento-lista">
                    <h3>${escapar(actividad.tarea || actividad.nombre)}</h3>
                    <p>Fecha de entrega: ${escapar(actividad.fecha_entrega || actividad.fecha)}</p>
                    <p>Estado: ${escapar(actividad.estado || "Pendiente")}</p>
                    <p>Prioridad: ${escapar(actividad.prioridad || "Normal")}</p>
                    <button onclick="eliminarRegistro('actividades', ${actividad.id})">
                        Eliminar
                    </button>
                </div>
            `;
        });
    }

    if ($("totalActividades")) {
        $("totalActividades").textContent = data.length;
    }
}

// RECORDATORIOS

async function guardarRecordatorio(evento) {
    evento.preventDefault();

    if (!usuarioActual) return;

    const nombre = $("nombreRecordatorio").value.trim();
    const fecha = $("fechaRecordatorio").value;

    if (!nombre || !fecha) {
        alert("Completa el nombre y la fecha del recordatorio.");
        return;
    }

    const recordatorio = {
        nombre: nombre,
        fecha: fecha,
        user_id: usuarioActual.id
    };

    const { error } = await db
        .from("recordatorios")
        .insert(recordatorio);

    if (error) {
        mostrarError("Error al guardar recordatorio", error);
        return;
    }

    $("recordatorioForm").reset();

    alert("Recordatorio guardado correctamente.");

    await cargarTodo();
}

async function cargarRecordatorios() {
    if (!usuarioActual) return;

    const { data, error } = await db
        .from("recordatorios")
        .select("*")
        .eq("user_id", usuarioActual.id)
        .order("fecha", { ascending: true });

    if (error) {
        mostrarError("Error al cargar recordatorios", error);
        return;
    }

    const lista = $("listaRecordatorios");

    if (lista) {
        lista.innerHTML = "";

        if (!data.length) {
            lista.innerHTML = "<p>No tienes recordatorios registrados.</p>";
        }

        data.forEach((recordatorio) => {
            lista.innerHTML += `
                <div class="elemento-lista">
                    <h3>${escapar(recordatorio.nombre)}</h3>
                    <p>Fecha: ${escapar(recordatorio.fecha)}</p>
                    <button onclick="eliminarRegistro('recordatorios', ${recordatorio.id})">
                        Eliminar
                    </button>
                </div>
            `;
        });
    }

    if ($("totalRecordatorios")) {
        $("totalRecordatorios").textContent = data.length;
    }
}

// ELIMINAR REGISTROS

async function eliminarRegistro(tabla, id) {
    if (!usuarioActual) return;

    const confirmar = confirm("¿Estás seguro de eliminar este registro?");

    if (!confirmar) return;

    const { error } = await db
        .from(tabla)
        .delete()
        .eq("id", id)
        .eq("user_id", usuarioActual.id);

    if (error) {
        mostrarError("Error al eliminar registro", error);
        return;
    }

    alert("Registro eliminado correctamente.");

    await cargarTodo();
}

// CARGAR INFORMACIÓN

async function cargarTodo() {
    await cargarMaterias();
    await cargarActividades();
    await cargarRecordatorios();
}

// INICIALIZACIÓN

document.addEventListener("DOMContentLoaded", async () => {

    if (!db) {
        alert("No se pudo conectar con Supabase.");
        return;
    }

    configurarNavegacion();

    if ($("loginForm")) {
        $("loginForm").addEventListener("submit", iniciarSesion);
    }

    if ($("btnCerrarSesion")) {
        $("btnCerrarSesion").addEventListener("click", cerrarSesion);
    }

    if ($("materiaForm")) {
        $("materiaForm").addEventListener("submit", guardarMateria);
    }

    if ($("actividadForm")) {
        $("actividadForm").addEventListener("submit", guardarActividad);
    }

    if ($("recordatorioForm")) {
        $("recordatorioForm").addEventListener("submit", guardarRecordatorio);
    }

    const { data, error } = await db.auth.getSession();

    if (error) {
        mostrarError("Error al comprobar sesión", error);
        return;
    }

    if (data.session) {
        usuarioActual = data.session.user;
        mostrarPanel(true);
        await cargarTodo();
    } else {
        mostrarPanel(false);
    }

    db.auth.onAuthStateChange((evento, session) => {
        if (evento === "SIGNED_OUT") {
            usuarioActual = null;
            mostrarPanel(false);
        }
    });
});
