# ProxiPromo · Prototipo de prueba (web + app instalable)

Prototipo **sencillo** (no es un producto final) del proyecto ABP **ProxiPromo**, para la materia *Creación de Valor y Emprendimiento* (UIDE, Loja · docente: Alex Cárdenas). Equipo: Miguel Ponce y compañero.

👉 **Enlace en vivo:** https://nicoache05.github.io/proxipromo-prototipo/

## ¿Qué es?

ProxiPromo envía cada día a las 9 a. m. un mensaje (estilo WhatsApp) con **una oferta válida solo ese día** en un local de Loja, con su horario y un código para mostrar en caja.

- **Cliente:** jóvenes de 18 a 30 años en Loja que van a cafeterías y comida rápida.
- **Problema:** no se enteran de las ofertas del día y, cuando ven una promo, no saben si sigue vigente ni cómo canjearla.

## Qué incluye

**Pantalla de inicio** con dos entradas: **Soy estudiante** y **Soy negocio**.

### Soy negocio
- **3 planes** en tarjetas comparables (precios **de ejemplo**, mensuales en USD; referencia: un café en Loja gasta menos de 200 USD/mes en publicidad):

| | Básico | Medio (Recomendado) | Premium |
|---|---|---|---|
| Precio de ejemplo | $15/mes | $35/mes | $69/mes |
| Promociones al día | 1 | 3 | hasta 10 |
| Alcance | 30 m | 100 m | 300 m |
| Asistente de IA para redactar | — | ✓ | ✓ |
| Programación de horario | — | ✓ | ✓ |
| Estadísticas de vistas y canjes | — | — | ✓ |
| Aparición destacada en la lista | — | — | ✓ |
| Soporte prioritario | — | — | ✓ |

- **Suscribirme** abre un **pago simulado**: aviso visible *"Prototipo: no se cobra nada"*. No pide datos de tarjeta; solo el nombre del negocio y un método simulado. Luego muestra una confirmación.
- **Panel del negocio** para crear la promo del día: nombre del local, oferta, horario de validez. El botón **"Ayúdame con IA"** (simulado, con texto sugerido de ejemplo) solo aparece en Medio y Premium. El panel **respeta el límite de promos al día** del plan.

### Soy estudiante
- **Lista de promociones del día** con local, oferta, horario ("Válido hoy de 15:00 a 18:00"), distancia y estado: **Vigente**, **Más tarde** o **Caducada**. Las caducadas salen en gris, tachadas y al final, y no se pueden abrir.
- **Filtro por distancia:** 30, 100 o 300 m.
- Al tocar una promo: **código grande** con "Muéstralo en caja", **contador del tiempo restante** y botón **Ya lo canjeé**.
- Las promos creadas en el panel del negocio **aparecen aquí** (se guardan en `localStorage` del dispositivo). Para la demo, la distancia al estudiante se simula dentro del alcance del plan.
- Incluye **5 locales de ejemplo** ficticios o genéricos (cafeterías y comida rápida), marcados como "Ejemplo". Los horarios son distintos, así que a cualquier hora habrá promos vigentes y caducadas.

### Mensaje de las 9 a. m. (flujo original)
Sigue igual en [`mensaje.html`](mensaje.html): chat con la oferta → código PROXI-4821 → "Canje confirmado". También se abre desde el inicio con "Ver el mensaje de las 9 a. m. (demo)".

> Todos los locales, ofertas y precios son **de ejemplo**. No hay backend, ni cobros reales, ni resultados de pruebas inventados.

## Instalar como app (PWA)

Tiene `manifest.webmanifest` y un service worker (`sw.js`), así que se puede instalar y abrir sin conexión.

- **Android (Chrome):** abre el enlace en vivo → toca **📲 Instalar app** en el inicio, o menú ⋮ → *Instalar app* / *Agregar a pantalla principal*.
- **iPhone (Safari):** botón **Compartir** → *Agregar a inicio*.

## Supuesto que probamos

> "Un joven de 18 a 30 años entenderá la oferta del día y sabrá qué mostrar en caja para canjearla sin ayuda."

El guion está en [GUION_PRUEBA.md](GUION_PRUEBA.md) y la ficha de una página en [ficha.html](ficha.html) (abrir y *Imprimir → Guardar como PDF*).

## Editar textos, planes y ejemplos

Todo está en **un solo archivo**: [`config.js`](config.js).
- `PROXI_CONFIG`: la oferta del mensaje de las 9 a. m.
- `PROXI_PLANES`: precios de ejemplo, límites, alcance y beneficios de cada plan.
- `PROXI_EJEMPLOS`: los locales y promociones de ejemplo.

## Modo observador (prueba con participantes)

https://nicoache05.github.io/proxipromo-prototipo/mensaje.html?observador=1

(El enlace antiguo `…/?observador=1` redirige aquí.)

Aparece un punto discreto (•) abajo a la derecha. Ahí eliges el participante, marcas si es un compañero simulando el rol y tocas **Iniciar intento**. Desde ese momento se registra en `localStorage` **de ese celular**: cada toque, en qué pantalla, y cuántos segundos tardó en llegar al código y en confirmar el canje. El botón **Descargar CSV** baja los datos. Empieza vacío; no trae datos inventados.

> La prueba debe hacerse en el mismo celular donde se abrió el modo observador.

En `mensaje.html` el reloj arranca en **9:00** (coincide con "Son las 9 a. m."). En la sección de estudiantes se usa la **hora real** del celular para saber si una promo está vigente o caducó.

## Borrar datos de prueba

En el panel del negocio: **Borrar datos de prueba**. Borra la suscripción, las promos y los canjes guardados en ese dispositivo.

## Cómo correrlo en tu computadora

Es HTML, CSS y JS puro, sin backend ni claves. El service worker necesita un servidor (no funciona con doble clic):

- Con Node: `npx serve .` y abre la dirección que indique.

Capturas del flujo de las 9 a. m.: `mensaje.html?pantalla=codigo` o `mensaje.html?pantalla=canje`. Están en [`/capturas`](capturas).

## Archivos

| Archivo | Para qué |
|---|---|
| `index.html`, `portal.css`, `portal.js` | Inicio, sección negocios y sección estudiantes |
| `mensaje.html`, `app.js` | Flujo del mensaje de las 9 a. m. + modo observador |
| `styles.css` | Estilos comunes |
| `config.js` | Textos, planes y ejemplos (editar aquí) |
| `manifest.webmanifest`, `sw.js`, `icons/` | App instalable (PWA) |
| `GUION_PRUEBA.md` | Guion y tabla para anotar resultados |
| `ficha.html` | Ficha de una página, imprimible a PDF |
| `capturas/` | Capturas de las 3 pantallas del mensaje |
