# Integrity — Panel web de administración

Panel web de la plataforma **Integrity** (datalogger de presión + app móvil). Se conecta
directamente a **Firebase** (Authentication + Realtime Database): no hay backend propio.
Se publica como sitio estático en `https://integrity.nexdevus.com` (cPanel / Apache).

| | |
|---|---|
| Stack | React 19 + Vite + JavaScript (ESM) · Tailwind CSS 4 · React Router 7 |
| Datos | Firebase JS SDK (Auth + Realtime Database), plan Spark (gratuito) |
| Gráficas / mapas / Excel | Recharts · Leaflet + OpenStreetMap (sin API key) · write-excel-file |
| Pruebas | Vitest (dominio) · ESLint (incluye guardia de capas) |

## ¿Quién lo usa?

| Rol | Qué puede hacer en el panel |
|---|---|
| **Superadmin** (`/superAdmins/{uid}`) | Crear, editar y desactivar empresas; entrar a cualquier empresa y gestionarla completa |
| **Administrador** de empresa | Usuarios (crear con correo de acceso, rol, baja/reactivar, reenviar acceso), pozos, asignaciones, umbrales, perfil de la empresa |
| **Consulta** | Solo lectura: tablero, pozos, sesiones, gráficas, exportes, informes |
| **Operador** | No usa el panel: trabaja en la app móvil |

Módulos: Tablero · Empresas · Usuarios · Pozos (mapa, asignación de operadores) · Sesiones
(gráfica alta/baja, exportación CSV/XLSX) · Informes de operador · Umbrales de alarma · Mi cuenta.

---

## 1. Requisitos

- Node.js 20 o superior (probado con Node 24) y npm.
- Acceso a la consola del proyecto Firebase `integrity-3c798`.

## 2. Configuración

1. **Registrar la app web en Firebase** (una sola vez): consola → ⚙ Configuración del proyecto →
   *Tus apps* → **Agregar app → Web (`</>`)** → nombre «Integrity Web» (sin Hosting) → copiar el
   objeto `firebaseConfig`.
2. Copiar `.env.example` a **`.env.local`** y completar los valores (`apiKey`, `appId`, etc.).
   Para el build de producción se puede usar el mismo archivo o un `.env.production`.
   Ninguno de los dos se sube a git.
3. **Dominios autorizados** (Authentication → Configuración → Dominios autorizados): agregar
   `integrity.nexdevus.com`. (`localhost` ya viene incluido.)
4. **Reglas**: las reglas viven en el repo de la app (`IntegrityKMM/firebase/`). Generar y publicar:
   `python firebase/generate_rules.py` → pegar `firebase/database.rules.json` en Realtime Database →
   Reglas → Publicar.
5. **Primer superadmin** (una sola vez, desde la consola):
   1. Authentication → Usuarios → *Agregar usuario* (correo + contraseña) → copiar el **UID**.
   2. Realtime Database → Datos → crear `superAdmins/<UID>` con el valor booleano `true`.
   Nadie puede escribir `/superAdmins` desde la app ni desde el panel: solo desde la consola.

Con eso, el superadmin entra al panel, crea la primera empresa y su administrador.

## 3. Ejecutar en local

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # pruebas del dominio
npm run lint       # estilo + reglas de arquitectura
```

## 4. Publicar en cPanel (integrity.nexdevus.com)

```bash
npm run build      # genera dist/ (incluye .htaccess)
```

1. En cPanel crear el subdominio `integrity.nexdevus.com` (raíz p. ej. `public_html/integrity`).
2. Activar SSL (AutoSSL / Let's Encrypt) para el subdominio.
3. Subir **el contenido** de `dist/` (no la carpeta) a la raíz del subdominio, incluido el archivo
   oculto `.htaccess` (en el Administrador de archivos: *Configuración → Mostrar archivos ocultos*).
4. Abrir `https://integrity.nexdevus.com` y verificar el inicio de sesión.

El `.htaccess` fuerza HTTPS, enruta la SPA a `index.html`, bloquea archivos ocultos y envía las
cabeceras de seguridad (CSP, HSTS, X-Frame-Options, etc.). Si el hosting no tiene `mod_headers`,
pedir al proveedor que lo active.

## 5. Seguridad (resumen)

- **La seguridad real está en las Security Rules** de Realtime Database: cada empresa solo ve sus
  datos; los roles se validan en el servidor de Firebase. El panel y la app solo ocultan acciones.
- La configuración web de Firebase **no es secreta** (identifica el proyecto); igual se mantiene
  fuera de git por entorno.
- Sin auto-registro: las cuentas las crea un administrador; la contraseña la define el usuario
  con el correo de restablecimiento. Un inicio con Google de una cuenta no registrada se rechaza y
  se elimina.
- Cierre de sesión automático por inactividad (`VITE_IDLE_TIMEOUT_MINUTES`, 30 min por defecto).
- CSP estricta (sin scripts inline), sin source maps en producción, `noindex`.
- Exportes CSV/XLSX protegidos contra inyección de fórmulas.
- Dar de baja a un usuario le corta el acceso a los datos (reglas); su cuenta de Firebase Auth
  sigue existiendo porque deshabilitarla requiere el Admin SDK (plan Blaze).
- Recomendado a futuro: **App Check** (reCAPTCHA) para limitar el acceso a clientes legítimos. Al
  activarlo en modo «enforce» la app móvil también debe integrarlo, si no deja de sincronizar.

## 6. Arquitectura

Clean Architecture + SOLID. Ver [CLAUDE.md](CLAUDE.md) para las reglas completas.

```
src/
├── domain/          Reglas de negocio puras (sin React ni Firebase)
│   ├── model/       Entidades + validación (fábricas build*), enums compartidos con la app
│   ├── policies/    Permisos por rol (espejo de las Security Rules)
│   ├── services/    Lógica pura reutilizable (exportes, resumen del tablero)
│   ├── usecases/    Un caso de uso = una clase con execute()
│   └── ports.js     Contratos que la capa de datos debe implementar (inversión de dependencias)
├── data/            Adaptadores: Firebase Auth/RTDB, mapeadores, exportador CSV/XLSX
├── di/container.js  Raíz de composición: conecta adaptadores → casos de uso
├── presentation/    React: páginas por feature, componentes, contextos, hooks
├── shared/          Utilidades puras (formato de fechas/números)
└── config/env.js    Lectura de variables de entorno
```

## 7. Compatibilidad con la app móvil

El panel escribe exactamente las mismas estructuras que la app (`RemoteMappers.kt`):
ids UUID generados en el cliente, `updatedAt` en milisegundos en cada nodo, borrado lógico con
`deletedAt`. La app descarga los cambios del panel en su siguiente sincronización. Si cambia un
campo en un lado, hay que cambiarlo en el otro (`src/data/mappers/remote.js`).
