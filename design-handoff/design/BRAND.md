# Veridia — design system

Veridia es un protocolo de confirmación ciudadana para ayudas públicas en Colombia: **las entidades dicen qué entregaron; los comerciantes confirman qué recibieron.** Este sistema cubre cuatro superficies: la app del funcionario (PWA móvil), los mensajes al comerciante (WhatsApp y SMS), el panel de la entidad y el panel de la veeduría.

## Voz y contenido

- Español de Colombia, tuteo, frases cortas. "Ingresa el código", no "Por favor digite su código de verificación".
- La voz es la de quien recibe, no la de la entidad: Veridia acompaña al comerciante, no lo vigila.
- Decir siempre qué pasa y qué sigue: "No se entrega. Le llega un SMS con cómo apelar."
- Nunca culpar ni dar pistas de seguridad: "Datos incorrectos" sin decir cuál.
- Datos personales siempre enmascarados: documento `···· 4567`, celular `***4521`, nombre `Mar** L***`. Personas en el panel como código anónimo (RX-3P9A).
- Sin signos de exclamación, sin emojis, sin tecnicismos (nada de "hash", "sincronizar" en lo que lee el comerciante).

## Principios

1. **El color nunca va solo.** Todo estado lleva ícono + texto + color (StatusCard, Badge).
2. **Una tarea por pantalla** en la app del funcionario; acción principal abajo, ancho completo.
3. **Pensado para gama baja y sol**: objetivo táctil `tap-min` (48 px), texto base 16 px, nunca menos de 13 px, contraste AA en todo.
4. **Sin atajos**: no existe un botón para saltar un rojo; las listas de motivos son cerradas.
5. **Suave y flotante.** Tarjetas blancas con `shadow-soft` sobre un fondo gris frío (`bg`); nada de bordes duros salvo en campos. Lo importante va en una tarjeta oscura en degradado (HeroCard).

## Estilo

Redondo, aireado y sereno, con un solo acento oscuro por pantalla:

- **Fondo** `bg` gris frío; **tarjetas** blancas, radio `radius-lg` (24 px), `shadow-soft`.
- **Hero**: degradado `hero-start` → `hero-end` con un círculo translúcido como textura. Abre las pantallas clave (jornada, buscar) y lleva la cifra o la pregunta principal. Una por pantalla.
- **Tarjetas pálidas** `tint` para resúmenes (Overview), avisos y el contador.
- **Pills** para todo lo que se toca: botones, búsqueda, segmentados, pestañas, navegación inferior. El botón principal lleva un círculo blanco con flecha.
- **IconButtons circulares** de 44 px para volver, notificaciones, filtros.
- **Pesos medios**: títulos 600, cifras grandes 500. El contraste lo da el tamaño y el color, no el negro.
- Sin fotos de personas: Veridia no muestra caras de beneficiarios ni funcionarios. Si hace falta imagen, ilustración o el símbolo.

## Color

Identidad: `brand-ink` (Azul profundo) para logo, títulos y la acción principal; `brand-blue` (Azul ciudadano) para enlaces, foco y énfasis. Los dos trazos del símbolo cuentan la historia: el oscuro es la entidad que entrega, el azul es el ciudadano que confirma; el punto es la persona.

`brand-yellow` y `brand-red` existen **solo** en la versión institucional del logo (franja tricolor), para el pitch y convenios con entidades. Nunca en la app, nunca como estado, error o botón.

Estados del proceso, cada uno con texto/ícono y fondo:

| Estado | Tokens | Ícono | Dice |
|---|---|---|---|
| Verde | `ok` / `ok-bg` | check en círculo | Se puede entregar · Se paga |
| Amarillo | `warn` / `warn-bg` | triángulo | Entrega con alerta · Decides tú |
| Rojo | `stop` / `stop-bg` | X en círculo | No entregar · No se paga · Bloqueado |
| Sin historial | `none` / `none-bg` | círculo vacío | Sin historial · Verificada en el punto |

Superficies: `hero-start` / `hero-end` (degradado de las tarjetas hero, texto blanco y `on-hero-muted`), `tint` y `tint-strong` (azules pálidos para resúmenes, íconos de acceso y estados elegidos).

Neutros: `text`, `text-muted` (5:1 mínimo; nunca un gris más claro), `bg` (página, gris frío), `surface` (tarjetas y campos), `border` (separadores internos) y `border-strong` (borde de campos, 3,2:1).

## Tipografía

Inter (Google Fonts), una sola familia, pesos medios. Títulos `display` 28 px y `title` 26 px a 600 con tracking -0,01em; `status-title` 22 px; `body` 16 px; `label` 15 px; `help` 14 px en `text-muted`; `caption` 13 px. Cifras grandes (`timer` 28 px, `stat` 32 px) a 500 con `tabular-nums`. Inter es una propuesta: si el branding define otra familia, se cambia en `type.families`.

## Espaciado y forma

Base 4: `space-1` a `space-10`. Padding de pantalla móvil `space-5`, de escritorio `space-10`. Radios generosos: `radius-sm` 12 (chips), `radius-md` 16 (campos, filas), `radius-lg` 24 (tarjetas, semáforo, paneles), `radius-xl` 32 (hojas sobre un hero), `radius-pill` (botones, navegación, badges). Sombras: `shadow-soft` para tarjetas, `shadow-float` para navegación inferior, hero y botón principal.

## Logos

En el grupo Logos:

- **veridia-principal.svg** — símbolo + palabra, sin franja. Es la que ve la gente: app, sidebar, login.
- **veridia-institucional.svg** — con franja tricolor y línea inferior. Solo pitch, presentaciones a entidades y convenios. La línea "Sistema operativo" está pendiente de cambio.
- **veridia-simbolo.svg** — solo la V con el punto. Header móvil.
- **veridia-avatar.svg** — símbolo sobre blanco para el avatar de WhatsApp. A 40 px es lo único que se lee.

La palabra va sin tilde: Veridia. Zona de respeto: la altura del punto alrededor. Nunca sobre fondos de estado.

## Íconos

Íconos de trazo redondeado de 1,8 px en una caja de 24 (estilo Lucide), en `currentColor`. Los cuatro de estado son la excepción: check, triángulo lleno, X y círculo, más gruesos, dentro de un círculo blanco. Para el código se recomienda `lucide-react`, que ya usa shadcn.

## Superficies

| Superficie | Tamaño | Componentes base |
|---|---|---|
| App del funcionario | 390 × 844 | MobileHeader, HeroCard, QuickActions, BottomNav, ConnectionChip, IconButton, Field, Segmented, CodeInput, Timer, Option, StatusCard, Stat (Overview), Button |
| Mensajes al comerciante | WhatsApp y SMS | Chat |
| Panel de entidad | 1440 × 900 | Sidebar, Stat, DataTable, Field, Callout, Button, IconButton |
| Panel de veeduría | 1440 × 900 | Sidebar, Tabs, DataTable, Timeline, Callout |

Los componentes son clases CSS con prefijo `vd-` en `components/bundle.css`; cada uno tiene su guía y su vista previa.
