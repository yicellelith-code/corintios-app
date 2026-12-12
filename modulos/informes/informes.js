// CORINTIOS - Lógica del módulo informes (Solo visualización).
// Lee "corintios_turnos" y "corintios_empleados" y presenta dos reportes.
// Regla: un turno pertenece al mes según su fecha de inicio.

(function () {
  const CLAVE_TURNOS = "corintios_turnos";
  const CLAVE_EMPLEADOS = "corintios_empleados";

  const tabs = document.querySelectorAll(".tab");
  const panelRango = document.getElementById("panelRango");
  const panelMensual = document.getElementById("panelMensual");

  const formRango = document.getElementById("formInformeRango");
  const selectEmpleado = document.getElementById("infEmpleado");
  const fechaInicio = document.getElementById("infFechaInicio");
  const fechaFin = document.getElementById("infFechaFin");
  const btnLimpiarRango = document.getElementById("btnLimpiarRango");
  const resultadoRango = document.getElementById("resultadoRango");
  const mensajeRango = document.getElementById("mensajeRango");

  const formMensual = document.getElementById("formInformeMensual");
  const selectMes = document.getElementById("infMes");
  const inputAnio = document.getElementById("infAnio");
  const btnLimpiarMensual = document.getElementById("btnLimpiarMensual");
  const resultadoMensual = document.getElementById("resultadoMensual");
  const mensajeMensual = document.getElementById("mensajeMensual");

  // ----- Utilidades -----
  function leer(clave) {
    try { return JSON.parse(localStorage.getItem(clave)) || []; }
    catch (e) { return []; }
  }
  function escapar(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio",
                 "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

  // ----- Pestañas -----
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("activo"));
      tab.classList.add("activo");
      panelRango.classList.toggle("activo", tab.dataset.tab === "rango");
      panelMensual.classList.toggle("activo", tab.dataset.tab === "mensual");
    });
  });

  // ----- Cargar empleados en el select del rango -----
  function cargarEmpleados() {
    const empleados = leer(CLAVE_EMPLEADOS);
    selectEmpleado.innerHTML = `<option value="">— Todos los empleados —</option>`;
    empleados.forEach((emp) => {
      const opt = document.createElement("option");
      opt.value = emp.id;
      opt.textContent = `${emp.nombre} — ${emp.documento}`;
      selectEmpleado.appendChild(opt);
    });
  }

  // ----- Informe por rango -----
  formRango.addEventListener("submit", (e) => {
    e.preventDefault();
    const empleadoId = selectEmpleado.value;
    const desde = fechaInicio.value;
    const hasta = fechaFin.value;

    if (!desde || !hasta) return msgRango("Completa ambas fechas.", "error");
    if (desde > hasta) return msgRango("La fecha de inicio no puede ser mayor que la final.", "error");

    const turnos = leer(CLAVE_TURNOS).filter((t) => {
      if (t.fecha < desde || t.fecha > hasta) return false;
      if (empleadoId && t.empleadoId !== empleadoId) return false;
      return true;
    });

    renderizarRango(turnos, desde, hasta, empleadoId);
  });

  function renderizarRango(turnos, desde, hasta, empleadoId) {
    if (turnos.length === 0) {
      resultadoRango.innerHTML = `<p class="vacio">No hay turnos en ese rango.</p>`;
      return;
    }

    const empleados = leer(CLAVE_EMPLEADOS);
    const mapaEmp = {};
    empleados.forEach((e) => (mapaEmp[e.id] = e));

    turnos.sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1;
      return a.horaInicio < b.horaInicio ? -1 : 1;
    });

    const filas = turnos.map((t) => {
      const emp = mapaEmp[t.empleadoId];
      const nombreEmp = emp ? emp.nombre : "(empleado eliminado)";
      const nocturno = t.cruzaMedianoche ? `<span class="etiqueta-nocturno">nocturno</span>` : "";
      return `
        <tr>
          <td>${escapar(t.fecha)}</td>
          <td>${escapar(nombreEmp)}</td>
          <td>${t.horaInicio}</td>
          <td>${t.horaFin} ${nocturno}</td>
          <td class="num">${Number(t.horas).toFixed(2)} h</td>
        </tr>
      `;
    }).join("");

    const totalHoras = turnos.reduce((acc, t) => acc + Number(t.horas), 0);
    const etiquetaFiltro = empleadoId && mapaEmp[empleadoId]
      ? `Empleado: <strong>${escapar(mapaEmp[empleadoId].nombre)}</strong> — `
      : "Todos los empleados — ";

    resultadoRango.innerHTML = `
      <div class="resumen-informe">
        ${etiquetaFiltro}
        Del <strong>${escapar(desde)}</strong> al <strong>${escapar(hasta)}</strong> —
        <strong>${turnos.length}</strong> turno(s) — Total: <strong>${totalHoras.toFixed(2)} h</strong>
      </div>
      <table class="tabla">
        <thead>
          <tr>
            <th>Fecha</th><th>Empleado</th><th>Inicio</th><th>Fin</th><th>Horas</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align:right;font-weight:600">Total</td>
            <td class="num" style="font-weight:700">${totalHoras.toFixed(2)} h</td>
          </tr>
        </tfoot>
      </table>
    `;
  }

  // ----- Informe mensual general -----
  formMensual.addEventListener("submit", (e) => {
    e.preventDefault();
    const mes = Number(selectMes.value);
    const anio = Number(inputAnio.value);

    if (!anio || anio < 2020 || anio > 2100) {
      return msgMensual("Ingresa un año válido.", "error");
    }

    const prefijo = `${anio}-${String(mes).padStart(2, "0")}`;
    const turnosMes = leer(CLAVE_TURNOS).filter((t) => t.fecha.startsWith(prefijo));

    renderizarMensual(turnosMes, mes, anio);
  });

  function renderizarMensual(turnos, mes, anio) {
    const nombreMes = MESES[mes - 1];
    if (turnos.length === 0) {
      resultadoMensual.innerHTML = `<p class="vacio">No hay turnos registrados en ${nombreMes} ${anio}.</p>`;
      return;
    }

    const empleados = leer(CLAVE_EMPLEADOS);
    const mapaEmp = {};
    empleados.forEach((e) => (mapaEmp[e.id] = e));

    const grupos = {};
    turnos.forEach((t) => {
      const id = t.empleadoId;
      if (!grupos[id]) {
        grupos[id] = {
          empleadoId: id,
          nombre: mapaEmp[id] ? mapaEmp[id].nombre : "(empleado eliminado)",
          documento: mapaEmp[id] ? mapaEmp[id].documento : "—",
          salarioHora: mapaEmp[id] ? Number(mapaEmp[id].salarioHora || 0) : 0,
          turnos: 0, horas: 0, nocturnos: 0
        };
      }
      grupos[id].turnos += 1;
      grupos[id].horas += Number(t.horas);
      if (t.cruzaMedianoche) grupos[id].nocturnos += 1;
    });

    const listaGrupos = Object.values(grupos).sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es")
    );

    const filas = listaGrupos.map((g) => {
      const pago = g.salarioHora > 0 ? `$${(g.horas * g.salarioHora).toFixed(2)}` : "—";
      return `
        <tr>
          <td>${escapar(g.nombre)}<br><small>${escapar(g.documento)}</small></td>
          <td class="num">${g.turnos}</td>
          <td class="num">${g.nocturnos}</td>
          <td class="num">${g.horas.toFixed(2)} h</td>
          <td class="num">${pago}</td>
        </tr>
      `;
    }).join("");

    const totales = listaGrupos.reduce((acc, g) => {
      acc.turnos += g.turnos;
      acc.horas += g.horas;
      acc.nocturnos += g.nocturnos;
      if (g.salarioHora > 0) acc.pago += g.horas * g.salarioHora;
      return acc;
    }, { turnos: 0, horas: 0, nocturnos: 0, pago: 0 });

    resultadoMensual.innerHTML = `
      <div class="resumen-informe">
        Informe general de <strong>${nombreMes} ${anio}</strong> —
        <strong>${listaGrupos.length}</strong> empleado(s) —
        Total: <strong>${totales.horas.toFixed(2)} h</strong> en
        <strong>${totales.turnos}</strong> turno(s)
      </div>
      <table class="tabla">
        <thead>
          <tr>
            <th>Empleado</th>
            <th class="num">Turnos</th>
            <th class="num">Nocturnos</th>
            <th class="num">Horas</th>
            <th class="num">Pago estimado</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
        <tfoot>
          <tr>
            <td style="font-weight:600">Total general</td>
            <td class="num" style="font-weight:700">${totales.turnos}</td>
            <td class="num" style="font-weight:700">${totales.nocturnos}</td>
            <td class="num" style="font-weight:700">${totales.horas.toFixed(2)} h</td>
            <td class="num" style="font-weight:700">${totales.pago > 0 ? "$" + totales.pago.toFixed(2) : "—"}</td>
          </tr>
        </tfoot>
      </table>
      <p class="nota-pie">El pago estimado se calcula solo para empleados con salario/hora definido.
      Un turno pertenece al mes según su fecha de inicio.</p>
    `;
  }

  // ----- Mensajes y Limpieza -----
  function msgRango(texto, tipo) {
    mensajeRango.textContent = texto;
    mensajeRango.className = "mensaje " + (tipo === "ok" ? "mensaje-ok" : "mensaje-error");
    setTimeout(() => { mensajeRango.textContent = ""; mensajeRango.className = "mensaje"; }, 3500);
  }
  function msgMensual(texto, tipo) {
    mensajeMensual.textContent = texto;
    mensajeMensual.className = "mensaje " + (tipo === "ok" ? "mensaje-ok" : "mensaje-error");
    setTimeout(() => { mensajeMensual.textContent = ""; mensajeMensual.className = "mensaje"; }, 3500);
  }

  btnLimpiarRango.addEventListener("click", () => {
    selectEmpleado.value = "";
    fechaInicio.value = "";
    fechaFin.value = "";
    resultadoRango.innerHTML = "";
    mensajeRango.textContent = "";
  });
  btnLimpiarMensual.addEventListener("click", () => {
    const hoy = new Date();
    selectMes.value = String(hoy.getMonth() + 1);
    inputAnio.value = hoy.getFullYear();
    resultadoMensual.innerHTML = "";
    mensajeMensual.textContent = "";
  });

  // ----- Inicio -----
  cargarEmpleados();
  const hoy = new Date();
  selectMes.value = String(hoy.getMonth() + 1);
  inputAnio.value = hoy.getFullYear();
})();