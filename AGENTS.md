# AGENTS.md

Reglas para cualquier agente (o persona) que trabaje en este proyecto. Son obligatorias salvo que el usuario diga explícitamente lo contrario.

## 0. Forma de trabajo: plan → revisión → ejecución

**Antes de modificar código, el agente siempre:**

1. **Propone un plan**: qué va a cambiar, qué archivos crea o toca, qué dependencias agrega y cómo lo va a verificar. Señala supuestos y decisiones abiertas.
2. **Solicita revisión del plan** y espera la aprobación del usuario. No ejecuta nada que modifique el proyecto hasta recibirla (leer archivos e investigar sí está permitido).
3. **Ejecuta el plan aprobado.** Si durante la ejecución aparece algo que cambia el plan (otra dependencia, otro enfoque, un archivo inesperado), se detiene y vuelve a pedir revisión.
4. **Verifica y reporta**: corre las verificaciones de la sección 11 y resume qué hizo, qué quedó pendiente y qué falló.

## 1. Stack

| Capa | Herramienta | Notas |
| :--- | :--- | :--- |
| Framework | Astro 7 | Páginas `.astro`; interactividad con islas de React |
| Runtime / hosting | Cloudflare Workers (`@astrojs/cloudflare` 15) | Config en `cloudflare.config.ts`; CLI `cf`, **no** `wrangler` |
| UI | React 19 + shadcn/ui (estilo `radix-nova`) + Tailwind CSS v4 | Iconos `lucide-react` |
| Autenticación | Better Auth (**solo cliente**) | El servidor de Better Auth vive en el backend |
| Datos del servidor | SWR | A través de `src/lib/api/` |
| Estado de UI | Zustand | |
| Validación | Zod 4 | Formularios y respuestas de la API |
| Formularios | react-hook-form + `@hookform/resolvers/zod` | |
| Pruebas | Vitest + Testing Library + jsdom + MSW | `pnpm test` |

No agregues otra librería que se solape con estas (otra de UI, de fetching, de estado, de validación o de estilos) sin aprobarlo en el plan.

## 2. Estructura del proyecto

```text
src/
├── pages/                 Rutas. Solo componen layouts y componentes; sin lógica de negocio.
├── layouts/               base-layout.astro (html, estilos globales), admin-layout.astro
├── components/
│   ├── ui/                shadcn generado por CLI. NO editar a mano.
│   ├── veridia/           Design system de Veridia: envuelve a shadcn con los
│                          tokens y variantes del diseño (button, status-card, ...)
│   └── shared/            Componentes propios reutilizables en todo el proyecto
│                          (query-status, auth-guard, ...)
├── features/<feature>/    Un módulo por dominio del negocio
│   ├── api/queries.ts     Keys de SWR + hooks de consulta/mutación de la feature
│   ├── components/        Componentes propios de la feature
│   ├── schemas.ts         Schemas Zod y tipos inferidos
│   └── store.ts           (opcional) Zustand con estado de UI de la feature
├── hooks/                 Hooks genéricos (use-online-status, ...)
├── lib/
│   ├── api/client.ts      apiFetch + ApiError: único punto de salida HTTP
│   ├── api/swr.ts         useApiQuery / useApiMutation + política de reintentos
│   ├── auth/client.ts     Cliente de Better Auth
│   ├── env.ts             Variables de entorno públicas validadas con Zod
│   ├── navigation.ts      Navegación del navegador (navigateTo, getSafeNext)
│   └── utils.ts           cn()
├── stores/                Stores globales de Zustand (ui-store, ...)
├── test/                  Setup de pruebas: servidor MSW, handlers de auth, renderWithSWR
├── styles/tokens.css      Tokens de Veridia (--vd-*). Fuente: design-handoff/
└── styles/global.css      Tailwind + tema de shadcn (variables CSS)
```

`design-handoff/` es la referencia del diseño aprobado (pantallas HTML, PNG, guías de componentes). No se despliega ni se importa desde `src/`.

`src/features/users/` es un **ejemplo en borrador** del patrón completo; úsalo de plantilla y reemplázalo cuando exista el contrato real del backend.

Reglas de ubicación:
- Algo usado por una sola feature vive dentro de esa feature. Cuando lo usa una segunda, se mueve a `components/shared/`, `hooks/` o `lib/`.
- Una feature no importa archivos internos de otra feature. Lo compartido sube a `shared/`, `hooks/` o `lib/`.
- Imports siempre con el alias `@/` (excepto imports relativos dentro de la misma feature).

## 3. Componentes y estilos

- **Todo componente visual se construye con shadcn/ui + Tailwind.** Antes de crear algo, revisa si existe en `components/ui/` o en el registro de shadcn (`pnpm dlx shadcn@latest add <componente>`).
- **No edites `src/components/ui/`.** Para variantes o composición, crea un componente en `components/shared/` que envuelva al de shadcn. (Así se puede actualizar shadcn sin perder cambios.) Los componentes del design system de Veridia van en `components/veridia/` y se revisan contra `design-handoff/design/components/<Nombre>.md`.
- Solo clases de Tailwind. Nada de CSS suelto, `style={{}}`, CSS modules ni otras librerías de estilos. Combina clases con `cn()`.
- `cn()` viene de `src/lib/cn.ts`, configurado con los tokens de Veridia. `astro.config.mjs` redirige ahí todo `import ... from 'cn'` (también los de shadcn). Si agregas un tamaño de texto, radio, sombra o medida a `@theme` en `global.css`, agrégalo también en `src/lib/cn.ts`: si no, `cn()` puede borrar la clase al combinarla.
- Usa los tokens del tema (`bg-background`, `text-muted-foreground`, `bg-primary`, `border`, ...), nunca colores fijos como `bg-[#123456]` o `bg-blue-500`. Los cambios de tema van en las variables de `global.css`.
- Formularios con los componentes `Field*` de shadcn + react-hook-form + Zod (ver `features/auth/components/login-form.tsx`).
- Accesibilidad: cada input con su `label`, `aria-invalid` en errores, botones con texto o `aria-label`.

## 4. Islas de Astro

- Las páginas y layouts son `.astro` y se renderizan sin JavaScript. Usa React solo donde haya interactividad.
- Directiva de hidratación:
  - `client:load`: interactivo de inmediato (formularios visibles al cargar).
  - `client:visible`: debajo del pliegue.
  - `client:idle`: no urgente.
  - `client:only="react"`: depende de sesión o de APIs del navegador (`AuthGuard`, datos del usuario).
- Cada isla es un árbol de React independiente: **no hay providers compartidos entre islas**. Por eso la configuración de SWR va dentro de los hooks (`useApiQuery`) y no en un `<SWRConfig>`. La caché de SWR y los stores de Zustand sí se comparten, porque son módulos singleton.
- Agrupa en una sola isla los componentes que comparten estado local, en vez de crear muchas islas pequeñas.

## 5. Consultas al backend (SWR)

- **Prohibido usar `fetch` directo en componentes.** Toda llamada pasa por `apiFetch` (`lib/api/client.ts`), que:
  - antepone `PUBLIC_API_URL`;
  - envía cookies (`credentials: 'include'`) para la sesión;
  - convierte fallos HTTP y de red en `ApiError` (`status` 0 = sin conexión).
- Lectura: `useApiQuery(key, { schema, refreshInterval? })`. Escritura: `useApiMutation(path, method, { schema, revalidate: [keys] })`.
- **Toda respuesta se valida con un schema Zod** (`schema`). Los tipos se infieren del schema (`z.infer`), no se escriben a mano.
- Las keys se definen en `features/<feature>/api/queries.ts` (`usersKeys.list`, `usersKeys.detail(id)`), nunca como strings sueltos en componentes.
- Política por defecto (`defaultQueryConfig` en `lib/api/swr.ts`), que no se redefine por componente salvo motivo justificado:
  - reintento con backoff exponencial (1 s → 30 s, máx. 5 intentos);
  - sin reintento en 4xx (salvo 408 y 429);
  - sin polling mientras no hay conexión;
  - vuelve a consultar al reconectar y al volver el foco.
- Periodicidad: se define por consulta con `refreshInterval` (ms). Usa el mayor intervalo aceptable para el caso; documenta el porqué si es menor a 15 s.
- Estados: muestra carga, error y sin conexión con `<QueryStatus>` (`components/shared/query-status.tsx`). No reimplementes esos estados en cada componente.
- `key = null` deshabilita una consulta (para consultas que dependen de otro dato).

## 6. Estado (Zustand)

- **Zustand solo guarda estado de UI**: filtros, selección, sidebar, pasos de un wizard. **Nunca datos del servidor**, que viven en la caché de SWR.
- Un store por dominio: `stores/` para lo global y `features/<feature>/store.ts` para lo local de una feature.
- Lee con selectores (`useStore((s) => s.campo)`), nunca el store completo.
- Acciones dentro del store; los componentes no hacen `setState` directo.
- `persist` solo para preferencias del usuario (y nunca para datos sensibles).

## 7. Autenticación (Better Auth)

- El servidor de Better Auth está en el **backend** (`PUBLIC_API_URL/api/auth`). Este proyecto solo usa el cliente (`lib/auth/client.ts`). **No** instancies `betterAuth()` ni guardes secretos de auth aquí.
- Sesión: `useSession()`; login y logout: `signIn` / `signOut`, exportados desde `lib/auth/client.ts`.
- `AuthGuard` (`client:only="react"`) protege páginas en el cliente. Es una barrera de UX: **la seguridad real es que el backend valide la sesión en cada request**. No dependas del frontend para restringir datos.
- El backend debe incluir el origen de este frontend en `trustedOrigins` de Better Auth y permitir CORS con credenciales.
- Un `ApiError` 401 significa sesión expirada: redirige a `/login?next=<ruta>`.
- Pendiente de definir: métodos de login (por ahora el borrador usa email y contraseña) y roles o permisos.

## 8. Código

- TypeScript estricto. Prohibido `any`; usa `unknown` y luego valida o acota el tipo.
- Idioma: **interfaz en español**, **código en inglés** (nombres de variables, funciones, archivos). Los comentarios pueden ir en español.
- Nombres:
  - archivos en `kebab-case` (`users-list.tsx`);
  - componentes en `PascalCase`;
  - hooks como `useAlgo`;
  - schemas como `algoSchema`;
  - stores como `useAlgoStore`.
- Componentes como funciones con nombre y export nombrado. Export default solo donde Astro lo exige.
- Comentarios solo para el porqué; el qué lo debe contar el código.
- Sin código muerto ni `console.log` en commits.

## 9. Pruebas

**Todo cambio de código lleva pruebas reales**, y una tarea no está terminada hasta que pasan.

### Qué significa "real"

- Las pruebas ejecutan el código de verdad: componentes renderizados, hooks, SWR, Zustand y Better Auth reales.
- **Solo se simula lo que está fuera del proyecto**:
  - **La red**, con MSW (`src/test/server.ts`). El backend se simula respondiendo HTTP, no reemplazando `apiFetch` ni SWR.
  - **La navegación del navegador** (`lib/navigation.ts`), porque jsdom no la implementa. Por eso toda redirección pasa por `navigateTo` o `replaceWith`, nunca por `window.location` directo.
- Prohibido usar `vi.mock` sobre módulos propios fuera de esos dos casos. Si algo es difícil de probar sin simularlo, el diseño necesita cambiar.
- Una request sin handler de MSW hace fallar la prueba (`src/test/setup.ts`), aunque el código atrape el error.

### Qué probar

- **Toda feature nueva** incluye pruebas de su comportamiento visible: lo que el usuario ve y hace, con estados de carga, error y vacío.
- **Toda corrección de bug empieza con una prueba que lo reproduce** y falla. Después se corrige y la prueba pasa.
- Lógica pura (schemas, utilidades, políticas): pruebas unitarias con casos límite.
- Consultas: respuesta correcta, error del backend, fallo de red y respuesta que no cumple el schema.
- Formularios: validación, envío correcto y error del servidor.

### Cómo escribirlas

- Archivo `*.test.ts(x)` junto al archivo que prueba.
- Consulta elementos como lo haría el usuario: `getByRole`, `getByLabelText`, `getByText`. Interacción con `userEvent`.
- Respuestas del backend con `server.use(http.get(...))` dentro de cada prueba. Las de Better Auth están en `src/test/auth-handlers.ts`.
- Componentes con SWR: `renderWithSWR` (`src/test/render.tsx`), que da una caché nueva por prueba.
- Las pruebas no dependen del orden ni comparten estado. Si un módulo guarda estado global (como el cliente de Better Auth), usa `vi.resetModules()` e importa de nuevo (ver `auth-guard.test.tsx`).
- Nombres de pruebas en español, describiendo el comportamiento: `'muestra el error y permite reintentar'`.

### Reglas

- **Prohibido saltar (`.skip`, `.only`), borrar o debilitar una prueba para que pase.** Si una prueba falla, se corrige el código o se explica por qué la prueba estaba mal, en el plan.
- Una prueba que pasa aunque el código esté roto no sirve. Si dudas, rompe el código a propósito y confirma que falla.
- Al reportar una tarea, muestra la salida real de `pnpm test`.
- Pendiente: pruebas end-to-end con Playwright cuando exista el backend con Better Auth.

## 10. Entorno y configuración

- Variables públicas: prefijo `PUBLIC_`, en `.env` (no se versiona) y documentadas en `.env.example`. Se validan en `lib/env.ts`; al agregar una, actualiza los tres archivos y `src/env.d.ts`.
- Los valores públicos de producción van en `.env.production`, que **sí se versiona** porque solo lleva variables `PUBLIC_` (no secretas). Astro lo lee al compilar para producción; una variable definida en Cloudflare manda sobre él. Al agregar una variable pública, agrégala también ahí si producción la necesita.
- Las variables `PUBLIC_` terminan en el bundle del navegador: **nunca pongas secretos ahí**.
- Secretos del Worker en Cloudflare (`cf`) o `.dev.vars` local (no se versiona). Bindings en `cloudflare.config.ts`.
- Nunca commitees `.env`, `.dev.vars`, tokens ni credenciales.

## 11. Comandos y verificación

Servidor de desarrollo en segundo plano:

```sh
astro dev --background   # gestionar con: astro dev stop | status | logs
```

| Comando | Uso |
| :--- | :--- |
| `pnpm test` | Pruebas (Vitest) |
| `pnpm test:watch` | Pruebas en modo watch |
| `pnpm astro check` | Tipos y diagnósticos de Astro/TS |
| `pnpm build` | Build de producción |
| `npx cf deploy --dry-run` | Valida el despliegue sin subir nada |
| `pnpm deploy` | Despliega a Cloudflare (solo si el usuario lo pide) |
| `pnpm generate-types` | Regenera tipos del Worker |
| `pnpm dlx shadcn@latest add <x>` | Agrega componentes de shadcn |

Antes de dar una tarea por terminada: `pnpm test`, `pnpm astro check` y `pnpm build` sin errores. Si tocaste UI, revísala en el navegador.

## 12. Git

- Commits en español, en imperativo y descriptivos. Un cambio lógico por commit.
- Commit, push y deploy **solo cuando el usuario lo pide**.
- **Un push a `master` despliega producción automáticamente** (Workers Builds: `pnpm astro check && pnpm test` + `npx cf deploy`; si una prueba falla, no despliega). Trátalo como un deploy: verifica antes y no hagas push a `master` sin aprobación explícita.
- El autor es solo el usuario: nada de `Co-Authored-By`, "Generated with…" ni similares.

## 13. Prohibido

- `fetch` directo en componentes o páginas.
- Datos del servidor en Zustand.
- Editar `src/components/ui/`.
- CSS fuera de Tailwind o colores fijos fuera del tema.
- Instanciar el servidor de Better Auth en este proyecto.
- `wrangler.jsonc` / `wrangler.toml` (el adaptador no los lee).
- Ejecutar cambios sin plan aprobado.
- Código sin pruebas, o pruebas saltadas o debilitadas para que pasen.
- `window.location` directo (usa `lib/navigation.ts`).

## Documentación

- Astro: https://docs.astro.build ([routing](https://docs.astro.build/en/guides/routing/), [componentes](https://docs.astro.build/en/basics/astro-components/), [islas / frameworks](https://docs.astro.build/en/guides/framework-components/), [estilos](https://docs.astro.build/en/guides/styling/))
- shadcn/ui: https://ui.shadcn.com
- SWR: https://swr.vercel.app
- Zustand: https://zustand.docs.pmnd.rs
- Better Auth: https://www.better-auth.com/docs
- Zod: https://zod.dev
- Vitest: https://vitest.dev
- Testing Library: https://testing-library.com/docs/react-testing-library/intro
- MSW: https://mswjs.io/docs
