
const db = window.supabaseClient;

let usuarioActual = null;

const loginSeccion = document.getElementById("loginSeccion");
const panelSeccion = document.getElementById("panelSeccion");
const loginMensaje = document.getElementById("loginMensaje");

function obtenerElemento(id) {
    const elemento = document.getElementById(id);

    if (!elemento) {
        console.error("No se encontró el elemento:", id);
    }

    return elemento;
}

obtenerElemento("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const correo = obtenerElemento("correo").value.trim();
    const contrasena = obtenerElemento("contrasena").value;

    loginMensaje.textContent = "Iniciando sesión...";

    const { data, error } = await db.auth.signInWithPassword({
        email: correo,
        password: contrasena
    });

    if (error) {
        loginMensaje.textContent = "Error: " + error.message;
        console.error("Error de inicio de sesión:", error);
        return;
    }

    usuarioActual = data.user;
    mostrarPanel();
});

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

function mostrarPanel() {
    loginSeccion.classList.add("oculto");
    panelSeccion.classList.remove("oculto");
    cargarTodo();
}

obtenerElemento("btnCerrarSesion").addEventListener("click", async function() {
    const { error } = await db.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    usuarioActual = null;
    panelSeccion.classList.add("oculto");
    loginSeccion.classList.remove("oculto");
});

document.querySelectorAll("nav button").forEach(function(boton) {
    boton.addEventListener("click", function() {
        document.querySelectorAll(".contenido").forEach(function(seccion) {
            seccion.classList.add("oculto");
        });

        obtenerElemento(boton.dataset.seccion).classList.remove("oculto");
    });
});

async function cargarTodo() {
    await cargarMaterias();
    await cargarActividades();
    await cargarRecordatorios();
}

obtenerElemento("materiaForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = obtenerElemento("nombreMateria").value.trim();
    const docente = obtenerElemento("docenteMateria").value.trim();

    const { error } = await db.from("materias").insert({
        nombre: nombre,
        docente: docente
    });

    if (error) {
        alert(error.message);
        return;
    }

    this.reset();
    cargarTodo();
});

async function cargarMaterias() {
    const { data, error } = await db.from("materias").select("*").order("id");

    if (error) {
        console.error(error);
        return;
    }

    const lista = obtenerElemento("listaMaterias");
    const select = obtenerElemento("materiaActividad");

    lista.innerHTML = "";
    select.innerHTML = '<option value="">Selecciona una materia</option>';

    data.forEach(function(materia) {
        lista.innerHTML += `
            <div class="item">
                <span>${escapar(materia.nombre)} - ${escapar(materia.docente || "Sin docente")}</span>
                <button onclick="eliminarRegistro('materias', ${materia.id})">Eliminar</button>
            </div>
        `;

        select.innerHTML += `
            <option value="${materia.id}">${escapar(materia.nombre)}</option>
        `;
    });

    obtenerElemento("totalMaterias").textContent = data.length;
}

obtenerElemento("actividadForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = obtenerElemento("nombreActividad").value.trim();
    const fecha = obtenerElemento("fechaActividad").value;
    const materia_id = obtenerElemento("materiaActividad").value;

    const { error } = await db.from("actividades").insert({
        nombre: nombre,
        fecha: fecha,
        materia_id: materia_id
    });

    if (error) {
        alert(error.message);
        return;
    }

    this.reset();
    cargarTodo();
});

async function cargarActividades() {
    const { data, error } = await db.from("actividades").select("*").order("fecha");

    if (error) {
        console.error(error);
        return;
    }

    const lista = obtenerElemento("listaActividades");
    lista.innerHTML = "";

    data.forEach(function(actividad) {
        lista.innerHTML += `
            <div class="item">
                <span>${escapar(actividad.nombre)} - ${escapar(actividad.fecha)}</span>
                <button onclick="eliminarRegistro('actividades', ${actividad.id})">Eliminar</button>
            </div>
        `;
    });

    obtenerElemento("totalActividades").textContent = data.length;
}

obtenerElemento("recordatorioForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const nombre = obtenerElemento("nombreRecordatorio").value.trim();
    const fecha = obtenerElemento("fechaRecordatorio").value || null;

    const { error } = await db.from("recordatorios").insert({
        nombre: nombre,
        fecha: fecha
    });

    if (error) {
        alert(error.message);
        return;
    }

    this.reset();
    cargarTodo();
});

async function cargarRecordatorios() {
    const { data, error } = await db.from("recordatorios").select("*").order("id");

    if (error) {
        console.error(error);
        return;
    }

    const lista = obtenerElemento("listaRecordatorios");
    lista.innerHTML = "";

    data.forEach(function(recordatorio) {
        lista.innerHTML += `
            <div class="item">
                <span>${escapar(recordatorio.nombre)} - ${escapar(recordatorio.fecha || "Sin fecha")}</span>
                <button onclick="eliminarRegistro('recordatorios', ${recordatorio.id})">Eliminar</button>
            </div>
        `;
    });

    obtenerElemento("totalRecordatorios").textContent = data.length;
}

async function eliminarRegistro(tabla, id) {
    if (!confirm("¿Deseas eliminar este registro?")) return;

    const { error } = await db.from(tabla).delete().eq("id", id);

    if (error) {
        alert(error.message);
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
