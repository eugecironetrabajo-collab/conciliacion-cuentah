# MEC en Firebase (plan Spark, sin costo)

Despliegue **gratuito** con Firebase Hosting + Firestore + Authentication. **No usa Cloud Functions** (evita plan Blaze y tarjeta).

La versión SQLite/Docker sigue disponible con el tag Git `v1-sqlite-stable` y la rama `dev`.

## Requisitos

- Cuenta Google
- Proyecto Firebase en plan **Spark** (gratuito)
- Node.js 22+ y `npm`

## 1. Crear proyecto Firebase

1. [Firebase Console](https://console.firebase.google.com) → Crear proyecto.
2. **Authentication** → Método **Correo/contraseña** → Habilitar.
3. Crear un usuario (correo + contraseña) para la empresa o la demo del curso.
4. **Firestore Database** → Crear base en modo producción (reglas se despliegan desde el repo).
5. **Hosting** → Seguir el asistente solo si hace falta; el repo ya trae `firebase.json`.

Copie la configuración web del proyecto (Configuración del proyecto → Sus apps → Web).

## 2. Variables de entorno

| Archivo | Uso |
|---------|-----|
| [`web/.env.local`](web/.env.local) | Emuladores (`VITE_FIREBASE_EMULATOR=true`, claves demo) |
| [`web/.env.production`](web/.env.production) | **Deploy a la nube** (claves reales de la consola, sin emulador) |

Checklist de consola (proyecto, Auth, Firestore, usuario): [`docs/FIREBASE_CONSOLE_SETUP.md`](FIREBASE_CONSOLE_SETUP.md).

Inicializar plantilla de producción:

```bash
npm run firebase:env-init
```

Edite `web/.env.production` con los valores de Firebase Console → Su app web. El build de deploy usa `vite build --mode production` y **sobrescribe** `web/.env.local` para esas variables.

Para desarrollo con emuladores, en `web/.env.local`:

```env
VITE_FIREBASE_EMULATOR=true
```

## 3. Emuladores locales (opcional)

Requiere **Java 21+** (el repo puede usar `.tools/jdk-21.0.6+7-jre` tras la primera ejecución de `npm run emulators`).

Solo debe haber **una** instancia de emuladores. Si aparece `port taken` en 9099 u 8080, o reutilizá la instancia ya activa (http://127.0.0.1:4000) o detenela con `npm run emulators:stop` y volvé a arrancar.

Terminal 1:

```bash
npm run emulators
```

Terminal 2, con [`web/.env.local`](web/.env.local) como en la sección 2 más `VITE_FIREBASE_EMULATOR=true`:

```bash
npm run dev:web
```

Abrí **http://127.0.0.1:43127**. Usuario de prueba en emulador (creado con la API del emulador o en http://127.0.0.1:4000/auth):

- Correo: `demo@mec.local`
- Contraseña: `demo1234`

## 4. Desplegar a la nube (gratis)

1. `npx firebase login` (una vez por máquina).
2. Complete `web/.env.production` (véase sección 2).
3. Verifique [`.firebaserc`](../.firebaserc) (`projectId` = consola).

```bash
npm run firebase:deploy
```

La app queda en `https://<project-id>.web.app`. Uso diario: [`docs/USO_DIARIO_NUBE.md`](USO_DIARIO_NUBE.md).

## 5. Cupos Spark (orientativo)

Firebase Spark limita **operaciones diarias** en Firestore (no confundir con “cantidad de movimientos contables”). En la consola, **Uso y facturación → Cloud Firestore**:

| Operación | Tope orientativo (Spark) |
|-----------|---------------------------|
| **Escrituras** | ~20.000 / día |
| **Lecturas** | ~50.000 / día |

La cuota **se reinicia cada día** (zona horaria de facturación de Firebase, p. ej. GMT-8). Si el contador de escrituras llega al 100 %, **nuevos guardados fallan o la app deja de persistir** hasta el reset; al día siguiente vuelve a responder.

### Síntomas habituales

- Importaciones o conciliaciones que “no guardan” o devuelven error de red/cuota.
- Consola Firebase con **Operaciones de escritura** en rojo o ~100 %.

### Qué reduce el uso en MEC

Desde la versión con escrituras incrementales, la app **no reescribe todos los movimientos** en cada importación o conciliación:

- **Reimportar el mayor** cuando todo es duplicado → **0 escrituras** de movimientos (solo lecturas al cargar estado).
- **Conciliar un grupo** → solo parches en las partidas del grupo (+ ajuste si aplica), no N escrituras por el total en base.

Eliminar/restaurar partidas ya usaba parches (1 escritura por movimiento).

### Si aún se agota el cupo

- Evitar reimportar archivos enteros repetidas veces el mismo día sin necesidad.
- Esperar al reset diario antes de seguir el cierre.
- **Alternativa:** flujo local SQLite (`npm run dev` sin backend Firestore) con el tag `v1-sqlite-stable` en WSL/VPS; no mezcla datos con la nube automáticamente.
- **Blaze** (pago por uso) sube los límites; no es obligatorio si el uso diario entra en Spark con las optimizaciones anteriores.

Los duplicados históricos cargados **antes** del arreglo de deduplicación del libro **no se borran solos**; hay que eliminar manualmente las partidas pendientes repetidas en la UI.

Hosting Spark incluye tráfico moderado; Authentication con pocos usuarios no suele ser el cuello de botella frente a Firestore.

### Conciliaciones huérfanas («Ver #N» pero no está en el detalle)

Si una partida muestra **Ver #56** en el listado pero **no aparece** al abrir el detalle de la conciliación #56, el movimiento quedó **huérfano**: el documento tiene `reconciliationId` pero falta la fila en `reconciliation_items`. Suele ocurrir si Firestore agotó escrituras **a mitad** de una reversión parcial o conciliación.

En **Movimientos**, use **Reparar partidas huérfanas** (o `POST /api/reconciliaciones/reparar-huerfanos`). Las partidas vuelven a **PENDIENTE** sin borrar la conciliación #56 ni sus otras partidas. Luego concilie de nuevo el par correcto.

## 6. Seguridad

`firestore.rules` permite leer/escribir solo usuarios autenticados. Es adecuado para una instalación interna por empresa; no es multi-tenant público.

## 7. Desarrollo clásico (SQLite)

Sin `VITE_BACKEND=firestore` (o con `VITE_BACKEND=api`):

```bash
npm run dev
```

Sigue usando Express + SQLite como antes.
