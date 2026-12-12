// CORINTIOS - Lógica del módulo turnos.
// Calcula horas del turno (incluye cruce de medianoche) y guarda en localStorage
// bajo la clave "corintios_turnos".

(function () {
  const CLAVE_TURNOS = "corintios_turnos";
  const CLAVE_EMPLEADOS = "corintios_empleados";

  const form = document.getElementById("formTurno");
  const selectEmpleado = document.getElementById("turnoEmpleado");
  const inputFecha = document.getElementById("turnoFecha");
  const inputHoraInicio = document.getElementById("turnoHoraInicio");
  const inputHoraFin = document.getElementById("turnoHoraFin");
  const horasCalculadas = document.getElementById("turnoHorasCalculadas");
  const notaMedianoche = document.getElementById("turnoNotaMedianoche");
  const btnLimpiar = document.getElementById("btnLimpiarTurno");
  const mensaje = document.getElementById("mensajeTurno");
  const lista = document.getElementById("listaTurnos");

  // ----- Utilidades de almacenamiento -----
  function leer(clave) {
    try {
      return JSON.parse(localStorage.getItem(clave)) || [];
    } catch (e) {
      return [];
    }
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
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ----- Cálculo de horas con cruce de medianoche -----
  // Recibe strings "HH:MM". Devuelve { horas, cruzaMedianoche }.
  function calcularHoras(horaInicio, horaFin) {
    if (!horaInicio || !horaFin) return { horas: 0, cruzaMedianoche: false };

    const [hiH, hiM] = horaInicio.split(":").map(Number);
    const [hfH, hfM] = horaFin.split(":").map(Number);

    let minutosInicio = hiH * 60 + hiM;
    let minutosFin = hfH * 60 + hfM;
    let cruza = false;

    if (minutosFin <= minutosInicio) {
      // Cruce de medianoche (o mismo horario)
      minutosFin += 24 * 60;
      cruza = true;
    }

    const horas = (minutosFin - minutosInicio) / 60;
    return { horas, cruzaMedianoche: cruza };
  }

  // ----- Cargar empleados en el select -----
  function cargarEmpleados() {
    const empleados = leer(CLAVE_EMPLEADOS);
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
  }

  // ----- Previsualización del cálculo mientras se escribe -----
  function actualizarCalculo() {
    const { horas, cruzaMedianoche } = calcularHoras(
      inputHoraInicio.value,
      inputHoraFin.value
    );

    if (horas > 0) {
      horasCalculadas.textContent = horas.toFixed(2) + " h";
      horasCalculadas.classList.add("activo");
    } else {
      horasCalculadas.textContent = "—";
      horasCalculadas.classList.remove("activo");
    }

    if (cruzaMedianoche) {
      notaMedianoche.textContent = "El turno cruza medianoche: cuenta como horas del día siguiente.";
    } else {
      notaMedianoche.textContent = "";
    }
  }

  inputHoraInicio.addEventListener("input", actualizarCalculo);
  inputHoraFin.addEventListener("input", actualizarCalculo);

  // ----- Render del listado -----
  function renderizarLista() {
    const turnos = leer(CLAVE_TURNOS);
    const empleados = leer(CLAVE_EMPLEADOS);
    const mapaEmp = {};
    empleados.forEach((e) => (mapaEmp[e.id] = e));

    if (turnos.length === 0) {
      lista.innerHTML = `<p class="vacio">Aún no hay turnos registrados.</p>`;
      return;
    }

    // Ordenar por fecha descendente
    const ordenados = [...turnos].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

    const filas = ordenados.map((t) => {
      const emp = mapaEmp[t.empleadoId];
      const nombreEmp = emp ? `${emp.nombre}` : "(empleado eliminado)";
      const doc = emp ? emp.documento : "—";
      const nota = t.cruzaMedianoche
        ? `<span class="etiqueta-nocturno">nocturno</span>`
        : "";
      return `
        <tr>
          <td>${escapar(t.fecha)}</td>
          <td>${escapar(nombreEmp)}<br><small>${escapar(doc)}</small></td>
          <td>${t.horaInicio}</td>
          <td>${t.horaFin} ${nota}</td>
          <td class="num">${Number(t.horas).toFixed(2)} h</td>
          <td>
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
            <th>Horas</th><th></th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    `;

    lista.querySelectorAll(".btn-eliminar").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("¿Eliminar este turno?")) return;
        const id = btn.dataset.id;
        guardar(CLAVE_TURNOS, leer(CLAVE_TURNOS).filter((t) => t.id !== id));
        renderizarLista();
        mostrarMensaje("Turno eliminado.", "ok");
      });
    });
  }

  // ----- Envío del formulario -----
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const empleadoId = selectEmpleado.value;
    const fecha = inputFecha.value;
    const horaInicio = inputHoraInicio.value;
    const horaFin = inputHoraFin.value;

    // Validaciones
    if (!empleadoId) return mostrarMensaje("Selecciona un empleado.", "error");
    if (!fecha) return mostrarMensaje("Falta la fecha del turno.", "error");
    if (!horaInicio || !horaFin) return mostrarMensaje("Faltan las horas.", "error");
    if (horaInicio === horaFin) return mostrarMensaje("La hora de inicio y fin no pueden ser iguales.", "error");

    const { horas, cruzaMedianoche } = calcularHoras(horaInicio, horaFin);
    if (horas <= 0) return mostrarMensaje("Las horas calculadas no son válidas.", "error");
    if (horas > 16) {
      if (!confirm(`El turno tiene ${horas.toFixed(2)} h, ¿es correcto?`)) return;
    }

    const turnos = leer(CLAVE_TURNOS);

    // Evitar duplicados: mismo empleado, fecha y hora de inicio
    if (turnos.some((t) =>
      t.empleadoId === empleadoId &&
      t.fecha === fecha &&
      t.horaInicio === horaInicio
    )) {
      return mostrarMensaje("Ese turno ya está registrado (mismo empleado, fecha y hora de inicio).", "error");
    }

    const nuevo = {
      id: generarId(),
      empleadoId,
      fecha,
      horaInicio,
      horaFin,
      horas,
      cruzaMedianoche,
      fechaRegistro: new Date().toISOString()
    };

    turnos.push(nuevo);
    guardar(CLAVE_TURNOS, turnos);
    renderizarLista();
    limpiarFormulario();
    mostrarMensaje("Turno guardado correctamente.", "ok");
  });

  btnLimpiar.addEventListener("click", limpiarFormulario);

  function limpiarFormulario() {
    inputFecha.value = "";
    inputHoraInicio.value = "";
    inputHoraFin.value = "";
    horasCalculadas.textContent = "—";
    horasCalculadas.classList.remove("activo");
    notaMedianoche.textContent = "";
    mensaje.textContent = "";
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

  // ----- Inicio -----
  cargarEmpleados();
  renderizarLista();
})();