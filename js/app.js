
const db = window.supabaseClient;

let usuarioActual = null;

const loginSeccion = document.getElementById("loginSeccion");
const panelSeccion = document.getElementById("panelSeccion");
const loginMensaje = document.getElementById("loginMensaje");

// INICIAR SESIÓN
document.getElementById("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const correo = document.getElementById("correo").value.trim();
    const contrasena = document.getElementById("contrasena").value;

    loginMensaje.textContent = "Iniciando sesión...";

    const { data, error } = await db.auth.signInWithPassword({
        email: correo,
        password: contrasena
    });

    if (error) {
        loginMensaje.textContent = "Error: " + error.message;
        return;
    }

    usuarioActual = data.user;
    mostrarPanel();
});

// COMPROBAR SESIÓN
async function comprobarSesion() {
    const { data, error } = await db.auth.getSession();

    if (error) {
        console.error(error);
        return;
    }

    if (data.session) {
        usuarioActual = data.session.user;
        mostrarPanel();
    }
}

// MOSTRAR PANEL
function mostrarPanel() {
    loginSeccion.classList.add("oculto");
    panelSeccion.classList.remove("oculto");

    cargarTodo();
}

// CERRAR SESIÓN
document.getElementById("btnCerrarSesion").addEventListener("click", async function() {
    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    usuarioActual = null;

    panelSeccion.classList.add("oculto");
    loginSeccion.classList.remove("oculto");
});

// NAVEGACIÓN
document.querySelectorAll("[data-seccion]").forEach(boton => {
    boton.addEventListener("click", function() {
        const seccion = this.dataset.seccion;

        document.querySelectorAll(".seccion").forEach(elemento => {
            elemento.classList.add("oculto");
        });

        const seleccionada = document.getElementById(seccion);

        if (seleccionada) {
            seleccionada.classList.remove("oculto");
        }
    });
});

// CARGAR TODA LA INFORMACIÓN
async function cargarTodo() {
    if (!usuarioActual) return;

    await cargarMaterias();
    await cargarActividades();
    await cargarRecordatorios();
}

// ESCAPAR TEXTO HTML
function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// ============================
// MATERIAS
// ============================

// REGISTRAR MATERIA
document.getElementById("materiaForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = document.getElementById("nombreMateria").value.trim();
    const docente = document.getElementById("docenteMateria").value.trim();

    if (!nombre) {
        alert("Escribe el nombre de la materia.");
        return;
    }

    const { error } = await db.from("materias").insert({
        nombre: nombre,
        docente: docente,
        user_id: usuarioActual.id
    });

    if (error) {
        console.error("Error al guardar materia:", error);
        alert("Error al guardar materia: " + error.message);
        return;
    }

    this.reset();

    alert("Materia registrada correctamente.");

    await cargarMaterias();
    await cargarActividades();
});

// CONSULTAR MATERIAS
async function cargarMaterias() {
    const lista = document.getElementById("listaMaterias");
    const selector = document.getElementById("materiaActividad");

    const { data, error } = await db
        .from("materias")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error("Error al cargar materias:", error);
        lista.innerHTML = "<p>No se pudieron cargar las materias.</p>";
        return;
    }

    lista.innerHTML = "";

    selector.innerHTML = '<option value="">Selecciona una materia</option>';

    data.forEach(materia => {
        lista.innerHTML += `
            <div class="elemento">
                <h3>${escapar(materia.nombre)}</h3>
                <p>Docente: ${escapar(materia.docente || materia.profesor || "No registrado")}</p>
                <button type="button" onclick="eliminarRegistro('materias', ${materia.id})">
                    Eliminar
                </button>
            </div>
        `;

        selector.innerHTML += `
            <option value="${materia.id}">
                ${escapar(materia.nombre)}
            </option>
        `;
    });

    document.getElementById("totalMaterias").textContent = data.length;
}

// ============================
// ACTIVIDADES
// ============================

// REGISTRAR ACTIVIDAD
document.getElementById("actividadForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = document.getElementById("nombreActividad").value.trim();
    const fecha = document.getElementById("fechaActividad").value;
    const materiaId = document.getElementById("materiaActividad").value;

    if (!nombre || !fecha) {
        alert("Completa el nombre y la fecha de entrega.");
        return;
    }

    const actividad = {
        nombre: nombre,
        tarea: nombre,
        fecha: fecha,
        fecha_entrega: fecha,
        hora_entrega: "23:59:00",
        materia_id: materiaId ? Number(materiaId) : null,
        user_id: usuarioActual.id
    };

    const { data, error } = await db
        .from("actividades")
        .insert(actividad)
        .select();

    console.log("Actividad registrada:", data);
    console.log("Error de actividad:", error);

    if (error) {
        alert("Error al guardar actividad: " + error.message);
        return;
    }

    this.reset();

    alert("Actividad registrada correctamente.");

    await cargarActividades();
});

// CONSULTAR ACTIVIDADES
async function cargarActividades() {
    const lista = document.getElementById("listaActividades");

    const { data, error } = await db
        .from("actividades")
        .select("*, materias(nombre)")
        .order("fecha_entrega", { ascending: true });

    if (error) {
        console.error("Error al cargar actividades:", error);

        // Segundo intento si no está disponible la relación de materias
        const resultado = await db
            .from("actividades")
            .select("*")
            .order("fecha_entrega", { ascending: true });

        if (resultado.error) {
            console.error(resultado.error);
            lista.innerHTML = "<p>No se pudieron cargar las actividades.</p>";
            return;
        }

        mostrarActividades(resultado.data);
        return;
    }

    mostrarActividades(data);
}

function mostrarActividades(actividades) {
    const lista = document.getElementById("listaActividades");

    lista.innerHTML = "";

    actividades.forEach(actividad => {
        const nombre = actividad.nombre || actividad.tarea || "Actividad";
        const fecha = actividad.fecha_entrega || actividad.fecha || "Sin fecha";
        const materia = actividad.materias?.nombre || "Sin materia";

        lista.innerHTML += `
            <div class="elemento">
                <h3>${escapar(nombre)}</h3>
                <p>Materia: ${escapar(materia)}</p>
                <p>Fecha de entrega: ${escapar(fecha)}</p>
                <p>Hora: ${escapar(actividad.hora_entrega || "23:59")}</p>
                <p>Prioridad: ${escapar(actividad.prioridad || "Normal")}</p>
                <p>Estado: ${escapar(actividad.estado || "Pendiente")}</p>
                <button type="button" onclick="eliminarRegistro('actividades', ${actividad.id})">
                    Eliminar
                </button>
            </div>
        `;
    });

    document.getElementById("totalActividades").textContent = actividades.length;
}

// ============================
// RECORDATORIOS
// ============================

// REGISTRAR RECORDATORIO
document.getElementById("recordatorioForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = document.getElementById("nombreRecordatorio").value.trim();
    const fecha = document.getElementById("fechaRecordatorio").value;

    if (!nombre || !fecha) {
        alert("Completa el nombre y la fecha del recordatorio.");
        return;
    }

    const { error } = await db.from("recordatorios").insert({
        nombre: nombre,
        fecha: fecha,
        user_id: usuarioActual.id
    });

    if (error) {
        console.error("Error al guardar recordatorio:", error);
        alert("Error al guardar recordatorio: " + error.message);
        return;
    }

    this.reset();

    alert("Recordatorio registrado correctamente.");

    await cargarRecordatorios();
});

// CONSULTAR RECORDATORIOS
async function cargarRecordatorios() {
    const lista = document.getElementById("listaRecordatorios");

    const { data, error } = await db
        .from("recordatorios")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error("Error al cargar recordatorios:", error);
        lista.innerHTML = "<p>No se pudieron cargar los recordatorios.</p>";
        return;
    }

    lista.innerHTML = "";

    data.forEach(recordatorio => {
        lista.innerHTML += `
            <div class="elemento">
                <h3>${escapar(recordatorio.nombre)}</h3>
                <p>Fecha: ${escapar(recordatorio.fecha)}</p>
                <button type="button" onclick="eliminarRegistro('recordatorios', ${recordatorio.id})">
                    Eliminar
                </button>
            </div>
        `;
    });

    document.getElementById("totalRecordatorios").textContent = data.length;
}

// ============================
// ELIMINAR REGISTROS
// ============================

async function eliminarRegistro(tabla, id) {
    const confirmar = confirm("¿Seguro que deseas eliminar este registro?");

    if (!confirmar) return;

    const { error } = await db
        .from(tabla)
        .delete()
        .eq("id", id);

    if (error) {
        console.error("Error al eliminar:", error);
        alert("No se pudo eliminar: " + error.message);
        return;
    }

    alert("Registro eliminado correctamente.");

    await cargarTodo();
}

// INICIAR APLICACIÓN
comprobarSesion();
