// CORINTIOS - Lógica del módulo turnos (crear, editar, eliminar).

(function () {
  const CLAVE_TURNOS = "corintios_turnos";
  const CLAVE_EMPLEADOS = "corintios_empleados";

  const form = document.getElementById("formTurno");
  const inputId = document.getElementById("turnoId");
  const selectEmpleado = document.getElementById("turnoEmpleado");
  const inputFecha = document.getElementById("turnoFecha");
  const inputHoraInicio = document.getElementById("turnoHoraInicio");
  const inputHoraFin = document.getElementById("turnoHoraFin");
  const horasCalculadas = document.getElementById("turnoHorasCalculadas");
  const notaMedianoche = document.getElementById("turnoNotaMedianoche");
  const btnGuardar = document.getElementById("btnGuardarTurno");
  const btnLimpiar = document.getElementById("btnLimpiarTurno");
  const mensaje = document.getElementById("mensajeTurno");
  const lista = document.getElementById("listaTurnos");

  function leer(clave) {
    try { return JSON.parse(localStorage.getItem(clave)) || []; }
    catch (e) { return []; }
  }

  function guardar(clave, valor) {
    localStorage.setItem(clave, JSON.stringify(valor));
  }

  function generarId() {
    return "tur_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  }

  function escapar(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function calcularHoras(horaInicio, horaFin) {
    if (!horaInicio || !horaFin) return { horas: 0, cruzaMedianoche: false };
    const [hiH, hiM] = horaInicio.split(":").map(Number);
    const [hfH, hfM] = horaFin.split(":").map(Number);
    let minutosInicio = hiH * 60 + hiM;
    let minutosFin = hfH * 60 + hfM;
    let cruza = false;
    if (minutosFin <= minutosInicio) {
      minutosFin += 24 * 60;
      cruza = true;
    }
    return { horas: (minutosFin - minutosInicio) / 60, cruzaMedianoche: cruza };
  }

  function cargarEmpleados() {
    const empleados = leer(CLAVE_EMPLEADOS);
    const valorPrevio = selectEmpleado.value;
    selectEmpleado.innerHTML = `<option value="">— Selecciona un empleado —</option>`;
    if (empleados.length === 0) {
      selectEmpleado.innerHTML = `<option value="">(Sin empleados registrados)</option>`;
      return;
    }
    empleados.forEach((emp) => {
      const opt = document.createElement("option");
      opt.value = emp.id;
      opt.textContent = `${emp.nombre} — ${emp.documento}`;
      selectEmpleado.appendChild(opt);
    });
    if (valorPrevio) selectEmpleado.value = valorPrevio;
  }

  function actualizarCalculo() {
    const { horas, cruzaMedianoche } = calcularHoras(inputHoraInicio.value, inputHoraFin.value);
    if (horas > 0) {
      horasCalculadas.textContent = horas.toFixed(2) + " h";
      horasCalculadas.classList.add("activo");
    } else {
      horasCalculadas.textContent = "—";
      horasCalculadas.classList.remove("activo");
    }
    notaMedianoche.textContent = cruzaMedianoche
      ? "El turno cruza medianoche: cuenta como horas del día siguiente." : "";
  }

  inputHoraInicio.addEventListener("input", actualizarCalculo);
  inputHoraFin.addEventListener("input", actualizarCalculo);

  function renderizarLista() {
    const turnos = leer(CLAVE_TURNOS);
    const empleados = leer(CLAVE_EMPLEADOS);
    const mapaEmp = {};
    empleados.forEach((e) => (mapaEmp[e.id] = e));

    if (turnos.length === 0) {
      lista.innerHTML = `<p class="vacio">Aún no hay turnos registrados.</p>`;
      return;
    }

    const ordenados = [...turnos].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

    const filas = ordenados.map((t) => {
      const emp = mapaEmp[t.empleadoId];
      const nombreEmp = emp ? emp.nombre : "(empleado eliminado)";
      const doc = emp ? emp.documento : "—";
      const nota = t.cruzaMedianoche ? `<span class="etiqueta-nocturno">nocturno</span>` : "";
      return `
        <tr>
          <td>${escapar(t.fecha)}</td>
          <td>${escapar(nombreEmp)}<br><small>${escapar(doc)}</small></td>
          <td>${t.horaInicio}</td>
          <td>${t.horaFin} ${nota}</td>
          <td class="num">${Number(t.horas).toFixed(2)} h</td>
          <td>
            <button class="btn-editar" data-id="${t.id}">Editar</button>
            <button class="btn-eliminar" data-id="${t.id}">Eliminar</button>
          </td>
        </tr>
      `;
    }).join("");

    lista.innerHTML = `
      <table class="tabla">
        <thead>
          <tr>
            <th>Fecha</th><th>Empleado</th><th>Inicio</th><th>Fin</th>
            <th>Horas</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    `;

    lista.querySelectorAll(".btn-editar").forEach((btn) => {
      btn.addEventListener("click", () => cargarParaEditar(btn.dataset.id));
    });
    lista.querySelectorAll(".btn-eliminar").forEach((btn) => {
      btn.addEventListener("click", () => eliminarTurno(btn.dataset.id));
    });
  }

  function cargarParaEditar(id) {
    const turnos = leer(CLAVE_TURNOS);
    const t = turnos.find((x) => x.id === id);
    if (!t) return;

    cargarEmpleados();
    inputId.value = t.id;
    selectEmpleado.value = t.empleadoId;
    inputFecha.value = t.fecha;
    inputHoraInicio.value = t.horaInicio;
    inputHoraFin.value = t.horaFin;
    actualizarCalculo();

    btnGuardar.textContent = "Actualizar turno";
    btnGuardar.style.background = "#27ae60";
    mensaje.textContent = "Editando turno. Modifica los datos y guarda.";
    mensaje.className = "mensaje mensaje-ok";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function eliminarTurno(id) {
    if (!confirm("¿Eliminar este turno?")) return;
    guardar(CLAVE_TURNOS, leer(CLAVE_TURNOS).filter((t) => t.id !== id));
    renderizarLista();
    mostrarMensaje("Turno eliminado.", "ok");
    if (inputId.value === id) limpiarFormulario();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const idActual = inputId.value;
    const empleadoId = selectEmpleado.value;
    const fecha = inputFecha.value;
    const horaInicio = inputHoraInicio.value;
    const horaFin = inputHoraFin.value;

    if (!empleadoId) return mostrarMensaje("Selecciona un empleado.", "error");
    if (!fecha) return mostrarMensaje("Falta la fecha del turno.", "error");
    if (!horaInicio || !horaFin) return mostrarMensaje("Faltan las horas.", "error");
    if (horaInicio === horaFin) return mostrarMensaje("La hora de inicio y fin no pueden ser iguales.", "error");

    const { horas, cruzaMedianoche } = calcularHoras(horaInicio, horaFin);
    if (horas <= 0) return mostrarMensaje("Las horas calculadas no son válidas.", "error");
    if (horas > 16 && !confirm(`El turno tiene ${horas.toFixed(2)} h, ¿es correcto?`)) return;

    const turnos = leer(CLAVE_TURNOS);

    if (turnos.some((t) =>
      t.id !== idActual &&
      t.empleadoId === empleadoId &&
      t.fecha === fecha &&
      t.horaInicio === horaInicio
    )) {
      return mostrarMensaje("Ese turno ya está registrado.", "error");
    }

    if (idActual) {
      const index = turnos.findIndex((t) => t.id === idActual);
      if (index !== -1) {
        turnos[index] = {
          ...turnos[index],
          empleadoId, fecha, horaInicio, horaFin, horas, cruzaMedianoche
        };
        guardar(CLAVE_TURNOS, turnos);
        renderizarLista();
        limpiarFormulario();
        mostrarMensaje("Turno actualizado correctamente.", "ok");
      }
    } else {
      const nuevo = {
        id: generarId(), empleadoId, fecha, horaInicio, horaFin,
        horas, cruzaMedianoche, fechaRegistro: new Date().toISOString()
      };
      turnos.push(nuevo);
      guardar(CLAVE_TURNOS, turnos);
      renderizarLista();
      limpiarFormulario();
      mostrarMensaje("Turno guardado correctamente.", "ok");
    }
  });

  btnLimpiar.addEventListener("click", limpiarFormulario);

  function limpiarFormulario() {
    form.reset();
    inputId.value = "";
    horasCalculadas.textContent = "—";
    horasCalculadas.classList.remove("activo");
    notaMedianoche.textContent = "";
    mensaje.textContent = "";
    mensaje.className = "mensaje";
    btnGuardar.textContent = "Guardar turno";
    btnGuardar.style.background = "";
    selectEmpleado.focus();
  }

  function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = "mensaje " + (tipo === "ok" ? "mensaje-ok" : "mensaje-error");
    setTimeout(() => {
      mensaje.textContent = "";
      mensaje.className = "mensaje";
    }, 4000);
  }

  cargarEmpleados();
  renderizarLista();
})();