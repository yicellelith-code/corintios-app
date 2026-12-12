// CORINTIOS - Arranque de la aplicación.
// Lee config.js, arma el menú y carga el HTML/JS de cada módulo.

(function () {
  const pantallaLogin = document.getElementById("pantallaLogin");
  const app = document.getElementById("app");
  const inputPassword = document.getElementById("inputPassword");
  const btnEntrar = document.getElementById("btnEntrar");
  const loginError = document.getElementById("loginError");
  const btnSalir = document.getElementById("btnSalir");
  const menuLateral = document.getElementById("menuLateral");
  const contenidoPrincipal = document.getElementById("contenidoPrincipal");

  // ----- Login -----
  btnEntrar.addEventListener("click", entrar);
  inputPassword.addEventListener("keydown", (e) => {
    if (e.key === "Enter") entrar();
  });

  function entrar() {
    const valor = inputPassword.value.trim();
    if (!valor) {
      loginError.textContent = "Ingresa la contraseña.";
      return;
    }
    if (iniciarSesion(valor)) {
      loginError.textContent = "";
      inputPassword.value = "";
      pantallaLogin.style.display = "none";
      app.classList.remove("app-oculto");
      construirMenu();
    } else {
      loginError.textContent = "Contraseña incorrecta.";
      inputPassword.value = "";
      inputPassword.focus();
    }
  }

  // ----- Salir -----
  btnSalir.addEventListener("click", () => {
    app.classList.add("app-oculto");
    pantallaLogin.style.display = "flex";
    inputPassword.focus();
  });

  // ----- Menú dinámico -----
  function construirMenu() {
    menuLateral.innerHTML = "";
    if (typeof MODULOS_HABILITADOS === "undefined") {
      menuLateral.innerHTML = "<p style='padding:12px;color:#c0392b'>No se cargó config.js</p>";
      return;
    }

    MODULOS_HABILITADOS.forEach((nombre) => {
      const info = MODULOS_INFO[nombre];
      if (!info) return;

      const enlace = document.createElement("a");
      enlace.href = "#";
      enlace.dataset.modulo = nombre;
      enlace.textContent = `${info.icono}  ${info.titulo}`;

      enlace.addEventListener("click", (e) => {
        e.preventDefault();
        menuLateral.querySelectorAll("a").forEach(a => a.classList.remove("activo"));
        enlace.classList.add("activo");
        cargarModulo(nombre, info);
      });

      menuLateral.appendChild(enlace);
    });
  }

  // ----- Carga de módulos (HTML + JS) -----
  async function cargarModulo(nombre, info) {
    contenidoPrincipal.innerHTML = "<p>Cargando…</p>";
    try {
      const respuesta = await fetch(info.archivo);
      if (!respuesta.ok) throw new Error("No se encontró " + info.archivo);
      const html = await respuesta.text();
      contenidoPrincipal.innerHTML = html;

      // Ejecutar el JS del módulo (una sola vez por sesión)
      const jsRuta = info.archivo.replace(/\.html$/, ".js");
      if (!document.querySelector(`script[data-modulo="${nombre}"]`)) {
        const script = document.createElement("script");
        script.src = jsRuta;
        script.dataset.modulo = nombre;
        document.body.appendChild(script);
      }
    } catch (err) {
      contenidoPrincipal.innerHTML = `
        <div class="bienvenida">
          <h3>${info.icono} ${info.titulo}</h3>
          <p style="color:#c0392b">No se pudo cargar el módulo.</p>
          <p><small>${err.message}</small></p>
          <p>Si abriste el archivo con doble clic (file://), el navegador bloquea <code>fetch()</code>.
          Abre el proyecto con un servidor local: en VS Code instala la extensión
          <strong>Live Server</strong> y haz clic en "Go Live".</p>
        </div>
      `;
    }
  }
})();