# Weight Control

App de Android para seguir tu peso y tu composición corporal, con una meta diaria de calorías que se ajusta a lo que mide tu reloj. Todo se guarda en el teléfono (SQLite), sin cuentas ni servidores: los datos solo salen en el archivo de respaldo que tú decides dónde guardar.

Hecha con Expo SDK 57, React Native 0.86 y Expo Router.

- [Qué hace](#qué-hace)
- [Requisitos](#requisitos)
- [Instalación en la computadora](#instalación-en-la-computadora)
- [Modo desarrollo](#modo-desarrollo)
- [Generar el APK para el teléfono](#generar-el-apk-para-el-teléfono)
- [Cómo funciona](#cómo-funciona)
- [Arquitectura](#arquitectura)
- [Fuentes](#fuentes)
- [Limitaciones conocidas](#limitaciones-conocidas)

## Qué hace

- **Mediciones**: peso, grasa (kg o %), músculo esquelético, agua y masa ósea, capturadas a mano o importadas del Galaxy Watch: vía Health Connect, y el músculo y el agua directo de Samsung Health.
- **Tendencia**: una curva suavizada que filtra las subidas y bajadas diarias de agua, dibujada sobre tus mediciones. Al tocar la gráfica ves el dato de cada fecha.
- **Composición corporal**: de qué está hecho tu peso (grasa y masa magra, con el músculo y el agua).
- **Meta de peso o de grasa**, con fecha opcional: la app calcula un déficit diario seguro y cuándo llegarías.
- **Calorías del día**: gasto en reposo + actividad del reloj − déficit, comparado con lo que comiste.
- **Registro de comida** con estimación por IA (Gemini) a partir de una descripción o una foto, separada por ingrediente ("café con leche" son café y leche); al cambiar la cantidad, las calorías y los macros se recalculan. Sin foto, primero busca en Mis alimentos, en lo que ya registraste y en una tabla de 160 alimentos comunes del USDA; si entiende todo lo que escribiste, con cantidades, no usa Gemini. Lo que registras en 3 días distintos o más del último mes aparece en **Frecuentes**: un toque lo agrega a la lista con la porción de la última vez, para ajustar la cantidad y guardarlo junto con lo demás, aunque Gemini no responda. Si Gemini falla 3 veces seguidas, también puedes buscar en Mis alimentos, tu historial y la tabla, o escribir las calorías a mano.
- **Mis alimentos**: lo que comes seguido, guardado con los datos de su etiqueta (calorías y macros de una porción, y el peso de una pieza si lo cuentas por piezas). Aparecen al agregar comida, en la búsqueda sin Gemini y al describir lo que comiste, antes que tu historial y la tabla; al cambiar la cantidad, las calorías y los macros se ajustan. Se crean, editan y borran en Ajustes → Mis alimentos, o con **Nuevo** al agregar comida.
- **Historial** con el color de cada día y los pasos. Al tocar un día se abre en Comida con todo lo que registraste, para revisarlo o corregirlo; las flechas siguen desde ahí, **Volver a hoy** regresa al día actual y el botón Atrás del teléfono, al Historial.
- **Resumen editable**: reordenar las tarjetas arrastrándolas, quitarlas y volver a ponerlas.
- **Diccionario** con cada término que usa la app.
- **Respaldo** en un archivo `.json`, con guardado automático en una carpeta del teléfono.

## Requisitos

| Para | Qué necesitas |
|---|---|
| Desarrollar | Node.js 20.19.4 o mayor (se recomienda 24, y las pruebas lo necesitan), npm y Git, en macOS, Windows o Linux |
| Compilar | Una cuenta gratuita de [Expo](https://expo.dev). Los builds se hacen en la nube con EAS; no hace falta Android Studio |
| Usar la app | Un teléfono con Android 10 o mayor. Health Connect viene integrado desde Android 14; en versiones anteriores se instala desde Play Store |
| Datos del reloj (opcional) | Samsung Health con un Galaxy Watch, conectado a Health Connect. Para la actividad completa del día, el músculo y el agua, el SDK de Samsung Health en `vendor/samsung-health/` y su modo desarrollador encendido en el teléfono ([cómo](docs/samsung-health-setup.md#5-actividad-músculo-y-agua-directo-de-samsung-health)) |
| Comida con IA (opcional) | Una API key de Gemini de [Google AI Studio](https://aistudio.google.com) |

## Instalación en la computadora

1. Instala Node 24. En macOS con Homebrew:

   ```sh
   brew install node@24
   export PATH="/opt/homebrew/opt/node@24/bin:$PATH"   # agrégalo a ~/.zshrc para no repetirlo
   ```

   Con nvm: `nvm install 24 && nvm alias default 24`.

2. Instala las dependencias desde la carpeta del proyecto:

   ```sh
   npm install
   ```

3. (Opcional) Copia `.env.example` a `.env` y pon tu API key de Gemini en `GEMINI_API_KEY`. Cómo crearla: [`docs/gemini-setup.md`](docs/gemini-setup.md).

   > Git ignora `.env`, así que la llave no sube al repositorio; EAS sí lo sube, para que el build la tenga. La llave queda dentro del APK: si llegó a exponerse, revócala en Google AI Studio y crea otra.

4. Comprueba que todo está en orden:

   ```sh
   npm run typecheck
   npm run lint
   npx expo-doctor
   ```

5. Corre las pruebas. Corren en Node, sin teléfono ni emulador, y necesitan Node 24 o mayor porque usan el SQLite que trae Node:

   ```sh
   npm --prefix tests install   # solo la primera vez
   npm test
   ```

   `npm run test:mutations` además rompe el código a propósito en 40 puntos y comprueba que las pruebas detecten cada uno; tarda unos segundos.

## Modo desarrollo

La app usa código nativo (Health Connect y el módulo local `modules/samsung-health`), así que **no corre en Expo Go**. Necesita un *development build*: una versión de la app que carga el código desde tu computadora y se recarga al guardar.

**Una sola vez**, compila e instala el development build:

```sh
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
```

Al terminar, EAS muestra un enlace y un código QR; ábrelo en el teléfono e instala el APK.

**Cada vez que trabajes**:

```sh
npx expo start --dev-client
```

Con el teléfono y la computadora en la misma red Wi-Fi, abre la app de desarrollo y elige el servidor, o escanea el QR. Los cambios de código se ven al guardar.

Solo hace falta **repetir el development build** cuando cambia algo nativo: una librería nueva con código nativo, el código de `modules/`, el SDK de `vendor/samsung-health/`, o los permisos, plugins o ícono en `app.json`.

**Registros de depuración**: en un development build, la app escribe en la terminal de `expo start` lo que lee de cada fuente, en líneas que empiezan con `[wc:`. Incluye las cifras por día de Health Connect, los registros de calorías activas de hoy uno por uno y lo que responde Samsung Health, con su código de error si falla. Un APK `preview` no escribe nada de esto. Para verlo también desde Android, con adb (`brew install --cask android-platform-tools`):

1. En el teléfono, toca 7 veces Ajustes → Acerca del teléfono → **Número de compilación**. Luego entra a Ajustes → Sistema → Opciones para desarrolladores → **Depuración inalámbrica** → **Vincular dispositivo con código de vinculación**.
2. En la computadora, con la IP, los puertos y el código que muestra el teléfono:

   ```sh
   adb pair <ip>:<puerto-de-vinculación> <código>
   adb connect <ip>:<puerto>
   adb reverse tcp:8081 tcp:8081   # la app de desarrollo encuentra a Metro aunque el Wi-Fi aísle los equipos
   adb logcat -s ReactNativeJS     # los mismos registros, desde el teléfono
   ```

Para revisar pantallas sin el teléfono está `npm run web`, aunque ahí no hay Health Connect.

## Generar el APK para el teléfono

El perfil `preview` produce un APK independiente, que no necesita la computadora ni el servidor de desarrollo:

```sh
npx eas-cli@latest build --profile preview --platform android
```

El build tarda de 10 a 20 minutos en la nube. Al terminar:

1. Abre en el teléfono el enlace que muestra la terminal (también aparece en expo.dev, en la sección Builds del proyecto).
2. Descarga el APK y, si el teléfono lo pide, permite que el navegador instale apps.
3. Instálalo encima de la versión anterior. EAS firma siempre con la misma llave, así que tus datos se conservan.

| Perfil | Para qué | Resultado |
|---|---|---|
| `development` | Programar con recarga en vivo | APK que se conecta a `expo start` |
| `preview` | Usar la app en el día a día | APK independiente |
| `production` | Publicar en Google Play | AAB, con número de versión automático |

La app no recibe actualizaciones por aire (`expo-updates` no está instalado): cada cambio llega con un APK nuevo. Para publicar en Google Play, Health Connect exige una declaración en Play Console; ver [`docs/samsung-health-setup.md`](docs/samsung-health-setup.md).

## Cómo funciona

### De dónde llegan los datos

- **Captura manual**: mediciones y comida.
- **Health Connect**: Samsung Health deposita ahí lo que mide el Galaxy Watch (peso, grasa, calorías y pasos) y la app lo lee, junto con el agua y la masa ósea si otra app los escribe. La importación corre sola al abrir la app o volver a ella, como mucho cada 5 minutos, y cubre los últimos 7 días. Además, al volver y cada minuto mientras está abierta, la app le pregunta a Health Connect si recibió una medición después de la última importación (aunque se haya tomado antes), y si sí, importa en ese momento. El botón "Importar ahora" de Ajustes cubre 30 días. Repetir una importación no duplica nada. Configuración en [`docs/samsung-health-setup.md`](docs/samsung-health-setup.md).
- **Samsung Health, directo**: la actividad del día que suma el reloj. Samsung Health no la comparte con Health Connect, solo la de los ejercicios, así que en cada importación la app la lee con el SDK de Samsung y reemplaza día por día las calorías activas de Health Connect; si no puede leerla, o Samsung Health no contesta en 30 s, se quedan las de Health Connect. Las mediciones de Health Connect se guardan sin esperar a Samsung Health, que a veces tarda unos segundos en arrancar. También lee el músculo esquelético y el agua de cada medición, que Health Connect no trae: los busca en el último año y los pone en la medición tomada en el mismo momento (dentro de 10 minutos), solo en los campos vacíos. Necesita el SDK en el build, el modo desarrollador de Samsung Health y sus permisos de actividad y composición corporal ([cómo](docs/samsung-health-setup.md#5-actividad-músculo-y-agua-directo-de-samsung-health)).
- **Gemini**: estima calorías y macronutrientes de un platillo desde texto o foto. Usa `gemini-3.8-flash` con razonamiento bajo; si falla o a los 15 s no ha contestado, arrancan a la vez `gemini-3.5-flash-lite` y `gemini-3.1-flash-lite`, y gana la primera respuesta; si un respaldo responde 503 (saturado), se le vuelve a pedir una vez a los 2 s. Lo más que espera son 30 s, y el mensaje de error dice la causa: sin cuota (con la hora en que se renueva), saturado, sin respuesta o sin internet. Debajo se ve lo que respondió cada modelo. La foto se reduce a 1024 px antes de mandarla. Lo que más mejora la precisión es escribir las cantidades: en una prueba con platos de calorías medidas, el error bajó de 48 % con la foto sola a 10 % con los gramos ([detalles](docs/gemini-setup.md)).

### Pasos: prioridad entre apps

Varias apps escriben pasos en Health Connect para los mismos minutos: el reloj (vía Samsung Health) y el teléfono (vía Samsung Health o Google Fit). La app los combina en este orden:

1. Reloj: los registros de Samsung Health que vienen del Galaxy Watch.
2. Samsung Health en el teléfono.
3. Google Fit.
4. Otras apps.

Un registro solo cuenta si ningún registro de una fuente anterior ocupa ese mismo tiempo; si se empalma, se descarta completo, porque esos pasos casi seguro ya los contó el reloj. Así, mientras traes el reloj puesto el total coincide con él, y el teléfono solo llena los ratos en que no lo traías.

Health Connect calcula su propio total con el orden de apps de sus ajustes; si Google Fit está arriba, ese total pierde pasos del reloj. La app solo usa ese total para un día cuyos registros no pudo leer.

En Ajustes → Samsung Health → **Revisar pasos de hoy** se ve cuántos pasos escribió cada app, hasta qué hora, cuántos entraron al total y cuánto cuenta Health Connect por su cuenta. Sirve para entender cualquier diferencia con el reloj: casi siempre es que Samsung Health todavía no sincroniza con Health Connect.

### Meta de calorías del día

```
meta = gasto en reposo + actividad del día − déficit del plan
```

- **Gasto en reposo**: con Katch-McArdle (`370 + 21.6 × masa magra`) cuando hay % de grasa medido; si no, con Mifflin-St Jeor (peso, estatura, edad y sexo).
- **Actividad**: las calorías activas que reporta el reloj ese día (hoy, las que llevas): directo de Samsung Health cuando se puede leer, si no las que llegaron por Health Connect. Si el reloj no reportó nada, se usa la actividad usual: el promedio de los últimos 14 días con datos.
- **Déficit**: una cantidad fija para todo el día, que sale del plan (siguiente sección). Si la meta es subir de peso, en lugar de restar se suman 250 kcal.
- **Piso**: la meta nunca baja de tu gasto en reposo, ni de 1,500 kcal (hombres) o 1,200 kcal (mujeres y "otro"). Mientras tu actividad no cubra el déficit, la meta se queda en el piso; desde ahí, cada caloría que gastas moviéndote es una más para comer.

Las calorías van sin decimales, cortadas en vez de redondeadas (508.9 es 508), como las muestra el reloj. Cada cifra se corta antes de sumarse, así que el desglose siempre suma la meta, lo que queda es la meta menos lo comido y el total del día es la suma de lo que se ve en cada alimento.

En Ajustes → Samsung Health → **Revisar calorías por app** se ve, para ayer y para hoy, primero la cifra de Samsung Health leída directo (o por qué no se pudo leer) y luego cuántas calorías activas y totales escribió cada app en Health Connect, en cuántos registros y hasta qué hora. Al final está la actividad que usa la app y de dónde sale: la de Samsung Health directo, las calorías activas que junta Health Connect o, si ninguna app escribió activas, el total menos el gasto en reposo. Ayer es el día que conviene comparar con el reloj, porque está completo. Sin la lectura directa el reloj puede marcar más que la app, porque según Samsung, Samsung Health solo comparte con Health Connect las calorías de los ejercicios.

La tarjeta Samsung Health de Ajustes dice, en **Actividad del reloj**, si la actividad llega directo; si no, por qué (sin permiso, modo desarrollador apagado, Samsung Health sin configurar o un build sin el SDK), con el mensaje de Samsung Health. En **Músculo y agua** dice si llegan de Samsung Health o siguen a mano. El botón pide lo que falte: conectar, permitir el músculo y el agua, o reintentar.

### Plan para llegar a la meta

El déficit es un porcentaje de tu **gasto usual** (reposo + actividad usual), no del gasto de cada día, para que no cambie con cada caminata.

| Cómo lo eliges | Déficit |
|---|---|
| Con fecha meta | El que hace falta para llegar ese día: `kg por perder × 7,700 kcal ÷ días ÷ gasto usual`, con un mínimo de 5 % |
| Fijo en tu perfil | 10, 15, 20 o 25 % |
| Sin fecha ni porcentaje | 20 % |

En todos los casos se limita a un **máximo seguro**: el menor entre 25 % y el porcentaje que todavía deja comer el piso en un día normal, `1 − piso ÷ gasto usual`. Los botones arriba de tu máximo se ocultan, salvo el que ya tenías guardado, que se aplica limitado al máximo.

Por ejemplo, con un gasto en reposo de 1,715 kcal y un gasto usual de 1,969 kcal, el piso es 1,715 kcal y el máximo queda en 12.9 % (254 kcal al día). Por eso, con poca actividad, ni siquiera el 15 % está disponible; el máximo sube cuando tu actividad usual sube.

Con una meta de grasa, los kilos por perder se calculan suponiendo que la masa magra se mantiene: `peso × (grasa actual − grasa meta) ÷ (100 − grasa meta)`.

### Colores del día

Se calculan igual en Comida, en el Resumen y en el Historial. El **gasto** de un día es el gasto en reposo más la actividad del reloj; si no hay datos del reloj, el gasto usual.

| Color | Cuándo |
|---|---|
| Blanco, "Sin registro" | No hay comida registrada |
| Verde, "En tu meta" | Comiste lo mismo que tu meta o menos |
| Amarillo, "Déficit menor" | Te pasaste de la meta, pero comiste más de 10 % por debajo de tu gasto |
| Amarillo, "Mantenimiento" | Te pasaste de la meta y quedaste a ±10 % de tu gasto |
| Rojo, "Superávit" | Te pasaste de la meta y comiste más de 10 % por encima de tu gasto |

Ejemplo con una meta de 1,971 kcal y un gasto de 2,264 kcal: verde hasta 1,971; déficit menor de 1,972 a 2,037; mantenimiento de 2,038 a 2,490; rojo desde 2,491.

La barra de calorías de Comida y del Resumen va a escala con esos mismos límites. Se llena de verde hasta la marca blanca de la **Meta**, de amarillo hasta donde empieza el **Superávit** y de rojo después. La línea delgada de abajo muestra las tres zonas antes de llegar a ellas.

### Mantenimiento según tu peso

Abajo de Calorías de hoy, en el Resumen, la app compara su estimación del gasto con lo que dice tu peso:

```
mantenimiento = comida promedio + kg por día que bajó la tendencia × 7,700
```

- **Comida promedio**: la de los días con comida registrada de las últimas 4 semanas, sin contar hoy. No cuenta los días con menos de la mitad de lo que gastaste, que casi siempre son días con comidas sin registrar.
- **Ritmo del peso**: la pendiente de la recta que mejor pasa por tus pesajes (mínimos cuadrados, un punto por día), desde el primer día que cuenta. Si el peso subió, la cifra resta.
- **Rango**: intervalo de 95 % de la pendiente (error estándar de mínimos cuadrados × t de Student con n − 2 grados de libertad, × 7,700). Solo cuenta lo que se separan los pesajes de la recta, no la comida sin registrar. Por ejemplo, con 10 pesajes en 24 días que varían ±0.34 kg sale de ±238 kcal; con 4 pesajes en 2 semanas pasaría de ±500.
- **Comparación**: contra el promedio del gasto que estimó la app esos mismos días. "Se queda corta" o "se pasa" si la estimación queda fuera del rango; "va bien" si cae dentro y el rango es de ±10 % o menos (el margen de los colores); si cae dentro de un rango más amplio, "todavía no se puede saber".
- **Requisitos**: 14 días con comida en las 4 semanas y pesajes de al menos 4 días, con 2 semanas o más entre el primero y el último. Mientras falten, la tarjeta dice cuánto llevas.

Las cifras se cortan antes de sumarse, como en la meta. Solo se muestra: la meta sigue saliendo del gasto estimado.

### Proyección de la meta

La tarjeta Meta parte de la tendencia de hoy y la extiende con el ritmo semanal del último mes, sin importar el periodo elegido arriba del Resumen: así la fecha solo cambia cuando te pesas. El ritmo es la pendiente de una recta por mínimos cuadrados ajustada a todos los pesajes del periodo (un punto por día), así que no depende de un pesaje suelto. En el Resumen, el "Ritmo semanal" y el "Cambio" usan esa misma recta en el periodo elegido (7 días, 1 mes, 3 meses, 1 año o todo); el cambio es lo que la recta baja o sube entre el primer y el último pesaje.

- **Faltan pesajes**: en el último mes hay menos de 4 días con pesaje, o menos de 2 semanas entre el primero y el último. Con menos, la pendiente es casi puro ruido de la báscula: con 2 pesajes a 5 días de distancia, un ruido de ±0.34 kg por pesaje mueve el ritmo unos ±0.7 kg por semana. El "Ritmo semanal" del Resumen sigue la misma regla en el periodo elegido y muestra "—" (con 7 días nunca alcanza); el "Cambio" sí se muestra, porque solo describe lo que pasó.
- **Alcanzada**: la tendencia está a menos de 0.1 kg de la meta (o a 0.1 puntos de grasa).
- **Estancada**: el ritmo es menor de 0.01 kg (o puntos) por semana.
- **Alejándose**: el ritmo va en sentido contrario a la meta.
- **En camino**: en cualquier otro caso, con fecha estimada. Es el mejor caso, porque el ritmo suele bajar al acercarse a la meta: al pesar menos también se gasta menos (Hall y cols., 2011).

### Tendencia y composición

- **Tendencia**: promedio móvil exponencial de 7 días, `EMA_t = P_t · α + EMA_(t−1) · (1 − α)` con `α = 2 / (N + 1)` y N = 7, un paso por día de calendario. Los días sin pesaje se llenan en línea recta entre el pesaje anterior y el siguiente, así que la ventana es de 7 días y no de 7 pesajes, y dos semanas sin pesarte cuentan como un cambio parejo: la tendencia ni se queda donde estaba ni salta al pesaje nuevo. Las lecturas del mismo día se promedian antes de suavizar.
- **Masa magra** = peso − masa grasa. El músculo y el agua se muestran como parte de ella, no aparte, porque el agua que mide la bioimpedancia está casi toda dentro del músculo.
- **IMC** con su rango saludable. El IMC y la masa magra no se guardan: siempre se calculan.

### Pantalla de resumen

En la gráfica, cada medición es un punto unido al anterior, y la línea gruesa es la tendencia. Al tocar la gráfica o deslizar el dedo de lado aparece un cuadro con la medición más cercana: su fecha y hora, su valor y la tendencia de ese día. Un deslizamiento vertical sigue moviendo la pantalla, y tocar otra vez el mismo punto quita el cuadro.

El botón "Editar" del Resumen permite arrastrar las tarjetas por su ícono ≡, quitarlas y volver a agregarlas. En Ajustes → Pantalla de resumen hay un interruptor por tarjeta; la que se vuelve a activar aparece al final. El orden se guarda en el perfil y viaja en el respaldo.

### Respaldo

- **Automático**: eliges una carpeta del teléfono en Ajustes, y cada vez que sales de la app con cambios sin respaldar se guarda ahí `weight-control-<nombre>.json`. Es un solo archivo, que se reemplaza en cada guardado.
- **Compartir**: manda el archivo por WhatsApp, correo o a Drive.
- **Cargar**: reemplaza todos los datos del teléfono por los del archivo. La pantalla de bienvenida lo ofrece en un teléfono nuevo.

Antes de cargarse, el archivo se valida tabla por tabla y se descartan los campos desconocidos. Las fotos de comida no viajan en el respaldo. Mis alimentos viaja desde la versión 3 del archivo; uno anterior se sigue cargando, con Mis alimentos vacío, y una versión vieja de la app pide actualizarla antes de cargar uno nuevo. **Borrar datos, conservar perfil** también conserva Mis alimentos.

### Comida sin Gemini

Al tocar **Estimar** sin foto, la app lee la descripción con reglas fijas, sin IA. Si ya escribiste exactamente lo mismo, vuelve ese plato. Si no, cada palabra tiene que ser un alimento de Mis alimentos, de tu historial o de la tabla del USDA, en ese orden, y, si hay varios, cada uno necesita su cantidad: "2 huevos estrellados con 1 cucharada de aceite y 2 tortillas de maíz" se resuelve en el teléfono, mientras que "chilaquiles verdes, porción normal" o "café sin azúcar" van a Gemini como siempre. Lo registrado con un nombre que junta alimentos ("Café con leche") no se reusa, para que Gemini lo separe; en Mis alimentos sí, porque lo guardaste como un solo alimento. El resultado se marca **Sin usar Gemini** y trae el botón **Estimar con Gemini**. Con foto siempre se usa Gemini. Las reglas completas están en [docs/gemini-setup.md](docs/gemini-setup.md#antes-de-llamar-a-gemini).

Se eligieron reglas y no un modelo de IA dentro del teléfono porque uno capaz de entender español pesa cientos de megas, tarda segundos en un celular y estima peor que Gemini; las reglas no adivinan: o entienden todo, o le dejan la descripción a Gemini.

## Arquitectura

Clean Architecture con MVVM, en tres capas cuyas dependencias apuntan hacia adentro: la presentación usa el dominio, los datos implementan los puertos del dominio y el dominio no depende de nadie.

```
src/
├── app/                Rutas de Expo Router: solo pantallas y layouts
├── domain/             Lógica pura, sin React ni Expo
│   ├── entities/       Perfil, mediciones, comida, Mis alimentos, energía, diseño del resumen
│   ├── usecases/       Tendencia, métricas, meta de calorías, plan, colores del día, proyección
│   ├── repositories/   Interfaces que implementa la capa de datos
│   ├── health/         Puertos de Health Connect y Samsung Health, prioridad de pasos y calorías por app
│   ├── food/           Puerto del reconocedor de comida y búsqueda sin Gemini
│   └── sync/           Formato y validación del respaldo
├── data/               Implementaciones
│   ├── local/          SQLite: esquema, migraciones y repositorios
│   ├── health/         Health Connect y Samsung Health (solo Android), con versiones vacías para otras plataformas
│   ├── food/           Gemini, fotos y tabla de alimentos del USDA
│   └── export/         Guardar, compartir y cargar respaldos
└── presentation/       Todo lo que depende de React
    ├── providers/      Contenedor de dependencias (AppDataProvider)
    ├── viewmodels/     Hooks que preparan el estado de cada pantalla
    ├── components/     Componentes de UI
    ├── content/        Textos: diccionario y catálogo de tarjetas
    ├── utils/          Fechas, formatos y diálogos
    └── theme.ts
```

Health Connect solo existe en Android: Metro usa `healthConnectSource.android.ts` en Android y `healthConnectSource.ts` (vacío) en las demás plataformas, para que el módulo nativo no entre al bundle de iOS ni de web. Samsung Health sigue el mismo patrón con `samsungHealthSource`.

Fuera de `src/`:

- `modules/samsung-health/` es un módulo nativo local (Expo Modules, Kotlin) que lee el resumen de actividad diario y la composición corporal con el SDK de Samsung Health. Si `vendor/samsung-health/` no tiene el `.aar`, compila una versión que solo avisa que falta, y la app sigue con Health Connect. Su `app.plugin.js` mete el `.aar` en el APK, porque un módulo de librería no puede empaquetar un `.aar` local.
- `scripts/food-catalog/` genera la tabla de alimentos a partir de los CSV del USDA.
- `tests/` tiene las pruebas de la lógica, la base de datos, las pantallas, la lectura de Samsung Health y de Health Connect, y la importación automática. Cada suite se arma con esbuild a partir de `src/`, con versiones de prueba de React Native y Expo en `tests/stubs/`, y corre en Node. Tiene su propio `package.json`, así que sus dependencias no entran a la app.

### Base de datos

| Tabla | Qué guarda |
|---|---|
| `user_profiles` | Perfil, metas, plan y orden del resumen |
| `body_measurements` | Mediciones; las importadas llevan el id del registro de Health Connect para no duplicarse |
| `food_logs` | Registro de comida; de aquí se calculan también los frecuentes |
| `custom_foods` | Mis alimentos: nombre, marca, porción de la etiqueta con sus calorías y macros, y peso de una pieza |
| `energy_logs` | Un renglón por día: calorías totales, activas y en reposo, pasos y comida importada |
| `health_import_state` | Última importación y último error |
| `sync_state` | Último respaldo, cambios pendientes y carpeta elegida |

El esquema y las migraciones están en `src/data/local/schema.ts`. Corren en el `onInit` de `SQLiteProvider` y la versión se guarda en `PRAGMA user_version` (versión actual: 10).

## Fuentes

Qué respalda cada número de la app, y cuáles son decisiones de diseño sin un estudio que las fije. Cada estudio o documento citado está en [Referencias](#referencias), con su link a PubMed y a la publicación original (DOI) o al documento oficial.

| Dato | Valor | Fuente |
|---|---|---|
| Gasto en reposo con composición | `370 + 21.6 × masa magra` | Ecuación de Katch-McArdle (McArdle, Katch y Katch) |
| Gasto en reposo sin composición | Mifflin-St Jeor | Mifflin y cols. (1990). Es la más confiable de las ecuaciones comunes: acierta dentro de ±10 % en más personas que cualquier otra (Frankenfield y cols., 2005) |
| Margen de mantenimiento | ±10 % del gasto | ±10 % es el criterio con que se evalúan las ecuaciones de gasto en reposo, y Mifflin falla por más en el 22 % de las personas (Frankenfield y cols., 2003). Ningún reloj de muñeca bajó de 20 % de error en calorías (Shcherbina y cols., 2017), la ley permite que una etiqueta se quede corta hasta 20 % (21 CFR 101.9(g)(5)) y la comida de restaurante trae en promedio 18 % más de lo declarado (Urban y cols., 2010) |
| Energía de digerir la comida | No se suma al gasto | Es cerca del 10 % de lo que se come (Westerterp, 2004). Decisión del usuario: los errores del reloj y del registro de comida son mayores que ese 10 % (ver el margen de mantenimiento), así que manda lo que muestra el peso; si el mantenimiento según tu peso dice que la estimación se queda corta, se suma |
| Mínimo de comida | 1,500 kcal hombres, 1,200 kcal mujeres | Límite inferior de las dietas de la guía AHA/ACC/TOS (Jensen y cols., 2014): 1,500 a 1,800 kcal al día para hombres y 1,200 a 1,500 para mujeres |
| Nunca debajo del gasto en reposo | Piso de la meta | Decisión del usuario, más conservadora que la guía |
| Déficit predeterminado | 20 % del gasto usual | Decisión de diseño. Coincide con el grupo de Garthe y cols. (2011) que comió 19 % menos y ganó masa magra con entrenamiento de fuerza; el grupo que comió 30 % menos no la ganó |
| Déficit máximo | 25 % del gasto usual | Decisión de diseño, entre el 19 % y el 30 % de Garthe y cols. (2011). La guía AHA/ACC/TOS acepta hasta 30 %, o 500 a 750 kcal al día, para personas con sobrepeso u obesidad. Como referencia, Helms y cols. (2014) recomiendan bajar 0.5 a 1 % del peso por semana para conservar músculo |
| Déficit mínimo con fecha | 5 % | Decisión de diseño, para que una fecha lejana no dé un plan casi sin déficit |
| Opciones de déficit | 10, 15, 20 y 25 % | Decisión de diseño: pasos de 5 % hasta el máximo |
| Superávit para subir | 250 kcal | Decisión de diseño |
| Energía por kilo | 7,700 kcal/kg | Regla de 3,500 kcal por libra (Wishnofsky, 1958). Hall (2008) muestra que se cumple en personas con más de 30 kg de grasa y que, con menos grasa, sobrestima el déficit necesario; por eso la fecha es una estimación |
| Fecha de la meta y del plan | Lineal, al ritmo de hoy | Decisión de diseño. Al bajar de peso también baja el gasto, así que el ritmo se frena con el tiempo (Hall y cols., 2011); por eso la fecha es el mejor caso |
| Mantenimiento según tu peso | Comida promedio + lo que bajó el peso × 7,700 kcal/kg | Balance de energía, con la misma energía por kilo; por lo que dice Hall (2008), con poca grasa sale un poco alto. Las 4 semanas, los 14 días con comida, los 4 pesajes en 2 semanas y no contar los días con menos de la mitad del gasto son decisiones de diseño |
| Rango del mantenimiento según tu peso | 95 % | Intervalo de confianza estándar de una pendiente por mínimos cuadrados (t de Student). Es el mínimo: los pesajes de días seguidos se parecen entre sí (agua), así que la incertidumbre real puede ser algo mayor |
| Rangos de grasa del diccionario | Por sexo y edad | Gallagher y cols. (2000) |
| IMC saludable | 18.5 a 24.9 | OMS (2000) |
| Tendencia | EMA con N = 7 días | Fórmula estándar del promedio móvil exponencial, aplicada día por día; los días sin pesaje se llenan en línea recta. N = 7 viene de la especificación original. En una simulación con ruido de báscula de ±0.34 kg, pesajes cada 4 días y un hueco de 2 semanas, fue la opción con menos error: ±0.24 kg en general y ±0.30 kg justo después del hueco, contra ±0.47 y ±0.69 kg de contar 7 pesajes; con 14 días el retraso pesó más (±0.29 y ±0.33 kg) |
| Ritmo semanal y cambio del periodo | Recta por mínimos cuadrados | La misma recta que usa el mantenimiento según tu peso; comparar los extremos de la tendencia dependía del primer pesaje del periodo, que entra sin suavizar |
| Mínimo para el ritmo semanal | 4 días con pesaje, con 2 semanas o más entre el primero y el último | El mismo que pide el mantenimiento según tu peso. Con 2 pesajes a 5 días, el ruido de la báscula (±0.34 kg) mueve el ritmo unos ±0.7 kg por semana |
| Ritmo de la tarjeta Meta | Último mes | Decisión del usuario: que la fecha no cambie con el periodo de la gráfica |
| Actividad usual | Promedio de 14 días | Decisión de diseño |
| Meta alcanzada | A menos de 0.1 kg o 0.1 puntos | Decisión de diseño: la precisión con que se muestran los datos |
| Prioridad de pasos | Reloj, Samsung Health, Google Fit | Decisión del usuario |
| Frecuentes | 3 días distintos o más en los últimos 30 | Decisión de diseño: se cuentan días y no registros, para que dos porciones en una comida no pasen por costumbre, y lo que dejas de comer sale de la lista en un mes. El nombre se compara sin acentos, mayúsculas ni puntuación, y se ofrece la porción de la última vez |
| Razonamiento bajo en Gemini | Mismo estimado, más rápido (14 s contra 21 s en promedio) | Prueba propia en 4 platos: el nivel predeterminado y el bajo difirieron 0 a 5 puntos, menos que dos corridas idénticas del mismo modelo (hasta 30 puntos) |
| Espera de Gemini | Respaldos a los 15 s, 15 s cada uno, máximo 30 s | Prueba propia: sanos, `gemini-3.8-flash` tarda 7 a 21 s con foto y los ligeros 3 a 9 s. Con la capa gratuita saturada (13 de octubre de 2026), los que no contestaban a los 15 s tampoco lo hacían a los 90 s |
| Reintento de respaldos | Una vez, a los 2 s, solo con 503 y si termina dentro de los 30 s | El 503 de Google dice que los picos de demanda "suelen ser temporales". Prueba de estrés propia (13 de octubre de 2026): con el mismo código, 12 de 15 estimaciones salieron a las 13:05 y 15 de 15 a las 13:21 ([detalles](docs/gemini-setup.md#prueba-de-estrés)) |
| Agregar sin Gemini | Tras 3 intentos fallidos seguidos | Decisión del usuario. Aparece desde el primero cuando volver a intentar no puede servir: sin internet, sin cuota del día, llave inválida o sin saldo |
| Tabla de alimentos | 160 alimentos, por 100 g o 100 ml, con el peso de una pieza, taza o cucharada que mide el USDA | USDA FoodData Central: SR Legacy (abril de 2018) y FNDDS (octubre de 2024), de dominio público (CC0 1.0). Los nombres en español, los sinónimos y qué porción usar son decisión de diseño. Platillos cuya versión mexicana difiere de la del USDA (tacos, pozole, enchiladas, mole) se dejaron a Gemini |
| Medidas para bebidas | Taza 240 ml, vaso 250 ml, cucharada 15 ml, cucharadita 5 ml, lata 355 ml | Taza, cucharada y cucharadita: las del etiquetado nutricional de EE. UU. (21 CFR 101.9(b)(5)(viii)). Lata: la de 12 oz fl, tamaño común de refresco y cerveza. Vaso de 250 ml: decisión de diseño. Se usan solo cuando el USDA no mide esa porción de la bebida |
| Buscar antes de Gemini | Solo si se entiende todo el texto | Decisión del usuario: no empeorar la estimación de Gemini. Prueba propia con 76 frases; de las 12 descripciones de la prueba de estrés, 6 se resuelven con la tabla y 6 van a Gemini |
| Pedir cantidades en la descripción | Error de 48 % con la foto sola, 10 % con gramos | Prueba propia con 8 platos de Nutrition5k, cuyas calorías se midieron pesando cada ingrediente (Thames y cols., 2021) |

### Referencias

- Frankenfield DC, Rowe WA, Smith JS, Cooney RN. Validation of several established equations for resting metabolic rate in obese and nonobese people. *J Am Diet Assoc.* 2003;103(9):1152-1159. [PMID 12963943](https://pubmed.ncbi.nlm.nih.gov/12963943/), [doi:10.1016/s0002-8223(03)00982-9](https://doi.org/10.1016/s0002-8223%2803%2900982-9).
- Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. *J Am Diet Assoc.* 2005;105(5):775-789. [PMID 15883556](https://pubmed.ncbi.nlm.nih.gov/15883556/), [doi:10.1016/j.jada.2005.02.005](https://doi.org/10.1016/j.jada.2005.02.005).
- Gallagher D, Heymsfield SB, Heo M, et al. Healthy percentage body fat ranges: an approach for developing guidelines based on body mass index. *Am J Clin Nutr.* 2000;72(3):694-701. [PMID 10966886](https://pubmed.ncbi.nlm.nih.gov/10966886/), [doi:10.1093/ajcn/72.3.694](https://doi.org/10.1093/ajcn/72.3.694).
- Garthe I, Raastad T, Refsnes PE, Koivisto A, Sundgot-Borgen J. Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes. *Int J Sport Nutr Exerc Metab.* 2011;21(2):97-104. [PMID 21558571](https://pubmed.ncbi.nlm.nih.gov/21558571/), [doi:10.1123/ijsnem.21.2.97](https://doi.org/10.1123/ijsnem.21.2.97).
- Hall KD. What is the required energy deficit per unit weight loss? *Int J Obes.* 2008;32(3):573-576. [PMID 17848938](https://pubmed.ncbi.nlm.nih.gov/17848938/), [doi:10.1038/sj.ijo.0803720](https://doi.org/10.1038/sj.ijo.0803720).
- Hall KD, Sacks G, Chandramohan D, et al. Quantification of the effect of energy imbalance on bodyweight. *Lancet.* 2011;378(9793):826-837. [PMID 21872751](https://pubmed.ncbi.nlm.nih.gov/21872751/), [doi:10.1016/S0140-6736(11)60812-X](https://doi.org/10.1016/S0140-6736%2811%2960812-X).
- Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. *J Int Soc Sports Nutr.* 2014;11:20. [PMID 24864135](https://pubmed.ncbi.nlm.nih.gov/24864135/), [doi:10.1186/1550-2783-11-20](https://doi.org/10.1186/1550-2783-11-20).
- Jensen MD, Ryan DH, Apovian CM, et al. 2013 AHA/ACC/TOS guideline for the management of overweight and obesity in adults. *Circulation.* 2014;129(25 Suppl 2):S102-S138. [PMID 24222017](https://pubmed.ncbi.nlm.nih.gov/24222017/), [doi:10.1161/01.cir.0000437739.71477.ee](https://doi.org/10.1161/01.cir.0000437739.71477.ee).
- McArdle WD, Katch FI, Katch VL. *Exercise Physiology: Nutrition, Energy, and Human Performance.* Lippincott Williams & Wilkins. Libro de texto, sin versión en línea.
- Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. A new predictive equation for resting energy expenditure in healthy individuals. *Am J Clin Nutr.* 1990;51(2):241-247. [PMID 2305711](https://pubmed.ncbi.nlm.nih.gov/2305711/), [doi:10.1093/ajcn/51.2.241](https://doi.org/10.1093/ajcn/51.2.241).
- Shcherbina A, Mattsson CM, Waggott D, et al. Accuracy in wrist-worn, sensor-based measurements of heart rate and energy expenditure in a diverse cohort. *J Pers Med.* 2017;7(2):3. [PMID 28538708](https://pubmed.ncbi.nlm.nih.gov/28538708/), [doi:10.3390/jpm7020003](https://doi.org/10.3390/jpm7020003).
- Thames Q, Karpur A, Norris W, Xia F, Panait L, Weyand T, Sim J. Nutrition5k: towards automatic nutritional understanding of generic food. *Proc IEEE/CVF Conf Comput Vis Pattern Recognit (CVPR).* 2021:8903-8911. [CVF Open Access](https://openaccess.thecvf.com/content/CVPR2021/html/Thames_Nutrition5k_Towards_Automatic_Nutritional_Understanding_of_Generic_Food_CVPR_2021_paper.html).
- Urban LE, Dallal GE, Robinson LM, et al. The accuracy of stated energy contents of reduced-energy, commercially prepared foods. *J Am Diet Assoc.* 2010;110(1):116-123. [PMID 20102837](https://pubmed.ncbi.nlm.nih.gov/20102837/), [doi:10.1016/j.jada.2009.10.003](https://doi.org/10.1016/j.jada.2009.10.003).
- U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019. [fdc.nal.usda.gov](https://fdc.nal.usda.gov). Conjuntos SR Legacy (2018) y FNDDS 2021-2023 (2024), de dominio público bajo CC0 1.0.
- U.S. Food and Drug Administration. 21 CFR 101.9(b)(5)(viii), medidas caseras del etiquetado nutricional, y 101.9(g)(5), tolerancias. [eCFR](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-A/section-101.9).
- Westerterp KR. Diet induced thermogenesis. *Nutr Metab (Lond).* 2004;1(1):5. [PMID 15507147](https://pubmed.ncbi.nlm.nih.gov/15507147/), [doi:10.1186/1743-7075-1-5](https://doi.org/10.1186/1743-7075-1-5).
- Wishnofsky M. Caloric equivalents of gained or lost weight. *Am J Clin Nutr.* 1958;6(5):542-546. [PMID 13594881](https://pubmed.ncbi.nlm.nih.gov/13594881/), [doi:10.1093/ajcn/6.5.542](https://doi.org/10.1093/ajcn/6.5.542).
- World Health Organization. *Obesity: preventing and managing the global epidemic.* WHO Technical Report Series 894. 2000. [iris.who.int/handle/10665/42330](https://iris.who.int/handle/10665/42330).
- Android Developers. [Health Connect](https://developer.android.com/health-and-fitness/guides/health-connect).

## Limitaciones conocidas

- **Precisión**: las calorías del reloj y la grasa por bioimpedancia son estimaciones; la app se apoya en su tendencia, no en cada valor.
- **Calorías de Health Connect**: sin la lectura directa de Samsung Health, las calorías activas usan el total de Health Connect, con su orden de apps, no la prioridad que usan los pasos. Según Samsung, Samsung Health solo comparte ahí las calorías de los ejercicios, así que la actividad puede quedar por debajo de lo que marca el reloj; **Revisar calorías por app** muestra qué app manda cada cifra.
- **SDK de Samsung Health**: sin ser socia de Samsung, la app solo lo puede usar con el modo desarrollador de Samsung Health encendido, que Samsung pide no usar fuera de pruebas. Si el modo se apaga (por ejemplo, al reinstalar Samsung Health o borrar sus datos), la tarjeta de Ajustes lo avisa, la actividad vuelve a salir de Health Connect y el músculo y el agua se vuelven a capturar a mano.
- **Sincronización de Samsung Health**: los datos recientes no aparecen hasta que Samsung Health los escribe en Health Connect.
- **Tabla de alimentos**: los pesos son los de EE. UU.; una tortilla, un bolillo o un plátano de aquí pueden pesar distinto. Si lo pesas o lo sabes, escribe los gramos. Con las descripciones largas, que nombran platillos o preparaciones, casi siempre decide Gemini.
- **Llave de Gemini**: vive en `.env`, fuera de Git, pero queda dentro del APK, de donde se puede extraer.
- **Pruebas**: corren en Node con versiones de prueba de React Native y Expo, así que no cubren el código nativo (el módulo de Samsung Health en Kotlin) ni cómo se ve la app en el teléfono; eso se comprueba con un build.

## Más documentación

- [`docs/samsung-health-setup.md`](docs/samsung-health-setup.md): conectar Samsung Health y el Galaxy Watch con Health Connect, y leer la actividad del día, el músculo y el agua directo con el SDK de Samsung.
- [`docs/gemini-setup.md`](docs/gemini-setup.md): crear y configurar la API key de Gemini.
- [`AGENTS.md`](AGENTS.md): reglas para agentes de IA que trabajen en el proyecto.
