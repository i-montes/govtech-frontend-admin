# govtech-frontend-admin

Frontend de administración del proyecto GovTech: Astro + React, shadcn/ui, Tailwind CSS, SWR, Zustand y Better Auth (cliente), desplegado como Worker en Cloudflare.

**Producción:** https://govtech-frontend-admin.i-montes.workers.dev

## Requisitos

- Node.js >= 22.23.4
- pnpm
- Sesión de Cloudflare iniciada en el CLI `cf` (`npx cf whoami` para verificar)

## Configuración local

```sh
pnpm install
cp .env.example .env   # define PUBLIC_API_URL (backend + Better Auth)
pnpm dev
```

## Comandos

| Comando               | Acción                                                        |
| :-------------------- | :------------------------------------------------------------ |
| `pnpm install`        | Instala dependencias                                          |
| `pnpm dev`            | Servidor local en `localhost:4321`                            |
| `pnpm build`          | Genera el build de producción                                 |
| `pnpm preview`        | Build + vista previa local                                    |
| `pnpm test`           | Corre las pruebas (Vitest + Testing Library + MSW)            |
| `pnpm generate-types` | Genera los tipos del Worker en `.cloudflare/types/`           |
| `pnpm deploy`         | Hace el build y despliega a Cloudflare (`cf deploy`)          |

## UI: Tailwind CSS + shadcn/ui

- Tailwind CSS v4 (plugin de Vite) con estilos globales en `src/styles/global.css`. Importa ese archivo en cada página o layout.
- shadcn/ui (estilo `radix-nova`, iconos Lucide, fuente Geist). La configuración está en `components.json`.
- Los componentes de shadcn son de React: viven en `src/components/ui/` y se importan con el alias `@/`.

Para agregar un componente:

```sh
pnpm dlx shadcn@latest add card dialog
```

Los componentes se pueden usar directamente en archivos `.astro`. Los que necesiten interactividad en el navegador (estado, eventos, diálogos) llevan una directiva `client:*`, por ejemplo `<Dialog client:load />`.

## Despliegue en Cloudflare

### Despliegue automático (Workers Builds)

El repo está conectado al Worker: **cada push a `master` despliega producción**. Cloudflare ejecuta:

1. Build: `pnpm astro check && pnpm test` (si hay errores de tipos o falla una prueba, no despliega)
2. Deploy: `npx cf deploy`

Variables de build, configuradas en Cloudflare (Worker → Settings → Builds):

| Variable         | Valor actual                         |
| :--------------- | :----------------------------------- |
| `PUBLIC_API_URL` | `https://api.example.com` (placeholder: cambiar por la URL real del backend) |

Para ver el estado de los builds: `npx cf builds list 707798b5331a475f9e48e37a1ebba4a3` o en el dashboard de Cloudflare.

### Despliegue manual

La configuración del Worker (nombre, fecha de compatibilidad, bindings) está en `cloudflare.config.ts`. Desde `@astrojs/cloudflare` v15 el adaptador **no lee** `wrangler.jsonc` / `wrangler.toml`, y se despliega con el CLI `cf`, no con `wrangler`.

```sh
pnpm deploy
```

Para probar el build y las validaciones sin subir nada:

```sh
npx cf deploy --dry-run
```

Bindings que tiene el Worker:

| Binding       | Recurso      | Origen                                   |
| :------------ | :----------- | :--------------------------------------- |
| `env.ASSETS`  | Assets       | `cloudflare.config.ts`                   |
| `env.SESSION` | KV Namespace | Lo agrega el adaptador (sesiones Astro)  |
| `env.IMAGES`  | Images       | Lo agrega el adaptador (imágenes Astro)  |

## Estructura

```text
src/
├── pages/              Rutas (index, login)
├── layouts/            base-layout, admin-layout
├── components/ui/      shadcn (generado, no editar)
├── components/shared/  Componentes propios reutilizables
├── features/<modulo>/  api/, components/, schemas.ts, store.ts
├── hooks/              Hooks genéricos
├── lib/                api/ (cliente HTTP + SWR), auth/ (Better Auth), env.ts
└── stores/             Stores globales de Zustand
```

La estructura y `src/features/users/` están en **borrador**. Las reglas de código y arquitectura están en [`AGENTS.md`](./AGENTS.md).
