/* ============================================
   AGENDA PERSONAL - ARCHIVO 3 DE 3: script.js
   Aquí está el comportamiento: qué pasa al tocar cada botón.
   ============================================ */

/* ---- 1. DATOS ----
   Las tareas se guardan así, agrupadas por fecha:
   {
     "2026-12-06": [ {id:123, text:"Estudiar", time:"10:00", done:false}, ... ],
     "2026-12-07": [ ... ]
   }
*/
var KEY = 'agenda-v1';   // nombre con el que se guarda en el navegador
var data = {};           // aquí vive toda la información en memoria

// Al abrir la página, intenta leer lo guardado antes.
// try/catch evita que la página se rompa si el navegador no deja leer.
try {
  data = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
} catch (e) {
  data = {};
}

// Guarda 'data' en el navegador (localStorage) convertida a texto con JSON.stringify
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
}

/* ---- 2. FECHAS ----
   k(fecha) convierte una fecha en texto "2026-12-06" para usarla como clave */
function k(d) {
  return d.getFullYear() + '-' +
         String(d.getMonth() + 1).padStart(2, '0') + '-' +   // meses empiezan en 0, por eso +1
         String(d.getDate()).padStart(2, '0');               // padStart añade el 0 ("6" -> "06")
}

var cur = new Date();       // "cur" = el día que estás viendo (empieza en hoy)
cur.setHours(12, 0, 0, 0);  // mediodía, para evitar problemas con cambios de hora

// Atajo: $('id') es lo mismo que document.getElementById('id')
var $ = function (id) { return document.getElementById(id); };

// Devuelve la lista de tareas del día actual (y la crea vacía si no existe)
function tasks() {
  return data[k(cur)] || (data[k(cur)] = []);
}

/* ---- 3. DIBUJAR LA PANTALLA ----
   render() se llama cada vez que algo cambia. Borra la lista y la vuelve a pintar. */
function render() {
  // Copia de las tareas ordenada por hora (las que no tienen hora van al final)
  var t = tasks().slice().sort(function (a, b) {
    return (a.time || '99:99').localeCompare(b.time || '99:99') || a.id - b.id;
  });
  var todayK = k(new Date());   // fecha de hoy en texto

  // Título con la fecha en español, ej: "domingo, 6 de diciembre"
  $('title').textContent = cur.toLocaleDateString('es-ES',
    { weekday: 'long', day: 'numeric', month: 'long' });

  // Oculta "Ir a hoy" si ya estás en hoy
  $('today').style.visibility = (k(cur) === todayK) ? 'hidden' : 'visible';

  // Progreso: cuenta las tareas hechas y calcula el porcentaje
  var hechas = t.filter(function (x) { return x.done; }).length;
  $('count').textContent = hechas + ' de ' + t.length + ' completadas';
  var p = t.length ? Math.round(hechas / t.length * 100) : 0;
  $('pct').textContent = p + '%';
  $('fill').style.width = p + '%';   // la barra verde crece según el porcentaje

  // Vacía la lista y la reconstruye
  var lista = $('list');
  lista.innerHTML = '';
  if (!t.length) {
    lista.innerHTML = '<div class="empty">Nada planeado para este día.</div>';
  }

  // Por cada tarea, crea su tarjeta
  t.forEach(function (x) {
    var fila = document.createElement('div');
    fila.className = 'item' + (x.done ? ' done' : '');   // si está hecha, añade clase "done"

    // Círculo para completar
    var chk = document.createElement('button');
    chk.className = 'chk';
    chk.textContent = x.done ? '✓' : '';
    chk.onclick = function () {   // al tocar: invierte hecha/no hecha, guarda y repinta
      x.done = !x.done;
      save();
      render();
    };

    // Texto de la tarea (y la hora si tiene)
    var txt = document.createElement('div');
    txt.className = 'txt';
    txt.textContent = x.text;   // textContent es seguro: no ejecuta código escrito por el usuario
    if (x.time) {
      var hora = document.createElement('span');
      hora.className = 'time';
      hora.textContent = x.time;
      txt.appendChild(hora);
    }

    // Botón borrar
    var del = document.createElement('button');
    del.className = 'del';
    del.textContent = '×';
    del.onclick = function () {
      // Se queda con todas las tareas MENOS esta
      data[k(cur)] = tasks().filter(function (y) { return y !== x; });
      save();
      render();
    };

    // Junta las piezas en la fila y la añade a la lista
    fila.appendChild(chk);
    fila.appendChild(txt);
    fila.appendChild(del);
    lista.appendChild(fila);
  });

  // Muestra "Pasar pendientes a hoy" solo si el día es pasado y hay pendientes
  var hayPendientes = k(cur) < todayK && tasks().some(function (x) { return !x.done; });
  $('move').style.display = hayPendientes ? 'block' : 'none';
}

/* ---- 4. AÑADIR TAREA ---- */
function add() {
  var v = $('new').value.trim();      // trim quita espacios sobrantes
  if (!v) return;                     // si está vacío, no hace nada
  tasks().push({
    id: Date.now(),                   // número único basado en la hora actual
    text: v,
    time: $('newTime').value,         // puede quedar vacío
    done: false
  });
  $('new').value = '';                // limpia los campos
  $('newTime').value = '';
  save();
  render();
  $('new').focus();                   // deja el cursor listo para otra tarea
}

/* ---- 5. BOTONES: qué hace cada uno al tocarlo ---- */
$('addBtn').onclick = add;
$('new').onkeydown = function (e) { if (e.key === 'Enter') add(); };   // Enter también añade

$('prev').onclick = function () { cur.setDate(cur.getDate() - 1); render(); };   // día anterior
$('next').onclick = function () { cur.setDate(cur.getDate() + 1); render(); };   // día siguiente

$('today').onclick = function (e) {
  e.preventDefault();                 // evita que el enlace recargue la página
  cur = new Date();
  cur.setHours(12, 0, 0, 0);
  render();
};

// Mueve las pendientes de un día pasado a hoy
$('move').onclick = function () {
  var pendientes = tasks().filter(function (x) { return !x.done; });
  var hoy = k(new Date());
  data[k(cur)] = tasks().filter(function (x) { return x.done; });   // el día pasado conserva solo las hechas
  data[hoy] = (data[hoy] || []).concat(pendientes);                 // concat une las listas
  cur = new Date();
  cur.setHours(12, 0, 0, 0);
  save();
  render();
};

/* ---- 6. ARRANQUE ---- */
render();   // dibuja la pantalla por primera vez
