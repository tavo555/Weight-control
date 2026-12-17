import { FREQUENT_MIN_DAYS, FREQUENT_WINDOW_DAYS } from '@/domain/usecases/frequentFoods';

export interface GlossaryTerm {
  term: string;
  /** Other names the term goes by, also matched by the search. */
  aka?: string;
  definition: string;
}

export interface GlossarySection {
  title: string;
  terms: GlossaryTerm[];
}

/** Ranges quoted here must match the ones the app computes with. */
export const GLOSSARY: GlossarySection[] = [
  {
    title: 'Peso y tendencia',
    terms: [
      {
        term: 'Peso (tendencia)',
        definition:
          'Promedio móvil de 7 días de tus lecturas. El peso del día sube y baja hasta 1–2 kg por agua, sal o comida en el estómago; la tendencia aplana ese ruido y muestra hacia dónde vas de verdad. Cuenta días, no pesajes: los días que no te pesas se llenan en línea recta entre un pesaje y el siguiente, así que si pasas dos semanas sin pesarte, la tendencia ni se queda donde estaba ni salta de golpe al pesaje nuevo.',
      },
      {
        term: 'Lectura de báscula',
        definition:
          'El número exacto que dio la báscula o el reloj ese día, sin suavizar. Son los puntos de la gráfica, unidos en orden; tócalos o desliza el dedo para ver la fecha y el valor de cada uno.',
      },
      {
        term: 'Ritmo semanal',
        definition:
          'Cuánto bajas o subes por semana, según la recta que mejor se ajusta a todos tus pesajes del rango elegido: un pesaje suelto con agua de más casi no la mueve. Necesita al menos 4 días con pesaje, con 2 semanas o más entre el primero y el último; con menos muestra una raya, porque el ritmo sería casi puro ruido de la báscula (en 7D nunca alcanza). La tarjeta Meta calcula la fecha con el ritmo del último mes, elijas el rango que elijas. Para bajar grasa sin perder músculo se suele recomendar entre 0.25 y 1 % de tu peso por semana.',
      },
      {
        term: 'Cambio del periodo',
        definition:
          'Cuánto bajó o subió esa misma recta entre tu primer y tu último pesaje del rango elegido (1M, 3M…).',
      },
    ],
  },
  {
    title: 'Composición corporal',
    terms: [
      {
        term: 'Grasa corporal',
        aka: '% de grasa',
        definition:
          'Porcentaje de tu peso que es grasa. Rango saludable en hombres: 8–19 % (menos de 40 años), 11–21 % (40–59), 13–24 % (60+). En mujeres: 21–32 %, 23–33 % y 24–35 %. La mujer necesita más grasa esencial por funciones hormonales y reproductivas.',
      },
      {
        term: 'Masa grasa',
        definition: 'La grasa en kilos: peso × % de grasa. Es lo que quieres reducir al bajar de peso.',
      },
      {
        term: 'Masa magra',
        aka: 'masa libre de grasa',
        definition:
          'Todo lo que no es grasa: músculo, órganos, huesos y agua. Peso − masa grasa. Conservarla al bajar de peso mantiene tu metabolismo y tu fuerza.',
      },
      {
        term: 'Músculo esquelético',
        aka: 'skeletal muscle, SMM',
        definition:
          'Los músculos que mueves a voluntad (piernas, brazos, espalda). Es una parte de la masa magra, normalmente entre 40 y 50 % de ella. Es el que crece con el ejercicio de fuerza.',
      },
      {
        term: 'Agua corporal',
        definition:
          'Agua total del cuerpo en kilos. El tejido magro tiene 70–76 % de agua; si la proporción sale muy fuera, suele ser una mala lectura (manos frías, recién bañado, deshidratado), no un cambio real.',
      },
      {
        term: 'Masa ósea',
        definition: 'Peso estimado del esqueleto. Casi no cambia de un mes a otro.',
      },
      {
        term: 'Composición corporal',
        aka: 'tarjeta de composición corporal',
        definition:
          'Cómo se reparte tu peso en tu última medición. La barra tiene dos partes que juntas suman todo tu peso: grasa (ámbar) y masa magra (azul), cada una en kilos y en porcentaje. Debajo aparecen el músculo esquelético y el agua: son partes de la masa magra, por eso no se suman aparte. Sirve para ver de qué está hecho tu peso, algo que la báscula sola no dice.',
      },
      {
        term: 'Bioimpedancia',
        definition:
          'Cómo miden la grasa el reloj y las básculas inteligentes: una corriente muy débil que viaja distinto por grasa y por músculo. Es una estimación; compara siempre en condiciones parecidas (en ayunas, al despertar).',
      },
    ],
  },
  {
    title: 'Índices',
    terms: [
      {
        term: 'IMC',
        aka: 'índice de masa corporal, BMI',
        definition:
          'Peso ÷ estatura². Bajo peso: menos de 18.5 · Normal: 18.5–24.9 · Sobrepeso: 25–29.9 · Obesidad: 30 o más. No distingue músculo de grasa, por eso una persona musculosa puede salir con "sobrepeso".',
      },
    ],
  },
  {
    title: 'Energía y calorías',
    terms: [
      {
        term: 'Gasto en reposo',
        aka: 'metabolismo basal, TMB, BMR',
        definition:
          'Calorías que quemas sin moverte en todo el día: respirar, latir, mantener la temperatura. Es la mayor parte de tu gasto.',
      },
      {
        term: 'Katch-McArdle',
        definition:
          'Fórmula del gasto en reposo que usa tu masa magra medida: 370 + 21.6 × masa magra. La app la usa cuando tiene tu % de grasa porque es más precisa.',
      },
      {
        term: 'Mifflin-St Jeor',
        definition:
          'Fórmula del gasto en reposo con peso, estatura, edad y sexo. La app la usa cuando no tiene tu composición corporal.',
      },
      {
        term: 'Actividad',
        aka: 'calorías activas',
        definition:
          'Calorías extra que quemas al moverte: caminar, entrenar, subir escaleras. La mide tu reloj; la app la lee directo de Samsung Health cuando puede, y si no, la toma de Health Connect, que solo trae la de los ejercicios. En Ajustes → Samsung Health → Revisar calorías por app ves de dónde sale la cifra que usa la app.',
      },
      {
        term: 'Gasto total',
        aka: 'TDEE',
        definition: 'Gasto en reposo + actividad. Lo que realmente quemaste en el día.',
      },
      {
        term: 'Meta de calorías',
        definition:
          'Lo que te conviene comer hoy: gasto en reposo + actividad del día − tu déficit (o + 250 kcal si tu meta es subir). El déficit es fijo todo el día, así que cada caloría que quemas moviéndote es una más que puedes comer. La actividad es la que tu reloj lleva medida hoy; solo si no reportó nada se usa tu promedio de los últimos 14 días. Nunca baja de tu gasto en reposo (ni de 1,500 kcal en hombres o 1,200 en mujeres, el mínimo seguro sin supervisión médica): se queda ahí hasta que tu actividad cubre el déficit, y desde ese punto sube con cada caloría que quemas.',
      },
      {
        term: 'Gasto habitual',
        definition:
          'Lo que quemas en un día normal: gasto en reposo + tu actividad promedio de las últimas dos semanas. El déficit se calcula sobre este número y no sobre el del día, para que no crezca cuando caminas de más.',
      },
      {
        term: 'Fecha meta y déficit sugerido',
        definition:
          'Si eliges para cuándo quieres llegar, la app calcula el déficit diario que necesitas: kilos de grasa por perder × 7,700 kcal ÷ días que faltan, y lo muestra como porcentaje de tu gasto habitual. Puedes aceptar el sugerido o fijar 10, 15, 20 o 25 %. Nunca pasa de 25 % ni deja que un día normal termine por debajo de tu gasto en reposo, así que el déficit sale de tu actividad: entre más te mueves de costumbre, más margen hay. Si tu fecha pide más, la app te avisa y te dice cuándo llegarías con lo máximo saludable.',
      },
      {
        term: 'Déficit',
        definition:
          'Comer menos de lo que gastas. Un kilo de grasa equivale a unas 7,700 kcal, así que 500 kcal diarias de déficit son cerca de medio kilo de grasa por semana.',
      },
      {
        term: 'Superávit',
        aka: 'excedente',
        definition:
          'Comer más de lo que gastas. Necesario para ganar músculo, pero si es grande se acumula como grasa. La app marca un día en rojo solo cuando comiste más de 10 % por encima de lo que gastaste; por debajo de eso cuenta como mantenimiento.',
      },
      {
        term: 'Mantenimiento',
        definition:
          'Comer casi lo mismo que gastas: dentro de ±10 % de tu gasto del día. Se usa ese margen porque ±10 % es la precisión con la que se juzga a las fórmulas del gasto en reposo, y aun la mejor (Mifflin-St Jeor) falla por más en 1 de cada 5 personas (Frankenfield y cols., 2003 y 2005). El reloj y las etiquetas fallan todavía más: ningún reloj de muñeca probado bajó de 20 % de error en calorías quemadas (Shcherbina y cols., 2017) y una etiqueta puede quedarse corta hasta 20 % (FDA). Dentro de ese margen no se puede distinguir un día de mantenimiento de uno con un poco de déficit o de superávit.',
      },
      {
        term: 'Mantenimiento según tu peso',
        aka: 'mantenimiento real, gasto adaptativo',
        definition:
          'Lo que de verdad gastas, calculado con tu peso en vez de con fórmulas: lo que comiste en promedio en las últimas 4 semanas más lo que salió de tus reservas, a 7,700 kcal por cada kilo que bajó tu peso (o menos lo que se guardó, si subió). Si tu peso no se movió, tu mantenimiento es lo que comiste. El ritmo del peso es la línea recta que mejor pasa por tus pesajes desde tu primer día con comida registrada, así que puede no coincidir con el ritmo semanal de la gráfica. No cuenta los días con menos de la mitad de lo que gastaste, porque casi siempre falta algo por registrar. Necesita 14 días con comida en las últimas 4 semanas y pesajes de al menos 4 días, con 2 semanas o más entre el primero y el último. Muestra un rango con 95 % de confianza, que sale de cuánto se separan tus pesajes de la recta: con pocos pesajes, o muy dispersos, es ancho. Si la estimación de la app queda fuera del rango, dice si se queda corta o se pasa. Si cae dentro, dice que va bien solo cuando el rango ya es de ±10 % o menos; si es más amplio, que todavía no se puede saber. Es tan bueno como tu registro: si olvidas comidas, sale bajo. Al empezar una dieta sale alto, porque lo primero que se pierde es agua, y con poca grasa también un poco alto, porque cada kilo trae menos de 7,700 kcal. Aparece en Calorías de hoy, junto a la estimación de la app, y no cambia tu meta.',
      },
      {
        term: 'Colores del día',
        aka: 'calificación del día, semáforo, en tu meta, déficit menor',
        definition:
          'Se calculan igual en Comida, en el Resumen y en el Historial, para hoy y para los días pasados. Blanco: aún no registras comida. Verde (en tu meta): comiste lo mismo o menos que tu meta. Amarillo: te pasaste de la meta, pero no de lo que gastaste más el margen de 10 %; dice "Déficit menor" si aun así comiste más de 10 % por debajo de tu gasto, y "Mantenimiento" si quedaste dentro de ±10 %. Rojo (superávit): comiste más de 10 % por encima de lo que gastaste. Hoy se compara con lo que llevas gastado hasta ahora, así que el color puede mejorar si te mueves más. En la barra de calorías, la marca blanca es tu meta y la línea delgada de abajo muestra dónde empiezan el amarillo y el rojo.',
      },
      {
        term: 'Pasos',
        definition:
          'Los que cuenta tu reloj y llegan por Health Connect. Samsung Health tarda unos minutos en pasarlos, así que el número del día puede ir un poco atrás del reloj.',
      },
    ],
  },
  {
    title: 'Origen de los datos',
    terms: [
      {
        term: 'Reloj',
        definition: 'Medición importada de Samsung Health (tu Galaxy Watch) a través de Health Connect.',
      },
      {
        term: 'App',
        definition: 'Medición que registraste a mano en esta app.',
      },
      {
        term: 'Estimación con IA',
        definition:
          'Calorías y macros calculados por Gemini a partir de tu descripción o foto, separados por ingrediente: "café con leche" son café y leche, cada uno con su cantidad. Al cambiar la cantidad, las calorías y los macros se recalculan en proporción. Revisa la porción: es una estimación, y puedes corregirla antes de guardar.',
      },
      {
        term: 'Frecuentes',
        definition: `Alimentos que registraste en ${FREQUENT_MIN_DAYS} días distintos o más de los últimos ${FREQUENT_WINDOW_DAYS}. Al tocar uno se agrega a la lista con la porción de la última vez, para ajustar la cantidad antes de guardar; puedes agregar varios y no necesitan Gemini. Cuentan los días, no las veces, y lo que dejas de comer sale de la lista en ${FREQUENT_WINDOW_DAYS} días. "Tortilla de maíz" y "tortilla de maiz." cuentan como el mismo.`,
      },
      {
        term: 'Mis alimentos',
        definition:
          'Lo que comes seguido, guardado con los datos de su etiqueta: calorías y macros de una porción, y el peso de una pieza si lo cuentas por piezas. Aparecen al agregar comida y al buscar, y cuando describes lo que comiste se usan antes que tu historial y la tabla del USDA. Al cambiar la cantidad, las calorías y los macros se ajustan en proporción. Se crean y editan en Ajustes → Mis alimentos.',
      },
    ],
  },
];
