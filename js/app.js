
const db = window.supabaseClient;

let usuarioActual = null;

const loginSeccion = document.getElementById("loginSeccion");
const panelSeccion = document.getElementById("panelSeccion");
const loginMensaje = document.getElementById("loginMensaje");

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
        loginMensaje.textContent = "No se pudo iniciar sesión: " + error.message;
        return;
    }

    usuarioActual = data.user;
    mostrarPanel();
});

async function comprobarSesion() {
    const { data, error } = await db.auth.getSession();

    if (error) {
        loginMensaje.textContent = error.message;
        return;
    }

    if (data.session) {
        usuarioActual = data.session.user;
        mostrarPanel();
    }
}

function mostrarPanel() {
    loginSeccion.classList.add("oculto");
    panelSeccion.classList.remove("oculto");
    cargarTodo();
}

document.getElementById("btnCerrarSesion").addEventListener("click", async function() {
    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    usuarioActual = null;
    panelSeccion.classList.add("oculto");
    loginSeccion.classList.remove("oculto");
    loginMensaje.textContent = "";
});

document.querySelectorAll("nav button").forEach(function(boton) {
    boton.addEventListener("click", function() {
        document.querySelectorAll(".contenido").forEach(function(seccion) {
            seccion.classList.add("oculto");
        });

        document.getElementById(boton.dataset.seccion).classList.remove("oculto");
    });
});

async function cargarTodo() {
    await cargarMaterias();
    await cargarActividades();
    await cargarRecordatorios();
}

document.getElementById("materiaForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = document.getElementById("nombreMateria").value.trim();
    const docente = document.getElementById("docenteMateria").value.trim();

    const { error } = await db.from("materias").insert({
        nombre: nombre,
        docente: docente
    });

    if (error) {
        alert("Error al guardar materia: " + error.message);
        return;
    }

    this.reset();
    cargarTodo();
});

async function cargarMaterias() {
    const { data, error } = await db.from("materias")
        .select("*")
        .order("id");

    if (error) {
        alert("Error al cargar materias: " + error.message);
        return;
    }

    const lista = document.getElementById("listaMaterias");
    const select = document.getElementById("materiaActividad");

    lista.innerHTML = "";
    select.innerHTML = '<option value="">Selecciona una materia</option>';

    data.forEach(function(materia) {
        lista.innerHTML += `
            <div class="item">
                <span><strong>${escapar(materia.nombre)}</strong> - ${escapar(materia.docente || "Sin docente")}</span>
                <button onclick="eliminarRegistro('materias', ${materia.id})">Eliminar</button>
            </div>
        `;

        select.innerHTML += `
            <option value="${materia.id}">${escapar(materia.nombre)}</option>
        `;
    });

    document.getElementById("totalMaterias").textContent = data.length;
}

document.getElementById("actividadForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = document.getElementById("nombreActividad").value.trim();
    const fecha = document.getElementById("fechaActividad").value;
    const materia_id = document.getElementById("materiaActividad").value;

    const { error } = await db.from("actividades").insert({
        nombre: nombre,
        fecha: fecha,
        materia_id: materia_id
    });

    if (error) {
        alert("Error al guardar actividad: " + error.message);
        return;
    }

    this.reset();
    cargarTodo();
});

async function cargarActividades() {
    const { data, error } = await db.from("actividades")
        .select("*")
        .order("fecha");

    if (error) {
        alert("Error al cargar actividades: " + error.message);
        return;
    }

    const lista = document.getElementById("listaActividades");
    lista.innerHTML = "";

    data.forEach(function(actividad) {
        lista.innerHTML += `
            <div class="item">
                <span>${escapar(actividad.nombre)} - ${escapar(actividad.fecha)}</span>
                <button onclick="eliminarRegistro('actividades', ${actividad.id})">Eliminar</button>
            </div>
        `;
    });

    document.getElementById("totalActividades").textContent = data.length;
}

document.getElementById("recordatorioForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = document.getElementById("nombreRecordatorio").value.trim();
    const fecha = document.getElementById("fechaRecordatorio").value || null;

    const { error } = await db.from("recordatorios").insert({
        nombre: nombre,
        fecha: fecha
    });

    if (error) {
        alert("Error al guardar recordatorio: " + error.message);
        return;
    }

    this.reset();
    cargarTodo();
});

async function cargarRecordatorios() {
    const { data, error } = await db.from("recordatorios")
        .select("*")
        .order("id");

    if (error) {
        alert("Error al cargar recordatorios: " + error.message);
        return;
    }

    const lista = document.getElementById("listaRecordatorios");
    lista.innerHTML = "";

    data.forEach(function(recordatorio) {
        lista.innerHTML += `
            <div class="item">
                <span>${escapar(recordatorio.nombre)} - ${escapar(recordatorio.fecha || "Sin fecha")}</span>
                <button onclick="eliminarRegistro('recordatorios', ${recordatorio.id})">Eliminar</button>
            </div>
        `;
    });

    document.getElementById("totalRecordatorios").textContent = data.length;
}

async function eliminarRegistro(tabla, id) {
    if (!confirm("¿Deseas eliminar este registro?")) {
        return;
    }

    const { error } = await db.from(tabla)
        .delete()
        .eq("id", id);

    if (error) {
        alert("Error al eliminar: " + error.message);
        return;
    }

    cargarTodo();
}

function escapar(valor) {
    return String(valor).replace(/[&<>"']/g, function(caracter) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[caracter];
    });
}

comprobarSesion();
