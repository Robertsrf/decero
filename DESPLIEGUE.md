# Guía de despliegue · Decero

Todo lo que hay que hacer, en orden, para pasar de esta carpeta a un sistema
funcionando en internet. Son unos 20 minutos la primera vez.

Se hace **una sola vez**. Después, para publicar cambios basta con subirlos a
GitHub (Parte 4).

**Orden obligatorio:** primero Supabase (partes 1 a 3), después GitHub (partes 4
y 5). Si publicas antes de tener las credenciales, la web sale pero no deja
entrar.

---

- [Parte 1 · Crear la base de datos en Supabase](#parte-1--crear-la-base-de-datos-en-supabase)
- [Parte 2 · Crear los dos usuarios](#parte-2--crear-los-dos-usuarios)
- [Parte 3 · Conectar la app con Supabase](#parte-3--conectar-la-app-con-supabase)
- [Parte 4 · Subir el proyecto a GitHub](#parte-4--subir-el-proyecto-a-github)
- [Parte 5 · Publicar con GitHub Pages](#parte-5--publicar-con-github-pages)
- [Parte 6 · Comprobar que todo quedó bien](#parte-6--comprobar-que-todo-quedó-bien)
- [Cómo publicar cambios después](#cómo-publicar-cambios-después)
- [Si algo falla](#si-algo-falla)

---

## Parte 1 · Crear la base de datos en Supabase

### 1.1 · Crear la cuenta y el proyecto

1. Entra a **<https://supabase.com>** y pulsa **Start your project**. Puedes
   registrarte con tu cuenta de GitHub (recomendado: te servirá para la Parte 4).
2. Ya dentro, pulsa **New project**.
3. Rellena:
   - **Name**: `decero`
   - **Database Password**: pulsa **Generate a password** y **guárdala en un
     lugar seguro**. No la vas a necesitar para el día a día, pero es la llave
     maestra de la base de datos y Supabase no te la vuelve a mostrar.
   - **Region**: la más cercana a Venezuela (normalmente *East US (North
     Virginia)*).
   - **Pricing plan**: **Free**. Alcanza de sobra para esto.
4. Pulsa **Create new project** y espera ~2 minutos a que termine de montarse.

### 1.2 · Crear las tablas

1. En el menú lateral izquierdo, entra en **SQL Editor** (icono `>_`).
2. Pulsa **New query**.
3. Abre el archivo `supabase/schema.sql` de esta carpeta con el Bloc de notas
   (o VS Code), selecciona **todo** el contenido (`Ctrl+A`), cópialo (`Ctrl+C`)
   y pégalo en el editor de Supabase (`Ctrl+V`).
4. Pulsa **Run** (o `Ctrl+Enter`).
5. Abajo debe aparecer **Success. No rows returned**. Eso es lo correcto: el
   script crea cosas, no devuelve datos.

> Ese único archivo crea las tablas, los permisos por usuario, los índices y
> activa el tiempo real. Puedes volver a ejecutarlo cuando quieras: **no borra
> datos**, solo se asegura de que todo esté en su sitio.

### 1.2-bis · Activar el módulo de usuarios

Después de crear las cuentas (Parte 2), vuelve al **SQL Editor** y ejecuta de la
misma forma el archivo **`supabase/migracion-usuarios.sql`**.

Es lo que convierte las cuentas de Supabase en usuarios del sistema —la primera
queda como **Super Admin**— y habilita la pestaña 👤 Usuarios para administrar
altas, bajas y códigos sin volver a entrar aquí.

> El orden importa: primero `schema.sql`, luego crear las cuentas (Parte 2), y
> al final `migracion-usuarios.sql`. Si lo ejecutas antes de que exista alguna
> cuenta, no encontrará a nadie a quien dar de alta; basta con volver a
> ejecutarlo después.

### 1.3 · Verificar (opcional pero recomendable)

Ve a **Table Editor** en el menú lateral. Debes ver la lista de tablas:
`arreglos`, `arreglo_items`, `camisas`, `camisa_items`, `sublimacion`,
`sublimacion_items`, `redes_clientes`, `redes_mensualidades`, `perdidas`,
`pagos`, `precios_config`, `tableros_config`, `metas_config`,
`metas_historial`, `notas_config`, `mensajes`, `listas_personales` y `logs`.

Están vacías: es lo esperado.

---

## Parte 2 · Crear los dos usuarios

Se entra al sistema **solo con un código de 4 dígitos**. Ese código es, por
detrás, la contraseña de una cuenta de Supabase con un correo interno fijo.
La contraseña real es **el código + la palabra `decero`**.

1. Menú lateral: **Authentication** → pestaña **Users**.
2. Pulsa **Add user** → **Create new user**.
3. Crea la primera cuenta:
   - **Email**: `admin@decero.app`
   - **Password**: `7825decero`
   - Marca la casilla **Auto Confirm User** ← **importante**, si no lo marcas
     no podrá entrar.
   - **Create user**.
4. Repite para la segunda:
   - **Email**: `leandro@decero.app`
   - **Password**: `1409decero`
   - Marca **Auto Confirm User**.
   - **Create user**.

Resultado:

| Persona | Email (interno, nadie lo escribe) | Contraseña en Supabase | **Código para entrar** |
|---|---|---|---|
| Super Admin | `admin@decero.app` | `7825decero` | **7825** |
| Leandro | `leandro@decero.app` | `1409decero` | **1409** |

> Los correos **no tienen que existir de verdad**: nadie recibe nada en ellos,
> son solo la forma que tiene Supabase de identificar cada cuenta. Lo único que
> se escribe al entrar al sistema son los 4 dígitos.

**⚠️ Cambia los códigos cuando el sistema esté andando.** Están escritos en el
repositorio, así que cualquiera con acceso al código los puede leer. Ver
[Cambiar un código](#cambiar-un-código-de-acceso) al final.

---

## Parte 3 · Conectar la app con Supabase

### 3.1 · Copiar las credenciales

1. Menú lateral: **Project Settings** (el engranaje, abajo del todo).
2. Entra en **API Keys** (en proyectos más antiguos se llama **API**).
3. Necesitas dos datos:

   | Qué | Dónde está | Cómo se ve |
   |---|---|---|
   | **Project URL** | Settings → **Data API** (o arriba en la misma página de API) | `https://abcdefgh.supabase.co` |
   | **Clave pública** | Settings → **API Keys** | `sb_publishable_...` o, en proyectos antiguos, `anon public` (`eyJhbGciOi...`) |

> **Cualquiera de las dos claves públicas sirve.** Lo que **nunca** debes copiar
> aquí es la clave marcada como `service_role` o `sb_secret_...`: esa se salta
> todos los permisos y no puede estar en el navegador.

### 3.2 · Pegarlas en el archivo

1. Abre `js/config.js` de esta carpeta con el Bloc de notas o VS Code.
2. Reemplaza los dos valores entre comillas:

```js
export const SUPABASE_URL = "https://abcdefgh.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_xxxxxxxxxxxx";
```

3. Guarda el archivo (`Ctrl+S`).

> **¿Es seguro que esa clave quede pública en GitHub?** Sí, está diseñada para
> viajar al navegador de cada usuario. Quien la tenga **no puede ver ni cambiar
> nada** sin una de las dos cuentas: los permisos (RLS) que creó el
> `schema.sql` lo impiden a nivel de base de datos.

### 3.3 · Probarlo en tu computadora (recomendado antes de publicar)

**Importante:** no abras `index.html` con doble clic. El navegador bloquea los
módulos de JavaScript en `file://` y verás la página en blanco. Hay que
servirlo por HTTP.

Abre PowerShell **dentro de la carpeta `decero-agency`** (clic derecho en la
carpeta → *Abrir en Terminal*) y ejecuta:

```powershell
npx serve .
```

Te dará una dirección tipo `http://localhost:3000`. Ábrela en el navegador y
entra con el código **1409**. Si entras y ves los tableros vacíos, todo está
bien conectado.

Para detener el servidor: `Ctrl+C`.

---

## Parte 4 · Subir el proyecto a GitHub

> **Muy importante:** lo que sube al repositorio es **el contenido** de
> `decero-agency`, no la carpeta dentro de otra. El archivo `index.html` tiene
> que quedar en la **raíz** del repositorio, si no GitHub Pages no lo encuentra.

### 4.1 · Crear el repositorio

1. Entra a **<https://github.com>** e inicia sesión (o crea la cuenta).
2. Arriba a la derecha: **+** → **New repository**.
3. Rellena:
   - **Repository name**: `decero`
   - **Description**: `Sistema de gestión de Decero Agencia Creativa`
   - **Public** o **Private**: para usar GitHub Pages gratis en cuentas
     personales, elige **Public**. (Con **Private** también funciona si tienes
     GitHub Pro; si no, usa Netlify — ver la alternativa al final.)
   - **No marques** «Add a README file» ni ninguna otra casilla: la carpeta ya
     trae los suyos y chocarían.
4. **Create repository**.
5. Te queda una página con instrucciones. Deja esa pestaña abierta: ahí está la
   URL de tu repositorio, tipo `https://github.com/TU-USUARIO/decero.git`.

### 4.2 · Subirlo — Opción A: por la web (sin comandos)

La más simple si no quieres tocar la terminal.

1. En la página del repositorio recién creado, pulsa **uploading an existing file**.
2. Abre la carpeta `decero-agency` en el Explorador de Windows.
3. Selecciona **todo lo de dentro** (`Ctrl+A`): `index.html`, `README.md`,
   `DESPLIEGUE.md`, `.gitignore` y las carpetas `css`, `img`, `js`, `supabase`.
4. Arrástralo a la zona de GitHub que dice *Drag files here*.
5. Espera a que suban (son ~45 archivos, 1 MB).
6. Abajo, en **Commit changes**, escribe `Primera versión del sistema` y pulsa
   **Commit changes**.

> Si al arrastrar solo te deja soltar archivos sueltos y no carpetas, usa la
> Opción B: es más fiable con estructuras de carpetas.

### 4.3 · Subirlo — Opción B: con git (recomendado)

Ya tienes git instalado y configurado en esta computadora. Abre PowerShell
**dentro de la carpeta `decero-agency`** y ejecuta estos comandos, uno por uno:

```powershell
git init
git add .
git commit -m "Primera versión del sistema"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/decero.git
git push -u origin main
```

Sustituye `TU-USUARIO` por tu usuario real de GitHub.

- En el `git push` te pedirá autenticarte: se abrirá una ventana del navegador
  para iniciar sesión en GitHub. Acepta.
- Si en lugar de eso te pide usuario y contraseña en la terminal, la
  «contraseña» **no** es la de tu cuenta: hay que generar un *Personal Access
  Token* en GitHub → **Settings** → **Developer settings** → **Personal access
  tokens** → **Tokens (classic)** → **Generate new token**, con el permiso
  `repo` marcado. Ese token se pega como contraseña.

Recarga la página del repositorio: ya deben estar todos los archivos.

---

## Parte 5 · Publicar con GitHub Pages

1. En tu repositorio, pestaña **Settings** (arriba, a la derecha).
2. Menú lateral izquierdo: **Pages**.
3. En **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` y carpeta **`/ (root)`**
   - **Save**
4. Espera 1-2 minutos y recarga la página de **Pages**. Arriba aparecerá:

   > Your site is live at `https://TU-USUARIO.github.io/decero/`

5. Esa es la dirección que comparten con el equipo. Ábranla y entren con su
   código.

> **Consejo:** en el celular, abre esa dirección en Chrome y usa
> *Menú → Añadir a pantalla de inicio*. Queda como si fuera una app.

---

## Parte 6 · Comprobar que todo quedó bien

Con la página publicada abierta, repasa esta lista:

- [ ] Entra con el código **1409** (Leandro) → debe abrir el tablero de Arreglos.
- [ ] Arriba a la derecha, el indicador dice **🟢 En vivo**.
      Si dice 🟡 o 🔴, vuelve a ejecutar `supabase/schema.sql`.
- [ ] Pulsa **➕ Nuevo pedido**, crea uno de prueba y guárdalo. Debe aparecer en
      la primera columna.
- [ ] Arrastra esa tarjeta a la última columna → debe saltar la ventanita
      **🎉 Un pedido llegó a la última etapa**.
- [ ] Abre la misma dirección en el celular con el código **7825** (Super Admin).
      El pedido de prueba debe estar ahí, y los cambios deben verse en los dos
      lados sin recargar.
- [ ] Pestaña **📜 Log**: debe listar lo que acabas de hacer.
- [ ] Botón **🌙 / ☀️** de la cabecera: el tema cambia y se recuerda al recargar.
- [ ] Borra el pedido de prueba.

Si los ocho puntos pasan, el sistema está listo para usarse.

---

## Cómo publicar cambios después

Cada vez que se modifique algo del código:

```powershell
git add .
git commit -m "Describe aquí el cambio"
git push
```

GitHub Pages se actualiza solo en 1-2 minutos. Si no ves el cambio, recarga con
`Ctrl+F5` (fuerza a descartar la copia guardada del navegador).

---

## Si algo falla

### La página sale en blanco

Casi siempre es por abrir `index.html` con doble clic. Tiene que servirse por
HTTP: usa la dirección de GitHub Pages, o `npx serve .` en local.

Si ya estás en la URL de GitHub Pages y sigue en blanco: abre la consola del
navegador (`F12` → pestaña **Console**) y mira el error. Lo más común es que
falte la barra final en la URL: `.../decero/` en vez de `.../decero`.

### «Código incorrecto» aunque el código sea el bueno

Tres causas, en orden de probabilidad:

1. No marcaste **Auto Confirm User** al crear el usuario. Solución: en
   Authentication → Users, borra ese usuario y créalo de nuevo con la casilla
   marcada.
2. La contraseña no coincide. Tiene que ser exactamente el código **pegado** a
   `decero`, sin espacios: `1409decero`.
3. `js/config.js` todavía tiene `TU-PROYECTO` / `TU-ANON-KEY`. En ese caso el
   propio login te avisa con un mensaje distinto.

### El indicador se queda en 🟡 Reconectando o 🔴 Sin conexión

Vuelve a ejecutar `supabase/schema.sql` completo. El bloque final es el que
publica las tablas en tiempo real, y es lo que suele faltar.

### «Tu cuenta no tiene permiso para hacer ese cambio»

Los permisos de la base de datos no reconocen ese correo. Revisa que las
cuentas se llamen exactamente `admin@decero.app` y `leandro@decero.app`. Si
usaste otros correos, actualízalos también dentro de `supabase/schema.sql`
(funciones `decero_es_admin` y `decero_puede_escribir`) y en `js/auth.js`, y
vuelve a ejecutar el script.

### Los cambios de una persona no le llegan a la otra

1. Confirma que el indicador dice 🟢 En vivo en ambas.
2. Si no, vuelve a ejecutar `supabase/schema.sql`.
3. Como red de seguridad, la app se refresca sola cada minuto y al volver a la
   pestaña, así que el retraso máximo es de un minuto aunque el canal esté caído.

---

## Cambiar un código de acceso

**Desde la aplicación** (lo normal): pestaña **👤 Usuarios** → botón **🔑** de
esa persona → escribe el código nuevo. Empieza a funcionar al instante.

Cada quien puede cambiar el suyo; los administradores, el de cualquiera.

**Desde Supabase** (por si te quedas fuera y no puedes entrar a la app):
Authentication → Users → tres puntos de la cuenta → **Reset password** → escribe
**nuevo código + `decero`**. Ejemplo: código `3721` → contraseña `3721decero`.

---

## Agregar una persona al equipo

Ya **no hay que tocar código ni entrar a Supabase**. Desde la aplicación:

1. Entra con una cuenta de administrador.
2. Pestaña **👤 Usuarios** → **➕ Nuevo usuario**.
3. Escribe el nombre (el correo interno se sugiere solo), elige un **código de
   4 dígitos** y los permisos.
4. **Anota el código**: no se puede consultar después, solo cambiar.

Permisos disponibles:

| Rol | Para quién |
|---|---|
| **Super Admin** | Dueño del sistema. Único que puede importar respaldos, borrar todo y nombrar a otro Super Admin. |
| **Administrador** | Encargados. Todo el trabajo diario + metas, log y gestión de usuarios. |
| **Editor** | Personal del taller. Solo el trabajo diario. |
| **Solo lectura** | Quien necesita mirar sin poder tocar nada. |

Para que alguien deje de entrar temporalmente, **edítalo y desactívalo** en vez
de eliminarlo: así conserva su rastro en el log.

---

## Alternativa a GitHub Pages: Netlify

Si prefieres tener el repositorio **privado** sin pagar, o quieres una dirección
más corta:

1. Entra a **<https://app.netlify.com/drop>**.
2. Arrastra la carpeta `decero-agency` completa a la página.
3. En segundos te da una URL. En **Site settings → Change site name** puedes
   ponerle algo como `decero-agencia`, quedando
   `https://decero-agencia.netlify.app`.

La diferencia: con Netlify Drop, para publicar cambios hay que volver a
arrastrar la carpeta. Si conectas Netlify a tu repositorio de GitHub
(**Add new site → Import an existing project**), se actualiza solo con cada
`git push`, igual que Pages.
