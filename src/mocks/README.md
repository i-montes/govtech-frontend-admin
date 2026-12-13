# Datos de prueba de la demo

Estos datos reemplazan los recuadros "Prototipo" del diseño. Solo se usan hasta que exista el backend (Fase 5). Las pantallas no los importan directamente: pasan por `src/features/funcionario/data.ts` y `auth.ts`.

## Inicio de sesión del funcionario

Con `PUBLIC_OPERADOR_AUTH=api` (por defecto) el ingreso usa el backend real, con su operador de prueba: cédula `1000000001`, expedida el `2010-05-14`, código `1234`. Para que entre sin esperar aprobación, `PUBLIC_DEMO_DEVICE_ID` debe ser `demo-dispositivo-00000000000001`, el dispositivo de prueba ya aprobado para ese operador.

Con `PUBLIC_OPERADOR_AUTH=demo`, el ingreso se imita en el navegador con la forma de la API (`docs/api.md`, "App del operador"). Ahí cualquier documento válido y cualquier fecha de expedición pasada sirven:

- Cédula: solo números, de 3 a 20 dígitos.
- PPT y pasaporte: de 3 a 20 letras o números.

Lo que decide es el código:

| Código o documento | Resultado |
|---|---|
| Código `1234` | Entra (F04 crear PIN) |
| Cualquier otro código | F02b "Datos incorrectos". Al tercer intento el código ya no sirve: vuelve a F01 con un aviso y se pide otro |
| Documento `22222222` con código `1234` | F03 "Este celular espera aprobación" (pantalla que no está en el diseño) |
| Más de 5 pedidos o verificaciones en un minuto | F02c "Demasiados intentos": espera de 60 segundos |

El PIN es el que se crea en F04. Al entrar por enlace directo a una pantalla con sesión, el PIN es `1234`.

## Semáforo (F07 · buscar comerciante)

Las respuestas de jornada, lista y compatibilidad tienen la forma de la API (`operator-api.ts`). La lista solo trae datos enmascarados y una `clave` por persona; el documento escrito se convierte en esa clave para buscarlo sin señal.

Apoyo del día: Mercado · Alcaldía de Cali. Todos los documentos de la demo son cédulas: el mismo número con otro tipo de documento sale "Sin historial".

| Documento | Resultado | Por qué |
|---|---|---|
| 1012344567 | Verde (F08) | Recibió Kit escolar, y hay regla "Kit escolar → Mercado" compatible |
| 52880921 | Amarillo (F09) | Recibió Kit de trabajo y no hay regla "Kit de trabajo → Mercado" |
| 1144031290 | Amarillo (F09b) | Temis duda de la identidad |
| 1130443310 | Rojo (F10) | Ya recibió Mercado el 3 dic |
| Cualquier otro | Sin historial (F12) | No está en la lista del punto |

Prerregistro (F12): el código que le llega al comerciante es `2580`.

Código que dicta el comerciante (F14): `2580`. Tres fallos lo bloquean 2 horas (F14b).

## Enlaces directos

`/app/jornada/`, `/app/resultado/amarillo-motivo/`, etc. (ver `screenSlugs` en `src/features/funcionario/screens.ts`) abren esa pantalla con el estado de la demo, para presentarla o compararla con su PNG en `design-handoff/design/png/`.
