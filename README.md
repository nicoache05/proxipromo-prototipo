# ProxiPromo · Prototipo de prueba (web + app instalable)

Prototipo **sencillo** (no es un producto final) del proyecto ABP **ProxiPromo**, para la materia *Creación de Valor y Emprendimiento* (UIDE, Loja · docente: Alex Cárdenas). Equipo: Miguel Ponce y compañero.

👉 **Enlace en vivo:** https://nicoache05.github.io/proxipromo-prototipo/

## ¿Qué es?

ProxiPromo envía cada día a las 9 a. m. un mensaje (estilo WhatsApp) con **una oferta válida solo ese día** en un local de Loja, con su horario y un código para mostrar en caja.

- **Cliente:** jóvenes de 18 a 30 años en Loja que van a cafeterías.
- **Problema:** no se enteran de las ofertas del día y, cuando ven una promo, no saben si sigue vigente ni cómo canjearla.

## Cómo funciona

- **Usuarios: personas** → usan la app **gratis**.
- **Clientes: cafeterías** → pagan una **suscripción mensual**. Es nuestro segmento principal: la app es **solo de cafeterías**.
- **Notificación por cercanía:** cuando una persona entra en el **radio del plan** del local (30, 100 o 300 m), le llega la notificación con la promo. Al tocarla ve su código para mostrar en caja.

**Pantalla de inicio** con dos entradas: **Ver promos de cafeterías** (personas) y **Tengo una cafetería**.

### Tengo una cafetería (cliente que paga)
- **3 planes** en tarjetas comparables (precios **de ejemplo**, mensuales en USD; referencia: un café en Loja gasta menos de 200 USD/mes en publicidad):

| | Básico | Medio (Recomendado) | Premium |
|---|---|---|---|
| Precio de ejemplo | $15/mes | $35/mes | $69/mes |
| Promociones por semana | 1 | 3 | 5 |
| Radio de aviso a personas | 30 m | 100 m | 300 m |
| Asistente de IA para redactar | — | ✓ | ✓ |
| Programación de horario | — | ✓ | ✓ |
| Estadísticas de avisos, vistas y canjes | — | — | ✓ |
| Aparición destacada en la lista | — | — | ✓ |
| Soporte prioritario | — | — | ✓ |

- **Suscribirme** abre un **pago simulado** con el aviso visible *"Prototipo: no se cobra nada"*. No pide datos de tarjeta, solo el nombre de la cafetería y un método simulado. Después muestra una confirmación.
- **Panel de la cafetería:**
  - **Ubicación del local:** se toca el mapa o se usa **"Usar mi ubicación actual (GPS)"**. El círculo muestra el radio de aviso del plan.
  - **Crear promoción:** día (de esta semana en adelante), nombre de la cafetería, oferta y horario de validez.
  - El botón **"Ayúdame con IA"** (simulado, con texto sugerido de ejemplo) solo aparece en Medio y Premium.
  - El panel **respeta el límite semanal** del plan (semana de lunes a domingo).

### Promos de cafeterías (personas, gratis)
Diseñada como se vería la app publicada:
- Cabecera con el estado de la ubicación y una campana 🔔 para activar los avisos.
- Tarjeta **"Activar ubicación y avisos"**, que pide en un solo toque el permiso de ubicación (GPS real) y el de notificaciones.
- **Filtros:** ☕ Todas, 🟢 Vigentes ahora, ⭐ Destacadas. El emoji de cada tarjeta (☕ 🥐 🍰 🥤 🍪) se elige según la oferta.
- **🔥 Estás cerca:** las promos de los locales en cuyo radio estás (o que ya te avisaron hoy).
- **Promos de hoy:** el resto, con la distancia y cuántos metros faltan para recibir el aviso.
- **Ya terminaron hoy:** las caducadas, en gris y plegadas al final.
- Cada tarjeta muestra local, oferta, estado (**Vigente** / **Más tarde**), "Válido hoy de 15:00 a 18:00" y la distancia. Las promos de cafeterías **Premium** salen primero con ⭐ Destacado.
- El código se recibe **al pasar cerca**: al tocar la notificación se abre un **boleto** con el código grande, "Muéstralo en caja", el contador del tiempo restante y el botón **Ya lo canjeé**.
- Las promos creadas en el panel de la cafetería **aparecen aquí** y avisan igual (se guardan en `localStorage` del dispositivo).
- Incluye **5 cafeterías de ejemplo** ficticias o genéricas alrededor del Parque Central, marcadas como "Ejemplo".

### Probar con GPS real (en la calle)
1. En **Tengo una cafetería**, suscríbete (pago simulado) y, **parado en el lugar del "local"**, toca **"Usar mi ubicación actual (GPS)"**. Crea una promo para hoy.
2. En el mismo celular, ve a **Ver promos de cafeterías → Activar ubicación y avisos**.
3. Aléjate más que el radio del plan y vuelve caminando: al entrar al radio llega la notificación.

### Modo demo para presentar en clase (oculto)
Si no pueden caminar hasta un local, abran **`…/proxipromo-prototipo/?demo=1#promos`**. Cada promo muestra un botón **"Simular que paso cerca"** que dispara la notificación. Sin `?demo=1` ese botón no aparece.

> **Limitación del prototipo:** al ser una web/PWA sin servidor, la ubicación solo se revisa **mientras la app está abierta** (pantalla encendida). Una app real necesitaría ubicación en segundo plano y un servidor de notificaciones. El GPS del celular puede tener un error de ±10–30 m, más bajo techo.

### Mensaje de las 9 a. m. (flujo original)
Sigue igual en [`mensaje.html`](mensaje.html): chat con la oferta → código PROXI-4821 → "Canje confirmado". Se abre directamente con el enlace `mensaje.html`.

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
- `PROXI_PLANES`: precios de ejemplo, promos por semana, radio de aviso y beneficios de cada plan.
- `PROXI_EJEMPLOS`: las cafeterías de ejemplo (plan, posición en metros y promo).
- `PROXI_MAPA`: punto de referencia del mapa (Parque Central de Loja).

## Modo observador (prueba con participantes)

https://nicoache05.github.io/proxipromo-prototipo/mensaje.html?observador=1

(El enlace antiguo `…/?observador=1` redirige aquí.)

Aparece un punto discreto (•) abajo a la derecha. Ahí eliges el participante, marcas si es un compañero simulando el rol y tocas **Iniciar intento**. Desde ese momento se registra en `localStorage` **de ese celular**: cada toque, en qué pantalla, y cuántos segundos tardó en llegar al código y en confirmar el canje. El botón **Descargar CSV** baja los datos. Empieza vacío; no trae datos inventados.

> La prueba debe hacerse en el mismo celular donde se abrió el modo observador.

En `mensaje.html` el reloj arranca en **9:00** (coincide con "Son las 9 a. m."). En la sección de promos se usa la **hora real** del celular para saber si una promo está vigente o caducó.

## Borrar datos de prueba

En el panel de la cafetería: **Borrar datos de prueba**. Borra la suscripción, las promos, los avisos y los canjes guardados en ese dispositivo.

## Cómo correrlo en tu computadora

Es HTML, CSS y JS puro, sin backend ni claves. El service worker necesita un servidor (no funciona con doble clic):

- Con Node: `npx serve .` y abre la dirección que indique.

Capturas del flujo de las 9 a. m.: `mensaje.html?pantalla=codigo` o `mensaje.html?pantalla=canje`. Están en [`/capturas`](capturas).

## Archivos

| Archivo | Para qué |
|---|---|
| `index.html`, `portal.css`, `portal.js` | Inicio, sección cafeterías y sección personas |
| `mensaje.html`, `app.js` | Flujo del mensaje de las 9 a. m. + modo observador |
| `styles.css` | Estilos comunes |
| `config.js` | Textos, planes y ejemplos (editar aquí) |
| `manifest.webmanifest`, `sw.js`, `icons/` | App instalable (PWA) |
| `GUION_PRUEBA.md` | Guion y tabla para anotar resultados |
| `ficha.html` | Ficha de una página, imprimible a PDF |
| `capturas/` | Capturas de las 3 pantallas del mensaje |
