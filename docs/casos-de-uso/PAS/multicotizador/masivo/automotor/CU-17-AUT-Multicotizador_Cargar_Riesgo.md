## CU-17-AUT-Multicotizador_Cargar_Riesgo
*Actor principal:* PAS
*Actor secundario:* Compañías habilitadas para Automotor (REF CU-18 RN_1)
*Precondiciones:* El PAS tiene una cotización de Automotor abierta, con el cliente ya asociado (REF CU-10-Multicotizador_Seleccionar_o_Crear_Cliente). Hay conexión.
*Disparador:* Cargar los datos del vehículo a asegurar para poder comparar cotizaciones

*Flujo principal*
1. El sistema muestra "Cargá el vehículo" y pide la patente
2. El PAS ingresa la patente y selecciona "Continuar" (*ALT PATENTE INVALIDA, *ALT POLIZA VIGENTE DE OTRO PAS)
3. El sistema intenta decodificar el vehículo a partir de la patente y, si lo logra, completa marca, modelo/línea y año (*ALT NO DECODIFICA)
4. El PAS revisa los datos decodificados, los corrige si hace falta, y completa el código postal, la localidad, el uso (particular o comercial), si tiene GNC y si es 0&nbsp;km. No carga la suma asegurada: ese valor lo deduce la consulta a la compañía (*ALT VOLVER)
5. El PAS selecciona "Calcular cotización"
6. El sistema valida los campos obligatorios, todavía sin exigir suma asegurada (*ALT DATOS INVALIDOS)
7. El formulario muestra "Calculando…". El PAS no recupera el control. El front llama una vez a `POST /cotizar`. El hub pide el catálogo (`GET /vehiculos/v1/`, nombre e `infoauto`), resuelve la localidad y cotiza (`POST /cotizaciones/v2/auto`). Con la respuesta se pisa la suma asegurada (`suma_asegurada`) (*ALT SIN SUMA, *ALT COMPAÑIA FALLA)
8. Termina "Calculando…". El PAS sigue en el mismo formulario, con la suma ya pisada y no editable. Confirma otra vez con el mismo botón
9. Esa segunda pulsación no vuelve a consultar a las compañías. El sistema guarda el vehículo (con la suma pisada) y pasa a comparar las respuestas (REF CU-18-AUT-Multicotizador_Comparar_Cotizaciones)

*Flujos alternativos*

`2a. El PAS ingresa la patente`
2a.1. La patente no tiene el formato de una patente argentina (vieja o Mercosur)
2a.2. El sistema marca el campo como inválido, conserva lo escrito y no avanza
2a.3. **IR A (2)**

`3a. El sistema no logra decodificar el vehículo`
3a.1. La patente no corresponde a ningún vehículo que el sistema pueda identificar
3a.2. El sistema deja marca, modelo/línea y año vacíos para que el PAS los complete a mano
3a.3. **IR A (4)**

`2b. La patente tiene una póliza vigente de otro PAS`
2b.1. La patente tiene el formato correcto y está asociada a una póliza vigente registrada en el sistema cuyo PAS a cargo es otro productor
2b.2. El sistema no deja continuar y no lanza ninguna consulta a las compañías
2b.3. El sistema informa «El vehículo posee pólizas vigentes», sin mostrar datos de la póliza ni del otro productor (REF RN_14)
2b.4. El PAS corrige la patente o abandona
2b.5. **IR A (2)**
2b.6. Si la póliza vigente es del propio PAS, este flujo no se activa y el caso sigue normal (REF 6.b, CU-11)

`6.a. En la API externa hay una poliza asociada a ese bien(AUTO EN ESTE CASO) y el proveedor no deja obtener una cotizacion`
6.a.1. La patente ya esta asociada a una poliza vigente que tiene otro PAS a cargo
6.a.2. Se exponen aquellos proveedores que si lo permiten (implicara Healty check de las respuestas)
6.a.3. Se informa un mensaje 'El vehiculo posee polizas vigentes'
6.a.3 **IR A (4)**

`6.a.a` Ningun proveedor ofrece cotizaciones
6.a.a.1. La cantidad de cotizaciones obtenidas es 0. El sistema informa «El vehículo posee pólizas vigentes» y vuelve al mismo formulario de carga de datos del bien, con los campos ya autocompletados. No vuelve a la página de inicio.
6.a.a.2. **IR A (4)** con esos campos ya autocompletados.

`6.b. Quien recotiza es el PAS que emitió la póliza vigente`
6.b.1. La patente tiene una póliza ya vigente y el PAS que intenta recotizar es quien la emitió (REF CU-11)
6.b.2. Algunos proveedores solo dejan recotizar ese automotor si la póliza está vigente (activa) (REF RN_11)
6.b.3. Si quien intenta recotizar no es el PAS que la emitió, esos proveedores no devuelven cotización
6.b.4. Se exponen los proveedores que sí la devuelven (REF 6.a.2)

`4a. El PAS vuelve atrás`
4a.1. El PAS selecciona "Volver" antes de tocar "Calcular cotización"
4a.2. El sistema abre «Datos del asegurado», la pantalla anterior de este flujo, con el cliente asociado conservado (REF CU-10-Multicotizador_Seleccionar_o_Crear_Cliente)
4a.3. No se recuperan los campos que el PAS había cargado en el formulario del bien. Retrocedió sin tocar "Calcular cotización"
4a.4. **FIN**

`4b. El PAS vuelve desde la comparación, ya dadas las cotizaciones`
4b.1. Las compañías ya devolvieron cotizaciones y el PAS seleccionó "Volver" (REF CU-18 RN_12)
4b.2. El sistema muestra el formulario con los campos que el PAS cargó
4b.3. Esos datos persisten en la caché de ese cliente (REF CU-10)
4b.4. **FIN**

`6a. El sistema valida los campos`
6a.1. Falta un dato obligatorio (marca, modelo/línea, año, código postal, localidad), el año no tiene 4 números o está fuera de rango, o el código postal no tiene 4 números. La suma asegurada no se valida en este paso porque todavía no existe
6a.2. El sistema marca cada campo inválido, conserva lo escrito y no avanza. No envía ninguna consulta a las compañías
6a.3. **IR A (4)**

`7a. La consulta no devuelve suma asegurada`
7a.1. El hub responde sin `suma_asegurada`, con error de proveedor, o el valor es menor a $100.000
7a.2. Termina "Calculando…". El PAS sigue en el formulario. Se informa el error. El botón vuelve a habilitarse para reintentar (eso sí dispara otra consulta)
7a.3. **IR A (4)**

`La entrada ya trae datos del vehículo`
R.1. El PAS llegó desde una póliza vigente que está recotizando (REF CU-11-Multicotizador_Recotizar_Poliza_Existente)
R.2. El sistema muestra el formulario con la patente y los datos del vehículo precargados desde esa póliza, en lugar de pedir la patente desde cero
R.3. El PAS revisa y corrige lo que haga falta, igual que con un vehículo recién decodificado
R.4. **IR A (4)**

*Postcondiciones*
1. La cotización queda con los datos del vehículo cargados: patente, marca, modelo/línea, año, código postal, localidad, uso, GNC, si es 0&nbsp;km y suma asegurada (esta última viene de la compañía, no la escribió el PAS)
2. El sistema pasa a comparar las cotizaciones de las compañías con esos datos después de la segunda confirmación (REF CU-18-AUT)
3. Si el PAS volvió atrás sin tocar "Calcular cotización", queda en «Datos del asegurado» con el cliente conservado y no se recuperan los campos del formulario del bien (REF 4a, CU-10)
4. Las compañías se consultan en este caso recién después de la primera pulsación de "Calcular cotización", con los campos obligatorios ya validados (sin suma). Antes de ese botón no se consulta a ninguna compañía. La segunda pulsación no consulta de nuevo
5. El cliente de la cotización no se modifica por cargar el riesgo (REF CU-10)

*Reglas de negocio asociadas*
RN_1: Solo se carga el riesgo de una cotización que ya tiene un cliente asociado (REF CU-10). Ese cliente trae tipo y número de documento: DNI si es persona física, CUIT si es persona jurídica. El documento se propaga a las consultas a las compañías (REF CU-10 RN_2).
RN_2: La patente tiene que tener el formato de una patente argentina (vieja o Mercosur) antes de intentar decodificarse.
RN_3: La decodificación automática completa marca, modelo/línea y año a partir de la patente, pero el PAS siempre puede corregir lo que el sistema decodificó.
RN_4: Si el sistema no logra decodificar el vehículo, el PAS completa marca, modelo/línea y año a mano; el caso sigue igual desde ahí (*ALT NO DECODIFICA).
RN_5: Año válido: 4 números, entre 1980 y el año siguiente al actual.
RN_6: Código postal válido: 4 números.
RN_7: El PAS no tipea la suma asegurada. El sistema la pisa con `suma_asegurada` de `POST /cotizaciones/v2/auto` (vía `POST /cotizar`). Un valor ausente o menor a $100.000 no habilita la segunda confirmación (*ALT 7a).
RN_8: La consulta a las compañías ocurre en la primera pulsación de "Calcular cotización". El sistema valida los campos obligatorios (sin suma) y muestra "Calculando…" hasta obtener la suma o un error. El front no llama a Mercantil en crudo: una sola `POST /cotizar` (el ACL hace el catálogo y la cotización). La segunda pulsación confirma y navega; no vuelve a consultar (REF CU-18-AUT). Si falta un dato obligatorio en la primera pulsación, no se envía ninguna consulta (*ALT 6a). Reintentar tras error (*ALT 7a) sí dispara otra consulta.
RN_9: Si la cotización viene de una recotización (REF CU-11), los datos del vehículo llegan precargados desde la póliza de origen y el PAS puede modificar cualquiera antes de continuar.
RN_10: Cargar el riesgo no se audita, porque todavía no hay ninguna cotización de precio ni propuesta; la auditoría empieza a partir de generar la propuesta (REF CU-13 RN_4, CU 51).
RN_11: Algunos proveedores solo dejan recotizar un automotor con póliza vigente (activa) si quien intenta recotizar es el PAS que emitió esa póliza. Si quien intenta recotizar no es ese PAS, esos proveedores no devuelven cotización (REF 6.b, CU-11).
RN_12: Si ningún proveedor devuelve cotización, el PAS permanece en el mismo formulario de carga de datos del bien, con los campos ya autocompletados, y ve el mensaje «El vehículo posee pólizas vigentes» (REF 6.a.a). No vuelve a la página de inicio.
RN_13: "Volver" antes de tocar "Calcular cotización" abre «Datos del asegurado» con el cliente conservado (REF CU-10). No se recuperan los campos del formulario del bien (REF 4a). Si el PAS vuelve después de que las compañías ya cotizaron, el formulario muestra los campos que cargó y esos datos persisten en la caché de ese cliente (REF CU-18 RN_12, 4b).
RN_14: Si hay una póliza vigente registrada en el sistema que está referida al vehículo (por su patente) y su PAS a cargo es otro productor, el sistema no deja cotizar y no lanza la consulta a las compañías (*ALT 2b). Cuentan solo las pólizas registradas en el sistema; no se intenta ver las que existan en las compañías (para esas, REF 6.a y RN_11). Si la póliza vigente es del propio PAS, puede recotizar (REF 6.b, RN_11, CU-11). El chequeo responde solo si hay o no una póliza vigente de otro productor, sin devolver datos de la póliza ni del otro productor, y con el mismo mensaje y el mismo tiempo ante cualquier patente. Como un PAS podría probar patentes para saber cuáles están aseguradas por otros, el riesgo está asumido (decisión de Yaco, confirmada con Mateo, 2026-12-01). Para Hogar, Consorcio y Comercio se define qué identifica al mismo bien cuando esos ramos se habiliten (seguimiento: ERP-306).

*Riesgo registrado*
La credencial única se usa para enviar y recibir las cotizaciones de las compañías / APIs proveedoras. Es la misma conexión para toda la aplicación y, en algunos casos, está asociada a un solo PAS (un administrativo, en algunos casos). Todos los usuarios salen con esa credencial. En bienes con póliza vigente el inconveniente de `6.a` / `6.b` se repite siempre, porque la compañía no ve al PAS que opera. Si se necesitara la cartera de todos los clientes en esas APIs, no se podrá obtener: la conexión solo ve la cartera de ese único PAS / administrativo.

*Supuestos a confirmar*
SUP_1: Si la decodificación de la patente es un servicio real (por ejemplo, contra un padrón de vehículos) o si por ahora queda simulada con un vehículo fijo, como hoy en el prototipo.
SUP_2: Si el PAS puede cambiar la patente después de decodificar sin perder el resto de lo cargado, o si cambiar la patente reinicia el formulario del vehículo.
SUP_3: Si hay otros datos del riesgo que todavía no están en el prototipo y que las compañías podrían exigir para cotizar (por ejemplo, antigüedad de la licencia del conductor principal).
SUP_4: Resuelto. Orden canónico: cliente antes del riesgo (REF CU-10, cuestiones A1). El prototipo vigente va de `/cotizar/automotor` a comparar sin CU-10 (REF `docs/specs/as-built-prototipo-iteracion-1.md`).
SUP_5: Si el código postal se usa para algo más que completar el formulario (por ejemplo, para que las compañías coticen con una tarifa regional) o si solo queda guardado como dato del vehículo.
SUP_6: Si "uso comercial" de este caso es la misma pregunta que el uso que hoy pide el prototipo al ingresar la patente, o si son dos campos distintos que terminan duplicados.
SUP_7: En qué paso se hace el chequeo de póliza vigente de otro PAS. Propuesto: al ingresar la patente (*ALT 2b), para no hacer cargar todo el formulario en vano. Mientras no se confirme, el sistema no debe lanzar la consulta a las compañías si hay una póliza vigente de otro PAS (REF RN_14). Texto del mensaje: se reutiliza «El vehículo posee pólizas vigentes» (REF 6.a).
