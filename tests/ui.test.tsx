import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import FoodScreen from '@/app/(tabs)/food';
import HistoryScreen from '@/app/(tabs)/history';
import AddFoodScreen from '@/app/food/add';
import EditCustomFoodScreen from '@/app/my-foods/[id]';
import MyFoodsScreen from '@/app/my-foods/index';
import NewCustomFoodScreen from '@/app/my-foods/new';
import type { CustomFood, CustomFoodDraft } from '@/domain/entities/customFood';
import type { PastFood } from '@/domain/entities/foodLog';
import type { ActivityStatus } from '@/domain/health/ports';
import { calorieBudget, planDeficit } from '@/domain/usecases/calorieBudget';
import type { DaySummary } from '@/domain/usecases/dailyBalance';
import type { HealthImportResult } from '@/domain/usecases/importHealthData';
import { Button } from '@/presentation/components/Button';
import { CalorieBar, calorieBarLayout } from '@/presentation/components/CalorieBar';
import { CalorieBudgetView } from '@/presentation/components/CalorieBudgetView';
import { CaloriesCheckView } from '@/presentation/components/CaloriesCheckView';
import { Card } from '@/presentation/components/Card';
import { CustomFoodForm } from '@/presentation/components/CustomFoodForm';
import { GoalCard } from '@/presentation/components/GoalCard';
import type { GoalProjection } from '@/domain/usecases/goalProjection';
import { HealthConnectCard } from '@/presentation/components/HealthConnectCard';
import { MetabolismCard } from '@/presentation/components/MetabolismCard';
import { ObservedMaintenanceView } from '@/presentation/components/ObservedMaintenanceView';
import type { ObservedMaintenance } from '@/domain/usecases/observedMaintenance';
import type { CaloriesCheckResult } from '@/presentation/viewmodels/useCaloriesCheck';

import { state } from './stubs/data';
import { alerts } from './stubs/react-native';
import { routerCalls, setSearchParams } from './stubs/router';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) passed += 1;
  else {
    failed += 1;
    console.log(`FALLA: ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  }
}

function render(element: React.ReactElement): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(element);
  });
  return renderer!;
}

const textOf = (node: ReactTestInstance): string =>
  node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');

/** TextFields by label, in screen order. */
const fields = (root: ReactTestInstance, label: string) =>
  root.findAll(
    (node) =>
      typeof node.type === 'function' &&
      node.props.label === label &&
      typeof node.props.onChangeText === 'function'
  );

function type(field: ReactTestInstance, text: string) {
  act(() => {
    field.props.onChangeText(text);
  });
}

function press(node: ReactTestInstance) {
  act(() => {
    node.props.onPress();
  });
}

const pressables = (root: ReactTestInstance) => root.findAll((node) => node.type === 'Pressable');
const byLabel = (root: ReactTestInstance, label: string) =>
  pressables(root).filter((node) => node.props.accessibilityLabel === label);
const byText = (root: ReactTestInstance, text: string) =>
  pressables(root).filter((node) => textOf(node) === text);

// --- Add screen: calories follow the amount ---------------------------------
async function addScreen() {
  state.photoItems = [
    { name: 'Leche entera', quantity: 250, unit: 'ml', gramsPerPiece: null, calories: 150, proteinG: 8, carbsG: 12, fatG: 8 },
    { name: 'Huevo estrellado', quantity: 100, unit: 'g', gramsPerPiece: 50, calories: 196, proteinG: 13.6, carbsG: 0.8, fatG: 14.8 },
  ];
  state.frequent = [];
  state.saved = [];
  routerCalls.length = 0;
  setSearchParams({ day: '2026-10-20', meal: 'BREAKFAST' });

  const renderer = render(<AddFoodScreen />);
  const { root } = renderer;
  const milkAmount = () => fields(root, 'Cantidad')[0];
  const milkCalories = () => fields(root, 'Calorías')[0].props.value;
  const milkMacro = (label: string) => fields(root, label)[0].props.value;

  check('la leche empieza en 150 kcal', milkCalories() === '150', milkCalories());

  // Backspace over "250" and type "300".
  for (const text of ['25', '2', '', '3', '30', '300']) type(milkAmount(), text);
  check('borrar 250 y escribir 300 da 180 kcal', milkCalories() === '180', milkCalories());
  check(
    'los macros también siguen la cantidad',
    milkMacro('Proteína') === '10' && milkMacro('Carbos') === '14' && milkMacro('Grasa') === '10',
    [milkMacro('Proteína'), milkMacro('Carbos'), milkMacro('Grasa')]
  );

  type(milkAmount(), '');
  check('con el campo vacío muestra las kcal de la porción original', milkCalories() === '150', milkCalories());

  type(milkAmount(), '0');
  check('0 ml son 0 kcal', milkCalories() === '0', milkCalories());
  type(milkAmount(), '200');
  check('después de un 0, 200 ml son 120 kcal', milkCalories() === '120', milkCalories());

  const hint = () => fields(root, 'Calorías')[0].props.hint;
  check('la pista muestra las kcal por 100 ml', hint() === '60 kcal por 100 ml; cambian solas con la cantidad', hint());

  // Typed calories become the new reference.
  type(fields(root, 'Calorías')[0], '100');
  check('las kcal escritas a mano se respetan', milkCalories() === '100', milkCalories());
  check('la pista se actualiza con las kcal escritas', hint() === '50 kcal por 100 ml; cambian solas con la cantidad', hint());
  type(milkAmount(), '');
  type(milkAmount(), '400');
  check('después, 400 ml escalan desde lo escrito: 200 kcal', milkCalories() === '200', milkCalories());
  check('y los macros desde los de ese momento', milkMacro('Proteína') === '13', milkMacro('Proteína'));

  // The egg is counted in pieces: "2" pieces of 50 g.
  const eggAmount = () => fields(root, 'Cantidad')[1];
  const eggCalories = () => fields(root, 'Calorías')[1].props.value;
  check('el huevo se muestra en piezas', eggAmount().props.value === '2', eggAmount().props.value);
  type(eggAmount(), '');
  type(eggAmount(), '3');
  check('borrar y poner 3 piezas da 294 kcal', eggCalories() === '294', eggCalories());
  check('la leche no se movió al cambiar el huevo', milkCalories() === '200', milkCalories());

  const save = root.findAll((node) => node.type === Button && String(node.props.label).startsWith('Guardar'))[0];
  check('el botón suma lo que se ve', save.props.label === 'Guardar 2 alimentos · 494 kcal', save.props.label);
  await act(async () => {
    await save.props.onPress();
  });
  const saved = state.saved as { foodName: string; quantity: number; calories: number }[];
  check(
    'se guardan las cantidades y kcal ajustadas',
    saved.length === 2 &&
      saved[0].quantity === 400 && Math.round(saved[0].calories) === 200 &&
      saved[1].quantity === 150 && Math.round(saved[1].calories) === 294,
    saved.map(({ foodName, quantity, calories }) => [foodName, quantity, Math.round(calories)])
  );
  check('al guardar vuelve a Comida', routerCalls.some(([kind, to]) => kind === 'dismissTo' && to === '/food'), routerCalls);
  act(() => renderer.unmount());
}

// --- Add screen: a frequent food added as a card scales too -----------------
function frequentCard() {
  const coffee: PastFood = {
    key: 'cafe negro',
    days: 6,
    foodName: 'Café negro',
    brand: null,
    quantity: 240,
    quantityUnit: 'ml',
    gramsPerPiece: null,
    calories: 5,
    proteinG: 0.7,
    carbsG: 0,
    fatG: 0.1,
  };
  state.photoItems = [];
  state.frequent = [coffee];
  setSearchParams({ day: '2026-10-20', meal: 'BREAKFAST' });

  const renderer = render(<AddFoodScreen />);
  const { root } = renderer;
  press(byLabel(root, 'Agregar Café negro')[0]);
  const amount = () => fields(root, 'Cantidad')[0];
  const calories = () => fields(root, 'Calorías')[0].props.value;
  check('el frecuente abre su tarjeta', amount()?.props.value === '240', amount()?.props.value);
  for (const text of ['24', '2', '', '4', '48', '480']) type(amount(), text);
  check('el frecuente también escala: 480 ml son 10 kcal', calories() === '10', calories());
  act(() => renderer.unmount());
}

// --- Items with no amount: typing one must not multiply the calories --------
function withoutPortion() {
  const latte: PastFood = {
    key: 'licuado',
    days: 4,
    foodName: 'Licuado',
    brand: null,
    quantity: null,
    quantityUnit: 'ml',
    gramsPerPiece: null,
    calories: 120,
    proteinG: 6,
    carbsG: 15,
    fatG: 4,
  };
  state.photoItems = [];
  state.frequent = [latte];
  state.offerManual = true;
  setSearchParams({ day: '2026-10-20', meal: 'BREAKFAST' });

  const renderer = render(<AddFoodScreen />);
  const { root } = renderer;
  press(byLabel(root, 'Agregar Licuado')[0]);
  const amount = (card: number) => fields(root, 'Cantidad')[card];
  const calories = (card: number) => fields(root, 'Calorías')[card];

  for (const text of ['2', '25', '250']) type(amount(0), text);
  check('sin porción guardada, escribir 250 ml no multiplica las kcal', calories(0).props.value === '120', calories(0).props.value);
  check('y lo explica', calories(0).props.hint === 'No se guardó la porción, así que no cambian con la cantidad', calories(0).props.hint);
  type(calories(0), '150');
  for (const text of ['25', '2', '', '5', '50', '500']) type(amount(0), text);
  check('con las kcal escritas para 250 ml, 500 ml son 300', calories(0).props.value === '300', calories(0).props.value);

  // Typed by hand, calories first: they cover the whole portion typed after.
  press(root.findAll((node) => node.type === Button && node.props.label === 'Escribir a mano')[0]);
  type(calories(1), '300');
  for (const text of ['1', '15', '150']) type(amount(1), text);
  check('a mano, kcal y luego cantidad: las kcal no se mueven', calories(1).props.value === '300', calories(1).props.value);
  check('a mano, la pista dice que son de toda la porción', calories(1).props.hint === 'De toda la porción', calories(1).props.hint);

  // Typed by hand, amount first: the calories typed after belong to it.
  press(root.findAll((node) => node.type === Button && node.props.label === 'Escribir a mano')[0]);
  for (const text of ['1', '15', '150']) type(amount(2), text);
  type(calories(2), '300');
  for (const text of ['15', '1', '', '2', '20', '200']) type(amount(2), text);
  check('a mano, cantidad y luego kcal: 200 g escalan a 400', calories(2).props.value === '400', calories(2).props.value);
  check('y la pista ya da las kcal por 100 g', calories(2).props.hint === '200 kcal por 100 g; cambian solas con la cantidad', calories(2).props.hint);

  state.offerManual = false;
  act(() => renderer.unmount());
}

// --- Food tab opened on a day from the history ------------------------------
function foodTab() {
  state.today = '2026-10-21';
  state.foodDays = [];
  routerCalls.length = 0;
  setSearchParams({ day: '2026-10-15' });

  const renderer = render(<FoodScreen />);
  const { root } = renderer;
  const lastDay = () => state.foodDays[state.foodDays.length - 1];
  const hasText = (text: string) => root.findAll((node) => node.type === 'Text' && textOf(node) === text).length > 0;

  check('abre el día que llegó del historial', lastDay() === '2026-10-15', lastDay());
  check('muestra la fecha de ese día', hasText('15 oct 2026'));
  check('ofrece volver a hoy', byText(root, 'Volver a hoy').length === 1);

  press(byLabel(root, 'Agregar a Desayuno')[0]);
  const push = routerCalls.find(([kind]) => kind === 'push')?.[1] as { params?: { day?: string } } | undefined;
  check('agregar comida usa ese día', push?.params?.day === '2026-10-15', push);

  press(byLabel(root, 'Día anterior')[0]);
  check('la flecha sigue desde ese día', lastDay() === '2026-10-14', lastDay());
  check('y suelta el parámetro', routerCalls.some(([kind, changes]) => kind === 'setParams' && (changes as { day?: string }).day === undefined), routerCalls);

  press(byLabel(root, 'Día siguiente')[0]);
  check('la flecha hacia adelante también', lastDay() === '2026-10-15', lastDay());

  press(byText(root, 'Volver a hoy')[0]);
  check('"Volver a hoy" regresa a hoy', lastDay() === '2026-10-21' && hasText('Hoy'), lastDay());
  check('en hoy ya no aparece "Volver a hoy"', byText(root, 'Volver a hoy').length === 0);

  act(() => setSearchParams({ day: '2026-10-10' }));
  check('otro día desde el historial vuelve a abrirse', lastDay() === '2026-10-10', lastDay());

  act(() => setSearchParams({ day: 'mañana' }));
  check('un parámetro inválido muestra hoy', lastDay() === '2026-10-21', lastDay());

  act(() => setSearchParams({ day: '2026-10-25' }));
  check('un día futuro muestra hoy', lastDay() === '2026-10-21', lastDay());

  act(() => renderer.unmount());
}

// --- History: tapping a day opens it in the food tab ------------------------
function history() {
  const day = (key: string): DaySummary => ({
    day: key,
    intakeKcal: 1800,
    burnedKcal: 2300,
    burnedSource: 'MEASURED' as DaySummary['burnedSource'],
    basalKcal: 1700,
    activeKcal: 600,
    targetKcal: 1900,
    steps: 9000,
    balanceKcal: -500,
    rating: null,
    unratedReason: null,
    inProgress: false,
  });
  state.days = [day('2026-10-20'), day('2026-10-15')];
  routerCalls.length = 0;

  const renderer = render(<HistoryScreen />);
  const { root } = renderer;
  press(byText(root, 'Alimentos')[0]);
  const rows = pressables(root).filter((node) => node.props.accessibilityHint === 'Abre lo que registraste ese día');
  check('cada día del historial se puede tocar', rows.length === 2, rows.length);
  press(rows[1]);
  const navigate = routerCalls.find(([kind]) => kind === 'navigate')?.[1];
  check(
    'tocar un día abre Comida en ese día',
    JSON.stringify(navigate) === JSON.stringify({ pathname: '/food', params: { day: '2026-10-15' } }),
    navigate
  );
  act(() => renderer.unmount());
}

// --- Mis alimentos ------------------------------------------------------------
const hasText = (root: ReactTestInstance, text: string) =>
  root.findAll((node) => node.type === 'Text' && textOf(node) === text).length > 0;
const buttonByLabel = (root: ReactTestInstance, label: string) =>
  root.findAll((node) => node.type === Button && node.props.label === label);

const quest: CustomFood = {
  foodId: 'f-quest',
  profileId: 'p1',
  name: 'Barra Quest',
  brand: 'Quest',
  quantity: 60,
  unit: 'g',
  gramsPerPiece: 60,
  calories: 200,
  proteinG: 20,
  carbsG: 22,
  fatG: 7,
  createdAt: 0,
  updatedAt: 0,
};
const kefir: CustomFood = {
  ...quest,
  foodId: 'f-kefir',
  name: 'Kéfir natural',
  brand: null,
  quantity: 250,
  unit: 'ml',
  gramsPerPiece: null,
  calories: 160,
  proteinG: 8,
  carbsG: 12,
  fatG: 8,
};

async function myFoodsInAddScreen() {
  state.photoItems = [];
  state.frequent = [];
  state.mine = [quest, kefir];
  state.saved = [];
  routerCalls.length = 0;
  setSearchParams({ day: '2026-10-20', meal: 'SNACK' });

  const renderer = render(<AddFoodScreen />);
  const { root } = renderer;
  check('agregar alimento muestra Mis alimentos', hasText(root, 'Mis alimentos'));
  const row = byLabel(root, 'Agregar Barra Quest');
  check('cada alimento guardado tiene su fila', row.length === 1 && byLabel(root, 'Agregar Kéfir natural').length === 1);
  check('la fila dice porción y marca', textOf(row[0]).includes('1 pieza, 60 g · Quest'), textOf(row[0]));

  press(row[0]);
  const card = root.findAll((node) => node.type === Card && node.props.title === 'Barra Quest')[0];
  check('tocarla agrega su tarjeta, marcada como Mis alimentos', card?.props.subtitle === 'Mis alimentos', card?.props.subtitle);
  const amount = () => fields(root, 'Cantidad')[0];
  const calories = () => fields(root, 'Calorías')[0];
  check('la tarjeta empieza en una pieza', amount().props.value === '1', amount().props.value);
  check('la pista da las kcal por 100 g', calories().props.hint === '333 kcal por 100 g; cambian solas con la cantidad', calories().props.hint);
  type(amount(), '');
  type(amount(), '2');
  check('dos piezas son 400 kcal', calories().props.value === '400', calories().props.value);
  check('y la proteína se duplica', fields(root, 'Proteína')[0].props.value === '40', fields(root, 'Proteína')[0].props.value);
  check('la fila queda marcada', byLabel(root, 'Barra Quest, ya está en la lista').length === 1);

  press(byLabel(root, 'Nuevo alimento en Mis alimentos')[0]);
  check('"Nuevo" abre el formulario', routerCalls.some(([kind, to]) => kind === 'push' && to === '/my-foods/new'), routerCalls);

  const save = root.findAll((node) => node.type === Button && String(node.props.label).startsWith('Guardar'))[0];
  await act(async () => {
    await save.props.onPress();
  });
  const saved = state.saved[0] as { foodName: string; brand: string; quantity: number; calories: number; sourceType: string; mealType: string };
  check(
    'se guarda con su marca y la cantidad ajustada',
    saved?.foodName === 'Barra Quest' && saved.brand === 'Quest' && saved.quantity === 120 && Math.round(saved.calories) === 400 && saved.sourceType === 'MANUAL' && saved.mealType === 'SNACK',
    saved
  );
  act(() => renderer.unmount());
}

function myFoodsSearch() {
  const extra = ['Arroz integral', 'Pan de caja', 'Granola', 'Queso panela', 'Jamón de pavo'].map(
    (name, index): CustomFood => ({ ...kefir, foodId: `f-${index}`, name, unit: 'g', quantity: 100 })
  );
  state.photoItems = [];
  state.frequent = [];
  state.mine = [quest, kefir, ...extra];
  state.offerManual = true;
  setSearchParams({ day: '2026-10-20', meal: 'BREAKFAST' });

  const renderer = render(<AddFoodScreen />);
  const { root } = renderer;
  type(fields(root, 'Buscar en Mis alimentos, tu historial y la tabla')[0], 'quest');
  check('la búsqueda sin Gemini también encuentra Mis alimentos', byLabel(root, 'Agregar Barra Quest').length === 2, byLabel(root, 'Agregar Barra Quest').length);

  const own = fields(root, 'Buscar en Mis alimentos');
  check('con más de 6 guardados la sección trae su propia búsqueda', own.length === 1);
  type(own[0], 'kef');
  check('filtra sin acentos', byLabel(root, 'Agregar Kéfir natural').length === 1 && byLabel(root, 'Agregar Granola').length === 0);
  check('lo que no coincide sale de la sección', byLabel(root, 'Agregar Barra Quest').length === 1);
  type(own[0], 'zzz');
  check('sin coincidencias lo dice', hasText(root, 'Nada con ese nombre en Mis alimentos.'));

  state.offerManual = false;
  act(() => renderer.unmount());
}

async function customFoodForm() {
  const drafts: CustomFoodDraft[] = [];
  const renderer = render(
    <CustomFoodForm
      submitLabel="Guardar alimento"
      onSubmit={async (draft) => {
        drafts.push(draft);
      }}
    />
  );
  const { root } = renderer;
  const field = (label: string) => fields(root, label)[0];
  const submit = async () => {
    await act(async () => {
      await buttonByLabel(root, 'Guardar alimento')[0].props.onPress();
    });
  };

  check('la porción empieza en 100 g', field('Porción de la etiqueta').props.value === '100' && field('Porción de la etiqueta').props.unit === 'g');
  await submit();
  check('sin nombre no se guarda', field('Nombre').props.error === 'Ponle un nombre para encontrarlo después' && drafts.length === 0, field('Nombre').props.error);
  check('sin calorías tampoco', field('Calorías de esa porción').props.error === 'Escribe las calorías de esa porción');

  type(field('Nombre'), '  Yogur griego ');
  type(field('Marca'), 'Fage');
  type(field('Porción de la etiqueta'), '170');
  type(field('Calorías de esa porción'), '97');
  check('muestra las kcal por 100 g', field('Calorías de esa porción').props.hint === 'Son 57 kcal por 100 g', field('Calorías de esa porción').props.hint);
  type(field('Proteína'), '9');
  type(field('Carbos'), '3,6');
  type(field('Grasa'), 'abc');
  await submit();
  check('un macro que no es número se marca', field('Grasa').props.error === 'Revisa el número' && drafts.length === 0, field('Grasa').props.error);
  type(field('Grasa'), '5');

  check('en gramos se puede poner el peso de una pieza', fields(root, 'Peso de una pieza').length === 1);
  press(byText(root, 'Mililitros')[0]);
  check('en mililitros no', fields(root, 'Peso de una pieza').length === 0 && field('Porción de la etiqueta').props.unit === 'ml');
  press(byText(root, 'Gramos')[0]);
  type(field('Peso de una pieza'), '-3');
  await submit();
  check('un peso de pieza negativo se marca', field('Peso de una pieza').props.error === 'Debe ser mayor que cero' && drafts.length === 0);
  type(field('Peso de una pieza'), '');
  await submit();
  check(
    'guarda lo escrito, con coma decimal y sin espacios',
    JSON.stringify(drafts[0]) ===
      JSON.stringify({ name: 'Yogur griego', brand: 'Fage', quantity: 170, unit: 'g', gramsPerPiece: null, calories: 97, proteinG: 9, carbsG: 3.6, fatG: 5 }),
    drafts[0]
  );
  check('sin botón de borrar al crear', buttonByLabel(root, 'Borrar de Mis alimentos').length === 0);
  act(() => renderer.unmount());

  const editing = render(<CustomFoodForm initial={quest} submitLabel="Guardar cambios" onSubmit={async () => {}} onDelete={() => {}} />);
  const value = (label: string) => fields(editing.root, label)[0]?.props.value;
  check(
    'al editar trae lo guardado',
    value('Nombre') === 'Barra Quest' && value('Marca') === 'Quest' && value('Porción de la etiqueta') === '60' && value('Calorías de esa porción') === '200' && value('Peso de una pieza') === '60' && value('Grasa') === '7',
    [value('Nombre'), value('Porción de la etiqueta'), value('Peso de una pieza')]
  );
  check('y ofrece borrar', buttonByLabel(editing.root, 'Borrar de Mis alimentos').length === 1);
  act(() => editing.unmount());
}

async function myFoodsScreens() {
  state.mine = [];
  routerCalls.length = 0;
  const empty = render(<MyFoodsScreen />);
  check('sin alimentos explica para qué sirve', hasText(empty.root, 'Todavía no guardas alimentos'));
  press(buttonByLabel(empty.root, 'Nuevo alimento')[0]);
  check('y abre el formulario', routerCalls.some(([kind, to]) => kind === 'push' && to === '/my-foods/new'));
  act(() => empty.unmount());

  state.mine = [quest, kefir];
  routerCalls.length = 0;
  const list = render(<MyFoodsScreen />);
  const rows = pressables(list.root).filter((node) => node.props.accessibilityHint === 'Abre el alimento para editarlo');
  check('una fila por alimento', rows.length === 2, rows.length);
  const first = textOf(rows[0]);
  check('con porción, marca, macros y kcal', first.includes('1 pieza, 60 g · Quest') && first.includes('P 20 g · C 22 g · G 7 g') && first.includes('200 kcal'), first);
  check('una bebida en ml', textOf(rows[1]).includes('250 ml'), textOf(rows[1]));
  press(rows[0]);
  const push = routerCalls.find(([kind]) => kind === 'push')?.[1];
  check('tocarla abre su edición', JSON.stringify(push) === JSON.stringify({ pathname: '/my-foods/[id]', params: { id: 'f-quest' } }), push);
  act(() => list.unmount());

  state.customFoodCalls = [];
  routerCalls.length = 0;
  const created = render(<NewCustomFoodScreen />);
  type(fields(created.root, 'Nombre')[0], 'Galletas Marías');
  type(fields(created.root, 'Porción de la etiqueta')[0], '30');
  type(fields(created.root, 'Calorías de esa porción')[0], '130');
  type(fields(created.root, 'Peso de una pieza')[0], '5');
  await act(async () => {
    await buttonByLabel(created.root, 'Guardar alimento')[0].props.onPress();
  });
  const added = state.customFoodCalls[0];
  check('nuevo: guarda el alimento', added?.[0] === 'add' && (added[1] as CustomFoodDraft).gramsPerPiece === 5 && (added[1] as CustomFoodDraft).calories === 130, added);
  check('y regresa', routerCalls.some(([kind]) => kind === 'back'));
  act(() => created.unmount());

  state.customFoodCalls = [];
  routerCalls.length = 0;
  alerts.length = 0;
  setSearchParams({ id: 'f-quest' });
  const edit = render(<EditCustomFoodScreen />);
  await act(async () => {});
  check('editar: carga el alimento', fields(edit.root, 'Nombre')[0]?.props.value === 'Barra Quest');
  type(fields(edit.root, 'Calorías de esa porción')[0], '210');
  await act(async () => {
    await buttonByLabel(edit.root, 'Guardar cambios')[0].props.onPress();
  });
  const editCall = state.customFoodCalls[0];
  check('editar: guarda sobre el mismo id', editCall?.[0] === 'edit' && editCall[1] === 'f-quest' && (editCall[2] as CustomFoodDraft).calories === 210, editCall);
  check('editar: y regresa', routerCalls.filter(([kind]) => kind === 'back').length === 1);

  press(buttonByLabel(edit.root, 'Borrar de Mis alimentos')[0]);
  const dialog = alerts[0];
  check('borrar pregunta antes', dialog?.title === 'Borrar alimento' && (dialog.message ?? '').startsWith('Barra Quest dejará de aparecer en Mis alimentos.'), dialog);
  check('sin borrar todavía', !state.customFoodCalls.some(([kind]) => kind === 'remove'));
  await act(async () => {
    dialog?.buttons?.find((button) => button.style === 'destructive')?.onPress?.();
  });
  check('al confirmar lo borra y regresa', state.customFoodCalls.some(([kind, id]) => kind === 'remove' && id === 'f-quest') && routerCalls.filter(([kind]) => kind === 'back').length === 2, [state.customFoodCalls, routerCalls]);
  act(() => edit.unmount());

  setSearchParams({ id: 'no-existe' });
  const missing = render(<EditCustomFoodScreen />);
  await act(async () => {});
  check('un id que ya no existe lo explica', hasText(missing.root, 'Alimento no encontrado'));
  act(() => missing.unmount());
}

// --- Calories by app ------------------------------------------------------------
function caloriesView() {
  const at = (hour: number, minute = 0) => new Date(2026, 9, 22, hour, minute).getTime();
  const result: CaloriesCheckResult = {
    checkedAt: at(13, 4),
    yesterday: {
      byApp: [
        { origin: 'com.google.android.apps.fitness', activeKcal: 450.4, totalKcal: 0, records: 12, lastEndMs: at(23, 50) },
        { origin: 'com.sec.android.app.shealth', activeKcal: 0, totalKcal: 300, records: 1, lastEndMs: at(19) },
      ],
      activeKcal: 450.4,
      totalKcal: 2400,
      basalKcal: 1800,
      activeOrigins: ['com.google.android.apps.fitness'],
    },
    today: null,
    watch: { status: { access: 'UNAVAILABLE', bodyComposition: false, problem: 'NOT_LINKED', detail: null }, yesterday: null, today: null },
  };
  const renderer = render(<CaloriesCheckView result={result} />);
  const { root } = renderer;
  const texts = () => root.findAll((node) => node.type === 'Text').map(textOf);

  check('título con la hora de la revisión', hasText(root, 'Calorías por app · 13:04'), texts());
  check('Google Fit con sus activas', hasText(root, 'Google Fit') && hasText(root, '450 activas'));
  check('Samsung Health sin activas, con su total', hasText(root, 'Samsung Health') && hasText(root, 'sin activas') && hasText(root, '300 totales · 1 registro · hasta 19:00'), texts());
  check('la actividad que usa la app', hasText(root, 'Actividad que usa la app') && hasText(root, '450'));
  check(
    'explica de dónde sale',
    hasText(root, 'Son las calorías activas que juntó Health Connect de Google Fit. Si escriben varias apps, sigue el orden de sus propios ajustes, no el de esta app.'),
    texts()
  );
  check('menciona lo que Samsung no comparte', texts().some((text) => text.startsWith('El reloj puede marcar más')));
  check(
    'sin el SDK dice por qué no hay cifra directa',
    hasText(root, 'Samsung Health, directo') &&
      hasText(root, 'sin datos') &&
      hasText(root, 'Esta versión de la app se compiló sin el SDK de Samsung Health, así que no puede leerlo directo.'),
    texts()
  );

  press(byText(root, 'Hoy')[0]);
  check('si hoy no se pudo leer, lo dice', texts().some((text) => text.startsWith('No se pudieron leer las calorías de Health Connect')), texts());
  act(() => renderer.unmount());

  const today: CaloriesCheckResult = {
    ...result,
    today: { byApp: [], activeKcal: null, totalKcal: 2100, basalKcal: 1500, activeOrigins: [] },
  };
  const second = render(<CaloriesCheckView result={today} />);
  press(byText(second.root, 'Hoy')[0]);
  check('sin registros lo dice', hasText(second.root, 'Ninguna app escribió calorías ese día en Health Connect.'));
  check('sin activas usa total menos reposo', hasText(second.root, '600'));
  check(
    'y lo explica con las cifras',
    hasText(second.root, 'Ninguna app escribió calorías activas, así que es el total de Health Connect (2,100) menos el gasto en reposo (1,500).'),
    second.root.findAll((node) => node.type === 'Text').map(textOf)
  );
  act(() => second.unmount());

  // Samsung Health read directly: the watch's own figure wins.
  const granted: ActivityStatus = { access: 'GRANTED', bodyComposition: true, problem: null, detail: null };
  const fromWatch: CaloriesCheckResult = {
    ...result,
    watch: { status: granted, yesterday: { day: '2026-10-21', activeKcal: 508.4, totalKcal: 2310 }, today: null },
  };
  const third = render(<CaloriesCheckView result={fromWatch} />);
  const thirdTexts = () => third.root.findAll((node) => node.type === 'Text').map(textOf);
  check(
    'la cifra directa de Samsung con su total',
    hasText(third.root, '508 activas') && hasText(third.root, '2,310 totales · lo mismo que cuenta el reloj'),
    thirdTexts()
  );
  check('la app usa la cifra de Samsung', hasText(third.root, '508') && !hasText(third.root, '450'), thirdTexts());
  check(
    'explica que es la del reloj',
    hasText(third.root, 'Es la actividad del día que Samsung Health le da al reloj, leída directo: reemplaza a la de Health Connect.'),
    thirdTexts()
  );
  check('con la cifra del reloj ya no avisa que puede marcar más', !thirdTexts().some((text) => text.startsWith('El reloj puede marcar más')));
  check('Health Connect sigue desglosado', hasText(third.root, 'En Health Connect:') && hasText(third.root, '450 activas'));

  press(byText(third.root, 'Hoy')[0]);
  check('con permiso pero sin datos del día, lo dice', hasText(third.root, 'Samsung Health no tiene actividad de ese día.'), thirdTexts());
  check('sin ninguna fuente no hay actividad', hasText(third.root, 'sin datos'));
  act(() => third.unmount());

  const onlyWatch: CaloriesCheckResult = {
    ...result,
    watch: { status: granted, yesterday: null, today: { day: '2026-10-22', activeKcal: 300, totalKcal: null } },
  };
  const fourth = render(<CaloriesCheckView result={onlyWatch} />);
  press(byText(fourth.root, 'Hoy')[0]);
  const fourthTexts = () => fourth.root.findAll((node) => node.type === 'Text').map(textOf);
  check('sin Health Connect, Samsung basta', hasText(fourth.root, '300') && fourthTexts().some((text) => text.startsWith('No se pudieron leer las calorías de Health Connect')), fourthTexts());
  check('sin total, solo dice que es lo del reloj', hasText(fourth.root, 'lo mismo que cuenta el reloj'), fourthTexts());
  act(() => fourth.unmount());
}

// --- Samsung Health card: the watch's activity, muscle and water, read directly ----
function healthCard() {
  const lastResult: HealthImportResult = {
    measurementsImported: 3,
    daysImported: 30,
    received: ['WEIGHT', 'BODY_FAT', 'BODY_WATER', 'ENERGY_TOTAL'],
    watchDays: 7,
    compositionFilled: 0,
  };
  const texts = (root: ReactTestInstance) => root.findAll((node) => node.type === 'Text').map(textOf);
  const buttons = (root: ReactTestInstance, label: string) => buttonByLabel(root, label).length;
  const anyAsk = (root: ReactTestInstance) =>
    buttons(root, 'Conectar Samsung Health') + buttons(root, 'Reintentar con Samsung Health') + buttons(root, 'Permitir músculo y agua');
  const handTyped = 'El músculo esquelético se captura a mano: Health Connect no tiene un tipo de registro para ese dato, aunque tu reloj lo mida.';
  const noCompositionPermission = 'Samsung Health todavía no le da permiso a la app de leer tu composición corporal, así que se capturan a mano.';

  state.healthCalls = [];
  state.lastResult = lastResult;
  state.watch = { access: 'NOT_GRANTED', bodyComposition: false, problem: null, detail: null };
  const first = render(<HealthConnectCard />);
  check(
    'sin permiso de Samsung lo dice',
    hasText(first.root, 'Samsung Health todavía no le da permiso a la app de leer tu actividad. Mientras, sale de Health Connect, que solo trae la de los ejercicios.'),
    texts(first.root)
  );
  check('y que el músculo y el agua siguen a mano', hasText(first.root, noCompositionPermission) && hasText(first.root, handTyped), texts(first.root));
  check('ofrece conectar Samsung Health', buttons(first.root, 'Conectar Samsung Health') === 1 && anyAsk(first.root) === 1);
  act(() => {
    buttonByLabel(first.root, 'Conectar Samsung Health')[0].props.onPress();
  });
  check('el botón pide acceso a Samsung Health', state.healthCalls.join() === 'connectWatch', state.healthCalls);
  check(
    'cuenta los días que vinieron directo',
    hasText(first.root, '3 mediciones y 30 días de energía en la última pasada; la actividad de 7 días vino directo de Samsung Health.'),
    texts(first.root)
  );
  act(() => first.unmount());

  state.watch = { access: 'GRANTED', bodyComposition: true, problem: null, detail: null };
  state.lastResult = { ...lastResult, watchDays: 1, compositionFilled: 2 };
  const second = render(<HealthConnectCard />);
  check('con permiso, lee directo', hasText(second.root, 'Directo de Samsung Health, la misma que marca el reloj.'), texts(second.root));
  check('el músculo y el agua también', hasText(second.root, 'Directo de Samsung Health, de cada medición del reloj.'), texts(second.root));
  check('con los dos permisos no ofrece ningún botón de Samsung', anyAsk(second.root) === 0);
  check('ya no dice que el músculo va a mano', !hasText(second.root, handTyped) && !texts(second.root).some((text) => text.startsWith('No llegó')), texts(second.root));
  check(
    'cuenta las mediciones que llenó, después de los días',
    hasText(second.root, '3 mediciones y 30 días de energía en la última pasada; la actividad de 1 día vino directo de Samsung Health. El músculo y el agua de 2 mediciones llegaron de Samsung Health.'),
    texts(second.root)
  );
  act(() => second.unmount());

  state.lastResult = { ...lastResult, watchDays: 0, compositionFilled: 1, received: ['BODY_FAT', 'ENERGY_TOTAL'] };
  const singular = render(<HealthConnectCard />);
  check(
    'una medición en singular',
    hasText(singular.root, '3 mediciones y 30 días de energía en la última pasada. El músculo y el agua de 1 medición llegaron de Samsung Health.'),
    texts(singular.root)
  );
  check('con el agua de Samsung, solo avisa lo que de verdad faltó', hasText(singular.root, 'No llegó de Health Connect: Peso.'), texts(singular.root));
  act(() => singular.unmount());

  state.watch = { access: 'GRANTED', bodyComposition: false, problem: null, detail: null };
  state.lastResult = lastResult;
  state.healthCalls = [];
  const partial = render(<HealthConnectCard />);
  check('con actividad pero sin composición, lo dice', hasText(partial.root, noCompositionPermission), texts(partial.root));
  check('y ofrece permitir el músculo y el agua', buttons(partial.root, 'Permitir músculo y agua') === 1 && anyAsk(partial.root) === 1);
  act(() => {
    buttonByLabel(partial.root, 'Permitir músculo y agua')[0].props.onPress();
  });
  check('ese botón también pide acceso a Samsung Health', state.healthCalls.join() === 'connectWatch', state.healthCalls);
  act(() => partial.unmount());

  state.watch = { access: 'UNAVAILABLE', bodyComposition: false, problem: 'AUTHORIZATION', detail: '2003: Developer mode is off' };
  state.lastResult = { ...lastResult, watchDays: 0 };
  const third = render(<HealthConnectCard />);
  check(
    'si Samsung rechaza, apunta al modo desarrollador',
    hasText(third.root, 'Samsung Health no dejó leer tu actividad. Revisa que su modo desarrollador siga activo. Mientras, sale de Health Connect, que solo trae la de los ejercicios.'),
    texts(third.root)
  );
  check('y el músculo y el agua, a mano mientras', hasText(third.root, 'Se capturan a mano mientras la app no pueda leer Samsung Health.'), texts(third.root));
  check('y muestra el mensaje de Samsung', hasText(third.root, 'Samsung Health dice: 2003: Developer mode is off'));
  check('ofrece reintentar', buttons(third.root, 'Reintentar con Samsung Health') === 1 && anyAsk(third.root) === 1);
  check('sin días de Samsung, la frase termina ahí', hasText(third.root, '3 mediciones y 30 días de energía en la última pasada.'), texts(third.root));
  act(() => third.unmount());

  state.watch = { access: 'UNAVAILABLE', bodyComposition: false, problem: 'NOT_LINKED', detail: null };
  const fourth = render(<HealthConnectCard />);
  check('sin SDK no ofrece un botón que no sirve', anyAsk(fourth.root) === 0);
  check('sin SDK lo explica', texts(fourth.root).some((text) => text.startsWith('Esta versión de la app se compiló sin el SDK')));
  check('y no promete músculo ni agua', !hasText(fourth.root, 'Músculo y agua'), texts(fourth.root));
  act(() => fourth.unmount());

  state.watch = null;
  const fifth = render(<HealthConnectCard />);
  check('mientras revisa, no muestra el bloque del reloj', !hasText(fifth.root, 'Actividad del reloj'));
  act(() => fifth.unmount());
}

// --- Calorie bar: green to the goal, then yellow, then red ----------------------
function calorieBar() {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
  const spans = (list: { zone: string; fromPct: number; toPct: number }[]) =>
    list.map((span) => `${span.zone} ${span.fromPct.toFixed(1)}-${span.toPct.toFixed(1)}`).join(' | ');

  const under = calorieBarLayout(1200, 1750, 2250);
  check('la escala llega 15 % después de la línea del superávit', near(under.scaleKcal, 2475 * 1.15), under.scaleKcal);
  check('la meta queda marcada a escala', near(under.goalPct, (1750 / 2846.25) * 100), under.goalPct);
  check('las tres zonas cubren la barra', spans(under.zones) === 'GREEN 0.0-61.5 | YELLOW 61.5-87.0 | RED 87.0-100.0', spans(under.zones));
  check('debajo de la meta solo hay verde', spans(under.fills) === 'GREEN 0.0-42.2', spans(under.fills));
  check('pasando la meta, lo extra es amarillo', spans(calorieBarLayout(2000, 1750, 2250).fills) === 'GREEN 0.0-61.5 | YELLOW 61.5-70.3', spans(calorieBarLayout(2000, 1750, 2250).fills));
  check('pasando el superávit, lo extra es rojo', spans(calorieBarLayout(2600, 1750, 2250).fills) === 'GREEN 0.0-61.5 | YELLOW 61.5-87.0 | RED 87.0-91.3', spans(calorieBarLayout(2600, 1750, 2250).fills));
  const way = calorieBarLayout(3500, 1750, 2250);
  check('muy por encima, la escala crece y el rojo llega al final', way.scaleKcal === 3500 && near(way.fills[2]?.toPct ?? 0, 100), spans(way.fills));
  const gain = calorieBarLayout(1000, 2550, 2250);
  check('con la meta arriba de la línea no hay amarillo', spans(gain.zones) === 'GREEN 0.0-87.0 | RED 87.0-100.0', spans(gain.zones));

  const bar = (eaten: number, target: number, burned: number, width: number) => {
    const renderer = render(<CalorieBar eatenKcal={eaten} targetKcal={target} burnedKcal={burned} />);
    const root = renderer.root.find((node) => node.type === 'View' && node.props.accessibilityRole === 'progressbar');
    const labelsBefore = root.findAll((node) => node.type === 'Text').length;
    act(() => {
      root.props.onLayout({ nativeEvent: { layout: { width } } });
    });
    const [track, ruler] = root.findAll((node) => node.type === 'View' && node.props.style?.overflow === 'hidden');
    const colorsOf = (node: ReactTestInstance) =>
      node.findAll((child) => child.type === 'View' && Array.isArray(child.props.style)).map((child) => child.props.style[1].backgroundColor);
    const labels = root.findAll((node) => node.type === 'Text').map((node) => ({
      text: textOf(node),
      left: Math.round(node.props.style[1].left),
      align: node.props.style[1].textAlign,
    }));
    const goal = root.findAll((node) => node.type === 'View' && Array.isArray(node.props.style) && node.props.style[1]?.left && !node.props.style[1]?.backgroundColor)[0];
    return { renderer, root, labelsBefore, track: colorsOf(track), ruler: colorsOf(ruler), labels, goal };
  };

  const over = bar(2000, 1750, 2250, 320);
  check('sin medir el ancho todavía no pone etiquetas', over.labelsBefore === 0, over.labelsBefore);
  check('la barra se llena de verde y luego de amarillo', over.track.join() === '#059669,#D97706', over.track);
  check('la línea de abajo muestra verde, amarillo y rojo', over.ruler.join() === '#059669,#D97706,#DC2626', over.ruler);
  check('la marca de la meta está en su lugar', over.goal?.props.style[1].left === `${(1750 / 2846.25) * 100}%`, over.goal?.props.style[1]);
  check(
    'etiquetas Meta y Superávit centradas en sus marcas',
    JSON.stringify(over.labels) === JSON.stringify([
      { text: 'Meta', left: Math.round(0.6148 * 320 - 36), align: 'center' },
      { text: 'Superávit', left: Math.round(0.8696 * 320 - 36), align: 'center' },
    ]),
    over.labels
  );
  check('el lector de pantalla oye las tres zonas', over.root.props.accessibilityLabel === 'Verde hasta tu meta de 1,750 kcal, amarillo hasta 2,475 y rojo después', over.root.props.accessibilityLabel);
  check('y lo que llevas', over.root.props.accessibilityValue.now === 2000 && over.root.props.accessibilityValue.max === 2846, over.root.props.accessibilityValue);
  act(() => over.renderer.unmount());

  const maintain = bar(1000, 2250, 2250, 320);
  check('si las marcas quedan juntas, solo dice Meta', maintain.labels.map((label) => label.text).join() === 'Meta', maintain.labels);
  act(() => maintain.renderer.unmount());

  const gaining = bar(1000, 2550, 2250, 200);
  check('sin amarillo, el lector dice verde y rojo', gaining.root.props.accessibilityLabel === 'Verde hasta tu meta de 2,550 kcal y rojo después', gaining.root.props.accessibilityLabel);
  check('una etiqueta pegada al borde se alinea a la derecha sin salirse', JSON.stringify(gaining.labels) === JSON.stringify([{ text: 'Meta', left: 128, align: 'right' }]), gaining.labels);
  check('sin amarillo la línea es verde y roja', gaining.ruler.join() === '#059669,#DC2626', gaining.ruler);
  act(() => gaining.renderer.unmount());
}

// --- Calorie budget: whole calories that add up ------------------------------------
function wholeBudgetView() {
  const deficit = planDeficit({ basalKcal: 1754.6, usualBurnKcal: 2263.5, gender: 'MALE', fixedPct: 20, goalDate: null, kgToLose: 5, today: '2026-10-24' });
  const budget = calorieBudget({
    basalKcal: 1754.6,
    entry: { day: '2026-10-24', totalKcal: null, activeKcal: 508.9, basalKcal: null, steps: null, intakeKcal: null },
    usualActiveKcal: 480.4,
    plan: { goal: null, direction: 'LOSE', kgToLose: 5, deficit },
    gender: 'MALE',
    eatenKcal: 1200.9,
  });
  const renderer = render(<CalorieBudgetView budget={budget} steps={null} isToday syncedAt={null} />);
  const texts = renderer.root.findAll((node) => node.type === 'Text').map(textOf);
  check('el desglose corta los decimales y suma: 1,754 + 508 − 452 = 1,810', ['1,754', '+508', '−452', '1,810 kcal'].every((text) => texts.includes(text)), texts);
  check('lo que queda es la meta menos lo que llevas', texts.includes('Te quedan 610 kcal') && texts.includes('1,200'), texts);
  check('el promedio también sin decimales', texts.some((text) => text.includes('tu promedio es 480')), texts);
  act(() => renderer.unmount());
}

// --- Maintenance going by the weight ------------------------------------------------
function observedView() {
  const allTexts = (renderer: ReactTestRenderer) =>
    renderer.root.findAll((node) => node.type === 'Text').map(textOf);
  const bullets = (renderer: ReactTestRenderer) => allTexts(renderer).filter((text) => text.startsWith('•'));

  const ready: ObservedMaintenance = {
    status: 'READY',
    kcal: 2375,
    lowKcal: 2137,
    highKcal: 2613,
    intakeKcal: 2100,
    fromStoresKcal: 275,
    estimatedKcal: 2250,
    estimateCheck: 'FITS',
    weeklyChangeKg: -0.25,
    loggedDays: 22,
    skippedDays: 2,
    weighInDays: 12,
    weighInSpanDays: 27,
  };
  const renderer = render(<ObservedMaintenanceView observed={ready} />);
  const texts = allTexts(renderer);
  check(
    'suma lo que comiste y lo que salió de tus reservas',
    ['Comiste en promedio', '2,100', 'Salió de tus reservas', '+275', 'Tu mantenimiento', '2,375 kcal'].every((text) => texts.includes(text)),
    texts
  );
  check('dice de dónde sale cada parte', texts.includes('22 días con comida en las últimas 4 semanas') && texts.includes('tu peso bajó 0.25 kg por semana'), texts);
  check('muestra el rango de 95 %', texts.includes('entre 2,137 y 2,613, con 95 % de confianza'), texts);
  check(
    'lo compara con la estimación de la app y dice que va bien solo con el veredicto',
    texts.includes(
      'Según tu peso gastas 125 kcal más de lo que estimó la app esos días (2,250 kcal, +6 %). Cae dentro de tu rango, que ya es de ±10 % o menos: la estimación va bien.'
    ),
    texts
  );
  check(
    'avisa de los días que no cuenta, de lo que no cubre el rango y de que no cambia la meta',
    texts.includes(
      'No cuenta 2 días con menos de la mitad de lo que gastaste: casi siempre falta algo por registrar. El rango solo cuenta cuánto varía tu peso de un día a otro: si no registras todo lo que comes, la cifra sale más baja. No cambia tu meta.'
    ),
    texts
  );
  act(() => renderer.unmount());

  const unclear = render(<ObservedMaintenanceView observed={{ ...ready, lowKcal: 1300, highKcal: 3450, estimateCheck: 'UNCLEAR' }} />);
  const unclearTexts = allTexts(unclear);
  check(
    'con el rango muy amplio no dice que va bien',
    unclearTexts.includes('entre 1,300 y 3,450, con 95 % de confianza') &&
      unclearTexts.includes(
        'Según tu peso gastas 125 kcal más de lo que estimó la app esos días (2,250 kcal, +6 %). Cae dentro de tu rango, pero el rango todavía es de más de ±10 %, así que aún no se puede saber si va bien. Se cierra conforme te pesas más.'
      ),
    unclearTexts
  );
  act(() => unclear.unmount());

  const short = render(<ObservedMaintenanceView observed={{ ...ready, kcal: 2700, lowKcal: 2550, highKcal: 2850, estimateCheck: 'UNDER' }} />);
  const shortTexts = allTexts(short);
  check(
    'abajo del rango, se queda corta',
    shortTexts.includes(
      'Según tu peso gastas 450 kcal más de lo que estimó la app esos días (2,250 kcal, +20 %). Queda abajo de tu rango: la estimación de la app se queda corta.'
    ),
    shortTexts
  );
  act(() => short.unmount());

  const noEstimate = render(<ObservedMaintenanceView observed={{ ...ready, estimatedKcal: null, estimateCheck: null }} />);
  const noEstimateTexts = allTexts(noEstimate);
  check(
    'sin estimación de la app no compara, pero sí da la cifra y el rango',
    noEstimateTexts.includes('2,375 kcal') &&
      noEstimateTexts.includes('entre 2,137 y 2,613, con 95 % de confianza') &&
      !noEstimateTexts.some((text) => text.startsWith('Según tu peso') || text.startsWith('Lo mismo')),
    noEstimateTexts
  );
  act(() => noEstimate.unmount());

  const outside = render(
    <ObservedMaintenanceView
      observed={{ ...ready, kcal: 1900, lowKcal: 1700, highKcal: 2100, intakeKcal: 2010, fromStoresKcal: -110, weeklyChangeKg: 0.1, skippedDays: 0, estimateCheck: 'OVER' }}
    />
  );
  const outsideTexts = allTexts(outside);
  check(
    'si subiste, lo que se guardó resta',
    ['Se guardó en tus reservas', '−110', 'tu peso subió 0.10 kg por semana', '1,900 kcal'].every((text) => outsideTexts.includes(text)),
    outsideTexts
  );
  check(
    'arriba del rango, se pasa',
    outsideTexts.includes(
      'Según tu peso gastas 350 kcal menos de lo que estimó la app esos días (2,250 kcal, -16 %). Queda arriba de tu rango: la estimación de la app se pasa.'
    ),
    outsideTexts
  );
  check(
    'sin días fuera, solo el aviso',
    outsideTexts.includes('El rango solo cuenta cuánto varía tu peso de un día a otro: si no registras todo lo que comes, la cifra sale más baja. No cambia tu meta.'),
    outsideTexts
  );
  act(() => outside.unmount());

  const steady = render(
    <ObservedMaintenanceView observed={{ ...ready, kcal: 2100, fromStoresKcal: 0, weeklyChangeKg: 0.001, estimatedKcal: 2100 }} />
  );
  const steadyTexts = allTexts(steady);
  check(
    'con el peso quieto, las reservas en 0',
    ['Tus reservas', '0', 'tu peso casi no se movió'].every((text) => steadyTexts.includes(text)) &&
      steadyTexts.includes(
        'Lo mismo que estimó la app esos días (2,100 kcal). Cae dentro de tu rango, que ya es de ±10 % o menos: la estimación va bien.'
      ),
    steadyTexts
  );
  act(() => steady.unmount());

  const missing = render(
    <ObservedMaintenanceView observed={{ status: 'NEEDS_DATA', loggedDays: 9, skippedDays: 1, weighInDays: 3, weighInSpanDays: 5 }} />
  );
  check(
    'dice qué falta y cuánto llevas',
    bullets(missing).join('|') ===
      [
        '• Tu comida registrada 14 días de las últimas 4 semanas: llevas 9; no cuenta 1 día con menos de la mitad de lo que gastaste.',
        '• Pesarte al menos 4 días en ese tiempo: llevas 3.',
        '• 2 semanas o más entre tu primer y tu último pesaje: van 5 días.',
      ].join('|'),
    bullets(missing)
  );
  check('sin cifra mientras faltan datos', !allTexts(missing).some((text) => text.includes('kcal')), allTexts(missing));
  act(() => missing.unmount());

  const onlySpan = render(
    <ObservedMaintenanceView observed={{ status: 'NEEDS_DATA', loggedDays: 20, skippedDays: 0, weighInDays: 5, weighInSpanDays: 10 }} />
  );
  check('solo lo que falta', bullets(onlySpan).join('|') === '• 2 semanas o más entre tu primer y tu último pesaje: van 10 días.', bullets(onlySpan));
  act(() => onlySpan.unmount());

  const oneWeighIn = render(
    <ObservedMaintenanceView observed={{ status: 'NEEDS_DATA', loggedDays: 20, skippedDays: 0, weighInDays: 1, weighInSpanDays: 0 }} />
  );
  check('con un solo pesaje no habla del tiempo entre pesajes', bullets(oneWeighIn).join('|') === '• Pesarte al menos 4 días en ese tiempo: llevas 1.', bullets(oneWeighIn));
  act(() => oneWeighIn.unmount());

  const deficit = planDeficit({ basalKcal: 1754.6, usualBurnKcal: 2263.5, gender: 'MALE', fixedPct: 20, goalDate: null, kgToLose: 5, today: '2026-10-24' });
  const budget = calorieBudget({
    basalKcal: 1754.6,
    entry: { day: '2026-10-24', totalKcal: null, activeKcal: 508.9, basalKcal: null, steps: null, intakeKcal: null },
    usualActiveKcal: 480.4,
    plan: { goal: null, direction: 'LOSE', kgToLose: 5, deficit },
    gender: 'MALE',
    eatenKcal: 1200.9,
  });
  const card = render(
    <MetabolismCard
      latest={{
        measurementId: 'm1',
        profileId: 'p1',
        recordedAt: new Date(2026, 9, 24, 7).getTime(),
        weightKg: 80,
        fatMassKg: 16,
        bodyFatPct: 20,
        skeletalMuscleKg: null,
        bodyWaterKg: null,
        boneMassKg: null,
        notes: null,
        source: 'HEALTH_CONNECT',
        externalId: null,
      }}
      budget={budget}
      steps={null}
      syncedAt={null}
      observed={ready}
    />
  );
  const cardTexts = allTexts(card);
  check(
    'Calorías de hoy lo muestra abajo de su estimación',
    cardTexts.indexOf('Meta del día') >= 0 && cardTexts.indexOf('Mantenimiento según tu peso') > cardTexts.indexOf('Meta del día'),
    cardTexts
  );
  act(() => card.unmount());
}

function goalCard() {
  const allTexts = (renderer: ReactTestRenderer) =>
    renderer.root.findAll((node) => node.type === 'Text').map(textOf);
  const base: GoalProjection = {
    goal: { metric: 'weightKg', target: 75 },
    current: 83.36,
    remaining: -8.36,
    status: 'NEEDS_DATA',
    etaAt: null,
    daysRemaining: null,
    readingDays: 2,
    spanDays: 5,
  };

  const missing = render(<GoalCard projection={base} />);
  const missingTexts = allTexts(missing);
  check(
    'la meta dice que faltan pesajes, cuántos hay y cuántos hacen falta',
    missingTexts.includes('Faltan pesajes') &&
      missingTexts.includes(
        'En el último mes tienes 2 pesajes, con 5 días entre el primero y el último. Para calcular tu ritmo y una fecha hacen falta al menos 4, con 2 semanas o más entre el primero y el último.'
      ) &&
      missingTexts.includes('Te faltan 8.4 kg.') &&
      !missingTexts.some((text) => text.includes('llegarías') || text.includes('plana')),
    missingTexts
  );
  act(() => missing.unmount());

  const one = render(<GoalCard projection={{ ...base, readingDays: 1, spanDays: 0 }} />);
  check(
    'con un pesaje no habla de días entre pesajes',
    allTexts(one).some((text) => text.startsWith('En el último mes tienes 1 pesaje. Para calcular')),
    allTexts(one)
  );
  act(() => one.unmount());

  const nextDay = render(<GoalCard projection={{ ...base, readingDays: 2, spanDays: 1 }} />);
  check('un día en singular', allTexts(nextDay).some((text) => text.includes('con 1 día entre el primero')), allTexts(nextDay));
  act(() => nextDay.unmount());

  const onTrack = render(
    <GoalCard
      projection={{
        ...base,
        status: 'ON_TRACK',
        etaAt: new Date(2027, 5, 30, 12).getTime(),
        daysRemaining: 246,
        readingDays: 11,
        spanDays: 28,
      }}
    />
  );
  const onTrackTexts = allTexts(onTrack);
  check(
    'la fecha dice que sale del ritmo del último mes',
    onTrackTexts.includes('Vas en camino') &&
      onTrackTexts.includes('Al ritmo del último mes llegarías el') &&
      !onTrackTexts.some((text) => text.includes('hacen falta')),
    onTrackTexts
  );
  act(() => onTrack.unmount());

  const away = render(<GoalCard projection={{ ...base, status: 'MOVING_AWAY', readingDays: 11, spanDays: 28 }} />);
  check(
    'alejándose también habla del último mes',
    allTexts(away).some((text) => text.startsWith('En el último mes tu tendencia va en dirección contraria a la meta')),
    allTexts(away)
  );
  act(() => away.unmount());

  const flat = render(<GoalCard projection={{ ...base, status: 'STALLED', readingDays: 11, spanDays: 28 }} />);
  check(
    'tendencia plana sin pedir pesajes',
    allTexts(flat).includes('Tendencia plana') && !allTexts(flat).some((text) => text.includes('hacen falta')),
    allTexts(flat)
  );
  act(() => flat.unmount());
}

async function main() {
  await addScreen();
  frequentCard();
  withoutPortion();
  foodTab();
  history();
  await myFoodsInAddScreen();
  myFoodsSearch();
  await customFoodForm();
  await myFoodsScreens();
  caloriesView();
  healthCard();
  calorieBar();
  wholeBudgetView();
  observedView();
  goalCard();
  console.log(`\n${passed} correctas, ${failed} fallidas`);
  if (failed > 0) process.exitCode = 1;
}

void main();
