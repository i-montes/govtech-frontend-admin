# Datos de prueba de la demo

Estos datos reemplazan los recuadros "Prototipo" del diseño. Solo se usan hasta que exista el backend (Fase 5). Las pantallas no los importan directamente: pasan por `src/features/funcionario/data.ts` y `auth.ts`.

## Inicio de sesión del funcionario

Cualquier documento (solo números, 5 a 12 dígitos) y cualquier fecha de expedición pasada sirven. Lo que decide es el código:

| Código que llega al celular | Resultado |
|---|---|
| `1234` | Entra (F04 crear PIN) |
| Cualquier otro | F02b "Datos incorrectos"; al tercer intento, F02c (bloqueo de 3 minutos) |

El PIN es el que se crea en F04. Al entrar por enlace directo a una pantalla con sesión, el PIN es `1234`.

## Semáforo (F07 · buscar comerciante)

Apoyo del día: Mercado · Alcaldía de Cali. Todos los documentos son cédulas.

| Documento | Resultado | Por qué |
|---|---|---|
| 1012344567 | Verde (F08) | Recibió Kit escolar, compatible con Mercado |
| 52880921 | Amarillo (F09) | Recibió Kit de trabajo y no hay regla con Mercado |
| 1144031290 | Amarillo (F09b) | Temis duda de la identidad |
| 1130443310 | Rojo (F10) | Ya recibió Mercado el 3 dic |
| Cualquier otro | Sin historial (F12) | No está en la lista del punto |

Código que dicta el comerciante (F14): `2580`. Tres fallos lo bloquean 2 horas (F14b).

## Enlaces directos

`/app#F06`, `/app#F09b`, etc. abren esa pantalla con el estado de la demo, para presentarla o compararla con su PNG en `design-handoff/design/png/`.
