# Veridia · Plan para pasar el diseño a código

Rama: `frontend`. Stack acordado: Astro + Tailwind + shadcn (islas React), PWA responsive first. Backend: Hono + TypeScript (Iván).
Cierre de entregas: domingo 13 dic, 1:00 p. m. Todo lo que no entre en la demo se marca como siguiente paso, no se improvisa.

## Qué trae esta carpeta

| Carpeta | Qué es | Cómo se usa |
|---|---|---|
| `design/styles/tokens.css` | Variables CSS del design system (colores, radios, sombras, espaciado) | Fuente de verdad. Se copia tal cual a `src/styles/` |
| `design/styles/veridia.css` | CSS de los 21 componentes (clases `vd-*`) | Referencia visual: se traduce a componentes, no se importa entero |
| `design/tokens.json` | Los mismos tokens en JSON | Para mapear al tema de Tailwind |
| `design/BRAND.md`, `design/components/*.md` | Reglas de marca y guía de cada componente | Leer antes de construir cada componente |
| `design/screens/**.html` | Las 44 pantallas en HTML estático (se abren en el navegador) | Referencia exacta de estructura, textos y estilos |
| `design/png/**` | Capturas de cada pantalla | Comparación visual rápida |
| `design/SCREENS.md` | Lista de pantallas en orden del flujo | Checklist |
| `public/brand/` | Logos SVG (principal, institucional, símbolo, avatar) | Van a `public/brand/` |

Copia toda la carpeta `veridia-handoff/` dentro del repo como `design-handoff/` (no se despliega; es referencia).

## Fase 0 · Reconocer el repo (sin escribir código)

1. Leer la estructura: ¿ya existe el proyecto Astro? ¿Tailwind 3 o 4? ¿shadcn instalado? ¿Dónde está el backend?
2. Revisar `package.json`, `astro.config.*`, `tailwind.config.*` o el CSS de Tailwind, y `components.json` si existe.
3. Reportar lo que hay y lo que falta, y proponer la estructura de carpetas antes de tocar nada.

Salida: un resumen corto y la lista de dependencias a instalar. Esperar aprobación.

## Fase 1 · Fundaciones

1. Si no existe: proyecto Astro con `@astrojs/react` y `@astrojs/tailwind` (o Tailwind 4 con `@tailwindcss/vite`), TypeScript estricto.
2. `src/styles/tokens.css` = `design/styles/tokens.css`. Importarlo en el layout global.
3. Tema de Tailwind desde los tokens: `colors` (brand-ink, brand-blue, hero-start, hero-end, tint, tint-strong, ok/warn/stop/none y sus `-bg`, text, text-muted, bg, surface, border, border-strong), `borderRadius` (sm 12, md 16, lg 24, xl 32, pill), `boxShadow` (soft, float), `fontFamily.sans` = Inter.
4. shadcn: inicializar y apuntar sus variables (`--primary`, `--background`, `--ring`, `--radius`…) a los tokens de Veridia.
5. Inter desde Google Fonts; íconos con `lucide-react` (trazo 1,8).
6. Logos a `public/brand/`.

Hecho cuando: una página `/design` muestra colores, tipografía y radios con los tokens.

## Fase 2 · Componentes base (React, `src/components/veridia/`)

Construir en este orden, cada uno con sus variantes, comparando contra `design/components/<Nombre>.md` y la clase `vd-*` equivalente:

1. Button (primary con círculo y flecha, secondary, ghost, danger, sm, link) · IconButton
2. Field (texto, select, error) · Segmented · CodeInput (4 dígitos) · Timer · Checkbox de motivo (Option)
3. StatusCard (verde, amarillo, rojo, sin historial, bloqueo) · Badge · ConnectionChip
4. HeroCard · Stat / Overview · QuickActions
5. MobileShell (header + main + footer, 390 de ancho máximo) · BottomNav
6. DesktopShell con Sidebar · DataTable · Tabs · Callout · Timeline · SidePanel

Mostrar todos en `/design`. Reglas: nada de hex sueltos, solo tokens; el color del semáforo siempre con ícono y texto; objetivos táctiles de 44 px o más; `aria-label` en botones de solo ícono.

## Fase 3 · App del funcionario (`/app/...`)

Prioridad demo (en este orden):
1. F01 inicio de sesión → F02 código → F04 PIN → F05 descarga → F06 jornada
2. F07 buscar → F08 verde / F09 y F09b amarillo / F10 rojo / F12 sin historial
3. F14 verificar → F16 registrar → F17 comprobante
4. Estados de error: F02b, F02c, F04b, F04c, F14b, F11
5. F15 sin conexión, F18 pendientes, F19 terminar jornada

Cómo:
- Un flujo React por isla (`FuncionarioApp`) con un estado simple de pantalla; o rutas Astro por pantalla si el equipo prefiere URLs. Decidir en la Fase 0.
- Datos de prueba en `src/mocks/` (persona verde, amarillo por compatibilidad, amarillo por identidad, rojo del caso de la demo, sin historial). El semáforo se calcula en una función pura `semaforo(documento, apoyo, tabla)` con esos mocks, para que el backend la reemplace después.
- Los recuadros "Prototipo" de los diseños NO van a producción: en su lugar, los mocks deciden la rama.

## Fase 4 · Paneles de entidad y veeduría (`/panel/...`)

Prioridad demo:
1. L0 ingreso → A2 pagos → A2a revisar antes de pagar → A2b resultado
2. A1 cargar lista → A1a revisar duplicado
3. V1 bandeja → V2 caso no reconocido → V2b posible cobro (solo veeduría)
4. Resto: A3/A3a/A3b, A4, A5, A6, V3–V7

Mismo DesktopShell; el menú cambia según el rol (entidad o veeduría).

## Fase 5 · Integración y PWA (después de la demo, o si sobra tiempo)

- Contrato de API con Iván: búsqueda + semáforo, registrar entrega, alertas, pagos. Reemplazar los mocks por llamadas a Hono.
- PWA con `@vite-pwa/astro`; lista del punto cifrada en IndexedDB; cola de pendientes sin conexión.
- Auth real: código por WhatsApp/SMS, PIN local, bloqueo temporal.

## Forma de trabajo

- Un commit por componente o por pantalla, mensajes en español y cortos. PR a `main` al cerrar cada fase.
- Antes de cada pantalla: abrir su HTML en `design/screens/` y su PNG; al terminar, comparar lado a lado.
- No inventar textos: copiar los del HTML.
- Si algo del diseño no se puede hacer bien en el tiempo, avisar y proponer la versión simple.
