// CORINTIOS - Lógica del módulo de exportaciones (Con pago y moneda).

(function () {
  const CLAVE_TURNOS = "corintios_turnos";
  const CLAVE_EMPLEADOS = "corintios_empleados";

  const expEmpleado = document.getElementById("expEmpleado");
  const expFechaInicio = document.getElementById("expFechaInicio");
  const expFechaFin = document.getElementById("expFechaFin");
  const expMes = document.getElementById("expMes");
  const expAnio = document.getElementById("expAnio");

  const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

  const hoy = new Date();
  expMes.value = String(hoy.getMonth() + 1);
  expAnio.value = hoy.getFullYear();
  expFechaInicio.value = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().split('T')[0];
  expFechaFin.value = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).toISOString().split('T')[0];

  function leer(clave) {
    try { return JSON.parse(localStorage.getItem(clave)) || []; }
    catch (e) { return []; }
  }

  function formatoMoneda(valor) {
    const num = Number(valor) || 0;
    return "$ " + num.toLocaleString("es-CO", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function cargarEmpleados() {
    const empleados = leer(CLAVE_EMPLEADOS);
    expEmpleado.innerHTML = `<option value="">— Todos los empleados —</option>`;
    empleados.forEach((emp) => {
      const opt = document.createElement("option");
      opt.value = emp.id;
      opt.textContent = `${emp.nombre} — ${emp.documento}`;
      expEmpleado.appendChild(opt);
    });
  }

  // ==========================================
  // 1. INFORME POR RANGO (Excel y PDF)
  // ==========================================
  document.getElementById("btnExpExcelRango").addEventListener("click", () => {
    const empleadoId = expEmpleado.value;
    const desde = expFechaInicio.value;
    const hasta = expFechaFin.value;
    if (!desde || !hasta) return alert("Selecciona ambas fechas.");

    const turnos = leer(CLAVE_TURNOS).filter(t => {
      if (t.fecha < desde || t.fecha > hasta) return false;
      if (empleadoId && t.empleadoId !== empleadoId) return false;
      return true;
    });
    
    const empleados = leer(CLAVE_EMPLEADOS);
    if (turnos.length === 0) return alert("No hay datos en ese rango.");

    const datosExcel = turnos.map(t => {
      const emp = empleados.find(e => e.id === t.empleadoId);
      const salario = emp ? Number(emp.salarioHora || 0) : 0;
      const pago = Number(t.horas) * salario;
      return {
        "Fecha": t.fecha,
        "Empleado": emp ? emp.nombre : "Eliminado",
        "Documento": emp ? emp.documento : "—",
        "Inicio": t.horaInicio,
        "Fin": t.horaFin,
        "Horas": Number(t.horas),
        "Valor Turno": pago
      };
    });

    descargarExcel(datosExcel, `Informe_Rango_${desde}_al_${hasta}`, "Turnos");
  });

  document.getElementById("btnExpPdfRango").addEventListener("click", () => {
    const empleadoId = expEmpleado.value;
    const desde = expFechaInicio.value;
    const hasta = expFechaFin.value;
    if (!desde || !hasta) return alert("Selecciona ambas fechas.");

    const turnos = leer(CLAVE_TURNOS).filter(t => {
      if (t.fecha < desde || t.fecha > hasta) return false;
      if (empleadoId && t.empleadoId !== empleadoId) return false;
      return true;
    });
    
    const empleados = leer(CLAVE_EMPLEADOS);
    if (turnos.length === 0) return alert("No hay datos en ese rango.");

    let totalHoras = 0;
    let totalPago = 0;

    let filasHtml = turnos.map(t => {
      const emp = empleados.find(e => e.id === t.empleadoId);
      const salario = emp ? Number(emp.salarioHora || 0) : 0;
      const pago = Number(t.horas) * salario;
      totalHoras += Number(t.horas);
      totalPago += pago;

      return `
        <tr>
          <td>${t.fecha}</td>
          <td>${emp ? emp.nombre : "Eliminado"}</td>
          <td>${t.horaInicio}</td>
          <td>${t.horaFin}</td>
          <td style="text-align:right">${Number(t.horas).toFixed(2)} h</td>
          <td style="text-align:right">${salario > 0 ? formatoMoneda(pago) : "—"}</td>
        </tr>
      `;
    }).join("");

    let nombreFiltro = "Todos los empleados";
    if (empleadoId) {
      const empSel = empleados.find(e => e.id === empleadoId);
      if (empSel) nombreFiltro = `Empleado: ${empSel.nombre}`;
    }

    const html = generarPlantillaPDF("Informe de Turnos por Rango", `${nombreFiltro} | Desde ${desde} hasta ${hasta}`, `
      <table class="tabla-pdf">
        <thead>
          <tr>
            <th>Fecha</th><th>Empleado</th><th>Inicio</th><th>Fin</th>
            <th style="text-align:right">Horas</th><th style="text-align:right">Valor Turno</th>
          </tr>
        </thead>
        <tbody>${filasHtml}</tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align:right; font-weight:bold;">Total:</td>
            <td style="text-align:right; font-weight:bold;">${totalHoras.toFixed(2)} h</td>
            <td style="text-align:right; font-weight:bold;">${totalPago > 0 ? formatoMoneda(totalPago) : "—"}</td>
          </tr>
        </tfoot>
      </table>
    `);
    imprimirPDF(html);
  });

  // ==========================================
  // 2. INFORME MENSUAL (Excel y PDF)
  // ==========================================
  function obtenerDatosMensual() {
    const mes = Number(expMes.value);
    const anio = Number(expAnio.value);
    const prefijo = `${anio}-${String(mes).padStart(2, "0")}`;
    const turnosMes = leer(CLAVE_TURNOS).filter(t => t.fecha.startsWith(prefijo));
    const empleados = leer(CLAVE_EMPLEADOS);
    
    const grupos = {};
    turnosMes.forEach(t => {
      if (!grupos[t.empleadoId]) {
        const emp = empleados.find(e => e.id === t.empleadoId);
        grupos[t.empleadoId] = {
          nombre: emp ? emp.nombre : "Eliminado",
          documento: emp ? emp.documento : "—",
          salarioHora: emp ? Number(emp.salarioHora || 0) : 0,
          turnos: 0, horas: 0, nocturnos: 0
        };
      }
      grupos[t.empleadoId].turnos++;
      grupos[t.empleadoId].horas += Number(t.horas);
      if (t.cruzaMedianoche) grupos[t.empleadoId].nocturnos++;
    });
    return { mes, anio, nombreMes: MESES[mes-1], grupos: Object.values(grupos) };
  }

  document.getElementById("btnExpExcelMensual").addEventListener("click", () => {
    const data = obtenerDatosMensual();
    if (data.grupos.length === 0) return alert("No hay datos para este mes.");
    
    const datosExcel = data.grupos.map(g => {
      const pago = g.horas * g.salarioHora;
      return {
        "Empleado": g.nombre,
        "Documento": g.documento,
        "Total Turnos": g.turnos,
        "Turnos Nocturnos": g.nocturnos,
        "Total Horas": Number(g.horas),
        "Pago Estimado": g.salarioHora > 0 ? pago : "—"
      };
    });
    
    descargarExcel(datosExcel, `Informe_Mensual_${data.nombreMes}_${data.anio}`, "Resumen");
  });

  document.getElementById("btnExpPdfMensual").addEventListener("click", () => {
    const data = obtenerDatosMensual();
    if (data.grupos.length === 0) return alert("No hay datos para este mes.");

    let totalH = 0, totalT = 0, totalPago = 0;
    let filasHtml = data.grupos.map(g => {
      const pago = g.horas * g.salarioHora;
      totalH += g.horas; totalT += g.turnos; totalPago += pago;
      
      return `
        <tr>
          <td>${g.nombre}<br><small>${g.documento}</small></td>
          <td style="text-align:center">${g.turnos}</td>
          <td style="text-align:center">${g.nocturnos}</td>
          <td style="text-align:right">${g.horas.toFixed(2)} h</td>
          <td style="text-align:right">${g.salarioHora > 0 ? formatoMoneda(pago) : "—"}</td>
        </tr>
      `;
    }).join("");

    const html = generarPlantillaPDF(`Informe Mensual General`, `Mes de ${data.nombreMes} de ${data.anio}`, `
      <table class="tabla-pdf">
        <thead>
          <tr>
            <th>Empleado</th>
            <th style="text-align:center">Turnos</th>
            <th style="text-align:center">Nocturnos</th>
            <th style="text-align:right">Horas</th>
            <th style="text-align:right">Pago Estimado</th>
          </tr>
        </thead>
        <tbody>${filasHtml}</tbody>
        <tfoot>
          <tr>
            <td style="font-weight:bold;">Total General</td>
            <td style="text-align:center; font-weight:bold;">${totalT}</td>
            <td></td>
            <td style="text-align:right; font-weight:bold;">${totalH.toFixed(2)} h</td>
            <td style="text-align:right; font-weight:bold;">${totalPago > 0 ? formatoMoneda(totalPago) : "—"}</td>
          </tr>
        </tfoot>
      </table>
    `);
    imprimirPDF(html);
  });

  // ==========================================
  // 3. BASE DE DATOS COMPLETA (NUEVO)
  // ==========================================
  document.getElementById("btnExpBaseCompleta").addEventListener("click", () => {
    if (typeof XLSX === "undefined") return alert("Error: La librería Excel no está cargada.");

    const empleados = leer(CLAVE_EMPLEADOS);
    const turnos = leer(CLAVE_TURNOS);

    if (empleados.length === 0 && turnos.length === 0) return alert("No hay datos para exportar todavía.");

    const datosEmp = empleados.map(e => ({
      "id": e.id, "nombre": e.nombre, "documento": e.documento,
      "cargo": e.cargo, "salarioHora": e.salarioHora, "fechaCreacion": e.fechaCreacion
    }));
    const hojaEmp = XLSX.utils.json_to_sheet(datosEmp);

    const datosTur = turnos.map(t => ({
      "id": t.id, "empleadoId": t.empleadoId, "fecha": t.fecha,
      "horaInicio": t.horaInicio, "horaFin": t.horaFin, "horas": t.horas,
      "cruzaMedianoche": t.cruzaMedianoche, "fechaRegistro": t.fechaRegistro
    }));
    const hojaTur = XLSX.utils.json_to_sheet(datosTur);

    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hojaEmp, "Empleados");
    XLSX.utils.book_append_sheet(libro, hojaTur, "Turnos");

    XLSX.writeFile(libro, `CORINTIOS_BaseDatos_${new Date().toISOString().split('T')[0]}.xlsx`);
  });

  // ==========================================
  // FUNCIONES MAESTRAS
  // ==========================================
  function descargarExcel(datos, nombreArchivo, nombreHoja) {
    if (typeof XLSX === "undefined") return alert("Error: La librería Excel no se ha cargado.");
    const hoja = XLSX.utils.json_to_sheet(datos);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, nombreHoja);
    XLSX.writeFile(libro, `${nombreArchivo}.xlsx`);
  }

  function generarPlantillaPDF(titulo, subtitulo, contenidoTabla) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${titulo}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #333; margin: 40px; }
          h1 { text-align: center; color: #1f3a5f; margin-bottom: 5px; }
          h2 { text-align: center; font-size: 14px; color: #666; font-weight: normal; margin-top: 0; margin-bottom: 30px; }
          .tabla-pdf { width: 100%; border-collapse: collapse; font-size: 13px; }
          .tabla-pdf th, .tabla-pdf td { border: 1px solid #ccc; padding: 8px; }
          .tabla-pdf th { background-color: #eaf1fa; color: #1f3a5f; text-align: left; }
          .tabla-pdf tfoot td { background-color: #f9f9f9; border-top: 2px solid #999; }
          @media print { @page { margin: 15mm; } }
        </style>
      </head>
      <body>
        <h1>CORINTIOS</h1>
        <h2>${titulo}<br><small>${subtitulo}</small></h2>
        ${contenidoTabla}
        <div style="text-align: center; margin-top: 40px; font-size: 11px; color: #999;">Generado automáticamente por el sistema CORINTIOS.</div>
      </body>
      </html>
    `;
  }

  function imprimirPDF(htmlString) {
    const ventana = window.open('', '_blank');
    ventana.document.write(htmlString);
    ventana.document.close();
    ventana.focus();
    setTimeout(() => { ventana.print(); }, 500);
  }

  cargarEmpleados();
})();