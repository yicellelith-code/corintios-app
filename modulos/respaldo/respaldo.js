// CORINTIOS - Lógica del módulo respaldo.
// - Descargar: genera "corintios_respaldo_AAAA-MM-DD_HHMM.json" con todas las
//   claves "corintios_*" del localStorage.
// - Cargar: valida "app": "CORINTIOS" y "version", y permite Reemplazar o
//   Combinar (sin duplicar por id).
// - El bloque de importación se habilita solo cuando el archivo es válido.

(function () {
  const PREFIJO = "corintios_";
  const APP = "CORINTIOS";
  const VERSION_ACTUAL = 1;

  // Elementos
  const resumenRespaldo = document.getElementById("resumenRespaldo");
  const btnDescargar = document.getElementById("btnDescargar");
  const mensajeDescarga = document.getElementById("mensajeDescarga");

  const archivoRespaldo = document.getElementById("archivoRespaldo");
  const infoArchivo = document.getElementById("infoArchivo");
  const opcionesImportar = document.getElementById("opcionesImportar");
  const btnImportar = document.getElementById("btnImportar");
  const btnCancelarImportar = document.getElementById("btnCancelarImportar");
  const mensajeImportar = document.getElementById("mensajeImportar");

  const btnBorrarTodo = document.getElementById("btnBorrarTodo");
  const mensajeBorrar = document.getElementById("mensajeBorrar");

  let archivoCargado = null; // { app, version, fecha_respaldo, datos }

  // ----- Utilidades -----
  function leer(clave) {
    try { return JSON.parse(localStorage.getItem(clave)) || []; }
    catch (e) { return []; }
  }

  function recolectarDatos() {
    const datos = {};
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i);
      if (clave && clave.startsWith(PREFIJO)) {
        try { datos[clave] = JSON.parse(localStorage.getItem(clave)); }
        catch (e) { datos[clave] = null; }
      }
    }
    return datos;
  }

  function resumenTexto(datos) {
    const partes = [];
    Object.entries(datos).forEach(([clave, valor]) => {
      if (Array.isArray(valor)) {
        partes.push(`${clave.replace(PREFIJO, "")}: ${valor.length}`);
      }
    });
    return partes.length ? partes.join(" · ") : "Sin datos registrados aún";
  }

  function actualizarResumen() {
    const datos = recolectarDatos();
    resumenRespaldo.innerHTML = `
      <strong>Contenido actual:</strong> ${resumenTexto(datos) || "—"}
    `;
  }

  function descargarJSON(objeto, nombreArchivo) {
    const blob = new Blob([JSON.stringify(objeto, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function fechaParaArchivo() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function mostrarMsg(el, texto, tipo) {
    el.textContent = texto;
    el.className = "mensaje " + (tipo === "ok" ? "mensaje-ok" : "mensaje-error");
    setTimeout(() => { el.textContent = ""; el.className = "mensaje"; }, 5000);
  }

  // Habilita/deshabilita el bloque de importación
  function habilitarImportacion(habilitar) {
    opcionesImportar.disabled = !habilitar;
    btnImportar.disabled = !habilitar;
    btnCancelarImportar.disabled = !habilitar;
  }

  // ----- Descargar -----
  btnDescargar.addEventListener("click", () => {
    const datos = recolectarDatos();
    if (Object.keys(datos).length === 0) {
      mostrarMsg(mensajeDescarga, "No hay datos para respaldar todavía.", "error");
      return;
    }

    const paquete = {
      app: APP,
      version: VERSION_ACTUAL,
      fecha_respaldo: new Date().toISOString(),
      datos: datos
    };

    const nombre = `corintios_respaldo_${fechaParaArchivo()}.json`;
    descargarJSON(paquete, nombre);
    mostrarMsg(mensajeDescarga, `Respaldo descargado: ${nombre}`, "ok");
  });

  // ----- Cargar -----
  archivoRespaldo.addEventListener("change", (e) => {
    const file = e.target.files[0];
    archivoCargado = null;
    habilitarImportacion(false);
    infoArchivo.innerHTML = "";

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      infoArchivo.innerHTML = `<span class="texto-error">Debe ser un archivo .json</span>`;
      return;
    }

    const lector = new FileReader();
    lector.onload = (ev) => {
      let contenido;
      try {
        contenido = JSON.parse(ev.target.result);
      } catch (err) {
        infoArchivo.innerHTML = `<span class="texto-error">El archivo no es un JSON válido.</span>`;
        return;
      }

      // Validaciones
      if (!contenido || contenido.app !== APP) {
        infoArchivo.innerHTML = `<span class="texto-error">
          El archivo no es un respaldo de CORINTIOS.</span>`;
        return;
      }
      if (typeof contenido.version !== "number") {
        infoArchivo.innerHTML = `<span class="texto-error">
          El archivo no tiene versión válida.</span>`;
        return;
      }
      if (contenido.version > VERSION_ACTUAL) {
        infoArchivo.innerHTML = `<span class="texto-error">
          El archivo es de una versión más nueva (v${contenido.version}) y no puede cargarse.</span>`;
        return;
      }
      if (!contenido.datos || typeof contenido.datos !== "object") {
        infoArchivo.innerHTML = `<span class="texto-error">
          El archivo no contiene la sección "datos".</span>`;
        return;
      }

      archivoCargado = contenido;
      habilitarImportacion(true);

      const fecha = contenido.fecha_respaldo
        ? new Date(contenido.fecha_respaldo).toLocaleString("es")
        : "desconocida";

      infoArchivo.innerHTML = `
        <div class="caja-valida">
          ✅ <strong>Archivo válido de CORINTIOS</strong><br>
          Generado el: ${fecha} · Versión: v${contenido.version}<br>
          Contenido: ${resumenTexto(contenido.datos) || "—"}
        </div>
      `;
    };

    lector.onerror = () => {
      infoArchivo.innerHTML = `<span class="texto-error">No se pudo leer el archivo.</span>`;
    };

    lector.readAsText(file);
  });

  btnCancelarImportar.addEventListener("click", () => {
    archivoCargado = null;
    archivoRespaldo.value = "";
    infoArchivo.innerHTML = "";
    habilitarImportacion(false);
    mensajeImportar.textContent = "";
  });

  // ----- Importar -----
  btnImportar.addEventListener("click", () => {
    if (!archivoCargado) return;
    const modo = document.querySelector('input[name="modoImportar"]:checked').value;

    try {
      if (modo === "reemplazar") {
        if (!confirm("Esto borrará los datos actuales de este navegador y dejará los del archivo. ¿Continuar?")) return;
        reemplazarDatos(archivoCargado.datos);
        mostrarMsg(mensajeImportar, "Datos reemplazados correctamente. Recargando…", "ok");
      } else {
        const resumen = combinarDatos(archivoCargado.datos);
        mostrarMsg(
          mensajeImportar,
          `Datos combinados. Agregados: ${resumen.agregados} · Omitidos por duplicado: ${resumen.omitidos}. Recargando…`,
          "ok"
        );
      }

      archivoCargado = null;
      archivoRespaldo.value = "";
      infoArchivo.innerHTML = "";
      habilitarImportacion(false);

      setTimeout(() => { window.location.reload(); }, 1200);

    } catch (err) {
      mostrarMsg(mensajeImportar, "Error al importar: " + err.message, "error");
    }
  });

  // Reemplazar: borra todas las claves "corintios_*" y escribe las del archivo
  function reemplazarDatos(datos) {
    const aBorrar = [];
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i);
      if (clave && clave.startsWith(PREFIJO)) aBorrar.push(clave);
    }
    aBorrar.forEach((c) => localStorage.removeItem(c));

    Object.entries(datos).forEach(([clave, valor]) => {
      if (!clave.startsWith(PREFIJO)) return;
      localStorage.setItem(clave, JSON.stringify(valor));
    });
  }

  // Combinar: por cada clave, une por id sin duplicar
  function combinarDatos(datos) {
    let agregados = 0;
    let omitidos = 0;

    Object.entries(datos).forEach(([clave, valorEntrante]) => {
      if (!clave.startsWith(PREFIJO)) return;
      if (!Array.isArray(valorEntrante)) {
        if (localStorage.getItem(clave) === null) {
          localStorage.setItem(clave, JSON.stringify(valorEntrante));
          agregados++;
        } else {
          omitidos++;
        }
        return;
      }

      const existentes = leer(clave);
      const idsExistentes = new Set(existentes.map((r) => r.id));
      let localesAgregados = 0;
      let localesOmitidos = 0;

      valorEntrante.forEach((registro) => {
        const id = registro && registro.id;
        if (!id) { localesOmitidos++; return; }
        if (idsExistentes.has(id)) {
          localesOmitidos++;
        } else {
          existentes.push(registro);
          idsExistentes.add(id);
          localesAgregados++;
        }
      });

      localStorage.setItem(clave, JSON.stringify(existentes));
      agregados += localesAgregados;
      omitidos += localesOmitidos;
    });

    return { agregados, omitidos };
  }

  // ----- Borrar todo -----
  btnBorrarTodo.addEventListener("click", () => {
    if (!confirm("Esto borrará TODOS los datos de CORINTIOS en este navegador. ¿Continuar?")) return;
    if (!confirm("¿Estás totalmente seguro/a? Esta acción no se puede deshacer.")) return;

    const aBorrar = [];
    for (let i = 0; i < localStorage.length; i++) {
      const clave = localStorage.key(i);
      if (clave && clave.startsWith(PREFIJO)) aBorrar.push(clave);
    }
    aBorrar.forEach((c) => localStorage.removeItem(c));
    actualizarResumen();
    mostrarMsg(mensajeBorrar, "Datos eliminados. Puedes cargar un respaldo si necesitas recuperarlos.", "ok");
  });

  // ----- Inicio -----
  actualizarResumen();
  habilitarImportacion(false);
})();