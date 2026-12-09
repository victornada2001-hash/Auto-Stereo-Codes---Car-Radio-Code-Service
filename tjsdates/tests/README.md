# Controles de navegador de TJSDATES

Desde la raíz del repositorio, con Node.js 22 o posterior:

```sh
npm ci --prefix tjsdates/tests
npx --prefix tjsdates/tests playwright install --with-deps chromium --only-shell
npm --prefix tjsdates/tests run check
node tjsdates/tests/healthcheck.mjs
```

Si ya hay un ejecutable de Chromium compatible, se puede usar
`CHROMIUM_EXECUTABLE_PATH=/ruta/a/chromium` al correr `run check` y omitir la instalación
del navegador de Playwright.

Los casos cargan la aplicación real (HTML, CSS y JS del repositorio) en Chromium
desde un servidor en `127.0.0.1`; todas las llamadas a Supabase son simuladas. No
utilizan cuentas reales, datos ni ubicaciones de usuarios, ni credenciales de
pago. Se interceptan las peticiones externas, se bloquean los service workers y
no se contacta a producción. Las pruebas fallan ante excepciones de página o
recursos locales esenciales que no cargan. Los anchos de 390, 768 y 1280 px
comprueban controles y flujos en teléfonos, tabletas y escritorio; no reemplazan
Safari de iOS ni dispositivos reales.

Antes de lanzar: comprobar en una base de pruebas separada la entrega de correo,
almacenamiento y moderación, sincronización de chat entre cuentas, permisos y
RLS, geolocalización/PostGIS, bloqueo/reportes, PWA instalable y actualización
de caché. Pagos requieren credenciales de sandbox y pruebas de compra,
cancelación, reembolso y entrega de beneficios; aquí no se hacen cargos.
