// CORINTIOS - Lógica del módulo empleados.
// Guarda en localStorage bajo la clave "corintios_empleados".

(function () {
  const CLAVE = "corintios_empleados";

  const form = document.getElementById("formEmpleado");
  const inputNombre = document.getElementById("empNombre");
  const inputDocumento = document.getElementById("empDocumento");
  const inputCargo = document.getElementById("empCargo");
  const inputSalarioHora = document.getElementById("empSalarioHora");
  const btnLimpiar = document.getElementById("btnLimpiarEmpleado");
  const mensaje = document.getElementById("mensajeEmpleado");
  const lista = document.getElementById("listaEmpleados");

  // ----- Utilidades de almacenamiento -----
  function leerEmpleados() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE)) || [];
    } catch (e) {
      return [];
    }
  }

  function guardarEmpleados(empleados) {
    localStorage.setItem(CLAVE, JSON.stringify(empleados));
  }

  function generarId() {
    return "emp_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  }

  // ----- Render del listado -----
  function renderizarLista() {
    const empleados = leerEmpleados();
    if (empleados.length === 0) {
      lista.innerHTML = `<p class="vacio">Aún no hay empleados registrados.</p>`;
      return;
    }

    const filas = empleados.map((e) => `
      <tr>
        <td>${escapar(e.nombre)}</td>
        <td>${escapar(e.documento)}</td>
        <td>${escapar(e.cargo || "—")}</td>
        <td>${e.salarioHora ? "$" + Number(e.salarioHora).toFixed(2) : "—"}</td>
        <td>
          <button class="btn-eliminar" data-id="${e.id}">Eliminar</button>
        </td>
      </tr>
    `).join("");

    lista.innerHTML = `
      <table class="tabla">
        <thead>
          <tr>
            <th>Nombre</th><th>Documento</th><th>Cargo</th><th>Salario/hora</th><th></th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    `;

    lista.querySelectorAll(".btn-eliminar").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        if (!confirm("¿Eliminar este empleado?")) return;
        const nuevos = leerEmpleados().filter((e) => e.id !== id);
        guardarEmpleados(nuevos);
        renderizarLista();
        mostrarMensaje("Empleado eliminado.", "ok");
      });
    });
  }

  // ----- Formulario -----
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = inputNombre.value.trim();
    const documento = inputDocumento.value.trim();

    if (!nombre || !documento) {
      mostrarMensaje("Nombre y documento son obligatorios.", "error");
      return;
    }

    const empleados = leerEmpleados();
    if (empleados.some((emp) => emp.documento === documento)) {
      mostrarMensaje("Ya existe un empleado con ese documento.", "error");
      return;
    }

    const nuevo = {
      id: generarId(),
      nombre,
      documento,
      cargo: inputCargo.value.trim(),
      salarioHora: inputSalarioHora.value ? Number(inputSalarioHora.value) : 0,
      fechaCreacion: new Date().toISOString()
    };

    empleados.push(nuevo);
    guardarEmpleados(empleados);
    renderizarLista();
    limpiarFormulario();
    mostrarMensaje("Empleado guardado correctamente.", "ok");
  });

  btnLimpiar.addEventListener("click", limpiarFormulario);

  function limpiarFormulario() {
    form.reset();
    mensaje.textContent = "";
    inputNombre.focus();
  }

  function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = "mensaje " + (tipo === "ok" ? "mensaje-ok" : "mensaje-error");
    setTimeout(() => {
      mensaje.textContent = "";
      mensaje.className = "mensaje";
    }, 3000);
  }

  function escapar(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ----- Inicio -----
  renderizarLista();
})();