// CORINTIOS - Lógica del módulo empleados (crear, editar, eliminar).

(function () {
  const CLAVE = "corintios_empleados";

  const form = document.getElementById("formEmpleado");
  const inputId = document.getElementById("empId");
  const inputNombre = document.getElementById("empNombre");
  const inputDocumento = document.getElementById("empDocumento");
  const inputCargo = document.getElementById("empCargo");
  const inputSalarioHora = document.getElementById("empSalarioHora");
  const btnGuardar = document.getElementById("btnGuardarEmpleado");
  const btnLimpiar = document.getElementById("btnLimpiarEmpleado");
  const mensaje = document.getElementById("mensajeEmpleado");
  const lista = document.getElementById("listaEmpleados");

  function leerEmpleados() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; }
    catch (e) { return []; }
  }

  function guardarEmpleados(empleados) {
    localStorage.setItem(CLAVE, JSON.stringify(empleados));
  }

  function generarId() {
    return "emp_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  }

  function escapar(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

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
          <button class="btn-editar" data-id="${e.id}">Editar</button>
          <button class="btn-eliminar" data-id="${e.id}">Eliminar</button>
        </td>
      </tr>
    `).join("");

    lista.innerHTML = `
      <table class="tabla">
        <thead>
          <tr>
            <th>Nombre</th><th>Documento</th><th>Cargo</th><th>Salario/hora</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    `;

    lista.querySelectorAll(".btn-editar").forEach((btn) => {
      btn.addEventListener("click", () => cargarParaEditar(btn.dataset.id));
    });

    lista.querySelectorAll(".btn-eliminar").forEach((btn) => {
      btn.addEventListener("click", () => eliminarEmpleado(btn.dataset.id));
    });
  }

  function cargarParaEditar(id) {
    const empleados = leerEmpleados();
    const emp = empleados.find((e) => e.id === id);
    if (!emp) return;

    inputId.value = emp.id;
    inputNombre.value = emp.nombre;
    inputDocumento.value = emp.documento;
    inputCargo.value = emp.cargo || "";
    inputSalarioHora.value = emp.salarioHora || "";

    btnGuardar.textContent = "Actualizar empleado";
    btnGuardar.style.background = "#27ae60";
    mensaje.textContent = `Editando a: ${emp.nombre}`;
    mensaje.className = "mensaje mensaje-ok";

    inputNombre.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function eliminarEmpleado(id) {
    if (!confirm("¿Eliminar este empleado?")) return;
    const nuevos = leerEmpleados().filter((e) => e.id !== id);
    guardarEmpleados(nuevos);
    renderizarLista();
    mostrarMensaje("Empleado eliminado.", "ok");
    if (inputId.value === id) limpiarFormulario();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = inputNombre.value.trim();
    const documento = inputDocumento.value.trim();
    const idActual = inputId.value;

    if (!nombre || !documento) {
      return mostrarMensaje("Nombre y documento son obligatorios.", "error");
    }

    const empleados = leerEmpleados();

    if (empleados.some((emp) => emp.documento === documento && emp.id !== idActual)) {
      return mostrarMensaje("Ya existe otro empleado con ese documento.", "error");
    }

    if (idActual) {
      const index = empleados.findIndex((emp) => emp.id === idActual);
      if (index !== -1) {
        empleados[index] = {
          ...empleados[index],
          nombre,
          documento,
          cargo: inputCargo.value.trim(),
          salarioHora: inputSalarioHora.value ? Number(inputSalarioHora.value) : 0
        };
        guardarEmpleados(empleados);
        renderizarLista();
        limpiarFormulario();
        mostrarMensaje("Empleado actualizado correctamente.", "ok");
      }
    } else {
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
    }
  });

  btnLimpiar.addEventListener("click", limpiarFormulario);

  function limpiarFormulario() {
    form.reset();
    inputId.value = "";
    btnGuardar.textContent = "Guardar empleado";
    btnGuardar.style.background = "";
    mensaje.textContent = "";
    mensaje.className = "mensaje";
    inputNombre.focus();
  }

  function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = "mensaje " + (tipo === "ok" ? "mensaje-ok" : "mensaje-error");
    setTimeout(() => {
      mensaje.textContent = "";
      mensaje.className = "mensaje";
    }, 4000);
  }

  renderizarLista();
})();