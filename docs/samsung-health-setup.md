# Conectar el Galaxy Watch vía Samsung Health

La cadena completa es:

```
Galaxy Watch 7 (bioimpedancia)  →  Samsung Health  →  Health Connect  →  Weight Control
```

Casi todo llega por **Health Connect**, que en Android es el almacén común donde Samsung Health
deposita sus datos, así que cualquier otra app compatible también funciona. Las excepciones son
la actividad del día y el músculo y el agua de cada medición: Samsung Health no los comparte con
Health Connect, y la app los lee de Samsung Health directamente con su SDK (paso 5).

## 1. La app ya no corre en Expo Go

`react-native-health-connect` incluye código nativo, así que hace falta un **development
build**. Es un APK que instalas una sola vez; después los cambios de JavaScript siguen siendo
instantáneos, igual que en Expo Go.

Como esta Mac no tiene el SDK de Android, el build se hace en la nube con EAS:

```sh
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"

npx eas-cli@latest login          # crea la cuenta en expo.dev si no tienes
npx eas-cli@latest build:configure
npx eas-cli@latest build --profile development --platform android
```

El perfil `development` ya está definido en `eas.json` y produce un APK de distribución
interna. Al terminar, EAS te da un QR y un enlace de descarga; ábrelo desde el Motorola e
instala el APK.

Después, para trabajar día a día:

```sh
npx expo start --dev-client
```

## 2. Health Connect en el teléfono

Tu Motorola con **Android 14 o superior** ya trae Health Connect integrado en el sistema, así
que no hay que instalar nada. En Android 13 o anterior habría que bajarlo de Play Store.

## 3. Habilitar la sincronización en Samsung Health

Este es el paso que se olvida y hace que todo parezca roto: **si Samsung Health no escribe en
Health Connect, la app no verá absolutamente nada.**

1. Abre **Samsung Health** en el Motorola.
2. Ve a **Ajustes → Health Connect**.
3. Actívalo y concede permiso de **escritura** para los tipos que te interesan: peso, grasa
   corporal, agua corporal, calorías activas, calorías totales y pasos.

## 4. Conceder permisos a la app

Abre Weight Control → pestaña **Ajustes** → tarjeta **Samsung Health** → **Conectar Health
Connect**. Android mostrará su propio diálogo de permisos; acepta los tipos de datos.

La app pide permiso de lectura para: peso, grasa corporal, agua corporal, masa ósea, masa
magra, calorías totales, calorías activas, metabolismo basal, pasos y nutrición.

## 5. Actividad, músculo y agua, directo de Samsung Health

Samsung Health solo comparte con Health Connect las calorías de los ejercicios que grabas, no
las de actividad que el reloj suma en el día al caminar o subir escaleras, así que por Health
Connect la app puede marcar mucho menos que el reloj. Para leer la cifra del reloj, la app usa el
**Samsung Health Data SDK**, que se la pide a Samsung Health directamente. Health Connect sigue
trayendo todo lo demás, y si el SDK no se puede usar, la actividad sale de Health Connect como
antes.

Con la composición corporal pasa algo parecido: de cada medición, Samsung Health le pasa a Health
Connect el peso y la grasa, pero no el músculo esquelético ni el agua. La app los lee con el
mismo SDK y los pone en la medición tomada en el mismo momento.

Hace falta Samsung Health 6.30.2 o mayor y Android 10 o mayor; funciona también en teléfonos que
no son Samsung.

### Bajar el SDK (una vez, en la computadora)

La licencia de Samsung no permite redistribuir el SDK, así que no está en el repositorio:

1. En [developer.samsung.com/health/data](https://developer.samsung.com/health/data/overview.html),
   sección *SDK download*, descarga el zip (pide iniciar sesión con una cuenta Samsung).
2. Descomprímelo y copia `samsung-health-data-api-<versión>.aar` a `vendor/samsung-health/`.

Git ignora ese archivo, pero EAS lo sube junto con el proyecto (`.easignore`). Un build sin él
compila igual; la tarjeta de Ajustes avisa que se compiló sin el SDK.

### Encender el modo desarrollador de Samsung Health (una vez, en el teléfono)

Una app que Samsung no ha aprobado como socia solo puede leer Samsung Health con su modo
desarrollador encendido. Es para pruebas: sirve en tu teléfono, no para publicar la app.

1. En Samsung Health toca **⋮** (arriba a la derecha) → **Ajustes** → **Acerca de Samsung Health**.
2. Toca rápido la línea de la versión 10 veces o más, hasta que aparezca **Developer mode
   (Samsung Health Data SDK)**.
3. Entra, acepta el aviso y enciende **Developer Mode for Data Read**.

### Dar permiso a la app

Weight Control → **Ajustes** → tarjeta **Samsung Health** → **Conectar Samsung Health**. Samsung
Health muestra su propio diálogo; acepta los permisos de actividad y de composición corporal. Si
solo aceptaste la actividad (o vienes de una versión que solo pedía esa), la tarjeta ofrece
**Permitir músculo y agua** para pedir el que falta. Desde ahí, cada importación trae la
actividad del día y el músculo y el agua directo, y **Revisar calorías por app** muestra la cifra
de Samsung Health junto a la que llegó por Health Connect. Si algo falla, la tarjeta dice qué:
sin permiso, modo desarrollador apagado, Samsung Health sin configurar o un build sin el SDK.

## Qué se importa y qué no

| Dato | Origen | Estado |
| --- | --- | --- |
| Peso | Lo tecleas en el reloj | Se importa |
| Grasa corporal (%) | Bioimpedancia del reloj | Se importa |
| Masa grasa (kg) | Derivada del % y el peso | Se calcula |
| Agua corporal | Bioimpedancia del reloj, vía el SDK de Samsung Health | Se importa directo; sin el SDK, a mano |
| Masa ósea | Bioimpedancia del reloj | Se importa si existe |
| Calorías totales | Reloj | Se importa |
| Calorías activas del día | Reloj, vía el SDK de Samsung Health | Se importa directo; sin el SDK, solo llegan las de los ejercicios |
| Pasos | Reloj o teléfono | Se importa |
| Músculo esquelético | Bioimpedancia del reloj, vía el SDK de Samsung Health | Se importa directo; sin el SDK, a mano |

El músculo esquelético y el agua no llegan por Health Connect: **Health Connect no define un
tipo de registro para el músculo** (tiene masa magra, masa ósea, grasa y agua), y Samsung Health
no le pasa el agua. Samsung Health guarda el agua en litros; un litro de agua corporal pesa un
kilo, así que la app la muestra tal cual en kilos. Los dos se ponen solo en campos vacíos: lo que
escribiste a mano no se toca.

## Cómo funciona la importación

Cada importación lee una ventana de 30 días. Es seguro repetirla cuantas veces quieras:

- Las mediciones se identifican por el **id del registro de Health Connect**, así que reimportar
  actualiza la fila existente en vez de duplicarla.
- La energía se guarda **una fila por día**, y se actualiza en lugar de acumularse.
- Los campos que rellenaste a mano se conservan: la actualización usa `COALESCE`, de modo que
  un valor ausente arriba nunca borra uno que tú escribiste.

El peso es el ancla de cada medición. El reloj escribe grasa, agua y masa ósea como registros
separados con su propia marca de tiempo, así que la app agrupa todo lo que caiga dentro de una
ventana de 10 minutos alrededor de una lectura de peso.

El músculo y el agua de Samsung Health usan la misma ventana: cada lectura va a la medición
guardada más cercana dentro de esos 10 minutos, una lectura por medición. Se buscan en el último
año, así que también se llenan las mediciones importadas antes de que la app pudiera leerlos. Una
lectura sin medición no crea una nueva: su peso llega solo por Health Connect, y agregarla
duplicaría la medición.

## Si algún día lo subes a Google Play

Publicar en Play con acceso a Health Connect exige declararlo en Play Console. La aprobación
tarda hasta 7 días, más otros 5-7 hábiles de propagación. **Para uso personal con development
build esto no aplica.**

Con el SDK de Samsung Health pasa algo parecido: fuera del modo desarrollador, Samsung tiene que
aprobar la app como socia, con su nombre de paquete y la firma de la llave de publicación.
