# govtech-frontend-admin

Frontend de administración del proyecto GovTech, hecho con [Astro](https://astro.build) y desplegado como Worker en Cloudflare.

**Producción:** https://govtech-frontend-admin.i-montes.workers.dev

## Requisitos

- Node.js >= 22.23.4
- pnpm
- Sesión de Cloudflare iniciada en el CLI `cf` (`npx cf whoami` para verificar)

## Comandos

| Comando               | Acción                                                        |
| :-------------------- | :------------------------------------------------------------ |
| `pnpm install`        | Instala dependencias                                          |
| `pnpm dev`            | Servidor local en `localhost:4321`                            |
| `pnpm build`          | Genera el build de producción                                 |
| `pnpm preview`        | Build + vista previa local                                    |
| `pnpm generate-types` | Genera los tipos del Worker en `.cloudflare/types/`           |
| `pnpm deploy`         | Hace el build y despliega a Cloudflare (`cf deploy`)          |

## Despliegue en Cloudflare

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
/
├── public/               Archivos estáticos
├── src/pages/            Rutas (cada archivo es una página)
├── astro.config.mjs      Configuración de Astro
└── cloudflare.config.ts  Configuración del Worker
```
