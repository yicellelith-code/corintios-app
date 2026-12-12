// CORINTIOS - Verificación de la contraseña de entrada al sitio.
// Por ahora la contraseña está en texto plano para desarrollo.
// Al final se cifrará con StatiCrypt antes de publicar en GitHub Pages.

const PASSWORD_SITIO = "corintios2026";   // Cámbiala cuando quieras (solo desarrollo)

function iniciarSesion(ingresada) {
  return ingresada === PASSWORD_SITIO;
}