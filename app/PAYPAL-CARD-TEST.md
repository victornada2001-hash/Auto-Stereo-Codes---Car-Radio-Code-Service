# Pago con tarjeta en AutoStereoCodes.com

El formulario activo es `/solicitar`. La vista de prueba conserva el precio de **17.99 USD** y el servicio **Honda / Acura**. Los campos de número, vencimiento y CVV son componentes alojados por PayPal. El servidor recibe un ID de orden, no los datos de la tarjeta. El sitio actual utiliza el flujo existente de PayPal si la prueba no está habilitada.

## Vista de prueba (sin cobros reales)

1. Configurar una app REST de PayPal Sandbox apta para Card Fields. En una vista previa aislada o en local, configurar `PAYPAL_MODE=sandbox`, `PAYPAL_CARD_TEST=1`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` y un `PAYPAL_SESSION_SECRET` aleatorio de al menos 24 caracteres.
2. Usar un proyecto de Supabase **solo para pruebas**, con `supabase/schema.sql`, distinto al de producción. Asignar su URL y llave secret a `SUPABASE_CARD_TEST_URL` y `SUPABASE_CARD_TEST_SECRET_KEY`. No reutilizar datos ni llaves de producción. Nunca poner credenciales en variables `NEXT_PUBLIC_*`, Git o chat.
3. Abrir `/solicitar?lang=es`. Pagar con una tarjeta generada en el panel Sandbox de PayPal y verificar que el folio de prueba se guarde una sola vez. Probar rechazo, cancelación, pérdida de conexión, Chrome móvil y Safari iPhone.
4. Antes de activar tarjetas reales: confirmar por separado que la cuenta mexicana tiene Expanded Checkout habilitado para el negocio y la moneda acordada; verificar recuperación de pagos confirmados sin solicitud, conciliación y notificaciones; y probar el flujo completo en una copia aislada. Este cambio no habilita tarjetas reales.

Fuentes: [PayPal Card Fields SDK v6](https://developer.paypal.com/expanded/card-fields), [PayPal Sandbox](https://developer.paypal.com/tools/sandbox/).

## Verificación de la implementación

Pruebas Chromium con tamaño móvil y servicios simulados: formulario y campos obligatorios; cancelación; rechazo; emisión del folio tras confirmar el pedido; recarga sin duplicar; recuperación del mismo pedido tras un error de guardado; rechazo sin sesión y pantalla sin recibo confirmado. No se usó una tarjeta ni la base en producción. Estas pruebas no sustituyen una transacción de punta a punta con el Sandbox de PayPal.
