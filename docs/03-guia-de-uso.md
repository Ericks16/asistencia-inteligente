# Guía de uso — Control de Asistencia Inteligente

Esta guía explica, paso a paso, cómo usar el aplicativo: desde que una persona
marca su entrada hasta que el administrador descarga el **Control de
Asistencia en Excel** (formato `HORAS EXTRAS <MES> <AÑO>.xlsx`).

---

## 1. Roles

| Rol | Qué puede hacer |
|---|---|
| **Empleado** | Iniciar sesión, registrar su rostro, marcar entrada y salida, ver **su propio** reporte mensual. |
| **Administrador** | Todo lo anterior, ver el reporte de **cualquier** persona y generar el **Excel de control de asistencia** de todo el personal por los meses que elija. |

---

## 2. Iniciar sesión

1. Abre la dirección del sistema en el navegador (en el teléfono debe ser `https://…`; ver la sección 9).
2. Escribe tu **cédula** y tu **PIN** (el PIN te lo entrega el administrador).
3. Pulsa **Entrar**. Verás tu nombre y el panel principal.
4. Para salir usa **Cerrar sesión**.

---

## 3. Registrar tu rostro (una sola vez)

Antes de marcar por primera vez:

1. Pulsa **Iniciar cámara** y permite el acceso a la cámara.
2. Colócate de frente, con buena luz y sin gorra ni mascarilla.
3. Pulsa **Capturar foto** y luego **Registrar esta foto como mi rostro**.
4. Debe aparecer *«Rostro registrado correctamente»*. Si dice que no detecta un rostro, acércate y mejora la iluminación.

---

## 4. Marcar entrada y salida

1. **Iniciar cámara** → permite también la **ubicación** (GPS). El recuadro de la derecha muestra latitud, longitud y precisión.
2. **Capturar foto**.
3. Pulsa **Registrar ENTRADA** al llegar o **Registrar SALIDA** al terminar la jornada.
4. El sistema compara tu rostro con el registrado, valida la ubicación y guarda la hora **del servidor** (no la del teléfono).

Reglas importantes:

- Si marcas varias veces el mismo día, **cuenta la última entrada y la última salida** (las anteriores quedan guardadas para auditoría).
- El **almuerzo no se marca**: el sistema asume 1 hora (12:00–13:00) cuando la jornada cubre ese intervalo.
- Una marca rechazada (rostro distinto, ubicación inválida) **no cuenta**.
- Si olvidaste marcar, avisa al administrador: puede corregir el registro (queda auditado con su motivo).

---

## 5. Reporte mensual en pantalla

En la tarjeta **Reporte mensual**: elige el empleado (solo el administrador), el **año** y el **mes** y pulsa **Ver reporte**. Verás por día la entrada, la salida, las horas ordinarias y las horas extra, más los totales del mes.

> Este reporte usa la regla del sistema: *horas extra = minutos antes de las 08:00 + minutos después de las 17:00*. El Excel (sección 6) usa la regla de la hoja de Recursos Humanos: *horas trabajadas contra las 8 horas de ley* (favor empleado / favor empresa). Por eso los totales pueden no coincidir; cada uno responde a su propia regla.

---

## 6. Generar el Excel de Control de Asistencia (solo administrador)

Se encuentra en **Reporte mensual → Control de asistencia en Excel**.

1. **Mes desde / Mes hasta:** elige el rango. Se crea **una hoja por mes** (por ejemplo «OCTUBRE 2026», «NOVIEMBRE 2026»). Para un solo mes, pon el mismo mes en ambos campos. Máximo 24 meses.
2. **Sueldo base (USD)** y **Horas al mes:** se usan para el valor de la hora (por defecto 482 ÷ 240, igual que el modelo).
3. **Feriados adicionales:** fechas `AAAA-MM-DD` separadas por coma (por ejemplo `2026-11-20, 2026-12-06`). Los feriados nacionales de Ecuador se marcan solos; aquí agrega los **locales o trasladados**. Quedan recordados para la próxima vez.
4. Pulsa **Generar control de asistencia (Excel)**. Cuando termine se descarga `HORAS EXTRAS <MES> <AÑO>.xlsx` (o `… <MES AÑO> A <MES AÑO>.xlsx` si son varios meses).

Quién aparece: todos los **empleados activos**; un **administrador** solo aparece si tiene marcas en ese mes. El orden es alfabético.

Si falla la lectura de algún mes o persona, el sistema **no genera el archivo** y muestra cuál falló (así nunca recibes un Excel incompleto sin saberlo). Se necesita internet para cargar la librería de Excel.

---

## 7. Cómo leer el Excel

Cada hoja se parece al modelo de RR. HH.: por persona hay un bloque con el logo, el título *CONTROL ASISTENCIA — MES DE … DE …*, la tabla diaria, los totales, **RECIBÍ CONFORME**, el nombre y la **CI**. Cada persona empieza en una página nueva al imprimir (horizontal, A4).

### 7.1 Columnas de la tabla diaria

| Columna | Contenido | ¿De dónde sale? |
|---|---|---|
| **Nombre** | Nombre de la persona | Sistema |
| **Día** | Fecha completa (lunes, noviembre 04, 2026) | Calendario del mes |
| **Registro de Entrada / Salida** | Hora marcada | Sistema (hora de Guayaquil) |
| **Almuerzo** | Tiempo de almuerzo descontado (normalmente 1:00) | Automático según la regla del sistema; **editable** |
| **Horas de Ley** | 8:00 en días laborables con marcas | Fórmula; queda **vacía en sábados, domingos y feriados** |
| **DSCTO INICIO JORNADA** | Horas a descontar de lo que le favorece al empleado | **Manual** (RR. HH.); inicia vacía |
| **T.Trabajado** | `Salida − Entrada − Almuerzo` | Fórmula |
| **Favor Empleado** | Horas trabajadas por encima de las 8 h (menos el descuento) | Fórmula |
| **Favor Empresa** | Horas que faltan para completar las 8 h (atrasos, salidas tempranas) | Fórmula |
| **Observaciones** | `FERIADO`, `NO ASISTE A TRABAJAR`, `SIN MARCA DE SALIDA` / `ENTRADA` | Automático; **editable** |

Las celdas de color gris-azulado son las editables/calculadas, igual que en el modelo.

### 7.2 Fórmulas

Para una fila `n`:

- **T.Trabajado:** `=SI(Y(ESNUMERO(C), ESNUMERO(D)), MAX(0, D − C − E), "")`
- **Horas de Ley:** 8:00 si hay entrada y salida, es de lunes a viernes y la observación **no** es `FERIADO`; si no, vacío.
- **Favor Empleado:** `H − F − G` cuando es mayor a cero (si no, vacío).
- **Favor Empresa:** `F + G − H` cuando es mayor a cero (si no, vacío).

Totales al pie de cada persona (a la izquierda de cada total hay un rótulo):

| Celda | Qué calcula |
|---|---|
| **TOTALES** (Favor Empleado / Favor Empresa) | Suma de cada columna del mes |
| **SALDO A FAVOR EMPLEADO (50 %)** | `Favor Empleado − Favor Empresa` (si es positivo). Es lo que se paga con recargo del **50 %**. |
| **SALDO A FAVOR EMPRESA** | `Favor Empresa − Favor Empleado` (si es positivo). Horas que el empleado debe a la empresa. |
| **FINES DE SEMANA / FERIADOS (100 %)** | Suma de lo trabajado en días **sin** Horas de Ley (sábado, domingo, feriado). Se paga con recargo del **100 %**. |

El porcentaje (50 % y 100 %) está en la celda a la derecha del total y **se puede cambiar**; el panel de valoración lo toma de ahí.

### 7.3 Panel de valoración (columnas M–N, junto a los totales)

| Concepto | Fórmula |
|---|---|
| Sueldo base | 482 (editable) |
| Horas mensuales | 240 (editable) |
| Valor hora | sueldo ÷ horas mensuales |
| Valor hora extra 50 % | valor hora × (1 + 50 %) = ×1,5 |
| Valor hora extra 100 % | valor hora × (1 + 100 %) = ×2 |
| Total horas al 50 % | saldo a favor empleado (en horas) × valor hora 50 % |
| Total horas al 100 % | horas de fin de semana/feriado × valor hora 100 % |
| **TOTAL A PAGAR** | suma de los dos totales |

### 7.4 Ejemplo

Christian entra 08:00 y sale 17:31 con 1 h de almuerzo → T.Trabajado = 8:31 → **Favor Empleado 0:31**.
Entra 08:05 y sale 16:07 → T.Trabajado = 7:02 → **Favor Empresa 0:58**.
Sábado 07:09–17:30 → 9:21 trabajadas, sin Horas de Ley → suma en **100 %**.

---

## 8. Editar el Excel a mano

Todo está vivo (con fórmulas): al cambiar un dato, los totales se recalculan solos.

- **Corregir una hora** de entrada/salida → se recalculan T.Trabajado, Favor Empleado/Empresa y totales.
- **Descuento de inicio de jornada:** escribe, por ejemplo, `1:00` en la columna G.
- **Almuerzo distinto** (por ejemplo 2:00) → cámbialo en la columna E.
- **Día feriado o permiso:** escribe `FERIADO` en Observaciones para que desaparezcan las Horas de Ley de ese día (si trabajó, pasa a 100 %). Cualquier otro texto no altera los cálculos.
- **Un día sin marcas que sí se trabajó:** escribe entrada y salida; si es día laborable se completan las Horas de Ley solas.
- Para cambiar un recargo (50 %/100 %), edita el porcentaje junto al total.

---

## 9. Requisitos y consejos

- **Cámara y GPS** solo funcionan en `https://` o en `localhost`. Desde un teléfono por IP debes usar HTTPS (ver README, sección *Probar desde un teléfono en la red local*).
- Navegadores recomendados: Chrome o Edge actualizados.
- La zona horaria es **America/Guayaquil (UTC‑5)**.
- Las fuentes del modelo (*Goldplay Medium*) deben estar instaladas para ver el Excel idéntico; si no, Excel usa una fuente parecida sin afectar los cálculos.

---

## 10. Qué corregimos respecto al Excel original

Al revisar `HORAS EXTRAS NOVIEMBRE 2026.xlsx` se encontraron problemas que **no** se reproducen en el generado:

| En el original | En el generado |
|---|---|
| Fórmulas con `#REF!` (`=+H353+H352+#REF!`, etc.) en Erick, Becker y Jaime | Totales con fórmulas válidas |
| Totales de 100 % escritos a mano sumando celdas (`=+H128+H114`, `=+H33`) | Se calculan solos por **día sin Horas de Ley** |
| Descuento restado a veces en T.Trabajado y a veces en Favor Empleado | Siempre en Favor Empleado/Empresa |
| Valoración `N40 × I37` mezclando horas con dinero (faltaba ×24) | Horas × 24 × valor hora |
| Saldo invertido para Jaime (`=J505−I505`) | Dos rótulos: *a favor empleado* y *a favor empresa* |
| Hoja llamada «ENERO 2026» con datos de noviembre | Hoja con el nombre real del mes |
| Valores sueltos fuera de lugar (`=482+80`, horas de otras filas) | No se generan |
| Sueldo 482 y 240 h escritos dentro de fórmulas | Celdas editables en el panel |

Lo que **sigue siendo manual** (el sistema no lo conoce): descuento de inicio de jornada, permisos, vacaciones y las observaciones libres de RR. HH. (por ejemplo «descuento de la semana íntegra»).

---

## 11. Problemas frecuentes

| Síntoma | Qué hacer |
|---|---|
| «No se pudo cargar la librería de Excel» | Revisa la conexión a internet y reintenta. |
| «Solo los administradores pueden generar este reporte» | Ingresa con un usuario administrador. |
| «Feriado inválido» | Usa el formato `AAAA-MM-DD`, separado por comas. |
| «Rostro no coincide» al marcar | Mejora la luz, mira de frente; si persiste, el administrador puede volver a registrar tu rostro. |
| La cámara o el GPS no inician | Estás en `http://IP`; usa `https://` o `localhost`. |
| Un día aparece `NO ASISTE A TRABAJAR` pero sí fue | No hay marcas ese día: pide la corrección al administrador o completa la fila a mano en el Excel. |
| Faltan personas en el Excel | Solo salen usuarios **activos**; un administrador sin marcas en el mes no aparece. |
| La hora se ve con segundos (`8:00:00`) | Es el formato del modelo original. |
