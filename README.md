# ✂️ TurnoYa

**Sistema web de reserva de citas para barberías, consultorios y negocios de servicios.**
Elige servicio, profesional y hora en menos de un minuto, sin filas ni llamadas.

🔗 **Demo en vivo:** https://preview-v5g3--turnoya.amplify.app

> Proyecto de la Actividad de Conocimiento Aplicado (ACA) · **Ingeniería Web** · CUN
> Docente: Pedro Daniel Ospina Arias

---

## Funcionalidades

**Clientes**
- Registro e inicio de sesión con correo y contraseña.
- Reserva en 4 pasos mostrando solo las horas realmente disponibles.
- "Próxima hora libre" calculada en tiempo real en la página de inicio.
- Consulta y cancelación de citas, con al menos 2 horas de anticipación.

**Administrador**
- Agenda diaria en columnas por profesional, con métricas (citas, pendientes, atendidas, ingresos).
- Cambio de estado de las citas: atendida, no asistió o cancelada.
- Gestión de servicios y profesionales (crear, editar, eliminar).

**Configurable para otros negocios:** el nombre, el horario, los días de atención y la etiqueta del profesional ("Barbero", "Odontólogo"...) se leen de la base de datos.

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 16 (App Router), React, TypeScript, Tailwind CSS v4, lucide-react |
| Backend | Next.js Route Handlers (API REST), Zod, node-postgres |
| Base de datos | PostgreSQL (AWS Amplify) |
| Autenticación | Amplify Auth (sesión en cookie) |
| Nube | AWS Amplify, plan Basic (capa gratuita), región `us-east-2` |
| Pruebas | Postman, Jest |

## Arquitectura

```
Navegador (React)
   │  fetch /api/...
   ▼
src/app/api/**/route.ts      → Controladores: HTTP, sesión, rol y código de estado
src/server/services/         → Reglas de negocio y validación (Zod)
src/server/repositories/     → Consultas SQL parametrizadas
migrations/                  → Esquema PostgreSQL versionado
```

## Estructura del proyecto

```
src/
├── app/
│   ├── page.tsx              # Inicio
│   ├── reservar/             # Asistente de reserva
│   ├── mis-citas/            # Citas del cliente
│   ├── admin/                # Panel de administración
│   ├── login/                # Ingreso y registro
│   └── api/                  # API REST
├── components/               # Navbar y componentes del panel admin
├── lib/                      # Cliente de API, tipos y formatos
└── server/                   # Servicios, repositorios, autenticación y conexión a BD
migrations/                   # Scripts SQL
```

## API REST

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/negocio` | Público |
| GET · POST | `/api/servicios` | Público · Admin |
| GET · PUT · DELETE | `/api/servicios/:id` | Público · Admin · Admin |
| GET · POST | `/api/profesionales` | Público · Admin |
| GET · PUT · DELETE | `/api/profesionales/:id` | Público · Admin · Admin |
| GET | `/api/disponibilidad?profesional=&servicio=&fecha=` | Público |
| GET | `/api/me` | Con sesión |
| GET · POST | `/api/citas` | Con sesión |
| GET · PATCH · DELETE | `/api/citas/:id` | Dueño o admin · Dueño o admin · Admin |

Códigos usados: `200`, `201`, `400`, `401`, `403`, `404`, `409` y `500`. Los errores responden con `{ "error": "mensaje" }`.

## Reglas de negocio

| Regla | Respuesta |
|---|---|
| No se agenda en el pasado ni fuera del horario o los días de atención | 400 |
| No se cruzan dos citas del mismo profesional | 409 |
| Máximo 2 citas pendientes por cliente | 400 |
| El cliente solo ve y cancela sus citas, con 2 o más horas de anticipación | 403 / 400 |
| Solo el admin marca atendida o no asistió y elimina citas | 403 |

Los cruces se validan dentro de una **transacción con bloqueo por profesional** (`pg_advisory_xact_lock`), así que dos reservas simultáneas no pueden tomar el mismo turno.

## Ejecutar en local

Requisitos: Node.js 22.12+, AWS CLI v2 y Docker Desktop.

```bash
git clone https://github.com/jonathanrodriguezr-cloud/turnoya.git
cd turnoya
npm install
aws amplifygen3 local run    # levanta PostgreSQL y Auth locales, aplica migraciones y abre http://localhost:3000
```

Para verificar la compilación de producción:

```bash
npm run build
```

## Despliegue

1. `npm run build` para verificar en local.
2. Empaquetar el código sin `node_modules`, `.next` ni `.amplify`.
3. Subirlo a AWS CloudShell y ejecutar `aws amplifygen3 deploy`.

Amplify aplica las migraciones nuevas, compila, despliega y verifica que el backend responda.

## Pruebas

- **API:** colección de Postman en `[ruta pendiente]`.
- **Unitarias:** `npm test` (Jest).

## Equipo

| Integrante | Rol |
|---|---|
| Jonathan Rodriguez Romero | [Rol] |
| [Nombre] | [Rol] |
| [Nombre] | [Rol] |
| [Nombre] | [Rol] |

📹 **Video de sustentación:** [enlace pendiente]
