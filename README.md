# ProxiPromo · Prototipo de prueba

Prototipo **sencillo** (no es un producto final) del proyecto ABP **ProxiPromo**, para la materia *Creación de Valor y Emprendimiento* (UIDE, Loja · docente: Alex Cárdenas). Equipo: Miguel Ponce y compañero.

👉 **Enlace en vivo:** https://nicoache05.github.io/proxipromo-prototipo/

## ¿Qué es?

ProxiPromo envía cada día a las 9 a. m. un mensaje (estilo WhatsApp) con **una oferta válida solo ese día** en un local de Loja, con su horario y un código para mostrar en caja.

- **Cliente:** jóvenes de 18 a 30 años en Loja que van a cafeterías y comida rápida.
- **Problema:** no se enteran de las ofertas del día y, cuando ven una promo, no saben si sigue vigente ni cómo canjearla.

El prototipo simula el celular en 3 pantallas:

1. **Chat** con el mensaje de las 9 a. m.: local, oferta, horario y botón **Ver mi código**.
2. **Código** grande (PROXI-4821) con "Muéstralo en caja" y contador de tiempo restante.
3. **Canje confirmado** al tocar **Ya lo mostré en caja**.

> La oferta "2x1 en capuchinos" en El Café de la Casa es un **ejemplo** para la prueba, no una promoción real.

## Supuesto que probamos

> "Un joven de 18 a 30 años entenderá la oferta del día y sabrá qué mostrar en caja para canjearla sin ayuda."

El guion está en [GUION_PRUEBA.md](GUION_PRUEBA.md) y la ficha de una página en [ficha.html](ficha.html) (abrir y *Imprimir → Guardar como PDF*).

## Cambiar la oferta

Todo el texto editable está en **un solo lugar**: [`config.js`](config.js) (local, oferta, horario, código).

## Modo observador

Abre el enlace con `?observador=1`:

https://nicoache05.github.io/proxipromo-prototipo/?observador=1

Aparece un punto discreto (•) abajo a la derecha. Ahí eliges el participante, marcas si es un compañero simulando el rol y tocas **Iniciar intento**. Desde ese momento se registra en `localStorage` **de ese celular**: cada toque, en qué pantalla, y cuántos segundos tardó en llegar al código y en confirmar el canje. El botón **Descargar CSV** baja los datos. Empieza vacío; no trae datos inventados.

> Importante: la prueba debe hacerse en el mismo celular donde se abrió el modo observador, porque los datos quedan guardados solo en ese dispositivo.

El reloj del prototipo arranca en **9:00** al abrir la página o al iniciar un intento (coincide con la situación "Son las 9 a. m."), y el contador cuenta hasta la hora de fin de la oferta.

## Cómo correrlo en tu computadora

Es HTML, CSS y JS puro, sin backend ni claves.

- Opción rápida: abre `index.html` con doble clic.
- Con servidor local (si tienes Node): `npx serve .` y abre la dirección que indique.

Para tomar capturas de una pantalla concreta: `index.html?pantalla=codigo` o `index.html?pantalla=canje`. Las capturas están en [`/capturas`](capturas).

## Archivos

| Archivo | Para qué |
|---|---|
| `index.html`, `styles.css`, `app.js` | El prototipo |
| `config.js` | Texto de la oferta (editar aquí) |
| `GUION_PRUEBA.md` | Guion y tabla para anotar resultados |
| `ficha.html` | Ficha de una página, imprimible a PDF |
| `capturas/` | Capturas de las 3 pantallas |
