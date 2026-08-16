# Decero · Gestor de la agencia

Sistema interno de **Decero Agencia Creativa**. Lleva las cuatro áreas del
negocio en un solo lugar, con los datos en la nube para que varias personas
trabajen a la vez desde distintos dispositivos y todos vean lo mismo al
instante.

| Área | Qué controla |
|---|---|
| 🎁 **Arreglos, detalles y regalos** | Pedidos por ocasión, piezas, dedicatoria, delivery |
| 👕 **Camisas** | Full print, DTF, sublimación parcial y vinil, por género y talla |
| ☕ **Sublimación** | Tazas, llaveros, filtros, gorras, termos… cobrado por unidad |
| 📱 **Redes sociales** | Clientes con plan mensual, día de corte, entregables y cobros |

Además: 📇 clientes, 🗑️ pérdidas y pruebas, 📊 estadísticas, 🎯 metas con su
historial, 📅 calendario, 🏆 logros, 📝 notas, 📋 listas personales, 💬 chat,
💲 tarifario y 📜 log de cambios.

Todo en **tema claro u oscuro**, con los colores de la marca (amarillo `#FFEE00`,
negro y blanco).

---

## ✅ Estado: en producción

| | |
|---|---|
| **Aplicación** | <https://robertsrf.github.io/decero/> |
| **Repositorio** | <https://github.com/Robertsrf/decero> |
| **Base de datos** | Supabase · organización `Decero` · proyecto `decero` (`us-east-1`) |

**Códigos de acceso:** `7825` Super Admin · `1409` Leandro
→ Conviene cambiarlos (ver [Cambiar un código](DESPLIEGUE.md#cambiar-un-código-de-acceso)).

Para publicar cambios: `git add . && git commit -m "..." && git push`.
GitHub Pages se actualiza solo en 1-2 minutos.

---

> 📋 **¿Hay que reinstalarlo o montar otro entorno?** Está todo en
> **[DESPLIEGUE.md](DESPLIEGUE.md)**: cada clic de Supabase y GitHub, cómo
> cambiar códigos, cómo agregar personas y qué hacer si algo falla. Lo de abajo
> es el resumen.

---

## Puesta en marcha (una sola vez)

### 1. Crear el proyecto en Supabase

1. Entra a <https://supabase.com> y crea una cuenta gratis.
2. **New project**. Ponle un nombre (ej. `decero`), elige una contraseña para la
   base de datos (guárdala) y la región más cercana. Espera ~2 minutos.

### 2. Crear las tablas

1. En el panel del proyecto: **SQL Editor** → **New query**.
2. Abre `supabase/schema.sql`, copia **todo** su contenido, pégalo y pulsa **Run**.
3. Debe decir *Success*. Eso crea las tablas, los permisos y el tiempo real.

> Se puede volver a ejecutar cuando quieras: no borra datos, solo se asegura de
> que todo esté en su sitio.

### 3. Crear las dos cuentas

Se entra **solo con un código de 4 dígitos**, sin escribir usuario. Cada código
está ligado a una cuenta de Supabase con un correo interno fijo, y la contraseña
real de esa cuenta es **el código seguido de `decero`**.

En Supabase: **Authentication** → **Users** → **Add user** → **Create new user**,
marcando **Auto Confirm User**:

| Persona | Email (exacto) | Contraseña (exacta) | Código para entrar |
|---|---|---|---|
| **Super Admin** | `admin@decero.app` | `7825decero` | **7825** |
| **Leandro** | `leandro@decero.app` | `1409decero` | **1409** |

> Los correos son internos: no tienen que existir de verdad, nadie recibe nada
> en ellos. Lo único que se escribe al entrar es el código de 4 dígitos.

**⚠️ Cambia estos códigos por unos que solo ustedes sepan.** Están escritos aquí
porque hay que crear las cuentas con ellos; en cuanto el sistema esté andando,
cámbialos (ver *¿Cómo cambio un código?* más abajo).

**Roles y qué puede hacer cada uno**

Los usuarios se administran desde la propia aplicación, en **👤 Usuarios**
(pestaña visible solo para administradores). No hay que tocar código ni entrar
a Supabase para dar de alta o de baja a alguien.

| | Super Admin | Administrador | Editor | Solo lectura |
|---|:---:|:---:|:---:|:---:|
| Trabajo diario (pedidos, redes, clientes, pérdidas) | ✅ | ✅ | ✅ | ❌ |
| Fijar metas y ver el 📜 log | ✅ | ✅ | ❌ | ❌ |
| Configurar columnas y tarifario | ✅ | ✅ | ❌ | ❌ |
| **Gestionar usuarios** (alta, edición, códigos, baja) | ✅ | ✅ | ❌ | ❌ |
| Importar respaldo y **borrar todo** | ✅ | ❌ | ❌ | ❌ |
| Crear o modificar otro **Super Admin** | ✅ | ❌ | ❌ | ❌ |

Reparto actual: **Super Admin** es superadmin y **Leandro** es administrador.

> Siempre debe quedar al menos un Super Admin activo: la base de datos impide
> borrarlo o degradarlo si es el último. Nadie puede eliminar su propia cuenta
> ni quitarse a sí mismo el acceso de administrador.

### 4. Pegar las credenciales en la app

1. En Supabase: **Project Settings** (engranaje) → **API**.
2. Copia el **Project URL** y la clave **anon public**.
3. Abre `js/config.js` y reemplaza los dos valores:

```js
export const SUPABASE_URL = "https://xxxxx.supabase.co";  // tu Project URL
export const SUPABASE_ANON_KEY = "eyJhbGc...";            // tu anon public key
```

> La `anon key` es segura de dejar en el código: está pensada para eso. La
> seguridad real la dan las cuentas y las políticas del paso 2. **Nunca** pongas
> aquí la clave `service_role` / `sb_secret_…`.

### 5. Publicar en internet

Es HTML, CSS y JavaScript sin compilar, así que se publica como sitio estático
gratis. **Importante: tiene que servirse por HTTP.** Si abres `index.html` con
doble clic (`file://`), el navegador bloquea los módulos y la página queda en
blanco.

**Opción A · GitHub Pages**

1. Sube esta carpeta a un repositorio de GitHub.
2. En el repo: **Settings** → **Pages** → Source: `main` / carpeta `/root` → **Save**.
3. En 1-2 minutos te da una URL tipo `https://tuusuario.github.io/decero/`.

**Opción B · Netlify**

Entra a <https://app.netlify.com/drop> y arrastra la carpeta completa.

**Para probar en tu computadora** (con Node instalado):

```bash
npx serve .
```

y abre la dirección que te muestre.

---

## Cómo se usa

### Los tres tableros de producción

🎁 Arreglos, 👕 Camisas y ☕ Sublimación funcionan igual: cada pedido es una
tarjeta que avanza por columnas (**Pedido → … → Entregado**). Se mueve
arrastrándola o con las flechas **◀ ▶**.

- Las **columnas se configuran** con «⚙️ Columnas»: agregar, renombrar,
  reordenar y cambiar de color. Renombrar no mueve nada de sitio.
- La **última columna** es la de «entregado»: es la que cuentan las metas y la
  que dispara el aviso a todo el equipo.
- Cada tarjeta lleva **abonos**: el inicial y los que se registren después con 💰.
- Filtros de **⚠️ Deben / ✔ Pagados** y buscador por cliente.

### 📱 Redes sociales

Funciona por **mensualidad**, no por pedido suelto. De cada cliente se guarda su
plan, el monto mensual, el **día de corte**, qué redes se le manejan y cuántas
piezas de contenido se comprometió al mes.

Después, mes a mes, se registra la **mensualidad**: cuánto se cobró, si ya está
pagada y **qué se entregó de verdad** (posts, reels, historias, diseños,
videos). Eso es lo que alimenta las estadísticas y las metas de contenido.

La tarjeta avisa con «🗓️ Falta generar…» cuando el mes en curso todavía no
tiene mensualidad registrada.

### 🎯 Metas y 🏁 historial

Se miden cinco cosas: arreglos, camisas, piezas sublimadas, contenido de redes
e ingresos. Cada una tiene su objetivo **por semana y por mes** (deja en 0 las
que no quieras ver).

> El contenido de redes solo se mide **por mes**, porque se factura y se entrega
> por mes completo: una meta semanal ahí no significaría nada.

Al cerrar cada período, las metas que estaban vigentes **se congelan**. Por eso
cambiar la meta de hoy no reescribe el pasado.

### Que todo llegue solo, sin recargar

- **Indicador de conexión** (arriba, junto a tu nombre):
  - 🟢 **En vivo**: los cambios de los demás llegan al momento.
  - 🟡 **Reconectando…**: se cayó el canal; mientras tanto la página se refresca
    sola cada 15 segundos y sigue reintentando.
  - 🔴 **Sin conexión**: no hay internet o el servidor no responde.
  - **Clic en el indicador** = actualizar todo ahora mismo.
- Se refresca solo al volver a la pestaña, al recuperar internet y cada minuto.
- **🎉 Aviso de última etapa**: cuando una tarjeta llega a la última columna, a
  todos los que tengan la app abierta les salta una ventanita con el cliente, el
  área y quién la movió. Solo se cierra con la ✕ o con «Entendido».

### 👤 Usuarios

Los administradores dan de alta, editan, cambian el código o eliminan cuentas
desde la pestaña **👤 Usuarios**, sin salir de la aplicación.

- Cada persona entra con un **código de 4 dígitos**. El correo es interno: no
  recibe nada, solo identifica la cuenta (se sugiere solo a partir del nombre).
- **Los códigos no se pueden consultar después, solo cambiar.** Anótalos al
  crearlos. Se guardan cifrados, igual que cualquier contraseña.
- Dos personas no pueden tener el mismo código: el sistema lo rechaza.
- **Desactivar** una cuenta (en vez de eliminarla) le quita el acceso al
  instante pero conserva su rastro en el log. Es lo recomendable cuando alguien
  se va temporalmente.

> Crear y borrar cuentas exige la clave secreta del proyecto, que **no puede
> estar en el navegador**. Por eso esas operaciones las ejecutan funciones
> dentro de la base de datos que comprueban quién las llama; el navegador solo
> las invoca. Aunque alguien manipulase la página, la base de datos rechazaría
> cualquier cosa que no le corresponda.

### 🌙 Tema claro y oscuro

Con el botón 🌙 / ☀️ de la cabecera (o desde ⚙️ Datos). Se recuerda en cada
dispositivo; si nunca se elige, sigue lo que tenga puesto el sistema.

---

## Preguntas frecuentes

**¿Cómo cambio un código?**
En Supabase: **Authentication** → **Users**, abre esa cuenta, **Reset password**
y pon la nueva contraseña = *nuevo código* + `decero`. No hay que tocar el
código de la app.

**¿Cómo agrego una persona más?**
1. Crea su cuenta en Supabase con un correo tipo `nombre@decero.app`.
2. Añádela a la lista `CUENTAS` en `js/auth.js` con su rol (`admin`, `editor` o
   `lectura`).
3. Si es `admin` o `lectura`, súmala también a las listas de `supabase/schema.sql`
   y vuelve a ejecutarlo.

**Hice un cambio y los demás no lo ven hasta recargar.**
Vuelve a ejecutar `supabase/schema.sql`: al final activa el tiempo real de todas
las tablas.

**La página sale en blanco.**
Casi siempre es porque se abrió con doble clic (`file://`). Tiene que servirse
por HTTP (paso 5).

**¿Se pierden los datos si borro esta carpeta?**
No. Todo vive en Supabase. Esta carpeta es solo la pantalla. Aun así, haz de vez
en cuando ⚙️ Datos → **Exportar JSON**.

---

## Estructura del código

```
index.html              Estructura de la página (secciones y ventanas)
css/styles.css          Todos los estilos, con los dos temas
img/                    Logos y fondo de la marca
js/
  config.js             Credenciales de Supabase (las llenas tú)
  supabaseClient.js     Conexión
  auth.js               Cuentas, códigos y roles
  tema.js               Tema claro / oscuro
  utils.js              Dinero, fechas y ayudas de pintado
  state.js              Catálogos del negocio, datos en memoria y cálculos
  metasCalc.js          Metas: períodos, producción y comparación
  api.js                Leer y guardar en Supabase + tiempo real
  sync.js               Mantiene la app al día (reconexión y repaso)
  render.js             Redibuja la pantalla
  main.js               Arranque y pestañas
  ui/                   Una pantalla por archivo
  modales/              Un formulario por archivo
supabase/schema.sql     Script único de base de datos
```
