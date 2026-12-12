// CORINTIOS - Tablero de módulos habilitados.

const MODULOS_HABILITADOS = [
  "empleados",
  "turnos",
  "informes",
  "exportaciones", // <-- Nuevo módulo agregado
  "respaldo"
];

const MODULOS_INFO = {
  empleados:     { titulo: "Empleados",     archivo: "modulos/empleados/empleados.html",           icono: "👤" },
  turnos:        { titulo: "Turnos",        archivo: "modulos/turnos/turnos.html",                 icono: "🕒" },
  informes:      { titulo: "Informes",      archivo: "modulos/informes/informes.html",             icono: "📊" },
  exportaciones: { titulo: "Exportaciones", archivo: "modulos/exportaciones/exportaciones.html",   icono: "📥" },
  respaldo:      { titulo: "Respaldo",      archivo: "modulos/respaldo/respaldo.html",             icono: "💾" },
  nomina:        { titulo: "Nómina",        archivo: "modulos/nomina/nomina.html",                 icono: "💰" }
};