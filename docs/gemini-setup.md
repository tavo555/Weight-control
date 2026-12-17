# Activar el reconocimiento de comida por foto

La app manda la foto a **Gemini** y recibe los alimentos que identificó con su porción,
calorías y macros estimados. Todo llega a un formulario editable: la IA propone, tú corriges.

Mientras no exista la API key, la pantalla de foto te lo dice y el resto de la app funciona
igual.

## Lo que no se puede hacer

La app de **gemini.google.com** que usas en el navegador y la **API de Gemini** son productos
distintos. La app de chat no tiene API pública, no hay forma de que un programa use tu sesión
de Google para consumirla, y una suscripción tipo Google AI Pro **no incluye acceso a la API**.
Lo que sí ocurre es que la llave se crea con tu misma cuenta de Google.

## 1. Crear la API key

1. Entra a [aistudio.google.com](https://aistudio.google.com) con tu cuenta de Google.
2. Abre **Get API key** y crea una llave nueva.
3. Cópiala. No hace falta tarjeta: el nivel gratuito no requiere facturación, y solo se pide
   al pasar a un nivel de pago.

## 2. Declararla en la app

Copia `.env.example` a `.env`, en la raíz del proyecto, y pega la llave:

```sh
GEMINI_API_KEY=tu-llave
```

`app.config.ts` la pasa a la app como `extra.geminiApiKey`. Reinicia `npx expo start` para que
la tome; en cuanto exista, la pantalla de foto se activa sola. Para el APK hace falta un build
nuevo: EAS sube `.env` con el proyecto.

## Advertencia de seguridad

**Una API key dentro de una app móvil se puede extraer del APK.** Para uso personal es
aceptable, pero si algún día reparte la app a otras personas, esa llave tendría que vivir
detrás de un servidor intermedio que la guarde, y eso rompería el costo cero de
infraestructura del proyecto.

Por lo mismo, la llave va en `.env`, que Git ignora, y no en `app.json`, que sí se sube al
repositorio.

## Por qué hace falta

La app antes buscaba en Open Food Facts, un catálogo de productos con código de barras. Para
huevo, fruta o comida casera devolvía cosas como "Queso crema suave" al buscar "huevo", así que
se quitó y la estimación con IA quedó como la única forma de registrar comida nueva.

## Cómo usarlo

En la pestaña **Comida**, el `+` de cualquier tiempo de comida abre directo la estimación. La
foto es **opcional**: describir "2 huevos
estrellados" o "chilaquiles verdes con pollo" basta, y es lo que resuelve la comida mexicana y
la casera que ninguna base de datos tiene.

Lo que más mejora la estimación es decir **cuánto**: la foto no ve el aceite ni la
profundidad del plato. En una prueba con 8 platos de Nutrition5k, cuyas calorías se midieron
pesando cada ingrediente, el error promedio fue:

| Lo que recibió la IA | Error promedio | Mediana |
|---|---|---|
| Solo la foto | 48 % | 34 % |
| Foto y nombres de los ingredientes | 58 % | 49 % |
| Foto e ingredientes con gramos | 10 % | 3 % |

Los nombres solos no ayudan; las cantidades sí. "2 huevos estrellados con 1 cucharada de
aceite y 2 tortillas" da una estimación mucho mejor que "huevos con tortilla".

La IA separa el plato en ingredientes, aunque se sirvan juntos o un solo nombre los junte:
arroz, pollo y frijoles entran como tres renglones distintos; "café con leche", como café y
leche, cada uno con su cantidad; unos huevos con jamón, como huevo y jamón. Lo que se agrega
(azúcar, crema, queso, aceite, salsa) es otro renglón. Solo deja junto lo que no se puede
separar, como una salsa o un pan dulce. Cada renglón es editable y tiene su botón para quitarlo
si sobra. Al guardar, todos comparten la misma foto y descripción.

Cuando el alimento se cuenta por unidades, la IA devuelve además **cuánto pesa una pieza**, y
cada resultado ofrece un selector entre piezas y gramos. Así registras "3 huevos" sin
pesar nada: internamente se guardan los 150 g, pero tú nunca ves esa cifra si no quieres.

Al cambiar la cantidad, las calorías y los macros se ajustan en proporción, siempre desde la
porción con la que llegó el alimento: borrar el número para escribir otro, o pasar por un cero,
no los descompone. Debajo de las calorías se ve cuántas da cada 100 g o 100 ml. Si escribes a
mano las calorías o un macro, desde ese momento la proporción sale de lo que escribiste. Lo que
llega sin cantidad (algo que guardaste sin ella, o una entrada escrita a mano) trae calorías de
una porción que nadie midió: escribir la cantidad no las cambia, y la tarjeta lo dice. Si después
escribes las calorías, desde ahí siguen a la cantidad.

## Antes de llamar a Gemini

Sin foto, al tocar **Estimar** la app busca primero en Mis alimentos, en lo que ya registraste y
en una tabla de 160 alimentos comunes con datos del USDA. Solo resuelve ella cuando entiende
**todo** el texto:

1. **La misma descripción**: si ya escribiste exactamente eso (sin importar acentos, mayúsculas
   ni puntuación), vuelven los alimentos que guardaste esa vez, con tus correcciones. Cuenta
   solo lo que se estimó sin foto.
2. **Cada palabra es un alimento conocido** y, si hay varios, cada uno trae su cantidad:
   "2 huevos estrellados con 1 cucharada de aceite y 2 tortillas de maíz" o "150 g de pechuga
   de pollo a la plancha, 1 taza de arroz blanco". Mis alimentos va primero, con los datos de su
   etiqueta; luego lo que ya registraste, con los números que aceptaste esa vez; si en ninguno
   está, la tabla. Las piezas usan el peso de una pieza ("2 barras quest" son dos veces el que
   guardaste) y los gramos o mililitros escalan desde la porción de la etiqueta.

Lo que registraste con un nombre que junta varios alimentos ("Café con leche", "pan y
mantequilla") no se vuelve a usar en ninguno de los dos casos, para que Gemini lo separe. Con
cantidades para cada uno ("1 taza de café con 100 ml de leche"), la tabla los resuelve por
separado. En Mis alimentos sí se usa ("Avena con proteína"), porque tú lo guardaste como un
solo alimento.

Basta una palabra desconocida ("chilaquiles", "porción normal", "sin azúcar"), un "o" ("2 o 3
tortillas"), una cantidad vaga ("unas", "un plato hondo") o, entre varios alimentos, uno sin
cantidad, para que la descripción vaya a Gemini exactamente como antes. Una palabra sola que
puede ser varias cosas ("huevo", "arroz", "frijoles") tampoco se resuelve aquí.

El resultado aparece en la tarjeta **Sin usar Gemini**, con el origen de cada alimento (Mis
alimentos, De tu historial, Tabla USDA o Igual que la última vez) y el botón **Estimar con
Gemini** para pedir su estimación de todos modos; si Gemini falla en ese momento, el resultado
de la tabla se queda.
No gasta consultas, funciona sin internet y tarda unos milisegundos.

Lo que entiende:

- **Cantidades**: números, fracciones (1/2, ½, 1 1/2) y palabras (un, dos, medio, "dos y
  media", un par, media docena).
- **Unidades**: gramos, kilos, onzas, libras, mililitros, litros, tazas, cucharadas,
  cucharaditas, piezas, rebanadas, latas, vasos, copas y caballitos. Taza, cucharada y pieza
  usan el peso que mide el USDA para ese alimento; si no lo mide, va a Gemini.
- **Bebidas**: taza de 240 ml, vaso de 250 ml, cucharada de 15 ml, cucharadita de 5 ml y lata de
  355 ml, salvo que el USDA tenga la suya. "1 vaso de 500 ml" usa los 500 ml.
- **Tamaños**: chico, mediano y grande, cuando el USDA los mide.
- **Orden**: la cantidad antes del alimento, o después si cierra con coma o al final
  ("Yogur griego natural, 170 g, con…").
- **Sin cantidad**: un solo alimento toma la porción de la última vez o una pieza. En plural
  ("almendras", "huevos estrellados") no, porque no se sabe cuántos.

Con las 9 descripciones del respaldo de octubre (25 palabras en promedio), ninguna se habría
resuelto sin Gemini: todas nombraban algún platillo, ingrediente o preparación que no está en la
tabla. Ayuda sobre todo con lo corto y lo que se repite tal cual.

La tabla está en `src/data/food/usdaFoods.json` y la genera `scripts/food-catalog/build.mjs` a
partir de los CSV de [FoodData Central](https://fdc.nal.usda.gov/download-datasets): SR Legacy
y FNDDS. Para agregar un alimento se suma un renglón a `scripts/food-catalog/foods.mjs`, con su
id del USDA, nombre, sinónimos y qué porción del USDA usar, y se vuelve a correr:

```bash
node scripts/food-catalog/build.mjs <carpeta_sr_legacy> <carpeta_fndds>
```

El script se detiene si falta un alimento, un nutriente o una porción, en vez de adivinar.

## Detalles técnicos

- Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/interactions`
- Modelos:
  1. `gemini-3.8-flash` con `generation_config.thinking_level: "low"`, hasta 30 s. Es el que
     mejor estima. Con el nivel predeterminado razona unos 1,000 tokens más por foto y tarda
     más (21 s contra 14 s en promedio), con el mismo estimado.
  2. Si el primero falla, o a los 15 s sigue sin contestar, arrancan **a la vez**
     `gemini-3.5-flash-lite` y `gemini-3.1-flash-lite`, hasta 15 s cada uno. Sanos responden
     en 3 a 9 s. Se usa la primera respuesta que llegue, de cualquiera de los tres, y las demás
     peticiones se cancelan.
  3. Si un ligero responde 503, se le vuelve a pedir una vez a los 2 s, siempre que eso
     termine dentro de los 30 s: el propio 503 de Google dice que esos picos "suelen ser
     temporales". El principal nunca reintenta, para no gastar sus 20 consultas.

  Lo más que se espera son 30 s, y unos 16 s si el principal se quedó sin cuota. Una llave
  inválida o un saldo en cero cortan todo, porque fallan igual en todos los modelos.
  `gemini-3.1-flash-lite` se retira el 7 de mayo de 2027; un modelo retirado simplemente deja
  de participar.
- Límites de la capa gratuita. Son por proyecto, no por llave, y Google solo los muestra dentro
  de [AI Studio](https://aistudio.google.com/rate-limit); estos son de una medición externa de
  septiembre de 2026:

  | Modelo | Por minuto | Por día |
  |---|---|---|
  | `gemini-3.8-flash` | 5 | 20 |
  | `gemini-3.5-flash-lite` | 15 | 500 |
  | `gemini-3.1-flash-lite` | 15 | 500 |

  Mientras le queden, cada vez que tocas **Estimar** gasta una consulta del principal, también
  al volver a intentar; las que se cortan por tiempo probablemente cuentan, porque Google ya
  las recibió. Sin cuota en el principal, cada estimación gasta una consulta de cada ligero,
  porque se piden a la vez. La cuota diaria se renueva a la hora que trae la respuesta de
  Google: en las pruebas, a las 18:00, hora del centro de México.
- Autenticación: encabezado `x-goog-api-key`
- La foto se reduce a 1024 px por el lado mayor (JPEG al 70 %) antes de mandarla: Gemini la
  procesa con el mismo detalle que la original (1,064 tokens en ambos casos) y se sube unas
  10 veces más rápido. Esa misma copia reducida es la que se guarda.
- La imagen va en base64 dentro de `input`, con su `mime_type`
- La respuesta se pide como JSON con `response_format.schema`, lo que fija la forma del
  resultado en el propio modelo
- El texto se extrae del último paso `model_output` de `steps`, uniendo sus bloques de texto

Las fotos se copian a la carpeta de documentos de la app (`meal-photos/`), porque el selector
las entrega en una ubicación temporal que el sistema puede limpiar. En la base solo se guarda
la ruta, nunca la imagen.

## Cuando no estima

La capa gratuita tiene límites bajos y Google no garantiza su capacidad. El 13 de octubre de
2026, durante más de una hora, `gemini-3.8-flash` ya había gastado sus 20 consultas y los
modelos ligeros devolvían 503 o no contestaban ni a los 90 s. Fallaba igual con o sin acentos,
comas o comillas: el texto no tiene que ver. El mensaje de la app dice cuál fue la causa:

| Mensaje | Qué pasó |
|---|---|
| El modelo principal ya usó sus consultas gratis de hoy (se renuevan a las…) | Se acabaron las 20 de `gemini-3.8-flash` y los respaldos tampoco pudieron. La hora viene en la respuesta de Google |
| Gemini está saturado en este momento | Google respondió 503 |
| Gemini no respondió a tiempo | Nadie contestó en el plazo: capa gratuita saturada o conexión lenta |
| Se acabaron las consultas gratis de Gemini de hoy | Todos los modelos respondieron 429 |
| Se acabó el saldo de Gemini | Nivel de pago con el saldo en cero (402) |
| Sin conexión a internet | Ninguna petición salió del teléfono |

### Cómo se sabe que es Google

El mensaje no es una suposición: sale del código y el texto con que Google contesta cada
petición. Un 503 trae "gemini-3.5-flash-lite is currently experiencing high demand, spikes in
demand are usually temporary", y un 429 trae "limit: 20 requests per day on Free Tier. Please
retry in 4h38m28s". Debajo del mensaje, la app muestra lo que respondió cada modelo:

> Lo que respondió cada modelo: 3.8-flash: sin consultas de hoy (429) · 3.5-flash-lite:
> saturado (503), luego saturado (503) · 3.1-flash-lite: no contestó en 15 s

Lo único ambiguo es "no contestó": puede ser Google saturado o una conexión lenta, y el
mensaje lo dice así.

### Prueba de estrés

El 13 de octubre de 2026, con el principal ya sin cuota, se mandaron 15 estimaciones seguidas
(12 descripciones y 3 fotos), dos veces con 16 minutos de diferencia:

| Hora | Bien | Mediana | Máximo | 503 de los ligeros |
|---|---|---|---|---|
| 13:05 | 12 de 15 | 9.2 s | 14.1 s | 12 |
| 13:21 | 15 de 15 | 2.5 s | 4.7 s | 5 |

Ningún ligero respondió 429: el número de comidas no fue el problema. Con el mismo código y la
misma cuota, solo cambió la demanda en Google. Las 3 fallas fueron estimaciones en las que los
dos ligeros respondieron 503 o no contestaron.

### Agregar sin Gemini

Tras 3 intentos fallidos seguidos aparece **Agrégalo sin Gemini**, y desde el primero cuando
volver a intentar no puede servir: sin internet, sin consultas del día en ningún modelo, llave
inválida o sin saldo. Ahí puedes:

- **Buscar en Mis alimentos**, por nombre o marca: con un toque se agrega una tarjeta con la
  porción de la etiqueta.
- **Buscar en lo que ya registraste** durante el último año, sin importar acentos ni el orden
  de las palabras: con un toque se agrega una tarjeta con la porción de la última vez.
- **Buscar en la tabla del USDA**: con un toque se agrega una tarjeta con una pieza, o 100 g o
  100 ml.
- **Escribir a mano** el nombre y las calorías, y si quieres la cantidad y los macros. Se
  guarda como entrada manual.

**Mis alimentos** y **Frecuentes** tampoco usan Gemini y están siempre debajo de la lista: cada
toque agrega una tarjeta, y lo que ya está en la lista aparece con palomita para no agregarlo dos
veces. **Nuevo**, junto a Mis alimentos, abre el formulario para guardar uno con los datos de su
etiqueta; con más de 6 guardados, la sección trae su propia búsqueda.

Todas esas tarjetas son como las de Gemini: puedes agregar varias, cambiar la cantidad (si la
tarjeta trae una, las calorías y los macros se ajustan solos) y guardarlas juntas. Si después estimas con Gemini, lo
que agregaste se queda en la lista, aunque Gemini falle. Lo que se resuelve con Mis alimentos, el
historial o la tabla ([antes de llamar a Gemini](#antes-de-llamar-a-gemini)) no cuenta como
intento fallido.

## Nivel de pago

Se activa en [AI Studio](https://aistudio.google.com/projects) con **Set up billing** en el
mismo proyecto, y la llave no cambia. Lo que cambia:

- Desaparece el límite de 20 consultas diarias: el nivel 1 tiene límites mucho más altos.
- Google deja de usar lo que mandas (fotos y descripciones) para mejorar sus productos; en la
  capa gratuita sí lo usa.
- Se paga por adelantado: mínimo US$5 de crédito, que vence a los 12 meses y no se
  reembolsa. Al llegar a cero, las peticiones fallan con 402 hasta recargar, así que nunca se
  cobra más de lo cargado.

Con razonamiento bajo no se gastan tokens pensando: una estimación con foto usa unos 1,500
tokens de entrada y unos 400 de salida. A US$0.75 y US$3.75 por millón cuesta unos US$0.003
hasta el 31 de diciembre de 2026, y el doble desde el 1 de enero de 2027, cuando Google duplica
el precio de `gemini-3.8-flash`. Con 10 estimaciones al día, los US$5 alcanzan para unos 6
meses ahora y unos 3 meses con el precio nuevo.
