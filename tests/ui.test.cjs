"use strict";

// ui.test.tsx
var import_react_test_renderer = require("react-test-renderer");

// stubs/expo.tsx
var import_react = require("react");
var Ionicons = Object.assign((props) => (0, import_react.createElement)("Icon", props), {
  glyphMap: {}
});
var Image = (props) => (0, import_react.createElement)("Image", props);
var useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 });

// stubs/router.tsx
var import_react2 = require("react");
var routerCalls = [];
var params = {};
var listeners = /* @__PURE__ */ new Set();
function setSearchParams(next) {
  params = next;
  listeners.forEach((listener) => listener());
}
function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function useLocalSearchParams() {
  return (0, import_react2.useSyncExternalStore)(subscribe, () => params);
}
var router = {
  push: (to) => routerCalls.push(["push", to]),
  navigate: (to) => routerCalls.push(["navigate", to]),
  back: () => routerCalls.push(["back", null]),
  dismissTo: (to) => routerCalls.push(["dismissTo", to]),
  replace: (to) => routerCalls.push(["replace", to]),
  setParams: (changes) => {
    routerCalls.push(["setParams", changes]);
    setSearchParams({ ...params, ...changes });
  }
};
function useRouter() {
  return router;
}

// ../src/app/(tabs)/food.tsx
var import_react5 = require("react");

// stubs/react-native.tsx
var import_react3 = require("react");
function host(name) {
  const Component = (props) => (0, import_react3.createElement)(name, props, props.children);
  Component.displayName = name;
  return Component;
}
var View = host("View");
var Text = host("Text");
var ScrollView = host("ScrollView");
var TextInput = host("TextInput");
var ActivityIndicator = host("ActivityIndicator");
var KeyboardAvoidingView = host("KeyboardAvoidingView");
function Pressable({ children, style, ...props }) {
  const content = typeof children === "function" ? children({ pressed: false }) : children;
  const resolved = typeof style === "function" ? style({ pressed: false }) : style;
  return (0, import_react3.createElement)("Pressable", { ...props, style: resolved }, content);
}
function FlatList({
  data,
  renderItem,
  keyExtractor,
  ListHeaderComponent,
  ListEmptyComponent
}) {
  const element = (value) => value == null ? null : typeof value === "function" ? (0, import_react3.createElement)(value) : value;
  const rows = (data ?? []).map(
    (item, index) => (0, import_react3.createElement)("Row", { key: keyExtractor ? keyExtractor(item, index) : index }, renderItem({ item, index }))
  );
  return (0, import_react3.createElement)("FlatList", null, element(ListHeaderComponent), rows.length > 0 ? rows : element(ListEmptyComponent));
}
var StyleSheet = {
  create: (styles25) => styles25,
  hairlineWidth: 1,
  absoluteFill: {},
  flatten: (style) => style
};
var Platform = {
  OS: "android",
  select: (options) => options.android ?? options.native ?? options.default
};
var alerts = [];
var Alert = {
  alert: (title, message, buttons) => {
    alerts.push({ title, message, buttons });
  }
};

// ../src/domain/entities/energy.ts
function localDayKey(timestamp) {
  const date = new Date(timestamp);
  const pad2 = (value) => value.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
function wholeKcal(kcal) {
  return Math.trunc(kcal + Math.sign(kcal) * 1e-9) || 0;
}
function activeOf(entry) {
  if (entry.activeKcal != null && entry.activeKcal > 0) return entry.activeKcal;
  if (entry.totalKcal != null && entry.basalKcal != null && entry.totalKcal >= entry.basalKcal) {
    return entry.totalKcal - entry.basalKcal;
  }
  return entry.activeKcal === 0 ? 0 : null;
}

// ../src/domain/entities/foodLog.ts
var MEAL_ORDER = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];
var MEAL_LABELS = {
  BREAKFAST: "Desayuno",
  LUNCH: "Comida",
  DINNER: "Cena",
  SNACK: "Snacks"
};
function summarizeDay(logs) {
  const byMeal = {
    BREAKFAST: 0,
    LUNCH: 0,
    DINNER: 0,
    SNACK: 0
  };
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  for (const log of logs) {
    const kcal = wholeKcal(log.calories);
    calories += kcal;
    proteinG += log.proteinG ?? 0;
    carbsG += log.carbsG ?? 0;
    fatG += log.fatG ?? 0;
    byMeal[log.mealType] += kcal;
  }
  return { calories, proteinG, carbsG, fatG, byMeal };
}
var MEAL_HOURS = {
  BREAKFAST: 8,
  LUNCH: 14,
  DINNER: 20,
  SNACK: 17
};
function timestampForDay(day, meal, now) {
  const reference = new Date(now);
  const sameDay = day.getFullYear() === reference.getFullYear() && day.getMonth() === reference.getMonth() && day.getDate() === reference.getDate();
  if (sameDay) return now;
  const target = new Date(day);
  target.setHours(MEAL_HOURS[meal], 0, 0, 0);
  return target.getTime();
}
function piecesOf(log) {
  if (log.quantity == null || log.gramsPerPiece == null || !(log.gramsPerPiece > 0)) return null;
  return log.quantity / log.gramsPerPiece;
}
function formatPieces(pieces) {
  const rounded = Math.round(pieces * 2) / 2;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text} ${rounded === 1 ? "pieza" : "piezas"}`;
}

// ../src/domain/food/ports.ts
var UNIT_LABELS = { g: "g", ml: "ml" };

// ../src/presentation/theme.ts
var colors = {
  background: "#142157",
  surface: "#15297C",
  surfaceAlt: "#1C3490",
  border: "#2A45A3",
  textPrimary: "#F4F8FF",
  textSecondary: "#B9C8F0",
  textMuted: "#8093CC",
  textInverse: "#FFFFFF",
  accent: "#2898EE",
  accentSoft: "#1B3F96",
  accentStrong: "#0CBCCC",
  success: "#059669",
  successSoft: "#D1FAE5",
  danger: "#DC2626",
  dangerSoft: "#FEE2E2",
  warning: "#D97706",
  warningSoft: "#FEF3C7",
  chartRaw: "#107ACC",
  chartTrend: "#0CBCCC",
  chartGrid: "#22398F"
};
var spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32
};
var radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999
};
var typography = {
  display: { fontSize: 34, fontWeight: "700" },
  title: { fontSize: 22, fontWeight: "700" },
  heading: { fontSize: 17, fontWeight: "600" },
  body: { fontSize: 15, fontWeight: "400" },
  label: { fontSize: 13, fontWeight: "600" },
  caption: { fontSize: 12, fontWeight: "500" }
};
var shadow = {
  card: Platform.select({
    web: { boxShadow: "0px 4px 12px rgba(15, 23, 42, 0.06)" },
    default: {
      shadowColor: "#0F172A",
      shadowOpacity: 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2
    }
  }),
  floating: Platform.select({
    web: { boxShadow: "0px 6px 12px rgba(29, 78, 216, 0.35)" },
    default: {
      shadowColor: "#1D4ED8",
      shadowOpacity: 0.35,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6
    }
  })
};

// ../src/presentation/components/BreakdownLine.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function BreakdownLine({
  label,
  caption,
  value,
  strong
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(View, { style: styles.line, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(View, { style: styles.lineText, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, { style: [styles.lineLabel, strong && styles.strong], children: label }),
      caption && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, { style: styles.lineCaption, children: caption })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Text, { style: [styles.lineValue, strong && styles.strong], children: value })
  ] });
}
var styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.lg
  },
  lineText: {
    flex: 1
  },
  lineLabel: {
    ...typography.body,
    color: colors.textSecondary
  },
  lineCaption: {
    ...typography.caption,
    color: colors.textMuted
  },
  lineValue: {
    ...typography.body,
    color: colors.textPrimary
  },
  strong: {
    color: colors.textPrimary,
    fontWeight: "700"
  }
});

// ../src/presentation/components/CalorieBar.tsx
var import_react4 = require("react");

// ../src/domain/usecases/dayRating.ts
var MAINTENANCE_BAND = 0.1;
function rateDay({
  intakeKcal,
  burnedKcal,
  targetKcal
}) {
  if (intakeKcal <= 0) return null;
  if (intakeKcal <= targetKcal) return "ON_PLAN";
  const band = burnedKcal * MAINTENANCE_BAND;
  const balance = intakeKcal - burnedKcal;
  if (balance > band) return "SURPLUS";
  if (balance < -band) return "LIGHT_DEFICIT";
  return "MAINTENANCE";
}
function surplusFromKcal(burnedKcal, targetKcal) {
  return Math.max(targetKcal, burnedKcal * (1 + MAINTENANCE_BAND));
}

// ../src/presentation/utils/format.ts
function formatKcal(value) {
  return wholeKcal(value).toLocaleString("es-MX");
}
function formatSigned(value, precision) {
  if (value == null || !Number.isFinite(value)) return "\u2014";
  const rounded = value.toFixed(precision);
  return value > 0 ? `+${rounded}` : rounded;
}
function changeSentiment(change, lowerIsBetter, threshold = 0.05) {
  if (change == null || Math.abs(change) < threshold) return "neutral";
  const improving = lowerIsBetter ? change < 0 : change > 0;
  return improving ? "positive" : "negative";
}
function formatPortion(quantity, unit, gramsPerPiece) {
  const amount = `${oneDecimal(quantity)} ${UNIT_LABELS[unit]}`;
  if (gramsPerPiece == null || !(gramsPerPiece > 0)) return amount;
  const pieces = oneDecimal(quantity / gramsPerPiece);
  return `${pieces} ${pieces === 1 ? "pieza" : "piezas"}, ${amount}`;
}
function oneDecimal(value) {
  return Math.round(value * 10) / 10;
}
function parseDecimal(input) {
  const normalised = input.trim().replace(",", ".");
  if (normalised === "") return null;
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}

// ../src/presentation/components/CalorieBar.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var RED_ROOM = 0.15;
var TRACK_HEIGHT = 10;
var RULER_HEIGHT = 4;
var RULER_GAP = 3;
var LABEL_WIDTH = 72;
var ZONE_TINT = {
  GREEN: colors.success,
  YELLOW: colors.warning,
  RED: colors.danger
};
function calorieBarLayout(eatenKcal, targetKcal, burnedKcal) {
  const surplusFrom = surplusFromKcal(burnedKcal, targetKcal);
  const scaleKcal = Math.max(eatenKcal, surplusFrom * (1 + RED_ROOM), 1);
  const pct = (kcal) => Math.max(kcal, 0) / scaleKcal * 100;
  const goalPct = pct(targetKcal);
  const surplusPct = pct(surplusFrom);
  const eatenPct = pct(eatenKcal);
  const spans = [
    { zone: "GREEN", fromPct: 0, toPct: goalPct },
    { zone: "YELLOW", fromPct: goalPct, toPct: surplusPct },
    { zone: "RED", fromPct: surplusPct, toPct: 100 }
  ];
  const zones = spans.filter((span) => span.toPct > span.fromPct);
  const fills = zones.map((span) => ({ ...span, toPct: Math.min(span.toPct, eatenPct) })).filter((span) => span.toPct > span.fromPct);
  return { scaleKcal, surplusFromKcal: surplusFrom, goalPct, surplusPct, zones, fills };
}
function Span({ span }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    View,
    {
      style: [
        styles2.span,
        {
          left: `${span.fromPct}%`,
          width: `${span.toPct - span.fromPct}%`,
          backgroundColor: ZONE_TINT[span.zone]
        }
      ]
    }
  );
}
function CalorieBar({
  eatenKcal,
  targetKcal,
  burnedKcal
}) {
  const [width, setWidth] = (0, import_react4.useState)(0);
  const layout = calorieBarLayout(eatenKcal, targetKcal, burnedKcal);
  const hasYellow = layout.surplusPct > layout.goalPct;
  const labels = [{ text: "Meta", pct: layout.goalPct }];
  if (hasYellow && (layout.surplusPct - layout.goalPct) / 100 * width >= LABEL_WIDTH) {
    labels.push({ text: "Super\xE1vit", pct: layout.surplusPct });
  }
  const goal = `Verde hasta tu meta de ${formatKcal(targetKcal)} kcal`;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    View,
    {
      style: styles2.bar,
      onLayout: (event) => setWidth(event.nativeEvent.layout.width),
      accessible: true,
      accessibilityRole: "progressbar",
      accessibilityLabel: hasYellow ? `${goal}, amarillo hasta ${formatKcal(layout.surplusFromKcal)} y rojo despu\xE9s` : `${goal} y rojo despu\xE9s`,
      accessibilityValue: {
        min: 0,
        max: wholeKcal(layout.scaleKcal),
        now: wholeKcal(eatenKcal)
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(View, { style: styles2.track, children: layout.fills.map((span) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Span, { span }, span.zone)) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(View, { style: styles2.ruler, children: layout.zones.map((span) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Span, { span }, span.zone)) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(View, { style: [styles2.goal, { left: `${layout.goalPct}%` }] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(View, { style: styles2.labels, children: width > 0 && labels.map((label) => {
          const x = label.pct / 100 * width;
          const left = Math.min(Math.max(x - LABEL_WIDTH / 2, 0), width - LABEL_WIDTH);
          const align = left === 0 ? "left" : left === width - LABEL_WIDTH ? "right" : "center";
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Text, { style: [styles2.label, { left, textAlign: align }], children: label.text }, label.text);
        }) })
      ]
    }
  );
}
var styles2 = StyleSheet.create({
  bar: {
    marginTop: spacing.sm
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: "hidden"
  },
  ruler: {
    height: RULER_HEIGHT,
    marginTop: RULER_GAP,
    borderRadius: radius.pill,
    overflow: "hidden",
    opacity: 0.9
  },
  span: {
    position: "absolute",
    top: 0,
    bottom: 0
  },
  goal: {
    position: "absolute",
    top: -2,
    width: 2,
    height: TRACK_HEIGHT + RULER_GAP + RULER_HEIGHT + 4,
    marginLeft: -1,
    borderRadius: 1,
    backgroundColor: colors.textPrimary
  },
  labels: {
    height: 16,
    marginTop: 2
  },
  label: {
    ...typography.caption,
    position: "absolute",
    top: 0,
    width: LABEL_WIDTH,
    color: colors.textSecondary
  }
});

// ../src/presentation/components/RatingTag.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var RATING_STYLE = {
  ON_PLAN: { label: "En tu meta", tint: colors.success, background: colors.successSoft },
  LIGHT_DEFICIT: { label: "D\xE9ficit menor", tint: colors.warning, background: colors.warningSoft },
  MAINTENANCE: { label: "Mantenimiento", tint: colors.warning, background: colors.warningSoft },
  SURPLUS: { label: "Super\xE1vit", tint: colors.danger, background: colors.dangerSoft }
};
function ratingTint(rating) {
  return rating ? RATING_STYLE[rating].tint : colors.textPrimary;
}
function RatingTag({ rating, emptyLabel }) {
  const look = rating ? RATING_STYLE[rating] : null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(View, { style: [styles3.tag, { backgroundColor: look ? look.background : colors.surfaceAlt }], children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Text, { style: [styles3.text, { color: look ? look.tint : colors.textPrimary }], children: look ? look.label : emptyLabel }) });
}
var styles3 = StyleSheet.create({
  tag: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3
  },
  text: {
    ...typography.caption,
    fontWeight: "700"
  }
});

// ../src/presentation/utils/date.ts
var MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic"
];
function pad(value) {
  return value.toString().padStart(2, "0");
}
function formatLongDate(timestamp) {
  const date = new Date(timestamp);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}
function formatTime(timestamp) {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function formatDateTime(timestamp) {
  return `${formatLongDate(timestamp)} \xB7 ${formatTime(timestamp)}`;
}
function toIsoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function fromIsoDate(value) {
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? /* @__PURE__ */ new Date() : parsed;
}
function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !Number.isNaN((/* @__PURE__ */ new Date(`${value}T00:00:00`)).getTime());
}
function relativeDayLabel(timestamp, now = Date.now()) {
  const startOfDay = (ts) => {
    const date = new Date(ts);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  };
  const diffDays = Math.round((startOfDay(now) - startOfDay(timestamp)) / 864e5);
  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Ayer";
  if (diffDays < 7) return `Hace ${diffDays} d\xEDas`;
  return formatLongDate(timestamp);
}

// ../src/presentation/components/CalorieBudgetView.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var ADJUSTMENT_LABEL = {
  LOSE: "D\xE9ficit para tu meta",
  GAIN: "Extra para tu meta",
  MAINTAIN: "Sin ajuste (mantener)"
};
function activityCaption(budget, isToday) {
  const usual = budget.usualActiveKcal != null ? `tu promedio es ${formatKcal(budget.usualActiveKcal)}` : null;
  const captions = {
    MEASURED: [isToday ? "lo que llevas hoy seg\xFAn tu reloj" : "seg\xFAn tu reloj", isToday ? usual : null].filter(Boolean).join(" \xB7 "),
    USUAL: "tu promedio: el reloj no report\xF3 actividad de este d\xEDa",
    NONE: "sin datos del reloj"
  };
  return captions[budget.activitySource];
}
function clockTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
}
function adjustmentCaption(budget) {
  if (budget.minimumKcal != null) {
    const floor = budget.floorIsBasal ? "para no comer menos que tu gasto en reposo" : `para no bajar de ${formatKcal(budget.minimumKcal)} kcal, el m\xEDnimo seguro`;
    const rises = budget.direction === "LOSE" && budget.deficit ? ` \xB7 la meta empieza a subir cuando tu actividad pase de ${formatKcal(budget.minimumKcal - budget.basalKcal + budget.deficit.kcal)} kcal` : "";
    return `limitado ${floor}${rises}`;
  }
  const plan = budget.deficit;
  if (budget.direction !== "LOSE" || !plan) return void 0;
  const share = `${Math.round(plan.pct)} % de tu gasto habitual (${formatKcal(plan.usualBurnKcal)})`;
  const eta = plan.etaDay ? `llegar\xEDas el ${formatLongDate(fromIsoDate(plan.etaDay).getTime())}` : null;
  const parts = {
    FIXED: [share, "elegido por ti", eta],
    FROM_DATE: [share, "para tu fecha meta", eta],
    DEFAULT: [share, "elige una fecha en tu perfil"]
  }[plan.source];
  if (plan.limited) parts.push("limitado al m\xE1ximo saludable");
  return parts.filter(Boolean).join(" \xB7 ");
}
function statusLines(budget, isToday) {
  const overTarget = `Te pasaste de tu meta por ${formatKcal(budget.eatenKcal - budget.targetKcal)} kcal`;
  const balance = budget.eatenKcal - budget.burnedKcal;
  const soFar = isToday ? " hasta ahora" : "";
  switch (budget.rating) {
    case "LIGHT_DEFICIT":
      return {
        title: overTarget,
        detail: `D\xE9ficit menor: aun as\xED comiste ${formatKcal(-balance)} kcal menos de lo que gastaste${soFar}. Bajas, pero menos de lo planeado.`
      };
    case "MAINTENANCE":
      return {
        title: overTarget,
        detail: `Mantenimiento: comiste casi lo mismo que gastaste${soFar} (${formatSigned(balance, 0)} kcal, dentro del margen de \xB110 %).`
      };
    case "SURPLUS":
      return {
        title: overTarget,
        detail: `Super\xE1vit: comiste ${formatKcal(balance)} kcal m\xE1s de lo que gastaste${soFar}, por encima del margen de 10 %.`
      };
    default:
      return {
        title: `${isToday ? "Te quedan" : "Quedaron"} ${formatKcal(budget.remainingKcal)} kcal`,
        detail: null
      };
  }
}
function CalorieBudgetView({
  budget,
  steps,
  isToday,
  syncedAt
}) {
  const tint = ratingTint(budget.rating);
  const status = statusLines(budget, isToday);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(View, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(View, { style: styles4.labelRow, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Text, { style: styles4.label, children: isToday ? "Llevas" : "Comiste" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(RatingTag, { rating: budget.rating, emptyLabel: "Sin registro" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(View, { style: styles4.totalRow, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Text, { style: styles4.total, children: formatKcal(budget.eatenKcal) }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Text, { style: styles4.of, children: [
        "de ",
        formatKcal(budget.targetKcal),
        " kcal"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      CalorieBar,
      {
        eatenKcal: budget.eatenKcal,
        targetKcal: budget.targetKcal,
        burnedKcal: budget.burnedKcal
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Text, { style: [styles4.remaining, { color: tint }], children: status.title }),
    status.detail && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Text, { style: styles4.statusDetail, children: status.detail }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(View, { style: styles4.breakdown, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(BreakdownLine, { label: "Gasto en reposo", value: `${formatKcal(budget.basalKcal)}` }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        BreakdownLine,
        {
          label: "Actividad",
          caption: activityCaption(budget, isToday),
          value: `+${formatKcal(budget.activeKcal)}`
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        BreakdownLine,
        {
          label: ADJUSTMENT_LABEL[budget.direction],
          caption: adjustmentCaption(budget),
          value: budget.adjustmentKcal === 0 ? "0" : `${budget.adjustmentKcal > 0 ? "+" : "\u2212"}${formatKcal(Math.abs(budget.adjustmentKcal))}`
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(View, { style: styles4.sumDivider }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(BreakdownLine, { label: "Meta del d\xEDa", value: `${formatKcal(budget.targetKcal)} kcal`, strong: true })
    ] }),
    steps != null && steps > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(View, { style: styles4.steps, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Ionicons, { name: "footsteps-outline", size: 14, color: colors.textMuted }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Text, { style: styles4.stepsText, children: `${steps.toLocaleString("es-MX")} pasos ${isToday ? "hoy" : "ese d\xEDa"}, seg\xFAn tu reloj` })
    ] }),
    isToday && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Text, { style: styles4.hint, children: [
      budget.minimumKcal != null ? "Tu meta no baja de ese m\xEDnimo. El d\xE9ficit es fijo todo el d\xEDa: en cuanto tu actividad lo cubra, cada calor\xEDa que quemes movi\xE9ndote es una m\xE1s que puedes comer." : "El d\xE9ficit es fijo todo el d\xEDa, as\xED que cada calor\xEDa que quemas movi\xE9ndote es una m\xE1s que puedes comer.",
      syncedAt != null ? ` Datos del reloj al ${clockTime(syncedAt)}.` : ""
    ] })
  ] });
}
var styles4 = StyleSheet.create({
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  label: {
    ...typography.label,
    color: colors.textSecondary
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm
  },
  total: {
    ...typography.display,
    color: colors.textPrimary
  },
  of: {
    ...typography.heading,
    color: colors.textMuted
  },
  remaining: {
    ...typography.label,
    marginTop: spacing.sm
  },
  statusDetail: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 17
  },
  breakdown: {
    gap: spacing.sm,
    marginTop: spacing.lg
  },
  sumDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border
  },
  steps: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.md
  },
  stepsText: {
    ...typography.caption,
    color: colors.textMuted
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs
  }
});

// ../src/presentation/components/Card.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function Card({ children, title, subtitle, right, style }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(View, { style: [styles5.card, style], children: [
    (title || right) && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(View, { style: styles5.header, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(View, { style: styles5.headerText, children: [
        title && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { style: styles5.title, children: title }),
        subtitle && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { style: styles5.subtitle, children: subtitle })
      ] }),
      right
    ] }),
    children
  ] });
}
var styles5 = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    gap: spacing.md
  },
  headerText: {
    flex: 1,
    gap: 2
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary
  }
});

// ../src/presentation/components/MacroBreakdown.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 };
var MACRO_COLORS = {
  carbs: "#F59E0B",
  protein: colors.accent,
  fat: colors.accentStrong
};
function MacroBreakdown({ totals }) {
  const energy = {
    carbs: totals.carbsG * KCAL_PER_GRAM.carbs,
    protein: totals.proteinG * KCAL_PER_GRAM.protein,
    fat: totals.fatG * KCAL_PER_GRAM.fat
  };
  const tracked = energy.carbs + energy.protein + energy.fat;
  if (tracked <= 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Text, { style: styles6.empty, children: "Registra alimentos con informaci\xF3n de macros para ver el desglose." });
  }
  const share = {
    carbs: energy.carbs / tracked,
    protein: energy.protein / tracked,
    fat: energy.fat / tracked
  };
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(View, { style: styles6.container, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(View, { style: styles6.bar, children: ["carbs", "protein", "fat"].map(
      (key) => share[key] > 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        View,
        {
          style: { flex: share[key], backgroundColor: MACRO_COLORS[key], height: "100%" }
        },
        key
      ) : null
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(View, { style: styles6.legend, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        Entry,
        {
          color: MACRO_COLORS.carbs,
          label: "Carbohidratos",
          grams: totals.carbsG,
          share: share.carbs
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        Entry,
        {
          color: MACRO_COLORS.protein,
          label: "Prote\xEDna",
          grams: totals.proteinG,
          share: share.protein
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Entry, { color: MACRO_COLORS.fat, label: "Grasa", grams: totals.fatG, share: share.fat })
    ] }),
    tracked < totals.calories * 0.9 && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Text, { style: styles6.note, children: [
      "El desglose cubre ",
      formatKcal(tracked),
      " de ",
      formatKcal(totals.calories),
      " kcal: algunos alimentos no tra\xEDan macros."
    ] })
  ] });
}
function Entry({
  color,
  label,
  grams,
  share
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(View, { style: styles6.entry, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(View, { style: [styles6.swatch, { backgroundColor: color }] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Text, { style: styles6.entryLabel, numberOfLines: 1, children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Text, { style: styles6.entryGrams, children: [
      Math.round(grams),
      " g"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Text, { style: styles6.entryShare, children: [
      Math.round(share * 100),
      "%"
    ] })
  ] });
}
var styles6 = StyleSheet.create({
  container: {
    gap: spacing.md
  },
  bar: {
    flexDirection: "row",
    height: 14,
    borderRadius: radius.pill,
    overflow: "hidden",
    backgroundColor: colors.surfaceAlt
  },
  legend: {
    gap: spacing.sm
  },
  entry: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: radius.pill
  },
  entryLabel: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1
  },
  entryGrams: {
    ...typography.label,
    color: colors.textPrimary
  },
  entryShare: {
    ...typography.caption,
    color: colors.textMuted,
    minWidth: 40,
    textAlign: "right"
  },
  empty: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17
  },
  note: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17
  }
});

// ../src/data/food/usdaFoods.json
var usdaFoods_default = {
  source: "USDA FoodData Central: SR Legacy (2018-04) y FNDDS (2024-10-31). Dominio p\xFAblico, CC0 1.0. https://fdc.nal.usda.gov",
  foods: [
    {
      id: 173423,
      name: "Huevo estrellado",
      aliases: [
        "huevo frito"
      ],
      unit: "g",
      calories: 196,
      proteinG: 13.6,
      carbsG: 0.8,
      fatG: 14.8,
      piece: 46
    },
    {
      id: 172187,
      name: "Huevo revuelto",
      aliases: [],
      unit: "g",
      calories: 149,
      proteinG: 10,
      carbsG: 1.6,
      fatG: 11,
      piece: 61,
      cup: 220,
      tbsp: 13.7,
      gramsPerMl: 0.93
    },
    {
      id: 173424,
      name: "Huevo cocido",
      aliases: [
        "huevo duro",
        "huevo hervido"
      ],
      unit: "g",
      calories: 155,
      proteinG: 12.6,
      carbsG: 1.1,
      fatG: 10.6,
      piece: 50
    },
    {
      id: 171287,
      name: "Huevo crudo",
      aliases: [],
      unit: "g",
      calories: 143,
      proteinG: 12.6,
      carbsG: 0.7,
      fatG: 9.5,
      piece: 50
    },
    {
      id: 172183,
      name: "Clara de huevo",
      aliases: [
        "clara"
      ],
      unit: "g",
      calories: 52,
      proteinG: 10.9,
      carbsG: 0.7,
      fatG: 0.2,
      piece: 33,
      cup: 243,
      gramsPerMl: 1.027
    },
    {
      id: 2707823,
      name: "Tortilla de ma\xEDz",
      aliases: [
        "tortilla"
      ],
      unit: "g",
      calories: 218,
      proteinG: 5.7,
      carbsG: 44.6,
      fatG: 2.9,
      piece: 28,
      sizes: {
        mediano: 28,
        grande: 44
      }
    },
    {
      id: 2707824,
      name: "Tortilla de harina",
      aliases: [],
      unit: "g",
      calories: 306,
      proteinG: 8.2,
      carbsG: 49.4,
      fatG: 8,
      piece: 45,
      sizes: {
        chico: 33,
        mediano: 45,
        grande: 71
      }
    },
    {
      id: 167525,
      name: "Tostada",
      aliases: [
        "tostada de ma\xEDz"
      ],
      unit: "g",
      calories: 474,
      proteinG: 6.2,
      carbsG: 64.4,
      fatG: 23.4,
      piece: 12.3
    },
    {
      id: 2708202,
      name: "Totopos",
      aliases: [
        "chips de tortilla"
      ],
      unit: "g",
      calories: 472,
      proteinG: 7.1,
      carbsG: 67.8,
      fatG: 20.7,
      piece: 3
    },
    {
      id: 2707664,
      name: "Bolillo",
      aliases: [
        "telera"
      ],
      unit: "g",
      calories: 318,
      proteinG: 10.7,
      carbsG: 55.8,
      fatG: 5.8,
      piece: 117,
      sizes: {
        chico: 76,
        mediano: 117,
        grande: 162
      }
    },
    {
      id: 174924,
      name: "Pan blanco de caja",
      aliases: [
        "pan de caja",
        "pan blanco",
        "pan de molde"
      ],
      unit: "g",
      calories: 266,
      proteinG: 8.9,
      carbsG: 49.4,
      fatG: 3.3,
      piece: 29,
      slice: 29
    },
    {
      id: 172688,
      name: "Pan integral",
      aliases: [
        "pan de caja integral",
        "pan integral de caja",
        "pan de molde integral"
      ],
      unit: "g",
      calories: 252,
      proteinG: 12.5,
      carbsG: 42.7,
      fatG: 3.5,
      piece: 32,
      slice: 32
    },
    {
      id: 2707669,
      name: "Pan dulce",
      aliases: [],
      unit: "g",
      calories: 371,
      proteinG: 9.1,
      carbsG: 56.4,
      fatG: 12.2,
      piece: 93,
      sizes: {
        chico: 70,
        mediano: 93,
        grande: 116
      }
    },
    {
      id: 2707675,
      name: "Concha",
      aliases: [
        "concha de vainilla",
        "concha de chocolate"
      ],
      unit: "g",
      calories: 374,
      proteinG: 8.7,
      carbsG: 56.4,
      fatG: 12.8,
      piece: 93,
      sizes: {
        chico: 70,
        mediano: 93
      }
    },
    {
      id: 171867,
      name: "Galleta Mar\xEDa",
      aliases: [],
      unit: "g",
      calories: 406,
      proteinG: 7.1,
      carbsG: 70.5,
      fatG: 10.6,
      piece: 5.6
    },
    {
      id: 172746,
      name: "Galletas saladas",
      aliases: [
        "saladitas",
        "galletas soda"
      ],
      unit: "g",
      calories: 418,
      proteinG: 9.5,
      carbsG: 74.1,
      fatG: 8.6,
      piece: 3
    },
    {
      id: 2708304,
      name: "Hot cakes",
      aliases: [
        "hotcakes",
        "hot cake",
        "panqueques"
      ],
      unit: "g",
      calories: 282,
      proteinG: 7.4,
      carbsG: 35.3,
      fatG: 12.1,
      piece: 50
    },
    {
      id: 173904,
      name: "Avena en hojuelas",
      aliases: [
        "avena cruda",
        "hojuelas de avena",
        "avena seca"
      ],
      unit: "g",
      calories: 379,
      proteinG: 13.2,
      carbsG: 67.7,
      fatG: 6.5,
      cup: 81,
      gramsPerMl: 0.342
    },
    {
      id: 171675,
      name: "Avena cocida",
      aliases: [
        "avena cocida con agua",
        "avena con agua"
      ],
      unit: "g",
      calories: 71,
      proteinG: 2.5,
      carbsG: 12,
      fatG: 1.5,
      cup: 234,
      gramsPerMl: 0.989
    },
    {
      id: 171646,
      name: "Granola",
      aliases: [],
      unit: "g",
      calories: 489,
      proteinG: 13.7,
      carbsG: 53.9,
      fatG: 24.3,
      cup: 122,
      gramsPerMl: 0.516
    },
    {
      id: 168878,
      name: "Arroz blanco",
      aliases: [
        "arroz blanco cocido",
        "arroz cocido",
        "arroz al vapor"
      ],
      unit: "g",
      calories: 130,
      proteinG: 2.7,
      carbsG: 28.2,
      fatG: 0.3,
      cup: 158,
      gramsPerMl: 0.668
    },
    {
      id: 167665,
      name: "Arroz rojo",
      aliases: [
        "arroz a la mexicana",
        "arroz mexicano"
      ],
      unit: "g",
      calories: 185,
      proteinG: 3.3,
      carbsG: 31.2,
      fatG: 5.3,
      cup: 116,
      gramsPerMl: 0.49
    },
    {
      id: 169737,
      name: "Pasta cocida",
      aliases: [
        "pasta",
        "espagueti",
        "spaghetti",
        "coditos",
        "macarrones",
        "tallarines"
      ],
      unit: "g",
      calories: 158,
      proteinG: 5.8,
      carbsG: 30.9,
      fatG: 0.9,
      cup: 124,
      gramsPerMl: 0.524
    },
    {
      id: 2709161,
      name: "Sopa de fideo",
      aliases: [
        "sopa aguada de fideo",
        "fideo"
      ],
      unit: "g",
      calories: 95,
      proteinG: 2.5,
      carbsG: 13.7,
      fatG: 3.3,
      cup: 245,
      gramsPerMl: 1.036
    },
    {
      id: 175200,
      name: "Frijoles de la olla",
      aliases: [
        "frijoles de olla",
        "frijoles cocidos",
        "frijoles pintos",
        "frijoles bayos"
      ],
      unit: "g",
      calories: 143,
      proteinG: 9,
      carbsG: 26.2,
      fatG: 0.7,
      cup: 171,
      tbsp: 10.6,
      gramsPerMl: 0.723
    },
    {
      id: 173735,
      name: "Frijoles negros",
      aliases: [
        "frijoles negros de olla",
        "frijoles negros cocidos"
      ],
      unit: "g",
      calories: 132,
      proteinG: 8.9,
      carbsG: 23.7,
      fatG: 0.5,
      cup: 172,
      gramsPerMl: 0.727
    },
    {
      id: 2707396,
      name: "Frijoles refritos",
      aliases: [
        "refritos"
      ],
      unit: "g",
      calories: 90,
      proteinG: 5,
      carbsG: 13.6,
      fatG: 2,
      cup: 260,
      gramsPerMl: 1.099
    },
    {
      id: 172421,
      name: "Lentejas",
      aliases: [
        "lentejas cocidas"
      ],
      unit: "g",
      calories: 116,
      proteinG: 9,
      carbsG: 20.1,
      fatG: 0.4,
      cup: 198,
      tbsp: 12.3,
      gramsPerMl: 0.837
    },
    {
      id: 173757,
      name: "Garbanzos",
      aliases: [
        "garbanzos cocidos"
      ],
      unit: "g",
      calories: 164,
      proteinG: 8.9,
      carbsG: 27.4,
      fatG: 2.6,
      cup: 164,
      gramsPerMl: 0.693
    },
    {
      id: 170438,
      name: "Papa cocida",
      aliases: [
        "papa hervida"
      ],
      unit: "g",
      calories: 87,
      proteinG: 1.9,
      carbsG: 20.1,
      fatG: 0.1,
      piece: 136,
      cup: 156,
      gramsPerMl: 0.659
    },
    {
      id: 170093,
      name: "Papa al horno",
      aliases: [
        "papa horneada"
      ],
      unit: "g",
      calories: 93,
      proteinG: 2.5,
      carbsG: 21.2,
      fatG: 0.1,
      piece: 173,
      sizes: {
        chico: 138,
        mediano: 173,
        grande: 299
      }
    },
    {
      id: 168555,
      name: "Pur\xE9 de papa",
      aliases: [],
      unit: "g",
      calories: 113,
      proteinG: 1.9,
      carbsG: 16.8,
      fatG: 4.2,
      cup: 210,
      gramsPerMl: 0.888
    },
    {
      id: 2709456,
      name: "Papas a la francesa",
      aliases: [],
      unit: "g",
      calories: 225,
      proteinG: 2.5,
      carbsG: 23.2,
      fatG: 14.1,
      cup: 60,
      gramsPerMl: 0.254
    },
    {
      id: 168483,
      name: "Camote",
      aliases: [
        "camote cocido",
        "camote horneado",
        "camote al horno"
      ],
      unit: "g",
      calories: 90,
      proteinG: 2,
      carbsG: 20.7,
      fatG: 0.2,
      piece: 114,
      cup: 200,
      gramsPerMl: 0.845
    },
    {
      id: 169999,
      name: "Elote",
      aliases: [
        "elote cocido",
        "ma\xEDz dulce",
        "granos de elote"
      ],
      unit: "g",
      calories: 96,
      proteinG: 3.4,
      carbsG: 21,
      fatG: 1.5,
      piece: 103,
      cup: 149,
      sizes: {
        chico: 89,
        mediano: 103,
        grande: 118
      },
      gramsPerMl: 0.63
    },
    {
      id: 171477,
      name: "Pechuga de pollo asada",
      aliases: [
        "pechuga",
        "pechuga de pollo",
        "pechuga asada",
        "pechuga a la plancha",
        "pechuga de pollo a la plancha",
        "pollo a la plancha",
        "pollo asado"
      ],
      unit: "g",
      calories: 165,
      proteinG: 31,
      carbsG: 0,
      fatG: 3.6,
      cup: 140,
      gramsPerMl: 0.592
    },
    {
      id: 171478,
      name: "Pollo cocido",
      aliases: [
        "pechuga cocida",
        "pollo deshebrado",
        "pechuga deshebrada",
        "pollo hervido"
      ],
      unit: "g",
      calories: 151,
      proteinG: 29,
      carbsG: 0,
      fatG: 3,
      cup: 140,
      gramsPerMl: 0.592
    },
    {
      id: 172388,
      name: "Muslo de pollo",
      aliases: [
        "muslo de pollo asado"
      ],
      unit: "g",
      calories: 179,
      proteinG: 24.8,
      carbsG: 0,
      fatG: 8.2,
      piece: 116
    },
    {
      id: 168727,
      name: "Bistec de res",
      aliases: [
        "bistec",
        "bistec asado",
        "bistec de res asado",
        "carne asada"
      ],
      unit: "g",
      calories: 243,
      proteinG: 27,
      carbsG: 0,
      fatG: 14.2
    },
    {
      id: 172140,
      name: "Arrachera",
      aliases: [
        "arrachera asada"
      ],
      unit: "g",
      calories: 282,
      proteinG: 27.7,
      carbsG: 0,
      fatG: 19
    },
    {
      id: 174034,
      name: "Carne molida de res",
      aliases: [
        "carne molida",
        "molida de res"
      ],
      unit: "g",
      calories: 256,
      proteinG: 27.7,
      carbsG: 0,
      fatG: 15.3
    },
    {
      id: 168250,
      name: "Lomo de cerdo",
      aliases: [
        "lomo de puerco",
        "filete de cerdo"
      ],
      unit: "g",
      calories: 143,
      proteinG: 26.2,
      carbsG: 0,
      fatG: 3.5
    },
    {
      id: 167827,
      name: "Chuleta de cerdo",
      aliases: [
        "chuleta de puerco",
        "chuleta"
      ],
      unit: "g",
      calories: 209,
      proteinG: 25.6,
      carbsG: 0,
      fatG: 11.1,
      piece: 157
    },
    {
      id: 2705864,
      name: "Carnitas",
      aliases: [],
      unit: "g",
      calories: 271,
      proteinG: 24.6,
      carbsG: 0,
      fatG: 18.3,
      cup: 135,
      gramsPerMl: 0.571
    },
    {
      id: 2706179,
      name: "Chorizo",
      aliases: [],
      unit: "g",
      calories: 341,
      proteinG: 19.3,
      carbsG: 2.6,
      fatG: 28.1
    },
    {
      id: 173863,
      name: "Jam\xF3n",
      aliases: [
        "jam\xF3n de cerdo"
      ],
      unit: "g",
      calories: 107,
      proteinG: 16.9,
      carbsG: 0.7,
      fatG: 4,
      piece: 13,
      slice: 13
    },
    {
      id: 2706217,
      name: "Jam\xF3n de pavo",
      aliases: [],
      unit: "g",
      calories: 106,
      proteinG: 14.8,
      carbsG: 2.2,
      fatG: 3.8
    },
    {
      id: 171625,
      name: "Salchicha de pavo",
      aliases: [],
      unit: "g",
      calories: 223,
      proteinG: 12.2,
      carbsG: 3.8,
      fatG: 17.3,
      piece: 45
    },
    {
      id: 172968,
      name: "Salchicha",
      aliases: [
        "salchicha de cerdo"
      ],
      unit: "g",
      calories: 290,
      proteinG: 10.3,
      carbsG: 4.2,
      fatG: 25.8,
      piece: 52
    },
    {
      id: 167914,
      name: "Tocino",
      aliases: [],
      unit: "g",
      calories: 548,
      proteinG: 35.7,
      carbsG: 1.4,
      fatG: 43.3,
      piece: 8.1,
      slice: 8.1
    },
    {
      id: 173709,
      name: "At\xFAn en agua",
      aliases: [],
      unit: "g",
      calories: 86,
      proteinG: 19.4,
      carbsG: 0,
      fatG: 1,
      cup: 154,
      can: 165,
      gramsPerMl: 0.651
    },
    {
      id: 173708,
      name: "At\xFAn en aceite",
      aliases: [],
      unit: "g",
      calories: 198,
      proteinG: 29.1,
      carbsG: 0,
      fatG: 8.2,
      cup: 146,
      can: 171,
      gramsPerMl: 0.617
    },
    {
      id: 175177,
      name: "Tilapia",
      aliases: [
        "filete de tilapia",
        "tilapia a la plancha"
      ],
      unit: "g",
      calories: 128,
      proteinG: 26.2,
      carbsG: 0,
      fatG: 2.7,
      piece: 87
    },
    {
      id: 175168,
      name: "Salm\xF3n",
      aliases: [
        "filete de salm\xF3n",
        "salm\xF3n a la plancha"
      ],
      unit: "g",
      calories: 206,
      proteinG: 22.1,
      carbsG: 0,
      fatG: 12.4
    },
    {
      id: 175180,
      name: "Camarones cocidos",
      aliases: [
        "camarones"
      ],
      unit: "g",
      calories: 99,
      proteinG: 24,
      carbsG: 0.2,
      fatG: 0.3
    },
    {
      id: 175140,
      name: "Sardinas en jitomate",
      aliases: [
        "sardinas en tomate",
        "sardinas en salsa de tomate"
      ],
      unit: "g",
      calories: 185,
      proteinG: 20.9,
      carbsG: 0.5,
      fatG: 10.5,
      piece: 38,
      can: 370
    },
    {
      id: 171265,
      name: "Leche entera",
      aliases: [
        "leche"
      ],
      unit: "ml",
      calories: 62.9,
      proteinG: 3.2,
      carbsG: 5,
      fatG: 3.4,
      gramsPerMl: 1.031
    },
    {
      id: 171267,
      name: "Leche semidescremada",
      aliases: [
        "leche semi"
      ],
      unit: "ml",
      calories: 51.6,
      proteinG: 3.4,
      carbsG: 5,
      fatG: 2,
      gramsPerMl: 1.031
    },
    {
      id: 171269,
      name: "Leche descremada",
      aliases: [
        "leche desnatada"
      ],
      unit: "ml",
      calories: 35.2,
      proteinG: 3.5,
      carbsG: 5.1,
      fatG: 0.1,
      gramsPerMl: 1.035
    },
    {
      id: 170879,
      name: "Leche con chocolate",
      aliases: [
        "leche chocolatada"
      ],
      unit: "ml",
      calories: 87.6,
      proteinG: 3.3,
      carbsG: 10.9,
      fatG: 3.6,
      gramsPerMl: 1.055
    },
    {
      id: 2705472,
      name: "Chocolate caliente",
      aliases: [
        "chocolate con leche",
        "cocoa caliente"
      ],
      unit: "ml",
      calories: 75.5,
      proteinG: 1.9,
      carbsG: 14.6,
      fatG: 1.1,
      gramsPerMl: 1.048
    },
    {
      id: 171284,
      name: "Yogur natural",
      aliases: [
        "yogurt natural",
        "yoghurt natural"
      ],
      unit: "g",
      calories: 61,
      proteinG: 3.5,
      carbsG: 4.7,
      fatG: 3.3,
      cup: 245,
      gramsPerMl: 1.036
    },
    {
      id: 171304,
      name: "Yogur griego natural",
      aliases: [
        "yogur griego",
        "yogurt griego",
        "yogurt griego natural"
      ],
      unit: "g",
      calories: 97,
      proteinG: 9,
      carbsG: 4,
      fatG: 5
    },
    {
      id: 170894,
      name: "Yogur griego sin grasa",
      aliases: [
        "yogurt griego sin grasa"
      ],
      unit: "g",
      calories: 59,
      proteinG: 10.2,
      carbsG: 3.6,
      fatG: 0.4,
      piece: 170
    },
    {
      id: 2705745,
      name: "Queso fresco",
      aliases: [],
      unit: "g",
      calories: 298,
      proteinG: 18.9,
      carbsG: 3,
      fatG: 23.4,
      slice: 21
    },
    {
      id: 173438,
      name: "Queso Chihuahua",
      aliases: [
        "queso menonita"
      ],
      unit: "g",
      calories: 374,
      proteinG: 21.6,
      carbsG: 5.6,
      fatG: 29.7,
      cup: 113,
      gramsPerMl: 0.478
    },
    {
      id: 170898,
      name: "Queso cotija",
      aliases: [],
      unit: "g",
      calories: 366,
      proteinG: 20,
      carbsG: 4,
      fatG: 30,
      tsp: 2.5
    },
    {
      id: 172201,
      name: "Queso a\xF1ejo",
      aliases: [],
      unit: "g",
      calories: 373,
      proteinG: 21.4,
      carbsG: 4.6,
      fatG: 30,
      cup: 132,
      gramsPerMl: 0.558
    },
    {
      id: 170853,
      name: "Queso amarillo",
      aliases: [
        "queso americano"
      ],
      unit: "g",
      calories: 366,
      proteinG: 18.1,
      carbsG: 4.8,
      fatG: 30.7,
      piece: 21,
      slice: 21
    },
    {
      id: 170845,
      name: "Queso mozzarella",
      aliases: [
        "mozzarella"
      ],
      unit: "g",
      calories: 299,
      proteinG: 22.2,
      carbsG: 2.4,
      fatG: 22.1,
      cup: 112,
      gramsPerMl: 0.473
    },
    {
      id: 172182,
      name: "Queso cottage",
      aliases: [],
      unit: "g",
      calories: 81,
      proteinG: 10.5,
      carbsG: 4.8,
      fatG: 2.3,
      cup: 226,
      gramsPerMl: 0.955
    },
    {
      id: 171257,
      name: "Crema \xE1cida",
      aliases: [
        "crema"
      ],
      unit: "g",
      calories: 198,
      proteinG: 2.4,
      carbsG: 4.6,
      fatG: 19.4,
      cup: 230,
      tbsp: 12,
      gramsPerMl: 0.972
    },
    {
      id: 173430,
      name: "Mantequilla",
      aliases: [],
      unit: "g",
      calories: 717,
      proteinG: 0.9,
      carbsG: 0.1,
      fatG: 81.1,
      tbsp: 14.2
    },
    {
      id: 173944,
      name: "Pl\xE1tano",
      aliases: [
        "banana",
        "pl\xE1tano tabasco"
      ],
      unit: "g",
      calories: 89,
      proteinG: 1.1,
      carbsG: 22.8,
      fatG: 0.3,
      piece: 118,
      cup: 150,
      sizes: {
        chico: 101,
        mediano: 118,
        grande: 136
      },
      gramsPerMl: 0.634
    },
    {
      id: 171688,
      name: "Manzana",
      aliases: [
        "manzana roja",
        "manzana verde",
        "manzana amarilla"
      ],
      unit: "g",
      calories: 52,
      proteinG: 0.3,
      carbsG: 13.8,
      fatG: 0.2,
      piece: 182,
      cup: 109,
      sizes: {
        chico: 149,
        mediano: 182,
        grande: 223
      },
      gramsPerMl: 0.461
    },
    {
      id: 169097,
      name: "Naranja",
      aliases: [],
      unit: "g",
      calories: 47,
      proteinG: 0.9,
      carbsG: 11.8,
      fatG: 0.1,
      piece: 131,
      sizes: {
        chico: 96,
        mediano: 131,
        grande: 184
      }
    },
    {
      id: 169105,
      name: "Mandarina",
      aliases: [],
      unit: "g",
      calories: 53,
      proteinG: 0.8,
      carbsG: 13.3,
      fatG: 0.3,
      piece: 88,
      sizes: {
        chico: 76,
        mediano: 88,
        grande: 120
      }
    },
    {
      id: 169926,
      name: "Papaya",
      aliases: [],
      unit: "g",
      calories: 43,
      proteinG: 0.5,
      carbsG: 10.8,
      fatG: 0.3,
      cup: 145,
      gramsPerMl: 0.613
    },
    {
      id: 169910,
      name: "Mango",
      aliases: [],
      unit: "g",
      calories: 60,
      proteinG: 0.8,
      carbsG: 15,
      fatG: 0.4,
      cup: 165,
      gramsPerMl: 0.697
    },
    {
      id: 169124,
      name: "Pi\xF1a",
      aliases: [],
      unit: "g",
      calories: 50,
      proteinG: 0.5,
      carbsG: 13.1,
      fatG: 0.1,
      cup: 165,
      slice: 84,
      gramsPerMl: 0.697
    },
    {
      id: 167765,
      name: "Sand\xEDa",
      aliases: [],
      unit: "g",
      calories: 30,
      proteinG: 0.6,
      carbsG: 7.6,
      fatG: 0.2,
      cup: 152,
      slice: 286,
      gramsPerMl: 0.642
    },
    {
      id: 169092,
      name: "Mel\xF3n",
      aliases: [],
      unit: "g",
      calories: 34,
      proteinG: 0.8,
      carbsG: 8.2,
      fatG: 0.2,
      cup: 160,
      gramsPerMl: 0.676
    },
    {
      id: 167762,
      name: "Fresas",
      aliases: [],
      unit: "g",
      calories: 32,
      proteinG: 0.7,
      carbsG: 7.7,
      fatG: 0.3,
      piece: 12,
      cup: 144,
      gramsPerMl: 0.609
    },
    {
      id: 174683,
      name: "Uvas",
      aliases: [],
      unit: "g",
      calories: 69,
      proteinG: 0.7,
      carbsG: 18.1,
      fatG: 0.2,
      piece: 4.9,
      cup: 151,
      gramsPerMl: 0.638
    },
    {
      id: 169118,
      name: "Pera",
      aliases: [],
      unit: "g",
      calories: 57,
      proteinG: 0.4,
      carbsG: 15.2,
      fatG: 0.1,
      piece: 178,
      sizes: {
        chico: 148,
        mediano: 178,
        grande: 230
      }
    },
    {
      id: 173044,
      name: "Guayaba",
      aliases: [],
      unit: "g",
      calories: 68,
      proteinG: 2.6,
      carbsG: 14.3,
      fatG: 1,
      piece: 55,
      cup: 165,
      gramsPerMl: 0.697
    },
    {
      id: 168153,
      name: "Kiwi",
      aliases: [],
      unit: "g",
      calories: 61,
      proteinG: 1.1,
      carbsG: 14.7,
      fatG: 0.5,
      piece: 69
    },
    {
      id: 174673,
      name: "Toronja",
      aliases: [],
      unit: "g",
      calories: 42,
      proteinG: 0.8,
      carbsG: 10.7,
      fatG: 0.1,
      piece: 246
    },
    {
      id: 169928,
      name: "Durazno",
      aliases: [],
      unit: "g",
      calories: 39,
      proteinG: 0.9,
      carbsG: 9.5,
      fatG: 0.3,
      piece: 150,
      sizes: {
        chico: 130,
        mediano: 150,
        grande: 175
      }
    },
    {
      id: 168155,
      name: "Lim\xF3n",
      aliases: [],
      unit: "g",
      calories: 30,
      proteinG: 0.7,
      carbsG: 10.5,
      fatG: 0.2,
      piece: 67
    },
    {
      id: 171706,
      name: "Aguacate",
      aliases: [
        "aguacate hass"
      ],
      unit: "g",
      calories: 167,
      proteinG: 2,
      carbsG: 8.6,
      fatG: 15.4,
      piece: 136,
      cup: 230,
      gramsPerMl: 0.972
    },
    {
      id: 169949,
      name: "Ciruela",
      aliases: [],
      unit: "g",
      calories: 46,
      proteinG: 0.7,
      carbsG: 11.4,
      fatG: 0.3,
      piece: 66
    },
    {
      id: 171711,
      name: "Moras azules",
      aliases: [
        "blueberries"
      ],
      unit: "g",
      calories: 57,
      proteinG: 0.7,
      carbsG: 14.5,
      fatG: 0.3,
      cup: 148,
      gramsPerMl: 0.626
    },
    {
      id: 167755,
      name: "Frambuesas",
      aliases: [],
      unit: "g",
      calories: 52,
      proteinG: 1.2,
      carbsG: 11.9,
      fatG: 0.7,
      cup: 123,
      gramsPerMl: 0.52
    },
    {
      id: 167750,
      name: "Tuna",
      aliases: [
        "tuna roja",
        "tuna verde"
      ],
      unit: "g",
      calories: 41,
      proteinG: 0.7,
      carbsG: 9.6,
      fatG: 0.5,
      piece: 103
    },
    {
      id: 170457,
      name: "Jitomate",
      aliases: [
        "tomate rojo",
        "jitomate saladet",
        "tomate saladet"
      ],
      unit: "g",
      calories: 18,
      proteinG: 0.9,
      carbsG: 3.9,
      fatG: 0.2,
      piece: 62,
      cup: 180,
      gramsPerMl: 0.761
    },
    {
      id: 168566,
      name: "Tomate verde",
      aliases: [
        "tomatillo",
        "tomate de c\xE1scara"
      ],
      unit: "g",
      calories: 32,
      proteinG: 1,
      carbsG: 5.8,
      fatG: 1,
      piece: 34
    },
    {
      id: 17e4,
      name: "Cebolla",
      aliases: [
        "cebolla blanca"
      ],
      unit: "g",
      calories: 40,
      proteinG: 1.1,
      carbsG: 9.3,
      fatG: 0.1,
      piece: 110,
      cup: 160,
      tbsp: 10,
      gramsPerMl: 0.676
    },
    {
      id: 168576,
      name: "Chile jalape\xF1o",
      aliases: [
        "jalape\xF1o"
      ],
      unit: "g",
      calories: 29,
      proteinG: 0.9,
      carbsG: 6.5,
      fatG: 0.4,
      piece: 14
    },
    {
      id: 169395,
      name: "Chile serrano",
      aliases: [],
      unit: "g",
      calories: 32,
      proteinG: 1.7,
      carbsG: 6.7,
      fatG: 0.4,
      piece: 6.1
    },
    {
      id: 169388,
      name: "Nopales",
      aliases: [
        "nopalitos",
        "nopales cocidos"
      ],
      unit: "g",
      calories: 15,
      proteinG: 1.4,
      carbsG: 3.3,
      fatG: 0.1,
      piece: 29,
      cup: 149,
      gramsPerMl: 0.63
    },
    {
      id: 169247,
      name: "Lechuga",
      aliases: [
        "lechuga romana"
      ],
      unit: "g",
      calories: 17,
      proteinG: 1.2,
      carbsG: 3.3,
      fatG: 0.3,
      cup: 47,
      gramsPerMl: 0.199
    },
    {
      id: 170393,
      name: "Zanahoria",
      aliases: [],
      unit: "g",
      calories: 41,
      proteinG: 0.9,
      carbsG: 9.6,
      fatG: 0.2,
      piece: 61,
      cup: 128,
      gramsPerMl: 0.541
    },
    {
      id: 168409,
      name: "Pepino",
      aliases: [],
      unit: "g",
      calories: 15,
      proteinG: 0.7,
      carbsG: 3.6,
      fatG: 0.1,
      piece: 301,
      cup: 104,
      gramsPerMl: 0.44
    },
    {
      id: 169967,
      name: "Br\xF3coli",
      aliases: [
        "br\xF3coli cocido"
      ],
      unit: "g",
      calories: 35,
      proteinG: 2.4,
      carbsG: 7.2,
      fatG: 0.4,
      cup: 156,
      gramsPerMl: 0.659
    },
    {
      id: 169291,
      name: "Calabacita",
      aliases: [
        "calabaza italiana",
        "zucchini"
      ],
      unit: "g",
      calories: 17,
      proteinG: 1.2,
      carbsG: 3.1,
      fatG: 0.3,
      piece: 196,
      cup: 124,
      gramsPerMl: 0.524
    },
    {
      id: 170403,
      name: "Chayote",
      aliases: [
        "chayote cocido"
      ],
      unit: "g",
      calories: 24,
      proteinG: 0.6,
      carbsG: 5.1,
      fatG: 0.5,
      cup: 160,
      gramsPerMl: 0.676
    },
    {
      id: 168462,
      name: "Espinacas",
      aliases: [],
      unit: "g",
      calories: 23,
      proteinG: 2.9,
      carbsG: 3.6,
      fatG: 0.4,
      cup: 30,
      gramsPerMl: 0.127
    },
    {
      id: 169251,
      name: "Champi\xF1ones",
      aliases: [],
      unit: "g",
      calories: 22,
      proteinG: 3.1,
      carbsG: 3.3,
      fatG: 0.3,
      piece: 18,
      cup: 70,
      gramsPerMl: 0.296
    },
    {
      id: 169141,
      name: "Ejotes",
      aliases: [
        "ejotes cocidos"
      ],
      unit: "g",
      calories: 35,
      proteinG: 1.9,
      carbsG: 7.9,
      fatG: 0.3,
      cup: 125,
      gramsPerMl: 0.528
    },
    {
      id: 170017,
      name: "Ch\xEDcharos",
      aliases: [
        "ch\xEDcharos cocidos"
      ],
      unit: "g",
      calories: 78,
      proteinG: 5.2,
      carbsG: 14.3,
      fatG: 0.3,
      cup: 160,
      gramsPerMl: 0.676
    },
    {
      id: 170108,
      name: "Pimiento morr\xF3n",
      aliases: [
        "morr\xF3n",
        "pimiento rojo"
      ],
      unit: "g",
      calories: 26,
      proteinG: 1,
      carbsG: 6,
      fatG: 0.3,
      cup: 149,
      gramsPerMl: 0.63
    },
    {
      id: 169986,
      name: "Coliflor",
      aliases: [],
      unit: "g",
      calories: 25,
      proteinG: 1.9,
      carbsG: 5,
      fatG: 0.3,
      cup: 107,
      gramsPerMl: 0.452
    },
    {
      id: 169975,
      name: "Col",
      aliases: [
        "repollo"
      ],
      unit: "g",
      calories: 25,
      proteinG: 1.3,
      carbsG: 5.8,
      fatG: 0.1,
      cup: 70,
      gramsPerMl: 0.296
    },
    {
      id: 169988,
      name: "Apio",
      aliases: [],
      unit: "g",
      calories: 14,
      proteinG: 0.7,
      carbsG: 3,
      fatG: 0.2,
      cup: 101,
      gramsPerMl: 0.427
    },
    {
      id: 2709738,
      name: "Salsa roja",
      aliases: [
        "salsa"
      ],
      unit: "g",
      calories: 34,
      proteinG: 1.4,
      carbsG: 6.7,
      fatG: 0.2,
      cup: 256,
      tbsp: 16,
      gramsPerMl: 1.082
    },
    {
      id: 2709743,
      name: "Salsa verde",
      aliases: [],
      unit: "g",
      calories: 38,
      proteinG: 1.1,
      carbsG: 6.4,
      fatG: 0.9,
      cup: 246,
      tbsp: 15,
      gramsPerMl: 1.04
    },
    {
      id: 2709737,
      name: "Pico de gallo",
      aliases: [
        "salsa mexicana"
      ],
      unit: "g",
      calories: 17,
      proteinG: 0.7,
      carbsG: 3.7,
      fatG: 0.1,
      cup: 240,
      gramsPerMl: 1.014
    },
    {
      id: 2709307,
      name: "Guacamole",
      aliases: [],
      unit: "g",
      calories: 155,
      proteinG: 2,
      carbsG: 8.5,
      fatG: 14.2,
      tbsp: 15
    },
    {
      id: 170567,
      name: "Almendras",
      aliases: [],
      unit: "g",
      calories: 579,
      proteinG: 21.2,
      carbsG: 21.6,
      fatG: 49.9,
      piece: 1.2,
      cup: 143,
      gramsPerMl: 0.604
    },
    {
      id: 170182,
      name: "Nuez",
      aliases: [
        "nuez pecana",
        "nuez encarcelada"
      ],
      unit: "g",
      calories: 691,
      proteinG: 9.2,
      carbsG: 13.9,
      fatG: 72,
      piece: 1.5,
      cup: 109,
      gramsPerMl: 0.461
    },
    {
      id: 170187,
      name: "Nuez de Castilla",
      aliases: [],
      unit: "g",
      calories: 654,
      proteinG: 15.2,
      carbsG: 13.7,
      fatG: 65.2,
      piece: 2,
      cup: 117,
      gramsPerMl: 0.495
    },
    {
      id: 173806,
      name: "Cacahuates",
      aliases: [
        "man\xED",
        "cacahuates tostados"
      ],
      unit: "g",
      calories: 587,
      proteinG: 24.4,
      carbsG: 21.3,
      fatG: 49.7,
      piece: 1,
      cup: 146,
      gramsPerMl: 0.617
    },
    {
      id: 170185,
      name: "Pistaches",
      aliases: [
        "pistachos"
      ],
      unit: "g",
      calories: 572,
      proteinG: 21.1,
      carbsG: 28.3,
      fatG: 45.8,
      piece: 0.7,
      cup: 123,
      gramsPerMl: 0.52
    },
    {
      id: 170571,
      name: "Nuez de la India",
      aliases: [
        "mara\xF1\xF3n",
        "anacardos"
      ],
      unit: "g",
      calories: 574,
      proteinG: 15.3,
      carbsG: 32.7,
      fatG: 46.4,
      cup: 137,
      tbsp: 8.6,
      gramsPerMl: 0.579
    },
    {
      id: 170554,
      name: "Ch\xEDa",
      aliases: [
        "semillas de ch\xEDa"
      ],
      unit: "g",
      calories: 486,
      proteinG: 16.5,
      carbsG: 42.1,
      fatG: 30.7
    },
    {
      id: 172470,
      name: "Crema de cacahuate",
      aliases: [
        "crema de man\xED",
        "mantequilla de man\xED",
        "mantequilla de cacahuate"
      ],
      unit: "g",
      calories: 598,
      proteinG: 22.2,
      carbsG: 22.3,
      fatG: 51.4,
      tbsp: 16
    },
    {
      id: 172370,
      name: "Aceite vegetal",
      aliases: [
        "aceite",
        "aceite de cocina",
        "aceite de canola",
        "aceite de ma\xEDz",
        "aceite de soya"
      ],
      unit: "g",
      calories: 884,
      proteinG: 0,
      carbsG: 0,
      fatG: 100,
      cup: 218,
      tbsp: 13.6,
      tsp: 4.5,
      gramsPerMl: 0.921
    },
    {
      id: 171413,
      name: "Aceite de oliva",
      aliases: [],
      unit: "g",
      calories: 884,
      proteinG: 0,
      carbsG: 0,
      fatG: 100,
      cup: 216,
      tbsp: 13.5,
      tsp: 4.5,
      gramsPerMl: 0.913
    },
    {
      id: 171009,
      name: "Mayonesa",
      aliases: [],
      unit: "g",
      calories: 680,
      proteinG: 1,
      carbsG: 0.6,
      fatG: 74.9,
      cup: 220,
      tbsp: 13.8,
      gramsPerMl: 0.93
    },
    {
      id: 169655,
      name: "Az\xFAcar",
      aliases: [
        "az\xFAcar blanca",
        "az\xFAcar refinada",
        "az\xFAcar est\xE1ndar"
      ],
      unit: "g",
      calories: 387,
      proteinG: 0,
      carbsG: 100,
      fatG: 0,
      cup: 200,
      tsp: 4.2,
      gramsPerMl: 0.845
    },
    {
      id: 168833,
      name: "Az\xFAcar morena",
      aliases: [
        "az\xFAcar mascabado"
      ],
      unit: "g",
      calories: 380,
      proteinG: 0.1,
      carbsG: 98.1,
      fatG: 0,
      cup: 145,
      tsp: 3,
      gramsPerMl: 0.613
    },
    {
      id: 169640,
      name: "Miel",
      aliases: [
        "miel de abeja"
      ],
      unit: "g",
      calories: 304,
      proteinG: 0.3,
      carbsG: 82.4,
      fatG: 0,
      cup: 339,
      tbsp: 21,
      gramsPerMl: 1.433
    },
    {
      id: 169641,
      name: "Mermelada",
      aliases: [
        "mermelada de fresa",
        "mermelada de durazno",
        "mermelada de zarzamora"
      ],
      unit: "g",
      calories: 278,
      proteinG: 0.4,
      carbsG: 68.9,
      fatG: 0.1,
      tbsp: 20
    },
    {
      id: 169661,
      name: "Miel de maple",
      aliases: [
        "jarabe de maple"
      ],
      unit: "g",
      calories: 260,
      proteinG: 0,
      carbsG: 67,
      fatG: 0.1,
      cup: 315,
      tbsp: 20,
      gramsPerMl: 1.331
    },
    {
      id: 170273,
      name: "Chocolate amargo",
      aliases: [
        "chocolate oscuro"
      ],
      unit: "g",
      calories: 598,
      proteinG: 7.8,
      carbsG: 45.9,
      fatG: 42.6
    },
    {
      id: 169596,
      name: "Gelatina",
      aliases: [
        "gelatina de agua"
      ],
      unit: "g",
      calories: 60,
      proteinG: 1.2,
      carbsG: 14.2,
      fatG: 0,
      cup: 270,
      gramsPerMl: 1.141
    },
    {
      id: 167575,
      name: "Helado de vainilla",
      aliases: [],
      unit: "g",
      calories: 207,
      proteinG: 3.5,
      carbsG: 23.6,
      fatG: 11,
      cup: 132,
      gramsPerMl: 0.558
    },
    {
      id: 168809,
      name: "Helado de chocolate",
      aliases: [],
      unit: "g",
      calories: 216,
      proteinG: 3.8,
      carbsG: 28.2,
      fatG: 11,
      cup: 132,
      gramsPerMl: 0.558
    },
    {
      id: 2705683,
      name: "Flan",
      aliases: [],
      unit: "g",
      calories: 178,
      proteinG: 5.2,
      carbsG: 28.2,
      fatG: 4.9,
      cup: 260,
      gramsPerMl: 1.099
    },
    {
      id: 167959,
      name: "Palomitas naturales",
      aliases: [
        "palomitas de ma\xEDz naturales"
      ],
      unit: "g",
      calories: 387,
      proteinG: 12.9,
      carbsG: 77.8,
      fatG: 4.5,
      cup: 8,
      gramsPerMl: 0.034
    },
    {
      id: 169677,
      name: "Papas fritas de bolsa",
      aliases: [
        "papitas",
        "papas de bolsa",
        "chips de papa"
      ],
      unit: "g",
      calories: 532,
      proteinG: 6.4,
      carbsG: 53.8,
      fatG: 34,
      piece: 1.3
    },
    {
      id: 174852,
      name: "Refresco de cola",
      aliases: [
        "refresco",
        "coca cola",
        "coca"
      ],
      unit: "ml",
      calories: 43.6,
      proteinG: 0,
      carbsG: 10.8,
      fatG: 0.3,
      piece: 356.4,
      can: 356.4,
      gramsPerMl: 1.038
    },
    {
      id: 175099,
      name: "Refresco de dieta",
      aliases: [
        "refresco light",
        "refresco sin az\xFAcar",
        "coca light",
        "coca cola light",
        "coca zero",
        "coca cola zero"
      ],
      unit: "ml",
      calories: 2,
      proteinG: 0.1,
      carbsG: 0.3,
      fatG: 0,
      piece: 354.7,
      can: 354.7,
      gramsPerMl: 1.001
    },
    {
      id: 169098,
      name: "Jugo de naranja",
      aliases: [
        "jugo de naranja natural"
      ],
      unit: "ml",
      calories: 47.2,
      proteinG: 0.7,
      carbsG: 10.9,
      fatG: 0.2,
      gramsPerMl: 1.048
    },
    {
      id: 171890,
      name: "Caf\xE9 negro",
      aliases: [
        "caf\xE9",
        "caf\xE9 americano"
      ],
      unit: "ml",
      calories: 1,
      proteinG: 0.1,
      carbsG: 0,
      fatG: 0,
      gramsPerMl: 1.001
    },
    {
      id: 173227,
      name: "T\xE9",
      aliases: [
        "t\xE9 negro",
        "t\xE9 verde",
        "t\xE9 de manzanilla",
        "t\xE9 de hierbas"
      ],
      unit: "ml",
      calories: 1,
      proteinG: 0,
      carbsG: 0.3,
      fatG: 0,
      gramsPerMl: 1.001
    },
    {
      id: 173647,
      name: "Agua",
      aliases: [
        "agua natural",
        "agua simple",
        "agua purificada"
      ],
      unit: "ml",
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      gramsPerMl: 1.001
    },
    {
      id: 168746,
      name: "Cerveza",
      aliases: [
        "chela"
      ],
      unit: "ml",
      calories: 43.2,
      proteinG: 0.5,
      carbsG: 3.6,
      fatG: 0,
      piece: 354.5,
      can: 354.5,
      gramsPerMl: 1.004
    },
    {
      id: 168749,
      name: "Cerveza light",
      aliases: [
        "chela light",
        "cerveza ligera"
      ],
      unit: "ml",
      calories: 28.9,
      proteinG: 0.2,
      carbsG: 1.6,
      fatG: 0,
      piece: 354.9,
      can: 354.9,
      gramsPerMl: 0.998
    },
    {
      id: 173190,
      name: "Vino tinto",
      aliases: [],
      unit: "ml",
      calories: 84.5,
      proteinG: 0.1,
      carbsG: 2.6,
      fatG: 0,
      piece: 147.9,
      gramsPerMl: 0.994
    },
    {
      id: 174837,
      name: "Vino blanco",
      aliases: [],
      unit: "ml",
      calories: 81.5,
      proteinG: 0.1,
      carbsG: 2.6,
      fatG: 0,
      piece: 147.9,
      gramsPerMl: 0.994
    },
    {
      id: 174815,
      name: "Tequila",
      aliases: [
        "mezcal",
        "ron",
        "vodka",
        "whisky",
        "ginebra"
      ],
      unit: "ml",
      calories: 217.1,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      piece: 44.7,
      gramsPerMl: 0.94
    },
    {
      id: 2710602,
      name: "Agua de horchata",
      aliases: [
        "horchata"
      ],
      unit: "ml",
      calories: 92.2,
      proteinG: 1.1,
      carbsG: 21.4,
      fatG: 0.1,
      gramsPerMl: 1.048
    },
    {
      id: 2710607,
      name: "Atole",
      aliases: [
        "atole de masa",
        "atole de ma\xEDz"
      ],
      unit: "ml",
      calories: 90.1,
      proteinG: 1.8,
      carbsG: 17.1,
      fatG: 1.6,
      gramsPerMl: 1.048
    },
    {
      id: 2710605,
      name: "Atole de avena",
      aliases: [],
      unit: "ml",
      calories: 87,
      proteinG: 1.8,
      carbsG: 16.2,
      fatG: 1.7,
      gramsPerMl: 1.048
    },
    {
      id: 2710608,
      name: "Champurrado",
      aliases: [
        "atole de chocolate"
      ],
      unit: "ml",
      calories: 108,
      proteinG: 1.9,
      carbsG: 21.3,
      fatG: 1.9,
      gramsPerMl: 1.048
    },
    {
      id: 173210,
      name: "Bebida energ\xE9tica",
      aliases: [
        "red bull"
      ],
      unit: "ml",
      calories: 44.7,
      proteinG: 0.5,
      carbsG: 10.6,
      fatG: 0,
      piece: 248.4,
      can: 248.4,
      gramsPerMl: 1.039
    },
    {
      id: 2708570,
      name: "Tamal",
      aliases: [
        "tamal de pollo",
        "tamal de cerdo",
        "tamal de puerco"
      ],
      unit: "g",
      calories: 174,
      proteinG: 7.4,
      carbsG: 15.8,
      fatG: 9,
      piece: 140
    },
    {
      id: 2706463,
      name: "Ceviche de pescado",
      aliases: [
        "ceviche"
      ],
      unit: "g",
      calories: 63,
      proteinG: 10.5,
      carbsG: 3.6,
      fatG: 0.8,
      cup: 250,
      gramsPerMl: 1.057
    }
  ]
};

// ../src/data/food/usdaFoods.ts
var USDA_FOODS = usdaFoods_default.foods;

// stubs/data.ts
var state = {
  today: "2026-10-21",
  photoItems: [],
  offerManual: false,
  frequent: [],
  mine: [],
  saved: [],
  /** Every day a screen asked logs for, in order. */
  foodDays: [],
  days: [],
  /** Calls to the saved-food actions, in order. */
  customFoodCalls: [],
  watch: null,
  lastResult: null,
  /** Calls to the Health Connect card's actions, in order. */
  healthCalls: []
};
function useHealthConnect() {
  return {
    availability: "AVAILABLE",
    grantedKinds: ["WEIGHT", "ENERGY_ACTIVE"],
    watch: state.watch,
    state: { lastImportedAt: null, lastError: null },
    lastResult: state.lastResult,
    busy: false,
    connect: async () => {
      state.healthCalls.push("connect");
    },
    connectWatch: async () => {
      state.healthCalls.push("connectWatch");
    },
    importNow: async () => {
      state.healthCalls.push("importNow");
    },
    openSettings: () => {
      state.healthCalls.push("openSettings");
    }
  };
}
function useStepsCheck() {
  return { result: null, busy: false, run: async () => {
  } };
}
function useCaloriesCheck() {
  return { result: null, busy: false, run: async () => {
  } };
}
function useToday() {
  return state.today;
}
function useFoodHistory() {
  return {
    frequent: state.frequent,
    known: state.frequent,
    mine: state.mine,
    plates: /* @__PURE__ */ new Map(),
    table: USDA_FOODS
  };
}
function useFoodPhoto() {
  return {
    photo: null,
    items: state.photoItems,
    summary: null,
    local: false,
    analyzing: false,
    error: null,
    errorDetail: null,
    offerManual: state.offerManual,
    isConfigured: true,
    takePhoto: async () => {
    },
    pickPhoto: async () => {
    },
    analyze: async () => null,
    reset: () => {
    }
  };
}
function useFoodLogs(day) {
  state.foodDays.push(toIsoDate(day));
  return {
    logs: [],
    totals: summarizeDay([]),
    addFood: async (draft) => {
      state.saved.push(draft);
    },
    editFood: async () => {
    },
    removeFood: async () => {
    }
  };
}
function useCustomFoods() {
  return {
    foods: state.mine,
    loading: false,
    addCustomFood: async (draft) => {
      state.customFoodCalls.push(["add", draft]);
      return { ...draft, foodId: "nuevo", profileId: "p1", createdAt: 0, updatedAt: 0 };
    },
    editCustomFood: async (foodId, draft) => {
      state.customFoodCalls.push(["edit", foodId, draft]);
      return { ...draft, foodId, profileId: "p1", createdAt: 0, updatedAt: 0 };
    },
    removeCustomFood: async (foodId) => {
      state.customFoodCalls.push(["remove", foodId]);
    }
  };
}
function useAppData() {
  return {
    customFoods: {
      getById: async (foodId) => state.mine.find((food) => food.foodId === foodId) ?? null
    }
  };
}
function useCalorieBudget() {
  return { budget: null, steps: null, syncedAt: null };
}
function useDailyHistory() {
  return state.days;
}
function useMeasurements() {
  return { measurements: [], loading: false };
}

// ../src/app/(tabs)/food.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function FoodScreen() {
  const router2 = useRouter();
  const insets = useSafeAreaInsets();
  const todayKey = useToday();
  const params2 = useLocalSearchParams();
  const opened = params2.day && isValidIsoDate(params2.day) && params2.day < todayKey ? params2.day : null;
  const [pickedDay, setPickedDay] = (0, import_react5.useState)(null);
  const dayParam = opened ?? pickedDay ?? todayKey;
  const day = fromIsoDate(dayParam);
  const { logs, totals } = useFoodLogs(day);
  const openAddFood = (meal) => router2.push({ pathname: "/food/add", params: { day: dayParam, meal: meal ?? "" } });
  const isToday = dayParam === todayKey;
  const pickDay = (key) => {
    setPickedDay(key);
    if (params2.day) router2.setParams({ day: void 0 });
  };
  const shiftDay = (deltaDays) => {
    if (deltaDays > 0 && isToday) return;
    const next = new Date(day);
    next.setDate(next.getDate() + deltaDays);
    const key = localDayKey(next.getTime());
    pickDay(key >= todayKey ? null : key);
  };
  const { budget, steps, syncedAt } = useCalorieBudget(dayParam, totals.calories);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(View, { style: styles7.screen, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    ScrollView,
    {
      contentContainerStyle: [
        styles7.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl }
      ],
      showsVerticalScrollIndicator: false,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(View, { style: styles7.dayBar, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Pressable,
            {
              accessibilityRole: "button",
              accessibilityLabel: "D\xEDa anterior",
              onPress: () => shiftDay(-1),
              style: styles7.dayArrow,
              children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Ionicons, { name: "chevron-back", size: 20, color: colors.textSecondary })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(View, { style: styles7.dayCenter, children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.dayLabel, children: isToday ? "Hoy" : formatLongDate(day.getTime()) }),
            !isToday && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Pressable, { accessibilityRole: "button", onPress: () => pickDay(null), hitSlop: 8, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.todayLink, children: "Volver a hoy" }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Pressable,
            {
              accessibilityRole: "button",
              accessibilityLabel: "D\xEDa siguiente",
              onPress: () => shiftDay(1),
              disabled: isToday,
              style: [styles7.dayArrow, isToday && styles7.dayArrowDisabled],
              children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Ionicons, { name: "chevron-forward", size: 20, color: colors.textSecondary })
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(Card, { children: [
          budget ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            CalorieBudgetView,
            {
              budget,
              steps,
              isToday,
              syncedAt
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.totalLabel, children: "Consumido" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(View, { style: styles7.totalRow, children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.totalValue, children: formatKcal(totals.calories) }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.totalUnit, children: "kcal" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.balanceCaption, children: "Registra tu peso para calcular tu meta de calor\xEDas del d\xEDa" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(View, { style: styles7.divider }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MacroBreakdown, { totals })
        ] }),
        MEAL_ORDER.map((meal) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          MealSection,
          {
            meal,
            logs: logs.filter((log) => log.mealType === meal),
            onSelect: (logId) => router2.push(`/food/${logId}`),
            onAdd: () => openAddFood(meal)
          },
          meal
        ))
      ]
    }
  ) });
}
function describePortion(log) {
  const pieces = piecesOf(log);
  if (pieces != null) return formatPieces(pieces);
  if (log.quantity == null) return null;
  return `${Math.round(log.quantity)} ${UNIT_LABELS[log.quantityUnit]}`;
}
function MealSection({
  meal,
  logs,
  onSelect,
  onAdd
}) {
  const subtotal = logs.reduce((sum, log) => sum + wholeKcal(log.calories), 0);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
    Card,
    {
      title: MEAL_LABELS[meal],
      subtitle: logs.length > 0 ? `${formatKcal(subtotal)} kcal` : "Sin registrar",
      right: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Pressable,
        {
          accessibilityRole: "button",
          accessibilityLabel: `Agregar a ${MEAL_LABELS[meal]}`,
          onPress: onAdd,
          hitSlop: 12,
          style: ({ pressed }) => [styles7.mealAdd, pressed && styles7.entryPressed],
          children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Ionicons, { name: "add", size: 26, color: colors.accent })
        }
      ),
      children: logs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.mealEmpty, children: "Nada en este tiempo de comida." }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(View, { style: styles7.entries, children: logs.map((log) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
        Pressable,
        {
          accessibilityRole: "button",
          accessibilityLabel: `Editar ${log.foodName}`,
          onPress: () => onSelect(log.logId),
          style: ({ pressed }) => [styles7.entry, pressed && styles7.entryPressed],
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(View, { style: styles7.entryText, children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.entryName, numberOfLines: 1, children: log.foodName }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.entryMeta, numberOfLines: 1, children: [log.brand, describePortion(log)].filter(Boolean).join(" \xB7 ") || "Entrada manual" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Text, { style: styles7.entryKcal, children: formatKcal(log.calories) }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Ionicons, { name: "chevron-forward", size: 15, color: colors.textMuted })
          ]
        },
        log.logId
      )) })
    }
  );
}
var styles7 = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg
  },
  dayBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  dayArrow: {
    padding: spacing.sm
  },
  dayArrowDisabled: {
    opacity: 0.3
  },
  dayCenter: {
    alignItems: "center",
    gap: 2
  },
  dayLabel: {
    ...typography.title,
    color: colors.textPrimary
  },
  todayLink: {
    ...typography.caption,
    color: colors.accent,
    fontWeight: "600"
  },
  totalLabel: {
    ...typography.label,
    color: colors.textSecondary
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm
  },
  totalValue: {
    ...typography.display,
    color: colors.textPrimary
  },
  totalUnit: {
    ...typography.heading,
    color: colors.textMuted
  },
  balanceCaption: {
    ...typography.caption,
    color: colors.textMuted
  },
  mealAdd: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  mealEmpty: {
    ...typography.caption,
    color: colors.textMuted
  },
  entries: {
    gap: spacing.md
  },
  entry: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md
  },
  entryPressed: {
    opacity: 0.6
  },
  entryText: {
    flex: 1,
    gap: 1
  },
  entryName: {
    ...typography.body,
    color: colors.textPrimary
  },
  entryMeta: {
    ...typography.caption,
    color: colors.textMuted
  },
  entryKcal: {
    ...typography.label,
    color: colors.textPrimary
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.md
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.lg
  }
});

// ../src/app/(tabs)/history.tsx
var import_react6 = require("react");

// ../src/domain/entities/measurement.ts
var COMPOSITION_WINDOW_MS = 10 * 60 * 1e3;
var METRICS = {
  weightKg: {
    key: "weightKg",
    label: "Peso",
    shortLabel: "Peso",
    unit: "kg",
    precision: 1,
    lowerIsBetter: true
  },
  fatMassKg: {
    key: "fatMassKg",
    label: "Masa grasa",
    shortLabel: "Grasa kg",
    unit: "kg",
    precision: 1,
    lowerIsBetter: true
  },
  leanMassKg: {
    key: "leanMassKg",
    label: "Masa magra",
    shortLabel: "Magra",
    unit: "kg",
    precision: 1,
    lowerIsBetter: false
  },
  bodyFatPct: {
    key: "bodyFatPct",
    label: "Grasa corporal",
    shortLabel: "Grasa %",
    unit: "%",
    precision: 1,
    lowerIsBetter: true
  },
  skeletalMuscleKg: {
    key: "skeletalMuscleKg",
    label: "M\xFAsculo esquel\xE9tico",
    shortLabel: "M\xFAsculo",
    unit: "kg",
    precision: 1,
    lowerIsBetter: false
  },
  bodyWaterKg: {
    key: "bodyWaterKg",
    label: "Agua corporal",
    shortLabel: "Agua",
    unit: "kg",
    precision: 1,
    lowerIsBetter: false
  },
  bmi: {
    key: "bmi",
    label: "IMC",
    shortLabel: "IMC",
    unit: "",
    precision: 1,
    lowerIsBetter: true
  }
};
function fatMassOf(measurement) {
  if (measurement.fatMassKg != null) return measurement.fatMassKg;
  if (measurement.bodyFatPct == null) return null;
  return measurement.weightKg * (measurement.bodyFatPct / 100);
}
function leanMassOf(measurement) {
  const fat = fatMassOf(measurement);
  return fat == null ? null : measurement.weightKg - fat;
}
function bodyFatPctOf(measurement) {
  if (measurement.bodyFatPct != null) return measurement.bodyFatPct;
  if (measurement.fatMassKg == null || !(measurement.weightKg > 0)) return null;
  return measurement.fatMassKg / measurement.weightKg * 100;
}
function metricValue(measurement, key, heightCm = null) {
  const value = key === "leanMassKg" ? leanMassOf(measurement) : key === "fatMassKg" ? fatMassOf(measurement) : key === "bodyFatPct" ? bodyFatPctOf(measurement) : key === "bmi" ? heightCm != null && heightCm > 0 ? measurement.weightKg / (heightCm / 100) ** 2 : null : measurement[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function formatMetric(value, key) {
  if (value == null || !Number.isFinite(value)) return "\u2014";
  return value.toFixed(METRICS[key].precision);
}

// ../src/presentation/components/DayRow.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
var UNRATED_LABEL = {
  NO_FOOD: "Sin registro",
  NO_EXPENDITURE: "Sin gasto"
};
function burnedLine(summary) {
  const { burnedKcal, burnedSource, basalKcal, activeKcal, inProgress } = summary;
  if (burnedKcal == null) return null;
  if (burnedSource === "USUAL") return `~${formatKcal(burnedKcal)} gasto usual: el reloj no report\xF3 actividad`;
  const verb = inProgress ? "Llevas gastadas" : "Gastaste";
  return basalKcal != null && activeKcal != null ? `${verb} ${formatKcal(burnedKcal)}: reposo ${formatKcal(basalKcal)} + actividad ${formatKcal(activeKcal)}` : `${verb} ${formatKcal(burnedKcal)}`;
}
function DayRow({ summary, onPress }) {
  const { rating, unratedReason, intakeKcal, targetKcal, balanceKcal, inProgress } = summary;
  const burned = burnedLine(summary);
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
    Pressable,
    {
      accessibilityRole: "button",
      accessibilityHint: "Abre lo que registraste ese d\xEDa",
      onPress,
      style: ({ pressed }) => [styles8.row, pressed && styles8.rowPressed],
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(View, { style: styles8.main, children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Text, { style: styles8.day, children: [
            relativeDayLabel(fromIsoDate(summary.day).getTime()),
            inProgress ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Text, { style: styles8.inProgress, children: " \xB7 en curso" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Text, { style: styles8.meta, children: targetKcal != null ? `Comiste ${formatKcal(intakeKcal)} de ${formatKcal(targetKcal)} kcal` : `Comiste ${formatKcal(intakeKcal)} kcal` }),
          burned && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Text, { style: styles8.detail, children: burned }),
          balanceKcal != null && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Text, { style: styles8.detail, children: `${formatSigned(balanceKcal, 0)} kcal contra lo gastado` }),
          summary.steps != null && summary.steps > 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(View, { style: styles8.steps, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Ionicons, { name: "footsteps-outline", size: 13, color: colors.textMuted }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Text, { style: styles8.detail, children: `${summary.steps.toLocaleString("es-MX")} pasos` })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(RatingTag, { rating, emptyLabel: unratedReason ? UNRATED_LABEL[unratedReason] : "\u2014" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Ionicons, { name: "chevron-forward", size: 16, color: colors.textMuted })
      ]
    }
  );
}
var styles8 = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg
  },
  rowPressed: {
    opacity: 0.7
  },
  main: {
    flex: 1,
    gap: 2
  },
  day: {
    ...typography.heading,
    color: colors.textPrimary
  },
  inProgress: {
    ...typography.caption,
    color: colors.textMuted
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary
  },
  detail: {
    ...typography.caption,
    color: colors.textMuted
  },
  steps: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  }
});

// ../src/presentation/components/Button.tsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  loading = false,
  style
}) {
  const isInactive = disabled || loading;
  const tint = variantStyles[variant].label.color;
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
    Pressable,
    {
      accessibilityRole: "button",
      accessibilityState: { disabled: isInactive, busy: loading },
      onPress,
      disabled: isInactive,
      style: ({ pressed }) => [
        styles9.base,
        variantStyles[variant].container,
        pressed && !isInactive && styles9.pressed,
        isInactive && styles9.disabled,
        style
      ],
      children: loading ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ActivityIndicator, { color: tint, size: "small" }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        icon && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Ionicons, { name: icon, size: 19, color: tint, style: styles9.icon }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Text, { style: [styles9.label, variantStyles[variant].label], children: label })
      ] })
    }
  );
}
var variantStyles = {
  primary: {
    container: { backgroundColor: colors.accent },
    label: { color: colors.textInverse }
  },
  secondary: {
    container: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border
    },
    label: { color: colors.textPrimary }
  },
  danger: {
    container: { backgroundColor: colors.dangerSoft },
    label: { color: colors.danger }
  }
};
var styles9 = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg
  },
  icon: {
    marginRight: spacing.sm
  },
  label: {
    ...typography.heading
  },
  pressed: {
    opacity: 0.85
  },
  disabled: {
    opacity: 0.45
  }
});

// ../src/presentation/components/EmptyState.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function EmptyState({
  icon = "analytics-outline",
  title,
  message,
  actionLabel,
  onAction
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(View, { style: styles10.container, children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(View, { style: styles10.iconCircle, children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Ionicons, { name: icon, size: 26, color: colors.accent }) }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Text, { style: styles10.title, children: title }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Text, { style: styles10.message, children: message }),
    actionLabel && onAction && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { label: actionLabel, onPress: onAction, style: styles10.action })
  ] });
}
var styles10 = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
    textAlign: "center"
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center"
  },
  action: {
    marginTop: spacing.md,
    alignSelf: "stretch"
  }
});

// ../src/presentation/components/SegmentedControl.tsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function SegmentedControl({
  options,
  value,
  onChange,
  scrollable = false
}) {
  const segments = options.map((option) => {
    const selected = option.value === value;
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      Pressable,
      {
        accessibilityRole: "tab",
        accessibilityState: { selected },
        onPress: () => onChange(option.value),
        style: [
          styles11.segment,
          scrollable ? styles11.segmentAuto : styles11.segmentFlex,
          selected && styles11.segmentSelected
        ],
        children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Text, { style: [styles11.label, selected && styles11.labelSelected], numberOfLines: 1, children: option.label })
      },
      option.value
    );
  });
  if (scrollable) {
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      ScrollView,
      {
        horizontal: true,
        showsHorizontalScrollIndicator: false,
        contentContainerStyle: styles11.track,
        children: segments
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(View, { style: styles11.track, children: segments });
}
var styles11 = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    padding: 3,
    gap: 3
  },
  segment: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center"
  },
  segmentFlex: {
    flex: 1
  },
  segmentAuto: {
    minWidth: 72
  },
  segmentSelected: {
    backgroundColor: colors.accent
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary
  },
  labelSelected: {
    color: colors.textInverse,
    fontWeight: "700"
  }
});

// ../src/app/(tabs)/history.tsx
var import_jsx_runtime12 = require("react/jsx-runtime");
function HistoryScreen() {
  const router2 = useRouter();
  const insets = useSafeAreaInsets();
  const { measurements, loading } = useMeasurements();
  const days = useDailyHistory(60);
  const [view, setView] = (0, import_react6.useState)("measurements");
  const header = /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
    SegmentedControl,
    {
      options: [
        { value: "measurements", label: "Peso" },
        { value: "days", label: "Alimentos" }
      ],
      value: view,
      onChange: setView
    }
  );
  const listProps = {
    style: styles12.list,
    contentContainerStyle: [styles12.content, { paddingBottom: insets.bottom + spacing.xxl }],
    ItemSeparatorComponent: Separator,
    ListHeaderComponent: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(View, { style: styles12.header, children: header })
  };
  if (view === "days") {
    return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      FlatList,
      {
        ...listProps,
        data: days,
        keyExtractor: (item) => item.day,
        ListEmptyComponent: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          EmptyState,
          {
            icon: "calendar-outline",
            title: "Sin comida registrada",
            message: "Cada d\xEDa que registres comida aparecer\xE1 aqu\xED con su calificaci\xF3n y tus pasos."
          }
        ),
        renderItem: ({ item }) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          DayRow,
          {
            summary: item,
            onPress: () => router2.navigate({ pathname: "/food", params: { day: item.day } })
          }
        )
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
    FlatList,
    {
      ...listProps,
      data: measurements,
      keyExtractor: (item) => item.measurementId,
      ListEmptyComponent: loading ? null : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
        EmptyState,
        {
          icon: "list-outline",
          title: "Historial vac\xEDo",
          message: "Cada medici\xF3n que registres aparecer\xE1 aqu\xED, con su variaci\xF3n respecto a la anterior.",
          actionLabel: "Registrar medici\xF3n",
          onAction: () => router2.push("/measurement/new")
        }
      ),
      renderItem: ({ item, index }) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
        MeasurementRow,
        {
          measurement: item,
          previous: measurements[index + 1] ?? null,
          onPress: () => router2.push(`/measurement/${item.measurementId}`)
        }
      )
    }
  );
}
function Separator() {
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(View, { style: styles12.separator });
}
function MeasurementRow({ measurement, previous, onPress }) {
  const delta = previous ? measurement.weightKg - previous.weightKg : null;
  const fatKg = metricValue(measurement, "fatMassKg");
  const fatPct = metricValue(measurement, "bodyFatPct");
  const leanKg = metricValue(measurement, "leanMassKg");
  const chips = [
    fatKg != null ? `Grasa ${formatMetric(fatKg, "fatMassKg")} kg${fatPct != null ? ` \xB7 ${formatMetric(fatPct, "bodyFatPct")}%` : ""}` : null,
    leanKg != null ? `Magra ${formatMetric(leanKg, "leanMassKg")} kg` : null,
    measurement.skeletalMuscleKg != null ? `M\xFAsculo ${formatMetric(measurement.skeletalMuscleKg, "skeletalMuscleKg")} kg` : null,
    measurement.bodyWaterKg != null ? `Agua ${formatMetric(measurement.bodyWaterKg, "bodyWaterKg")} kg` : null
  ].filter((chip) => chip !== null);
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
    Pressable,
    {
      accessibilityRole: "button",
      onPress,
      style: ({ pressed }) => [styles12.row, pressed && styles12.rowPressed],
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(View, { style: styles12.rowMain, children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(View, { style: styles12.rowHeader, children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: styles12.dayLabel, children: relativeDayLabel(measurement.recordedAt) }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(View, { style: styles12.weightBlock, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: styles12.weight, children: formatMetric(measurement.weightKg, "weightKg") }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: styles12.weightUnit, children: METRICS.weightKg.unit })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(View, { style: styles12.metaRow, children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: styles12.timestamp, children: formatDateTime(measurement.recordedAt) }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(SourceTag, { source: measurement.source })
          ] }),
          chips.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(View, { style: styles12.chips, children: chips.map((chip) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(View, { style: styles12.chip, children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: styles12.chipText, children: chip }) }, chip)) }),
          measurement.notes ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: styles12.notes, numberOfLines: 2, children: measurement.notes }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(View, { style: styles12.rowTrailing, children: [
          delta != null && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Text, { style: [styles12.delta, deltaColor[changeSentiment(delta, true)]], children: formatSigned(delta, 1) }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Ionicons, { name: "chevron-forward", size: 16, color: colors.textMuted })
        ] })
      ]
    }
  );
}
function SourceTag({ source }) {
  const imported = source === "HEALTH_CONNECT";
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(View, { style: [styles12.source, imported ? styles12.sourceImported : styles12.sourceManual], children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Ionicons,
      {
        name: imported ? "watch-outline" : "create-outline",
        size: 11,
        color: imported ? colors.accentStrong : colors.textSecondary
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Text,
      {
        style: [
          styles12.sourceText,
          { color: imported ? colors.accentStrong : colors.textSecondary }
        ],
        children: imported ? "Reloj" : "App"
      }
    )
  ] });
}
var deltaColor = StyleSheet.create({
  neutral: { color: colors.textMuted },
  positive: { color: colors.success },
  negative: { color: colors.danger }
});
var styles12 = StyleSheet.create({
  list: {
    backgroundColor: colors.background
  },
  content: {
    padding: spacing.lg
  },
  separator: {
    height: spacing.md
  },
  header: {
    marginBottom: spacing.lg
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg
  },
  rowPressed: {
    opacity: 0.7
  },
  rowMain: {
    flex: 1,
    gap: spacing.xs
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm
  },
  dayLabel: {
    ...typography.heading,
    color: colors.textPrimary
  },
  weightBlock: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3
  },
  weight: {
    ...typography.heading,
    color: colors.textPrimary
  },
  weightUnit: {
    ...typography.caption,
    color: colors.textMuted
  },
  timestamp: {
    ...typography.caption,
    color: colors.textMuted
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  source: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1
  },
  sourceImported: {
    backgroundColor: colors.accentSoft
  },
  sourceManual: {
    backgroundColor: colors.surfaceAlt
  },
  sourceText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: "600"
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    marginTop: spacing.xs
  },
  chip: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary
  },
  notes: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: "italic",
    marginTop: spacing.xs
  },
  rowTrailing: {
    alignItems: "flex-end",
    gap: spacing.xs
  },
  delta: {
    ...typography.label
  }
});

// ../src/app/food/add.tsx
var import_react9 = require("react");

// ../src/domain/food/recognition.ts
function totalCalories(items) {
  return items.reduce((sum, item) => sum + wholeKcal(item.calories), 0);
}
function withQuantity(item, quantity, base = item) {
  if (base.quantity == null || !(base.quantity > 0)) return { ...item, quantity };
  const factor = quantity == null ? 1 : quantity / base.quantity;
  const scale = (value) => value == null ? null : value * factor;
  return {
    ...item,
    quantity,
    calories: base.calories * factor,
    proteinG: scale(base.proteinG),
    carbsG: scale(base.carbsG),
    fatG: scale(base.fatG)
  };
}

// ../src/domain/food/text.ts
function plainText(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// ../src/domain/food/library.ts
var MEASURE_WORDS = wordMap({
  g: ["g", "gr", "grs", "gramo", "gramos"],
  kg: ["kg", "kilo", "kilos", "kilogramo", "kilogramos"],
  oz: ["oz", "onza", "onzas"],
  lb: ["lb", "lbs", "libra", "libras"],
  ml: ["ml", "cc", "mililitro", "mililitros"],
  l: ["l", "lt", "lts", "litro", "litros"],
  cup: ["taza", "tazas"],
  tbsp: ["cucharada", "cucharadas", "cda", "cdas"],
  tsp: ["cucharadita", "cucharaditas", "cdta", "cdtas", "cdita", "cditas"],
  piece: ["pieza", "piezas", "pza", "pzas", "pz", "unidad", "unidades"],
  slice: ["rebanada", "rebanadas", "reb", "rodaja", "rodajas"],
  can: ["lata", "latas"],
  glass: ["vaso", "vasos"],
  drink: ["copa", "copas", "caballito", "caballitos", "shot", "shots"]
});
var SIZE_WORDS = wordMap({
  chico: ["chico", "chica", "chicos", "chicas", "pequeno", "pequena", "pequenos", "pequenas"],
  mediano: ["mediano", "mediana", "medianos", "medianas"],
  grande: ["grande", "grandes"]
});
var FRACTION_WORDS = /* @__PURE__ */ new Map([
  ["cuarto", 1 / 4],
  ["cuartos", 1 / 4],
  ["tercio", 1 / 3],
  ["tercios", 1 / 3]
]);
var MAX_TABLE_MATCHES = 6;
function searchLibrary(table, query) {
  const typed = plainText(query).split(" ").filter(Boolean);
  if (typed.length === 0) return [];
  return table.filter(
    (food) => [food.name, ...food.aliases].some((name) => {
      const words = plainText(name).split(" ");
      return typed.every((start) => words.some((word) => word.startsWith(start)));
    })
  ).slice(0, MAX_TABLE_MATCHES);
}
function searchCustomFoods(foods, query) {
  const typed = plainText(query).split(" ").filter(Boolean);
  if (typed.length === 0) return [];
  return foods.filter((food) => {
    const words = plainText(`${food.name} ${food.brand ?? ""}`).split(" ");
    return typed.every((start) => words.some((word) => word.startsWith(start)));
  });
}
function fromCustomFood(food) {
  return {
    name: food.name,
    quantity: food.quantity,
    unit: food.unit,
    gramsPerPiece: food.gramsPerPiece,
    calories: food.calories,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    source: "mine"
  };
}
function fromLibrary(food) {
  return tableItem(food, food.piece ?? 100, food.piece);
}
function fromPast(food) {
  return {
    name: food.foodName,
    quantity: food.quantity,
    unit: food.quantityUnit,
    gramsPerPiece: food.gramsPerPiece,
    calories: food.calories,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    source: "history"
  };
}
function tableItem(food, amount, piece) {
  const quantity = round(amount);
  const share = quantity / 100;
  return {
    name: food.name,
    quantity,
    unit: food.unit,
    gramsPerPiece: food.unit === "g" ? piece ?? null : null,
    calories: food.calories * share,
    proteinG: food.proteinG * share,
    carbsG: food.carbsG * share,
    fatG: food.fatG * share,
    source: "table"
  };
}
function round(value) {
  return Math.round(value * 10) / 10;
}
function wordMap(groups) {
  const map = /* @__PURE__ */ new Map();
  for (const [value, words] of Object.entries(groups)) {
    for (const word of words) map.set(word, value);
  }
  return map;
}

// ../src/domain/usecases/frequentFoods.ts
var FREQUENT_WINDOW_DAYS = 30;
var FREQUENT_MIN_DAYS = 3;
var MAX_MATCHES = 6;
function searchFoods(foods, query) {
  const typed = plainText(query).split(" ").filter(Boolean);
  if (typed.length === 0) return [];
  return foods.filter((food) => {
    const words = food.key.split(/[ |]/);
    return typed.every((start) => words.some((word) => word.startsWith(start)));
  }).slice(0, MAX_MATCHES);
}

// ../src/presentation/components/PortionField.tsx
var import_react8 = require("react");

// ../src/presentation/components/TextField.tsx
var import_react7 = require("react");
var import_jsx_runtime13 = require("react/jsx-runtime");
function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  unit,
  hint,
  error,
  optional = false,
  multiline = false,
  autoCapitalize = "sentences",
  style
}) {
  const [focused, setFocused] = (0, import_react7.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(View, { style: [styles13.container, style], children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(View, { style: styles13.labelRow, children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Text, { style: styles13.label, children: label }),
      optional && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Text, { style: styles13.optional, children: "Opcional" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
      View,
      {
        style: [
          styles13.inputRow,
          focused && styles13.inputRowFocused,
          error ? styles13.inputRowError : null,
          multiline && styles13.inputRowMultiline
        ],
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            TextInput,
            {
              style: [styles13.input, multiline && styles13.inputMultiline],
              value,
              onChangeText,
              placeholder,
              placeholderTextColor: colors.textMuted,
              keyboardType,
              onFocus: () => setFocused(true),
              onBlur: () => setFocused(false),
              multiline,
              autoCapitalize
            }
          ),
          unit && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Text, { style: styles13.unit, children: unit })
        ]
      }
    ),
    (error || hint) && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Text, { style: error ? styles13.error : styles13.hint, children: error ?? hint })
  ] });
}
var styles13 = StyleSheet.create({
  container: {
    gap: spacing.xs + 2
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  label: {
    ...typography.label,
    color: colors.textSecondary
  },
  optional: {
    ...typography.caption,
    color: colors.textMuted
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 50
  },
  inputRowMultiline: {
    alignItems: "flex-start",
    paddingVertical: spacing.md,
    minHeight: 92
  },
  inputRowFocused: {
    borderColor: colors.accent
  },
  inputRowError: {
    borderColor: colors.danger
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.sm
  },
  inputMultiline: {
    paddingVertical: 0,
    textAlignVertical: "top"
  },
  unit: {
    ...typography.label,
    color: colors.textMuted
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted
  },
  error: {
    ...typography.caption,
    color: colors.danger
  }
});

// ../src/presentation/components/PortionField.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
var QUICK = {
  g: [30, 50, 100, 150, 200, 250],
  ml: [100, 200, 250, 330, 500, 1e3]
};
var QUICK_PIECES = [1, 2, 3, 4, 6];
function PortionField({
  amount,
  unit,
  gramsPerPiece,
  onChange,
  hint
}) {
  const countable = gramsPerPiece != null && gramsPerPiece > 0;
  const [mode, setMode] = (0, import_react8.useState)(countable ? "pieces" : "weight");
  const unitLabel = UNIT_LABELS[unit];
  const showPieces = countable && mode === "pieces";
  const pieces = countable && amount != null ? amount / gramsPerPiece : null;
  const [text, setText] = (0, import_react8.useState)(() => {
    const initial = countable ? pieces : amount;
    return initial != null ? trim(initial) : "";
  });
  const apply = (next, asPieces) => {
    setText(next);
    const parsed = parseDecimal(next);
    if (parsed == null) {
      onChange(null);
      return;
    }
    onChange(asPieces && countable ? parsed * gramsPerPiece : parsed);
  };
  const switchMode = (next) => {
    setMode(next);
    const asPieces = next === "pieces";
    const shown = asPieces ? amount != null ? amount / gramsPerPiece : null : amount;
    setText(shown != null ? trim(shown) : "");
  };
  const quick = showPieces ? QUICK_PIECES : QUICK[unit];
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(View, { style: styles14.container, children: [
    countable && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      SegmentedControl,
      {
        options: [
          { value: "pieces", label: "Piezas" },
          { value: "weight", label: unitLabel === "ml" ? "Mililitros" : "Gramos" }
        ],
        value: mode,
        onChange: switchMode
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      TextField,
      {
        label: "Cantidad",
        value: text,
        onChangeText: (next) => apply(next, showPieces),
        keyboardType: "decimal-pad",
        unit: showPieces ? "pz" : unitLabel,
        hint: showPieces ? `Una pieza pesa ${Math.round(gramsPerPiece)} ${unitLabel}` + (amount != null ? ` \xB7 ${Math.round(amount)} ${unitLabel} en total` : "") : hint
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(View, { style: styles14.quick, children: quick.map((value) => {
      const selected = showPieces ? pieces != null && Math.abs(pieces - value) < 0.01 : amount === value;
      return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Pressable,
        {
          accessibilityRole: "button",
          onPress: () => apply(String(value), showPieces),
          style: ({ pressed }) => [
            styles14.chip,
            selected && styles14.chipSelected,
            pressed && styles14.chipPressed
          ],
          children: /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Text, { style: [styles14.chipText, selected && styles14.chipTextSelected], children: [
            value,
            " ",
            showPieces ? value === 1 ? "pieza" : "pz" : unitLabel
          ] })
        },
        value
      );
    }) })
  ] });
}
function trim(value) {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}
var styles14 = StyleSheet.create({
  container: {
    gap: spacing.md
  },
  quick: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  chipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent
  },
  chipPressed: {
    opacity: 0.7
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary
  },
  chipTextSelected: {
    color: colors.accentStrong,
    fontWeight: "700"
  }
});

// ../src/app/food/add.tsx
var import_jsx_runtime15 = require("react/jsx-runtime");
var SOURCE_LABELS = {
  mine: "Mis alimentos",
  plate: "Igual que la \xFAltima vez",
  history: "De tu historial",
  table: "Tabla USDA"
};
var MINE_SEARCH_FROM = 6;
function AddFoodScreen() {
  const router2 = useRouter();
  const params2 = useLocalSearchParams();
  const day = (0, import_react9.useMemo)(() => fromIsoDate(params2.day ?? ""), [params2.day]);
  const [meal, setMeal] = (0, import_react9.useState)(
    () => MEAL_ORDER.includes(params2.meal) ? params2.meal : "BREAKFAST"
  );
  const [hint, setHint] = (0, import_react9.useState)(params2.description ?? "");
  const [saving, setSaving] = (0, import_react9.useState)(false);
  const history2 = useFoodHistory();
  const { frequent, known, mine, table } = history2;
  const {
    photo,
    items,
    summary,
    local,
    analyzing,
    error,
    errorDetail,
    offerManual,
    isConfigured,
    takePhoto,
    pickPhoto,
    analyze
  } = useFoodPhoto(history2);
  const { addFood } = useFoodLogs(day);
  const [query, setQuery] = (0, import_react9.useState)("");
  const mineMatches = (0, import_react9.useMemo)(() => searchCustomFoods(mine, query), [mine, query]);
  const matches = (0, import_react9.useMemo)(() => searchFoods(known, query), [known, query]);
  const tableMatches = (0, import_react9.useMemo)(() => searchLibrary(table, query), [table, query]);
  const [mineQuery, setMineQuery] = (0, import_react9.useState)("");
  const mineShown = (0, import_react9.useMemo)(
    () => mineQuery.trim() ? searchCustomFoods(mine, mineQuery) : mine,
    [mine, mineQuery]
  );
  const [edited, setEdited] = (0, import_react9.useState)(null);
  const shown = edited ?? items;
  const estimate = shown.filter((item) => !item.picked);
  const inList = new Set(shown.map((item) => item.pickKey));
  const [generation, setGeneration] = (0, import_react9.useState)(0);
  const runAnalysis = async (options) => {
    setEdited(shown.filter((item) => item.picked));
    setGeneration((current) => current + 1);
    const found = await analyze(hint, options);
    const fresh = found ?? (options?.gemini ? estimate : []);
    setEdited((current) => [...fresh, ...current ?? []]);
    setGeneration((current) => current + 1);
  };
  const addManual = () => {
    setEdited([
      ...shown,
      {
        name: hint.trim(),
        quantity: null,
        unit: "g",
        gramsPerPiece: null,
        calories: 0,
        proteinG: null,
        carbsG: null,
        fatG: null,
        picked: true,
        manual: true
      }
    ]);
  };
  const addFromTable = (food) => {
    setEdited([...shown, { ...fromLibrary(food), picked: true, pickKey: `table:${food.id}` }]);
  };
  const addPast = (food) => {
    setEdited([
      ...shown,
      { ...fromPast(food), brand: food.brand, picked: true, pickKey: `past:${food.key}` }
    ]);
  };
  const addMine = (food) => {
    setEdited([
      ...shown,
      { ...fromCustomFood(food), brand: food.brand, picked: true, pickKey: `mine:${food.foodId}` }
    ]);
  };
  const patch = (index, changes) => {
    setEdited(shown.map((item, position) => position === index ? { ...item, ...changes } : item));
  };
  const changeQuantity = (index, item, quantity) => {
    const base = baseOf(item);
    patch(index, { ...base ? withQuantity(item, quantity, base) : { ...item, quantity }, base });
  };
  const removeItem = (index) => {
    setEdited(shown.filter((_, position) => position !== index));
    setGeneration((current) => current + 1);
  };
  const unnamed = shown.some((item) => item.name.trim().length === 0);
  const save = async () => {
    if (shown.length === 0 || unnamed) return;
    setSaving(true);
    try {
      const timestamp = timestampForDay(day, meal, Date.now());
      for (const item of shown) {
        await addFood({
          timestamp,
          mealType: meal,
          foodName: item.name.trim(),
          brand: item.brand ?? null,
          quantity: item.quantity,
          quantityUnit: item.unit,
          gramsPerPiece: item.gramsPerPiece,
          calories: item.calories,
          proteinG: item.proteinG,
          carbsG: item.carbsG,
          fatG: item.fatG,
          sourceType: item.manual || item.source ? "MANUAL" : "AI_VISION",
          externalId: null,
          // Every item from the same plate keeps the photo and the description.
          photoUri: photo?.uri ?? null,
          description: hint.trim() || summary
        });
      }
      router2.dismissTo("/food");
    } finally {
      setSaving(false);
    }
  };
  if (!isConfigured) {
    return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.notice, children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Ionicons, { name: "key-outline", size: 26, color: colors.accent }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.noticeTitle, children: "Falta la API key de Gemini" }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.noticeText, children: "Crea una gratis en aistudio.google.com con tu cuenta de Google y agr\xE9gala como GEMINI_API_KEY en el archivo .env. Los pasos est\xE1n en docs/gemini-setup.md." }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Button, { label: "Volver", variant: "secondary", onPress: () => router2.back() })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
    ScrollView,
    {
      style: styles15.screen,
      contentContainerStyle: styles15.content,
      keyboardShouldPersistTaps: "handled",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          SegmentedControl,
          {
            options: MEAL_ORDER.map((value) => ({ value, label: MEAL_LABELS[value] })),
            value: meal,
            onChange: setMeal
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          TextField,
          {
            label: "\xBFQu\xE9 comiste y c\xF3mo lo preparaste?",
            value: hint,
            onChangeText: setHint,
            placeholder: "2 huevos estrellados con 1 cucharada de aceite, 2 tortillas\u2026",
            multiline: true,
            hint: "Puedes describirlo sin foto. Lo que m\xE1s mejora la estimaci\xF3n es decir cu\xE1nto: piezas, cucharadas o gramos."
          }
        ),
        photo ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Image, { source: { uri: photo.uri }, style: styles15.preview, contentFit: "cover" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.pickRow, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            Button,
            {
              label: photo ? "Otra foto" : "C\xE1mara",
              variant: "secondary",
              icon: "camera-outline",
              onPress: () => void takePhoto(),
              style: styles15.grow
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            Button,
            {
              label: "Galer\xEDa",
              variant: "secondary",
              icon: "images-outline",
              onPress: () => void pickPhoto(),
              style: styles15.grow
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          Button,
          {
            label: analyzing ? "Estimando\u2026" : items.length > 0 ? "Estimar otra vez" : "Estimar",
            icon: "sparkles-outline",
            onPress: () => void runAnalysis(),
            loading: analyzing,
            disabled: !photo && hint.trim().length === 0
          }
        ),
        error && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.error, children: error }),
        error && errorDetail && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.errorDetail, children: `Lo que respondi\xF3 cada modelo: ${errorDetail}` }),
        offerManual && !analyzing && /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.favorites, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionTitle, children: "Agr\xE9galo sin Gemini" }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionHint, children: "Busca en Mis alimentos, en lo que ya registraste o en la tabla de alimentos, o escribe t\xFA las calor\xEDas." })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            TextField,
            {
              label: "Buscar en Mis alimentos, tu historial y la tabla",
              value: query,
              onChangeText: setQuery,
              placeholder: "Tortilla, pl\xE1tano, caf\xE9 con leche\u2026"
            }
          ),
          mineMatches.map((food) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            MineRow,
            {
              food,
              added: inList.has(`mine:${food.foodId}`),
              onPress: () => addMine(food)
            },
            food.foodId
          )),
          matches.map((food) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            FoodRow,
            {
              food,
              added: inList.has(`past:${food.key}`),
              onPress: () => addPast(food)
            },
            food.key
          )),
          tableMatches.map((food) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            TableRow,
            {
              food,
              added: inList.has(`table:${food.id}`),
              onPress: () => addFromTable(food)
            },
            food.id
          )),
          query.trim().length > 0 && mineMatches.length === 0 && matches.length === 0 && tableMatches.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionHint, children: "Nada con ese nombre en Mis alimentos, tu historial ni la tabla." }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            Button,
            {
              label: "Escribir a mano",
              variant: "secondary",
              icon: "create-outline",
              onPress: addManual
            }
          )
        ] }),
        summary && estimate.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          Card,
          {
            title: "Lo que reconoci\xF3",
            subtitle: `${formatKcal(totalCalories(estimate))} kcal en total`,
            children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.summary, children: summary })
          }
        ),
        local && /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
          Card,
          {
            title: "Sin usar Gemini",
            subtitle: estimate.length > 0 ? `${formatKcal(totalCalories(estimate))} kcal en total` : void 0,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.summary, children: localNote(estimate) }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                Button,
                {
                  label: "Estimar con Gemini",
                  variant: "secondary",
                  icon: "sparkles-outline",
                  onPress: () => void runAnalysis({ gemini: true }),
                  style: styles15.localButton
                }
              )
            ]
          }
        ),
        shown.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
          Card,
          {
            title: item.name.trim() || "Sin nombre",
            subtitle: item.manual ? "Escrito a mano" : item.source ? SOURCE_LABELS[item.source] : void 0,
            right: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
              Pressable,
              {
                accessibilityRole: "button",
                accessibilityLabel: `Quitar ${item.name}`,
                onPress: () => removeItem(index),
                style: styles15.remove,
                children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Ionicons, { name: "close", size: 16, color: colors.danger })
              }
            ),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                TextField,
                {
                  label: "Nombre",
                  value: item.name,
                  onChangeText: (text) => patch(index, { name: text })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(View, { style: styles15.portion, children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                PortionField,
                {
                  amount: item.quantity,
                  unit: item.unit,
                  gramsPerPiece: item.gramsPerPiece,
                  onChange: (quantity) => changeQuantity(index, item, quantity)
                }
              ) }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(View, { style: styles15.row, children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                TextField,
                {
                  style: styles15.grow,
                  label: "Calor\xEDas",
                  value: item.manual && item.calories === 0 ? "" : String(wholeKcal(item.calories)),
                  onChangeText: (text) => patch(index, { calories: parseDecimal(text) ?? 0, base: void 0 }),
                  keyboardType: "decimal-pad",
                  unit: "kcal",
                  hint: caloriesHint(item)
                }
              ) }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.row, children: [
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                  MacroField,
                  {
                    label: "Prote\xEDna",
                    value: item.proteinG,
                    onChange: (value) => patch(index, { proteinG: value, base: void 0 })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                  MacroField,
                  {
                    label: "Carbos",
                    value: item.carbsG,
                    onChange: (value) => patch(index, { carbsG: value, base: void 0 })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                  MacroField,
                  {
                    label: "Grasa",
                    value: item.fatG,
                    onChange: (value) => patch(index, { fatG: value, base: void 0 })
                  }
                )
              ] })
            ]
          },
          `${generation}-${index}`
        )),
        shown.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          Button,
          {
            label: `Guardar ${shown.length} ${shown.length === 1 ? "alimento" : "alimentos"} \xB7 ${formatKcal(totalCalories(shown))} kcal`,
            onPress: save,
            loading: saving,
            disabled: unnamed
          }
        ),
        (mine.length > 0 || shown.length === 0) && /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.favorites, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.sectionHeader, children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.grow, children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionTitle, children: "Mis alimentos" }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionHint, children: mine.length > 0 ? "Con los datos de su etiqueta. T\xF3calo para agregarlo a la lista y ajustar la cantidad." : "Guarda los datos de la etiqueta de lo que comes seguido para agregarlo con un toque." })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
              Pressable,
              {
                accessibilityRole: "button",
                accessibilityLabel: "Nuevo alimento en Mis alimentos",
                onPress: () => router2.push("/my-foods/new"),
                hitSlop: 8,
                children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionLink, children: "Nuevo" })
              }
            )
          ] }),
          mine.length > MINE_SEARCH_FROM && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            TextField,
            {
              label: "Buscar en Mis alimentos",
              value: mineQuery,
              onChangeText: setMineQuery,
              placeholder: "Nombre o marca"
            }
          ),
          mineShown.map((food) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            MineRow,
            {
              food,
              added: inList.has(`mine:${food.foodId}`),
              onPress: () => addMine(food)
            },
            food.foodId
          )),
          mineQuery.trim().length > 0 && mineShown.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionHint, children: "Nada con ese nombre en Mis alimentos." })
        ] }),
        (frequent.length > 0 || shown.length === 0) && /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.favorites, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionTitle, children: "Frecuentes" }),
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.sectionHint, children: frequent.length > 0 ? `Lo que registraste en ${FREQUENT_MIN_DAYS} d\xEDas distintos o m\xE1s de los \xFAltimos ${FREQUENT_WINDOW_DAYS}. T\xF3calo para agregarlo a la lista y ajustar la cantidad.` : `Aqu\xED aparecer\xE1 lo que registres en ${FREQUENT_MIN_DAYS} d\xEDas distintos o m\xE1s de los \xFAltimos ${FREQUENT_WINDOW_DAYS}.` })
          ] }),
          frequent.map((food) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            FoodRow,
            {
              food,
              added: inList.has(`past:${food.key}`),
              onPress: () => addPast(food)
            },
            food.key
          ))
        ] })
      ]
    }
  );
}
function baseOf(item) {
  if (item.base !== void 0) return item.base;
  const { quantity, calories, proteinG, carbsG, fatG } = item;
  return quantity != null && quantity > 0 ? { quantity, calories, proteinG, carbsG, fatG } : null;
}
function caloriesHint(item) {
  const base = baseOf(item);
  if (base && base.quantity && base.calories > 0) {
    const per100 = formatKcal(base.calories / base.quantity * 100);
    return `${per100} kcal por 100 ${UNIT_LABELS[item.unit]}; cambian solas con la cantidad`;
  }
  if (base) return "Se ajustan solas al cambiar la cantidad";
  return item.manual ? "De toda la porci\xF3n" : "No se guard\xF3 la porci\xF3n, as\xED que no cambian con la cantidad";
}
function localNote(estimate) {
  if (estimate.length === 0) {
    return "Quitaste lo que encontr\xF3; Gemini puede estimar lo que escribiste.";
  }
  if (estimate.some((item) => item.source === "plate")) {
    return "Ya hab\xEDas escrito exactamente esto; son los alimentos que guardaste esa vez.";
  }
  return "Todo lo que escribiste est\xE1 en Mis alimentos, tu historial o la tabla del USDA. Revisa las cantidades antes de guardar.";
}
function FoodRow({ food, ...row }) {
  const days = `${food.days} ${food.days === 1 ? "d\xEDa" : "d\xEDas"}`;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
    PickRow,
    {
      ...row,
      title: food.foodName,
      detail: food.quantity != null ? `${Math.round(food.quantity)} ${UNIT_LABELS[food.quantityUnit]} \xB7 ${days}` : days,
      calories: food.calories
    }
  );
}
function MineRow({ food, ...row }) {
  const portion = formatPortion(food.quantity, food.unit, food.gramsPerPiece);
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
    PickRow,
    {
      ...row,
      title: food.name,
      detail: food.brand ? `${portion} \xB7 ${food.brand}` : portion,
      calories: food.calories
    }
  );
}
function TableRow({ food, ...row }) {
  const portion = fromLibrary(food);
  const amount = `${Math.round(portion.quantity ?? 0)} ${UNIT_LABELS[food.unit]}`;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
    PickRow,
    {
      ...row,
      title: food.name,
      detail: `${portion.gramsPerPiece ? `1 pieza, ${amount}` : amount} \xB7 Tabla USDA`,
      calories: portion.calories
    }
  );
}
function PickRow({
  title,
  detail,
  calories,
  added,
  onPress
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
    Pressable,
    {
      accessibilityRole: "button",
      accessibilityLabel: added ? `${title}, ya est\xE1 en la lista` : `Agregar ${title}`,
      accessibilityState: { disabled: added },
      disabled: added,
      onPress,
      style: ({ pressed }) => [styles15.favorite, pressed && styles15.favoritePressed],
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(View, { style: styles15.favoriteText, children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.favoriteTitle, numberOfLines: 1, children: title }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.favoriteSubtitle, children: added ? `${detail} \xB7 En la lista` : detail })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Text, { style: styles15.favoriteCalories, children: `${formatKcal(calories)} kcal` }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          Ionicons,
          {
            name: added ? "checkmark-circle" : "add-circle-outline",
            size: 20,
            color: colors.accent
          }
        )
      ]
    }
  );
}
function MacroField({
  label,
  value,
  onChange
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
    TextField,
    {
      style: styles15.grow,
      label,
      value: value != null ? String(Math.round(value)) : "",
      onChangeText: (text) => onChange(parseDecimal(text)),
      keyboardType: "decimal-pad",
      unit: "g"
    }
  );
}
var styles15 = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg
  },
  preview: {
    width: "100%",
    height: 220,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt
  },
  placeholder: {
    width: "100%",
    height: 220,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm
  },
  placeholderText: {
    ...typography.body,
    color: colors.textMuted
  },
  pickRow: {
    flexDirection: "row",
    gap: spacing.md
  },
  row: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.md
  },
  grow: {
    flex: 1
  },
  portion: {
    marginTop: spacing.md
  },
  summary: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20
  },
  localButton: {
    marginTop: spacing.md
  },
  error: {
    ...typography.body,
    color: colors.danger
  },
  errorDetail: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: -spacing.sm
  },
  remove: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  favorites: {
    gap: spacing.sm
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary
  },
  sectionHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md
  },
  sectionLink: {
    ...typography.label,
    color: colors.accent,
    fontWeight: "600"
  },
  favorite: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md
  },
  favoritePressed: {
    opacity: 0.7
  },
  favoriteText: {
    flex: 1,
    gap: 1
  },
  favoriteTitle: {
    ...typography.body,
    color: colors.textPrimary
  },
  favoriteSubtitle: {
    ...typography.caption,
    color: colors.textMuted
  },
  favoriteCalories: {
    ...typography.caption,
    color: colors.textSecondary
  },
  notice: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background
  },
  noticeTitle: {
    ...typography.heading,
    color: colors.textPrimary
  },
  noticeText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20
  }
});

// ../src/app/my-foods/[id].tsx
var import_react11 = require("react");

// ../src/presentation/components/CustomFoodForm.tsx
var import_react10 = require("react");
var import_jsx_runtime16 = require("react/jsx-runtime");
function initialText(value) {
  return value == null ? "" : String(Math.round(value * 100) / 100);
}
function CustomFoodForm({ initial, submitLabel, onSubmit, onDelete }) {
  const [name, setName] = (0, import_react10.useState)(initial?.name ?? "");
  const [brand, setBrand] = (0, import_react10.useState)(initial?.brand ?? "");
  const [unit, setUnit] = (0, import_react10.useState)(initial?.unit ?? "g");
  const [quantity, setQuantity] = (0, import_react10.useState)(initialText(initial?.quantity ?? 100));
  const [calories, setCalories] = (0, import_react10.useState)(initialText(initial?.calories));
  const [protein, setProtein] = (0, import_react10.useState)(initialText(initial?.proteinG));
  const [carbs, setCarbs] = (0, import_react10.useState)(initialText(initial?.carbsG));
  const [fat, setFat] = (0, import_react10.useState)(initialText(initial?.fatG));
  const [piece, setPiece] = (0, import_react10.useState)(initialText(initial?.gramsPerPiece));
  const [errors, setErrors] = (0, import_react10.useState)({});
  const [submitting, setSubmitting] = (0, import_react10.useState)(false);
  const unitLabel = UNIT_LABELS[unit];
  const portion = parseDecimal(quantity);
  const kcal = parseDecimal(calories);
  const per100 = portion != null && portion > 0 && portion !== 100 && kcal != null && kcal >= 0 ? `Son ${formatKcal(kcal / portion * 100)} kcal por 100 ${unitLabel}` : void 0;
  const handleSubmit = async () => {
    const pieceWeight = unit === "g" ? parseDecimal(piece) : null;
    const typed = { protein, carbs, fat };
    const macros = {
      protein: parseDecimal(protein),
      carbs: parseDecimal(carbs),
      fat: parseDecimal(fat)
    };
    const nextErrors = {};
    if (name.trim() === "") nextErrors.name = "Ponle un nombre para encontrarlo despu\xE9s";
    if (portion == null || portion <= 0) nextErrors.quantity = "Escribe la porci\xF3n de la etiqueta";
    if (kcal == null || kcal < 0) nextErrors.calories = "Escribe las calor\xEDas de esa porci\xF3n";
    for (const field of ["protein", "carbs", "fat"]) {
      const value = macros[field];
      if (typed[field].trim() !== "" && (value == null || value < 0)) {
        nextErrors[field] = "Revisa el n\xFAmero";
      }
    }
    if (unit === "g" && piece.trim() !== "" && (pieceWeight == null || pieceWeight <= 0)) {
      nextErrors.piece = "Debe ser mayor que cero";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || portion == null || kcal == null) return;
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        brand: brand.trim() || null,
        quantity: portion,
        unit,
        gramsPerPiece: pieceWeight != null && pieceWeight > 0 ? pieceWeight : null,
        calories: kcal,
        proteinG: macros.protein,
        carbsG: macros.carbs,
        fatG: macros.fat
      });
    } finally {
      setSubmitting(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
    KeyboardAvoidingView,
    {
      style: styles16.flex,
      behavior: Platform.OS === "ios" ? "padding" : void 0,
      children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
        ScrollView,
        {
          contentContainerStyle: styles16.content,
          keyboardShouldPersistTaps: "handled",
          showsVerticalScrollIndicator: false,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Text, { style: styles16.helper, children: "Copia los datos de la etiqueta. Al agregarlo a una comida, las calor\xEDas y los macros se ajustan a la cantidad que comas." }),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              TextField,
              {
                label: "Nombre",
                value: name,
                onChangeText: setName,
                placeholder: "Yogur griego natural",
                error: errors.name
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              TextField,
              {
                label: "Marca",
                value: brand,
                onChangeText: setBrand,
                placeholder: "La que dice el empaque",
                optional: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(View, { style: styles16.group, children: [
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Text, { style: styles16.label, children: "Se mide en" }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                SegmentedControl,
                {
                  options: [
                    { value: "g", label: "Gramos" },
                    { value: "ml", label: "Mililitros" }
                  ],
                  value: unit,
                  onChange: setUnit
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              TextField,
              {
                label: "Porci\xF3n de la etiqueta",
                value: quantity,
                onChangeText: setQuantity,
                keyboardType: "decimal-pad",
                unit: unitLabel,
                hint: `La que usa la tabla de la etiqueta: 100 ${unitLabel} o una porci\xF3n`,
                error: errors.quantity
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              TextField,
              {
                label: "Calor\xEDas de esa porci\xF3n",
                value: calories,
                onChangeText: setCalories,
                keyboardType: "decimal-pad",
                unit: "kcal",
                hint: per100,
                error: errors.calories
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(View, { style: styles16.group, children: [
              /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(View, { style: styles16.row, children: [
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  TextField,
                  {
                    style: styles16.flex,
                    label: "Prote\xEDna",
                    value: protein,
                    onChangeText: setProtein,
                    keyboardType: "decimal-pad",
                    unit: "g",
                    error: errors.protein
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  TextField,
                  {
                    style: styles16.flex,
                    label: "Carbos",
                    value: carbs,
                    onChangeText: setCarbs,
                    keyboardType: "decimal-pad",
                    unit: "g",
                    error: errors.carbs
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  TextField,
                  {
                    style: styles16.flex,
                    label: "Grasa",
                    value: fat,
                    onChangeText: setFat,
                    keyboardType: "decimal-pad",
                    unit: "g",
                    error: errors.fat
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Text, { style: styles16.hint, children: "De la misma porci\xF3n. Puedes dejarlos vac\xEDos." })
            ] }),
            unit === "g" && /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              TextField,
              {
                label: "Peso de una pieza",
                value: piece,
                onChangeText: setPiece,
                keyboardType: "decimal-pad",
                unit: "g",
                optional: true,
                hint: "Para contarlo por piezas. Si la etiqueta dice 3 galletas (30 g), pon 10.",
                error: errors.piece
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button, { label: submitLabel, onPress: handleSubmit, loading: submitting }),
            onDelete && /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button, { label: "Borrar de Mis alimentos", variant: "danger", onPress: onDelete })
          ]
        }
      )
    }
  );
}
var styles16 = StyleSheet.create({
  flex: {
    flex: 1
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.background
  },
  group: {
    gap: spacing.xs + 2
  },
  row: {
    flexDirection: "row",
    gap: spacing.md
  },
  label: {
    ...typography.label,
    color: colors.textSecondary
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted
  },
  helper: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md
  }
});

// ../src/presentation/utils/dialogs.ts
function confirmAction(title, message, confirmLabel, onConfirm, destructive = false) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}

${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancelar", style: "cancel" },
    { text: confirmLabel, style: destructive ? "destructive" : "default", onPress: onConfirm }
  ]);
}

// ../src/app/my-foods/[id].tsx
var import_jsx_runtime17 = require("react/jsx-runtime");
function EditCustomFoodScreen() {
  const router2 = useRouter();
  const { id } = useLocalSearchParams();
  const { customFoods } = useAppData();
  const { editCustomFood, removeCustomFood } = useCustomFoods();
  const [food, setFood] = (0, import_react11.useState)(null);
  const [loading, setLoading] = (0, import_react11.useState)(true);
  (0, import_react11.useEffect)(() => {
    let cancelled = false;
    customFoods.getById(id).then((found) => {
      if (!cancelled) setFood(found);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [customFoods, id]);
  if (loading) {
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(View, { style: styles17.loading, children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(ActivityIndicator, { size: "large", color: colors.accent }) });
  }
  if (!food) {
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      EmptyState,
      {
        icon: "help-circle-outline",
        title: "Alimento no encontrado",
        message: "Es posible que se haya borrado desde otra pantalla.",
        actionLabel: "Volver",
        onAction: () => router2.back()
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
    CustomFoodForm,
    {
      initial: food,
      submitLabel: "Guardar cambios",
      onSubmit: async (draft) => {
        await editCustomFood(food.foodId, draft);
        router2.back();
      },
      onDelete: () => confirmAction(
        "Borrar alimento",
        `${food.name} dejar\xE1 de aparecer en Mis alimentos. Lo que ya registraste con \xE9l no cambia.`,
        "Borrar",
        () => void removeCustomFood(food.foodId).then(() => router2.back()),
        true
      )
    }
  );
}
var styles17 = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background
  }
});

// ../src/app/my-foods/index.tsx
var import_jsx_runtime18 = require("react/jsx-runtime");
function MyFoodsScreen() {
  const router2 = useRouter();
  const insets = useSafeAreaInsets();
  const { foods, loading } = useCustomFoods();
  if (loading) {
    return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(View, { style: styles18.loading, children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ActivityIndicator, { size: "large", color: colors.accent }) });
  }
  if (foods.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
      EmptyState,
      {
        icon: "nutrition-outline",
        title: "Todav\xEDa no guardas alimentos",
        message: "Guarda lo que comes seguido con los datos de su etiqueta. Despu\xE9s lo agregas con un toque, sin Gemini, y las calor\xEDas se ajustan a la cantidad.",
        actionLabel: "Nuevo alimento",
        onAction: () => router2.push("/my-foods/new")
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    FlatList,
    {
      style: styles18.screen,
      contentContainerStyle: [styles18.content, { paddingBottom: insets.bottom + spacing.xxl }],
      data: foods,
      keyExtractor: (food) => food.foodId,
      ListHeaderComponent: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(View, { style: styles18.header, children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Text, { style: styles18.intro, children: "Aparecen al agregar comida y se encuentran al describirla, antes que tu historial y la tabla del USDA." }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          Button,
          {
            label: "Nuevo alimento",
            icon: "add-outline",
            onPress: () => router2.push("/my-foods/new")
          }
        )
      ] }),
      renderItem: ({ item }) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        FoodRow2,
        {
          food: item,
          onPress: () => router2.push({ pathname: "/my-foods/[id]", params: { id: item.foodId } })
        }
      )
    }
  );
}
function FoodRow2({ food, onPress }) {
  const portion = formatPortion(food.quantity, food.unit, food.gramsPerPiece);
  const macros = [
    food.proteinG != null ? `P ${Math.round(food.proteinG)} g` : null,
    food.carbsG != null ? `C ${Math.round(food.carbsG)} g` : null,
    food.fatG != null ? `G ${Math.round(food.fatG)} g` : null
  ].filter(Boolean);
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
    Pressable,
    {
      accessibilityRole: "button",
      accessibilityHint: "Abre el alimento para editarlo",
      onPress,
      style: ({ pressed }) => [styles18.row, pressed && styles18.rowPressed],
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(View, { style: styles18.rowText, children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Text, { style: styles18.rowTitle, numberOfLines: 1, children: food.name }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Text, { style: styles18.rowDetail, numberOfLines: 1, children: food.brand ? `${portion} \xB7 ${food.brand}` : portion }),
          macros.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Text, { style: styles18.rowDetail, children: macros.join(" \xB7 ") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Text, { style: styles18.rowCalories, children: `${formatKcal(food.calories)} kcal` }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Ionicons, { name: "chevron-forward", size: 16, color: colors.textMuted })
      ]
    }
  );
}
var styles18 = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    padding: spacing.lg,
    gap: spacing.sm
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm
  },
  intro: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md
  },
  rowPressed: {
    opacity: 0.7
  },
  rowText: {
    flex: 1,
    gap: 1
  },
  rowTitle: {
    ...typography.body,
    color: colors.textPrimary
  },
  rowDetail: {
    ...typography.caption,
    color: colors.textMuted
  },
  rowCalories: {
    ...typography.caption,
    color: colors.textSecondary
  }
});

// ../src/app/my-foods/new.tsx
var import_jsx_runtime19 = require("react/jsx-runtime");
function NewCustomFoodScreen() {
  const router2 = useRouter();
  const { addCustomFood } = useCustomFoods();
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
    CustomFoodForm,
    {
      submitLabel: "Guardar alimento",
      onSubmit: async (draft) => {
        await addCustomFood(draft);
        router2.back();
      }
    }
  );
}

// ../src/domain/usecases/calorieBudget.ts
var MS_PER_DAY = 864e5;
var KCAL_PER_KG_FAT = 7700;
var GAIN_SURPLUS_KCAL = 250;
var DEFAULT_DEFICIT_PCT = 20;
var MIN_DEFICIT_PCT = 5;
var MAX_DEFICIT_PCT = 25;
function minimumIntakeKcal(gender) {
  return gender === "MALE" ? 1500 : 1200;
}
function intakeFloorKcal(gender, basalKcal) {
  return Math.max(minimumIntakeKcal(gender), basalKcal);
}
function maxSafeDeficitPct(usualBurnKcal, floorKcal) {
  if (!(usualBurnKcal > 0)) return 0;
  const byFloor = (1 - floorKcal / usualBurnKcal) * 100;
  return Math.max(0, Math.min(MAX_DEFICIT_PCT, byFloor));
}
function daysBetween(fromDay, toDay) {
  const from = (/* @__PURE__ */ new Date(`${fromDay}T12:00:00`)).getTime();
  const to = (/* @__PURE__ */ new Date(`${toDay}T12:00:00`)).getTime();
  return Math.round((to - from) / MS_PER_DAY);
}
function addDays(day, days) {
  return localDayKey((/* @__PURE__ */ new Date(`${day}T12:00:00`)).getTime() + days * MS_PER_DAY);
}
function planDeficit(input) {
  const { usualBurnKcal, kgToLose, today } = input;
  const floorKcal = intakeFloorKcal(input.gender, input.basalKcal);
  const maxSafePct = maxSafeDeficitPct(usualBurnKcal, floorKcal);
  let requiredPct = null;
  if (input.goalDate && kgToLose != null && kgToLose > 0 && usualBurnKcal > 0) {
    const days = Math.max(1, daysBetween(today, input.goalDate));
    requiredPct = kgToLose * KCAL_PER_KG_FAT / days / usualBurnKcal * 100;
  }
  let wanted;
  let source;
  if (input.fixedPct != null) {
    wanted = input.fixedPct;
    source = "FIXED";
  } else if (requiredPct != null) {
    wanted = Math.max(MIN_DEFICIT_PCT, requiredPct);
    source = "FROM_DATE";
  } else {
    wanted = DEFAULT_DEFICIT_PCT;
    source = "DEFAULT";
  }
  const pct = Math.min(wanted, maxSafePct);
  const kcal = wholeKcal(usualBurnKcal * pct / 100);
  const kgPerWeek = kcal * 7 / KCAL_PER_KG_FAT;
  const etaDay = kgToLose != null && kgToLose > 0 && kcal > 0 ? addDays(today, Math.ceil(kgToLose * KCAL_PER_KG_FAT / kcal)) : null;
  return {
    pct,
    kcal,
    source,
    usualBurnKcal,
    floorKcal,
    floorIsBasal: input.basalKcal >= minimumIntakeKcal(input.gender),
    maxSafePct,
    requiredPct,
    limited: wanted > maxSafePct + 0.01,
    kgPerWeek,
    etaDay
  };
}
function calorieBudget(input) {
  const basalKcal = wholeKcal(input.basalKcal);
  const eatenKcal = wholeKcal(input.eatenKcal);
  const measured = input.entry ? activeOf(input.entry) : null;
  const usual = input.usualActiveKcal == null ? null : wholeKcal(input.usualActiveKcal);
  let activeKcal = 0;
  let activitySource = "NONE";
  if (measured != null) {
    activeKcal = wholeKcal(measured);
    activitySource = "MEASURED";
  } else if (usual != null) {
    activeKcal = usual;
    activitySource = "USUAL";
  }
  const { direction, deficit } = input.plan;
  const burned = basalKcal + activeKcal;
  let adjustmentKcal = 0;
  if (direction === "LOSE" && deficit) adjustmentKcal = -deficit.kcal;
  else if (direction === "GAIN") adjustmentKcal = GAIN_SURPLUS_KCAL;
  const raw = burned + adjustmentKcal;
  const floor = intakeFloorKcal(input.gender, basalKcal);
  const raised = raw < floor;
  const targetKcal = raised ? floor : raw;
  return {
    basalKcal,
    activeKcal,
    activitySource,
    usualActiveKcal: usual,
    adjustmentKcal: raised ? floor - burned : adjustmentKcal,
    direction,
    deficit,
    targetKcal,
    minimumKcal: raised ? floor : null,
    floorIsBasal: basalKcal >= minimumIntakeKcal(input.gender),
    burnedKcal: burned,
    eatenKcal,
    remainingKcal: targetKcal - eatenKcal,
    rating: rateDay({ intakeKcal: eatenKcal, burnedKcal: burned, targetKcal })
  };
}

// ../src/presentation/components/CaloriesCheckView.tsx
var import_react12 = require("react");

// ../src/domain/health/calorieSources.ts
function activityFrom(day, watchActiveKcal = null) {
  const figures = watchActiveKcal == null ? day : { ...day, activeKcal: watchActiveKcal };
  const kcal = activeOf({ day: "", steps: null, intakeKcal: null, ...figures });
  if (kcal == null) return null;
  const fromActive = (figures.activeKcal ?? 0) > 0 || figures.totalKcal == null || figures.basalKcal == null || figures.totalKcal < figures.basalKcal;
  if (!fromActive) return { kcal, source: "TOTAL_MINUS_BASAL" };
  return { kcal, source: watchActiveKcal == null ? "ACTIVE" : "WATCH" };
}

// ../src/domain/health/stepPriority.ts
var STEP_SOURCES = ["WATCH", "SAMSUNG_HEALTH", "GOOGLE_FIT", "OTHER"];
var STEP_SOURCE_LABELS = {
  WATCH: "Reloj (Samsung Health)",
  SAMSUNG_HEALTH: "Samsung Health (tel\xE9fono)",
  GOOGLE_FIT: "Google Fit",
  OTHER: "Otras apps"
};
var SAMSUNG_HEALTH_PACKAGE = "com.sec.android.app.shealth";
var GOOGLE_FIT_PACKAGE = "com.google.android.apps.fitness";
var APP_LABELS = {
  [SAMSUNG_HEALTH_PACKAGE]: "Samsung Health",
  [GOOGLE_FIT_PACKAGE]: "Google Fit",
  "com.google.android.apps.healthdata": "Health Connect",
  "com.fitbit.FitbitMobile": "Fitbit"
};
function appLabel(packageName) {
  return APP_LABELS[packageName] ?? packageName;
}

// ../src/presentation/content/watchStatus.ts
function watchProblemText(status) {
  if (status.access === "NOT_GRANTED") {
    return "Samsung Health todav\xEDa no le da permiso a la app de leer tu actividad.";
  }
  switch (status.problem) {
    case "NOT_LINKED":
      return "Esta versi\xF3n de la app se compil\xF3 sin el SDK de Samsung Health, as\xED que no puede leerlo directo.";
    case "AUTHORIZATION":
      return "Samsung Health no dej\xF3 leer tu actividad. Revisa que su modo desarrollador siga activo.";
    case "PLATFORM":
      return "Samsung Health no est\xE1 listo: \xE1brelo, acepta sus t\xE9rminos o actual\xEDzalo.";
    default:
      return "No se pudo leer Samsung Health.";
  }
}
function canAskWatch(status) {
  if (status.problem === "NOT_LINKED") return false;
  return status.access !== "GRANTED" || !status.bodyComposition;
}
function watchAskLabel(status) {
  if (status.access === "NOT_GRANTED") return "Conectar Samsung Health";
  if (status.access === "GRANTED") return "Permitir m\xFAsculo y agua";
  return "Reintentar con Samsung Health";
}
function compositionText(status) {
  if (status.bodyComposition) return "Directo de Samsung Health, de cada medici\xF3n del reloj.";
  if (status.access === "UNAVAILABLE") {
    return "Se capturan a mano mientras la app no pueda leer Samsung Health.";
  }
  return "Samsung Health todav\xEDa no le da permiso a la app de leer tu composici\xF3n corporal, as\xED que se capturan a mano.";
}

// ../src/presentation/components/CaloriesCheckView.tsx
var import_jsx_runtime20 = require("react/jsx-runtime");
var NO_FIGURES = { activeKcal: null, totalKcal: null, basalKcal: null };
function CaloriesCheckView({ result }) {
  const [day, setDay] = (0, import_react12.useState)("yesterday");
  const check2 = result[day];
  const watchDay = result.watch[day];
  const activity = activityFrom(check2 ?? NO_FIGURES, watchDay?.activeKcal ?? null);
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(View, { style: styles19.container, children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.title, children: `Calor\xEDas por app \xB7 ${formatTime(result.checkedAt)}` }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      SegmentedControl,
      {
        options: [
          { value: "yesterday", label: "Ayer" },
          { value: "today", label: "Hoy" }
        ],
        value: day,
        onChange: setDay
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(WatchRow, { status: result.watch.status, day: watchDay }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(View, { style: styles19.divider }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: "En Health Connect:" }),
    check2 ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(HealthConnectApps, { check: check2 }) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.warning, children: "No se pudieron leer las calor\xEDas de Health Connect. Revisa que los permisos de Calor\xEDas activas y Calor\xEDas totales sigan activos." }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(View, { style: styles19.divider }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      Row,
      {
        label: "Actividad que usa la app",
        value: activity ? formatKcal(activity.kcal) : "sin datos",
        strong: true
      }
    ),
    activity && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: activityNote(activity.source, check2) }),
    activity?.source !== "WATCH" && /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: "El reloj puede marcar m\xE1s: seg\xFAn Samsung, Samsung Health no comparte con Health Connect las calor\xEDas de actividad que el reloj suma en el d\xEDa, solo las de los ejercicios." })
  ] });
}
function WatchRow({ status, day }) {
  if (day?.activeKcal != null) {
    const details = [
      day.totalKcal != null ? `${formatKcal(day.totalKcal)} totales` : null,
      "lo mismo que cuenta el reloj"
    ].filter(Boolean);
    return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(View, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Row, { label: "Samsung Health, directo", value: `${formatKcal(day.activeKcal)} activas` }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: details.join(" \xB7 ") })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(View, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Row, { label: "Samsung Health, directo", value: "sin datos", muted: true }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: status.access === "GRANTED" ? "Samsung Health no tiene actividad de ese d\xEDa." : watchProblemText(status) })
  ] });
}
function HealthConnectApps({ check: check2 }) {
  if (check2.byApp.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: "Ninguna app escribi\xF3 calor\xEDas ese d\xEDa en Health Connect." });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_jsx_runtime20.Fragment, { children: check2.byApp.map((app) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(AppRow, { app }, app.origin)) });
}
function activityNote(source, check2) {
  if (source === "WATCH") {
    return "Es la actividad del d\xEDa que Samsung Health le da al reloj, le\xEDda directo: reemplaza a la de Health Connect.";
  }
  if (source === "TOTAL_MINUS_BASAL") {
    return `Ninguna app escribi\xF3 calor\xEDas activas, as\xED que es el total de Health Connect (${formatKcal(check2?.totalKcal ?? 0)}) menos el gasto en reposo (${formatKcal(check2?.basalKcal ?? 0)}).`;
  }
  const origins = (check2?.activeOrigins ?? []).map(appLabel).join(", ");
  return `Son las calor\xEDas activas que junt\xF3 Health Connect${origins ? ` de ${origins}` : ""}. Si escriben varias apps, sigue el orden de sus propios ajustes, no el de esta app.`;
}
function AppRow({ app }) {
  const details = [
    app.totalKcal > 0 ? `${formatKcal(app.totalKcal)} totales` : null,
    `${app.records} ${app.records === 1 ? "registro" : "registros"}`,
    app.lastEndMs != null ? `hasta ${formatTime(app.lastEndMs)}` : null
  ].filter(Boolean);
  const active = app.activeKcal > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(View, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      Row,
      {
        label: app.origin ? appLabel(app.origin) : "App sin nombre",
        value: active ? `${formatKcal(app.activeKcal)} activas` : "sin activas",
        muted: !active
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: styles19.caption, children: details.join(" \xB7 ") })
  ] });
}
function Row({
  label,
  value,
  strong,
  muted
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(View, { style: styles19.row, children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: [styles19.label, strong && styles19.strong], children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Text, { style: [styles19.value, strong && styles19.strong, muted && styles19.muted], children: value })
  ] });
}
var styles19 = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.background
  },
  title: {
    ...typography.label,
    color: colors.textSecondary
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1
  },
  value: {
    ...typography.body,
    color: colors.textPrimary
  },
  strong: {
    fontWeight: "700"
  },
  muted: {
    color: colors.textMuted
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
    lineHeight: 17
  }
});

// ../src/domain/usecases/linearFit.ts
var MIN_WEIGH_IN_DAYS = 4;
var MIN_WEIGH_IN_SPAN_DAYS = 14;

// ../src/presentation/components/GoalCard.tsx
var import_jsx_runtime21 = require("react/jsx-runtime");
var STATUS_COPY = {
  REACHED: "\xA1Meta alcanzada!",
  ON_TRACK: "Vas en camino",
  MOVING_AWAY: "Te est\xE1s alejando",
  STALLED: "Tendencia plana",
  NEEDS_DATA: "Faltan pesajes"
};
function missingWeighIns({ readingDays, spanDays }) {
  const soFar = readingDays === 1 ? "En el \xFAltimo mes tienes 1 pesaje." : `En el \xFAltimo mes tienes ${readingDays} pesajes, con ${spanDays} ${spanDays === 1 ? "d\xEDa" : "d\xEDas"} entre el primero y el \xFAltimo.`;
  return `${soFar} Para calcular tu ritmo y una fecha hacen falta al menos ${MIN_WEIGH_IN_DAYS}, con ${MIN_WEIGH_IN_SPAN_DAYS / 7} semanas o m\xE1s entre el primero y el \xFAltimo.`;
}
function GoalCard({ projection }) {
  const definition = METRICS[projection.goal.metric];
  const { status, remaining, daysRemaining, etaAt } = projection;
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(Card, { title: "Meta", subtitle: STATUS_COPY[status], children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(View, { style: styles20.headline, children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.current, children: formatMetric(projection.current, projection.goal.metric) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.arrow, children: "\u2192" }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.target, children: formatMetric(projection.goal.target, projection.goal.metric) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.unit, children: definition.unit })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.detail, children: status === "REACHED" ? `Est\xE1s en tu ${definition.label.toLowerCase()} objetivo.` : `Te faltan ${Math.abs(remaining).toFixed(definition.precision)} ${definition.unit}.` }),
    status === "ON_TRACK" && etaAt != null && daysRemaining != null && /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(View, { style: styles20.eta, children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.etaLabel, children: "Al ritmo del \xFAltimo mes llegar\xEDas el" }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.etaValue, children: formatLongDate(etaAt) }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)(Text, { style: styles20.etaCaption, children: [
        "En ",
        daysRemaining,
        " d\xEDas. La proyecci\xF3n es lineal, y el progreso suele frenarse al acercarse, as\xED que t\xF3malo como el mejor caso."
      ] })
    ] }),
    status === "MOVING_AWAY" && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.warning, children: "En el \xFAltimo mes tu tendencia va en direcci\xF3n contraria a la meta, as\xED que no hay fecha que proyectar." }),
    status === "STALLED" && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.warning, children: "En el \xFAltimo mes tu tendencia est\xE1 demasiado plana para extrapolar una fecha." }),
    status === "NEEDS_DATA" && /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(Text, { style: styles20.warning, children: missingWeighIns(projection) })
  ] });
}
var styles20 = StyleSheet.create({
  headline: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm
  },
  current: {
    ...typography.title,
    color: colors.textPrimary
  },
  arrow: {
    ...typography.heading,
    color: colors.textMuted
  },
  target: {
    ...typography.title,
    color: colors.accent
  },
  unit: {
    ...typography.caption,
    color: colors.textMuted
  },
  detail: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs
  },
  eta: {
    marginTop: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2
  },
  etaLabel: {
    ...typography.caption,
    color: colors.textSecondary
  },
  etaValue: {
    ...typography.heading,
    color: colors.accentStrong
  },
  etaCaption: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
    marginTop: spacing.xs
  },
  warning: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
    lineHeight: 17
  }
});

// ../src/domain/health/ports.ts
var HEALTH_RECORD_LABELS = {
  WEIGHT: "Peso",
  BODY_FAT: "Grasa corporal",
  BODY_WATER: "Agua corporal",
  BONE_MASS: "Masa \xF3sea",
  LEAN_MASS: "Masa magra",
  ENERGY_TOTAL: "Calor\xEDas totales",
  ENERGY_ACTIVE: "Calor\xEDas activas",
  BASAL_RATE: "Metabolismo basal",
  STEPS: "Pasos",
  NUTRITION: "Nutrici\xF3n"
};

// ../src/presentation/components/StepsCheckView.tsx
var import_jsx_runtime22 = require("react/jsx-runtime");
var STALE_MS = 60 * 6e4;
function formatSteps(value) {
  return Math.round(value).toLocaleString("es-MX");
}
function StepsCheckView({ result }) {
  const { check: check2, checkedAt } = result;
  if (!check2) {
    return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: styles21.warning, children: "No se pudieron leer los pasos de Health Connect. Revisa que el permiso de Pasos siga activo." });
  }
  const { merged, healthConnectTotal, healthConnectOrigins } = check2;
  const samsungLast = Math.max(
    merged.bySource.WATCH.lastEndMs ?? 0,
    merged.bySource.SAMSUNG_HEALTH.lastEndMs ?? 0
  );
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(View, { style: styles21.container, children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: styles21.title, children: `Pasos de hoy por app \xB7 ${formatTime(checkedAt)}` }),
    STEP_SOURCES.map((source) => /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(SourceRow, { label: STEP_SOURCE_LABELS[source], summary: merged.bySource[source] }, source)),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(View, { style: styles21.divider }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Row2, { label: "Total de la app", value: formatSteps(merged.total), strong: true }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: styles21.caption, children: "Primero el reloj, luego Samsung Health y luego Google Fit: cada app solo suma el tiempo que las anteriores no cubren." }),
    healthConnectTotal != null && /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(import_jsx_runtime22.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Row2, { label: "Health Connect por su cuenta", value: formatSteps(healthConnectTotal) }),
      /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(Text, { style: styles21.caption, children: [
        healthConnectOrigins.length > 0 ? `Cont\xF3: ${healthConnectOrigins.map(appLabel).join(", ")}. ` : "",
        "Sigue el orden de apps de sus propios ajustes, no el de esta app."
      ] })
    ] }),
    samsungLast === 0 ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: styles21.warning, children: "Samsung Health no ha escrito pasos de hoy en Health Connect. En Samsung Health \u2192 Ajustes \u2192 Health Connect revisa que Pasos est\xE9 activado." }) : checkedAt - samsungLast > STALE_MS && /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: styles21.warning, children: `El \xFAltimo registro de Samsung Health es de las ${formatTime(samsungLast)}. Si caminaste despu\xE9s y no aparece, abre Samsung Health para que sincronice.` })
  ] });
}
function SourceRow({ label, summary }) {
  if (summary.records === 0) return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Row2, { label, value: "sin datos", muted: true });
  const details = [
    `${summary.records} ${summary.records === 1 ? "registro" : "registros"}`,
    summary.lastEndMs != null ? `hasta ${formatTime(summary.lastEndMs)}` : null,
    summary.counted !== summary.steps ? `cuentan ${formatSteps(summary.counted)}` : null,
    ...summary.models
  ].filter(Boolean);
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(View, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Row2, { label, value: formatSteps(summary.steps) }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: styles21.caption, children: details.join(" \xB7 ") })
  ] });
}
function Row2({
  label,
  value,
  strong,
  muted
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(View, { style: styles21.row, children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: [styles21.label, strong && styles21.strong], children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Text, { style: [styles21.value, strong && styles21.strong, muted && styles21.muted], children: value })
  ] });
}
var styles21 = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.background
  },
  title: {
    ...typography.label,
    color: colors.textSecondary
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1
  },
  value: {
    ...typography.body,
    color: colors.textPrimary
  },
  strong: {
    fontWeight: "700"
  },
  muted: {
    color: colors.textMuted
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
    lineHeight: 17
  }
});

// ../src/presentation/components/HealthConnectCard.tsx
var import_jsx_runtime23 = require("react/jsx-runtime");
function HealthConnectCard() {
  const {
    availability,
    grantedKinds,
    watch,
    state: state2,
    lastResult,
    busy,
    connect,
    connectWatch,
    importNow,
    openSettings
  } = useHealthConnect();
  const stepsCheck = useStepsCheck();
  const caloriesCheck = useCaloriesCheck();
  if (Platform.OS !== "android") {
    return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Card, { title: "Samsung Health", subtitle: "Solo disponible en Android", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.body, children: "Health Connect es una API de Android. En esta plataforma la captura sigue siendo manual." }) });
  }
  if (availability !== "AVAILABLE") {
    return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Card, { title: "Samsung Health", subtitle: "Health Connect no est\xE1 disponible", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.body, children: availability === "UPDATE_REQUIRED" ? "Health Connect necesita actualizarse desde Play Store." : "Desde Android 14 viene integrado. En versiones anteriores inst\xE1lalo desde Play Store." }) });
  }
  const connected = grantedKinds.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
    Card,
    {
      title: "Samsung Health",
      subtitle: connected ? "Conectado v\xEDa Health Connect" : "Sin conectar",
      children: [
        connected ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(View, { style: styles22.rows, children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.label, children: "Datos que llegan" }),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(View, { style: styles22.chips, children: grantedKinds.map((kind) => /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Chip, { label: HEALTH_RECORD_LABELS[kind] }, kind)) }),
          lastResult && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
            MissingNotice,
            {
              received: lastResult.received,
              fromWatch: watch?.bodyComposition ?? false
            }
          ),
          watch && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(WatchAccess, { status: watch }),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.meta, children: state2.lastImportedAt ? `\xDAltima importaci\xF3n: ${formatDateTime(state2.lastImportedAt)}` : "Todav\xEDa no has importado nada" }),
          lastResult && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.meta, children: lastImportText(lastResult) }),
          state2.lastError && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.error, children: state2.lastError })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.body, children: "Conecta Health Connect para que tu Galaxy Watch llene solo el peso y la grasa, y para leer tus calor\xEDas totales del d\xEDa; despu\xE9s, Samsung Health puede darte directo tu actividad, tu m\xFAsculo y tu agua. Recuerda habilitar los tipos de datos en Samsung Health \u2192 Ajustes \u2192 Health Connect." }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
          Button,
          {
            label: connected ? "Importar ahora" : "Conectar Health Connect",
            onPress: () => void (connected ? importNow() : connect()),
            loading: busy,
            style: styles22.action
          }
        ),
        connected && /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
          watch && canAskWatch(watch) && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
            Button,
            {
              label: watchAskLabel(watch),
              icon: "watch-outline",
              variant: "secondary",
              onPress: () => void connectWatch(),
              loading: busy,
              style: styles22.action
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
            Button,
            {
              label: "Revisar pasos de hoy",
              icon: "footsteps-outline",
              variant: "secondary",
              onPress: () => void stepsCheck.run(),
              loading: stepsCheck.busy,
              style: styles22.action
            }
          ),
          stepsCheck.result && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(StepsCheckView, { result: stepsCheck.result }),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
            Button,
            {
              label: "Revisar calor\xEDas por app",
              icon: "flame-outline",
              variant: "secondary",
              onPress: () => void caloriesCheck.run(),
              loading: caloriesCheck.busy,
              style: styles22.action
            }
          ),
          caloriesCheck.result && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(CaloriesCheckView, { result: caloriesCheck.result })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
          Button,
          {
            label: "Abrir ajustes de Health Connect",
            variant: "secondary",
            onPress: openSettings,
            style: styles22.action
          }
        )
      ]
    }
  );
}
function lastImportText(result) {
  const { measurementsImported, daysImported, watchDays, compositionFilled } = result;
  const activity = watchDays > 0 ? `; la actividad de ${watchDays} ${watchDays === 1 ? "d\xEDa" : "d\xEDas"} vino directo de Samsung Health` : "";
  const composition = compositionFilled > 0 ? ` El m\xFAsculo y el agua de ${compositionFilled} ${compositionFilled === 1 ? "medici\xF3n" : "mediciones"} llegaron de Samsung Health.` : "";
  return `${measurementsImported} mediciones y ${daysImported} d\xEDas de energ\xEDa en la \xFAltima pasada${activity}.${composition}`;
}
function MissingNotice({ received, fromWatch }) {
  const expected = fromWatch ? ["WEIGHT", "BODY_FAT", "ENERGY_TOTAL"] : ["WEIGHT", "BODY_FAT", "BODY_WATER", "ENERGY_TOTAL"];
  const missing = expected.filter((kind) => !received.includes(kind)).map((kind) => HEALTH_RECORD_LABELS[kind]);
  if (fromWatch && missing.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(View, { style: styles22.notice, children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Ionicons, { name: "information-circle-outline", size: 16, color: colors.accent }),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.noticeText, children: fromWatch ? `No lleg\xF3 de Health Connect: ${missing.join(", ")}.` : "El m\xFAsculo esquel\xE9tico se captura a mano: Health Connect no tiene un tipo de registro para ese dato, aunque tu reloj lo mida." + (missing.length > 0 ? ` Tampoco lleg\xF3: ${missing.join(", ")}.` : "") })
  ] });
}
function WatchAccess({ status }) {
  const granted = status.access === "GRANTED";
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(View, { style: styles22.rows, children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.label, children: "Actividad del reloj" }),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: granted ? styles22.meta : styles22.warning, children: granted ? "Directo de Samsung Health, la misma que marca el reloj." : `${watchProblemText(status)} Mientras, sale de Health Connect, que solo trae la de los ejercicios.` }),
    status.problem !== "NOT_LINKED" && /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.label, children: "M\xFAsculo y agua" }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: status.bodyComposition ? styles22.meta : styles22.warning, children: compositionText(status) })
    ] }),
    status.detail && /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.meta, children: `Samsung Health dice: ${status.detail}` })
  ] });
}
function Chip({ label }) {
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(View, { style: styles22.chip, children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Text, { style: styles22.chipText, children: label }) });
}
var styles22 = StyleSheet.create({
  body: {
    ...typography.body,
    color: colors.textSecondary
  },
  rows: {
    gap: spacing.sm
  },
  label: {
    ...typography.label,
    color: colors.textSecondary
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs + 2
  },
  chip: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3
  },
  chipText: {
    ...typography.caption,
    color: colors.success
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted
  },
  error: {
    ...typography.caption,
    color: colors.danger
  },
  warning: {
    ...typography.caption,
    color: colors.warning,
    lineHeight: 17
  },
  notice: {
    flexDirection: "row",
    gap: spacing.sm,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    padding: spacing.md
  },
  noticeText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 17
  },
  action: {
    marginTop: spacing.md
  }
});

// ../src/domain/usecases/energyMetrics.ts
var BMR_METHOD_LABELS = {
  KATCH_MCARDLE: "Katch-McArdle",
  MIFFLIN_ST_JEOR: "Mifflin-St Jeor"
};

// ../src/domain/usecases/observedMaintenance.ts
var OBSERVED_WINDOW_DAYS = 28;
var MIN_LOGGED_DAYS = 14;

// ../src/presentation/components/ObservedMaintenanceView.tsx
var import_jsx_runtime24 = require("react/jsx-runtime");
var WINDOW_WEEKS = OBSERVED_WINDOW_DAYS / 7;
function dayCount(count) {
  return `${count} ${count === 1 ? "d\xEDa" : "d\xEDas"}`;
}
function storesLine(fromStoresKcal) {
  if (fromStoresKcal > 0) {
    return { label: "Sali\xF3 de tus reservas", value: `+${formatKcal(fromStoresKcal)}` };
  }
  if (fromStoresKcal < 0) {
    return { label: "Se guard\xF3 en tus reservas", value: `\u2212${formatKcal(-fromStoresKcal)}` };
  }
  return { label: "Tus reservas", value: "0" };
}
function weightCaption(weeklyChangeKg) {
  const kg = Math.abs(weeklyChangeKg).toFixed(2);
  if (kg === "0.00") return "tu peso casi no se movi\xF3";
  return `tu peso ${weeklyChangeKg < 0 ? "baj\xF3" : "subi\xF3"} ${kg} kg por semana`;
}
var VERDICTS = {
  FITS: "Cae dentro de tu rango, que ya es de \xB110 % o menos: la estimaci\xF3n va bien.",
  UNDER: "Queda abajo de tu rango: la estimaci\xF3n de la app se queda corta.",
  OVER: "Queda arriba de tu rango: la estimaci\xF3n de la app se pasa.",
  UNCLEAR: "Cae dentro de tu rango, pero el rango todav\xEDa es de m\xE1s de \xB110 %, as\xED que a\xFAn no se puede saber si va bien. Se cierra conforme te pesas m\xE1s."
};
function comparison(kcal, estimatedKcal, check2) {
  const difference = kcal - estimatedKcal;
  const pct = Math.round(difference / estimatedKcal * 100);
  const share = pct === 0 ? "menos de 1 %" : `${formatSigned(pct, 0)} %`;
  const figures = difference === 0 ? `Lo mismo que estim\xF3 la app esos d\xEDas (${formatKcal(estimatedKcal)} kcal).` : `Seg\xFAn tu peso gastas ${formatKcal(Math.abs(difference))} kcal ${difference > 0 ? "m\xE1s" : "menos"} de lo que estim\xF3 la app esos d\xEDas (${formatKcal(estimatedKcal)} kcal, ${share}).`;
  return `${figures} ${VERDICTS[check2]}`;
}
function Figures({ observed }) {
  const stores = storesLine(observed.fromStoresKcal);
  const notes = [
    observed.skippedDays > 0 ? `No cuenta ${dayCount(observed.skippedDays)} con menos de la mitad de lo que gastaste: casi siempre falta algo por registrar.` : null,
    "El rango solo cuenta cu\xE1nto var\xEDa tu peso de un d\xEDa a otro: si no registras todo lo que comes, la cifra sale m\xE1s baja. No cambia tu meta."
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(View, { style: styles23.breakdown, children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        BreakdownLine,
        {
          label: "Comiste en promedio",
          caption: `${dayCount(observed.loggedDays)} con comida en las \xFAltimas ${WINDOW_WEEKS} semanas`,
          value: formatKcal(observed.intakeKcal)
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        BreakdownLine,
        {
          label: stores.label,
          caption: weightCaption(observed.weeklyChangeKg),
          value: stores.value
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(View, { style: styles23.divider }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(
        BreakdownLine,
        {
          label: "Tu mantenimiento",
          caption: `entre ${formatKcal(observed.lowKcal)} y ${formatKcal(observed.highKcal)}, con 95 % de confianza`,
          value: `${formatKcal(observed.kcal)} kcal`,
          strong: true
        }
      )
    ] }),
    observed.estimatedKcal != null && observed.estimateCheck != null && /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Text, { style: styles23.detail, children: comparison(observed.kcal, observed.estimatedKcal, observed.estimateCheck) }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Text, { style: styles23.hint, children: notes.filter(Boolean).join(" ") })
  ] });
}
function Missing({ observed }) {
  const skipped = observed.skippedDays > 0 ? `; no ${observed.skippedDays === 1 ? "cuenta" : "cuentan"} ${dayCount(observed.skippedDays)} con menos de la mitad de lo que gastaste` : "";
  const needs = [
    observed.loggedDays < MIN_LOGGED_DAYS ? `Tu comida registrada ${MIN_LOGGED_DAYS} d\xEDas de las \xFAltimas ${WINDOW_WEEKS} semanas: llevas ${observed.loggedDays}${skipped}.` : null,
    observed.weighInDays < MIN_WEIGH_IN_DAYS ? `Pesarte al menos ${MIN_WEIGH_IN_DAYS} d\xEDas en ese tiempo: llevas ${observed.weighInDays}.` : null,
    observed.weighInDays > 1 && observed.weighInSpanDays < MIN_WEIGH_IN_SPAN_DAYS ? `${MIN_WEIGH_IN_SPAN_DAYS / 7} semanas o m\xE1s entre tu primer y tu \xFAltimo pesaje: van ${dayCount(observed.weighInSpanDays)}.` : null
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(import_jsx_runtime24.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Text, { style: styles23.detail, children: "Con tu peso y lo que registras, la app calcula cu\xE1nto gastas de verdad. Le falta:" }),
    needs.map(
      (need) => need ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Text, { style: styles23.need, children: `\u2022 ${need}` }, need) : null
    )
  ] });
}
function ObservedMaintenanceView({ observed }) {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(View, { style: styles23.section, children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Text, { style: styles23.title, children: "Mantenimiento seg\xFAn tu peso" }),
    observed.status === "READY" ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Figures, { observed }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Missing, { observed })
  ] });
}
var styles23 = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border
  },
  title: {
    ...typography.label,
    color: colors.textSecondary
  },
  breakdown: {
    gap: spacing.sm,
    marginTop: spacing.md
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border
  },
  detail: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.md,
    lineHeight: 17
  },
  need: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 17
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs
  }
});

// ../src/presentation/components/MetabolismCard.tsx
var import_jsx_runtime25 = require("react/jsx-runtime");
function MetabolismCard({ latest, budget, steps, syncedAt, observed }) {
  const usesLeanMass = leanMassOf(latest) != null;
  return /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(Card, { title: "Calor\xEDas de hoy", subtitle: "Tu meta seg\xFAn lo que gastas y hacia d\xF3nde vas", children: [
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(CalorieBudgetView, { budget, steps, isToday: true, syncedAt }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Text, { style: styles24.note, children: usesLeanMass ? `El gasto en reposo usa ${BMR_METHOD_LABELS.KATCH_MCARDLE}, con tu masa magra medida: m\xE1s fiel que estimarlo solo con peso y estatura.` : `El gasto en reposo usa ${BMR_METHOD_LABELS.MIFFLIN_ST_JEOR} (peso, estatura, edad y sexo). Con una medici\xF3n de grasa corporal se vuelve m\xE1s preciso.` }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(ObservedMaintenanceView, { observed })
  ] });
}
var styles24 = StyleSheet.create({
  note: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
    lineHeight: 17
  }
});

// ui.test.tsx
var import_jsx_runtime26 = require("react/jsx-runtime");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
var passed = 0;
var failed = 0;
function check(name, ok, detail) {
  if (ok) passed += 1;
  else {
    failed += 1;
    console.log(`FALLA: ${name}`, detail === void 0 ? "" : JSON.stringify(detail));
  }
}
function render(element) {
  let renderer;
  (0, import_react_test_renderer.act)(() => {
    renderer = (0, import_react_test_renderer.create)(element);
  });
  return renderer;
}
var textOf = (node) => node.children.map((child) => typeof child === "string" ? child : textOf(child)).join("");
var fields = (root, label) => root.findAll(
  (node) => typeof node.type === "function" && node.props.label === label && typeof node.props.onChangeText === "function"
);
function type(field, text) {
  (0, import_react_test_renderer.act)(() => {
    field.props.onChangeText(text);
  });
}
function press(node) {
  (0, import_react_test_renderer.act)(() => {
    node.props.onPress();
  });
}
var pressables = (root) => root.findAll((node) => node.type === "Pressable");
var byLabel = (root, label) => pressables(root).filter((node) => node.props.accessibilityLabel === label);
var byText = (root, text) => pressables(root).filter((node) => textOf(node) === text);
async function addScreen() {
  state.photoItems = [
    { name: "Leche entera", quantity: 250, unit: "ml", gramsPerPiece: null, calories: 150, proteinG: 8, carbsG: 12, fatG: 8 },
    { name: "Huevo estrellado", quantity: 100, unit: "g", gramsPerPiece: 50, calories: 196, proteinG: 13.6, carbsG: 0.8, fatG: 14.8 }
  ];
  state.frequent = [];
  state.saved = [];
  routerCalls.length = 0;
  setSearchParams({ day: "2026-10-20", meal: "BREAKFAST" });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(AddFoodScreen, {}));
  const { root } = renderer;
  const milkAmount = () => fields(root, "Cantidad")[0];
  const milkCalories = () => fields(root, "Calor\xEDas")[0].props.value;
  const milkMacro = (label) => fields(root, label)[0].props.value;
  check("la leche empieza en 150 kcal", milkCalories() === "150", milkCalories());
  for (const text of ["25", "2", "", "3", "30", "300"]) type(milkAmount(), text);
  check("borrar 250 y escribir 300 da 180 kcal", milkCalories() === "180", milkCalories());
  check(
    "los macros tambi\xE9n siguen la cantidad",
    milkMacro("Prote\xEDna") === "10" && milkMacro("Carbos") === "14" && milkMacro("Grasa") === "10",
    [milkMacro("Prote\xEDna"), milkMacro("Carbos"), milkMacro("Grasa")]
  );
  type(milkAmount(), "");
  check("con el campo vac\xEDo muestra las kcal de la porci\xF3n original", milkCalories() === "150", milkCalories());
  type(milkAmount(), "0");
  check("0 ml son 0 kcal", milkCalories() === "0", milkCalories());
  type(milkAmount(), "200");
  check("despu\xE9s de un 0, 200 ml son 120 kcal", milkCalories() === "120", milkCalories());
  const hint = () => fields(root, "Calor\xEDas")[0].props.hint;
  check("la pista muestra las kcal por 100 ml", hint() === "60 kcal por 100 ml; cambian solas con la cantidad", hint());
  type(fields(root, "Calor\xEDas")[0], "100");
  check("las kcal escritas a mano se respetan", milkCalories() === "100", milkCalories());
  check("la pista se actualiza con las kcal escritas", hint() === "50 kcal por 100 ml; cambian solas con la cantidad", hint());
  type(milkAmount(), "");
  type(milkAmount(), "400");
  check("despu\xE9s, 400 ml escalan desde lo escrito: 200 kcal", milkCalories() === "200", milkCalories());
  check("y los macros desde los de ese momento", milkMacro("Prote\xEDna") === "13", milkMacro("Prote\xEDna"));
  const eggAmount = () => fields(root, "Cantidad")[1];
  const eggCalories = () => fields(root, "Calor\xEDas")[1].props.value;
  check("el huevo se muestra en piezas", eggAmount().props.value === "2", eggAmount().props.value);
  type(eggAmount(), "");
  type(eggAmount(), "3");
  check("borrar y poner 3 piezas da 294 kcal", eggCalories() === "294", eggCalories());
  check("la leche no se movi\xF3 al cambiar el huevo", milkCalories() === "200", milkCalories());
  const save = root.findAll((node) => node.type === Button && String(node.props.label).startsWith("Guardar"))[0];
  check("el bot\xF3n suma lo que se ve", save.props.label === "Guardar 2 alimentos \xB7 494 kcal", save.props.label);
  await (0, import_react_test_renderer.act)(async () => {
    await save.props.onPress();
  });
  const saved = state.saved;
  check(
    "se guardan las cantidades y kcal ajustadas",
    saved.length === 2 && saved[0].quantity === 400 && Math.round(saved[0].calories) === 200 && saved[1].quantity === 150 && Math.round(saved[1].calories) === 294,
    saved.map(({ foodName, quantity, calories }) => [foodName, quantity, Math.round(calories)])
  );
  check("al guardar vuelve a Comida", routerCalls.some(([kind, to]) => kind === "dismissTo" && to === "/food"), routerCalls);
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
function frequentCard() {
  const coffee = {
    key: "cafe negro",
    days: 6,
    foodName: "Caf\xE9 negro",
    brand: null,
    quantity: 240,
    quantityUnit: "ml",
    gramsPerPiece: null,
    calories: 5,
    proteinG: 0.7,
    carbsG: 0,
    fatG: 0.1
  };
  state.photoItems = [];
  state.frequent = [coffee];
  setSearchParams({ day: "2026-10-20", meal: "BREAKFAST" });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(AddFoodScreen, {}));
  const { root } = renderer;
  press(byLabel(root, "Agregar Caf\xE9 negro")[0]);
  const amount = () => fields(root, "Cantidad")[0];
  const calories = () => fields(root, "Calor\xEDas")[0].props.value;
  check("el frecuente abre su tarjeta", amount()?.props.value === "240", amount()?.props.value);
  for (const text of ["24", "2", "", "4", "48", "480"]) type(amount(), text);
  check("el frecuente tambi\xE9n escala: 480 ml son 10 kcal", calories() === "10", calories());
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
function withoutPortion() {
  const latte = {
    key: "licuado",
    days: 4,
    foodName: "Licuado",
    brand: null,
    quantity: null,
    quantityUnit: "ml",
    gramsPerPiece: null,
    calories: 120,
    proteinG: 6,
    carbsG: 15,
    fatG: 4
  };
  state.photoItems = [];
  state.frequent = [latte];
  state.offerManual = true;
  setSearchParams({ day: "2026-10-20", meal: "BREAKFAST" });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(AddFoodScreen, {}));
  const { root } = renderer;
  press(byLabel(root, "Agregar Licuado")[0]);
  const amount = (card) => fields(root, "Cantidad")[card];
  const calories = (card) => fields(root, "Calor\xEDas")[card];
  for (const text of ["2", "25", "250"]) type(amount(0), text);
  check("sin porci\xF3n guardada, escribir 250 ml no multiplica las kcal", calories(0).props.value === "120", calories(0).props.value);
  check("y lo explica", calories(0).props.hint === "No se guard\xF3 la porci\xF3n, as\xED que no cambian con la cantidad", calories(0).props.hint);
  type(calories(0), "150");
  for (const text of ["25", "2", "", "5", "50", "500"]) type(amount(0), text);
  check("con las kcal escritas para 250 ml, 500 ml son 300", calories(0).props.value === "300", calories(0).props.value);
  press(root.findAll((node) => node.type === Button && node.props.label === "Escribir a mano")[0]);
  type(calories(1), "300");
  for (const text of ["1", "15", "150"]) type(amount(1), text);
  check("a mano, kcal y luego cantidad: las kcal no se mueven", calories(1).props.value === "300", calories(1).props.value);
  check("a mano, la pista dice que son de toda la porci\xF3n", calories(1).props.hint === "De toda la porci\xF3n", calories(1).props.hint);
  press(root.findAll((node) => node.type === Button && node.props.label === "Escribir a mano")[0]);
  for (const text of ["1", "15", "150"]) type(amount(2), text);
  type(calories(2), "300");
  for (const text of ["15", "1", "", "2", "20", "200"]) type(amount(2), text);
  check("a mano, cantidad y luego kcal: 200 g escalan a 400", calories(2).props.value === "400", calories(2).props.value);
  check("y la pista ya da las kcal por 100 g", calories(2).props.hint === "200 kcal por 100 g; cambian solas con la cantidad", calories(2).props.hint);
  state.offerManual = false;
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
function foodTab() {
  state.today = "2026-10-21";
  state.foodDays = [];
  routerCalls.length = 0;
  setSearchParams({ day: "2026-10-15" });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(FoodScreen, {}));
  const { root } = renderer;
  const lastDay = () => state.foodDays[state.foodDays.length - 1];
  const hasText2 = (text) => root.findAll((node) => node.type === "Text" && textOf(node) === text).length > 0;
  check("abre el d\xEDa que lleg\xF3 del historial", lastDay() === "2026-10-15", lastDay());
  check("muestra la fecha de ese d\xEDa", hasText2("15 oct 2026"));
  check("ofrece volver a hoy", byText(root, "Volver a hoy").length === 1);
  press(byLabel(root, "Agregar a Desayuno")[0]);
  const push = routerCalls.find(([kind]) => kind === "push")?.[1];
  check("agregar comida usa ese d\xEDa", push?.params?.day === "2026-10-15", push);
  press(byLabel(root, "D\xEDa anterior")[0]);
  check("la flecha sigue desde ese d\xEDa", lastDay() === "2026-10-14", lastDay());
  check("y suelta el par\xE1metro", routerCalls.some(([kind, changes]) => kind === "setParams" && changes.day === void 0), routerCalls);
  press(byLabel(root, "D\xEDa siguiente")[0]);
  check("la flecha hacia adelante tambi\xE9n", lastDay() === "2026-10-15", lastDay());
  press(byText(root, "Volver a hoy")[0]);
  check('"Volver a hoy" regresa a hoy', lastDay() === "2026-10-21" && hasText2("Hoy"), lastDay());
  check('en hoy ya no aparece "Volver a hoy"', byText(root, "Volver a hoy").length === 0);
  (0, import_react_test_renderer.act)(() => setSearchParams({ day: "2026-10-10" }));
  check("otro d\xEDa desde el historial vuelve a abrirse", lastDay() === "2026-10-10", lastDay());
  (0, import_react_test_renderer.act)(() => setSearchParams({ day: "ma\xF1ana" }));
  check("un par\xE1metro inv\xE1lido muestra hoy", lastDay() === "2026-10-21", lastDay());
  (0, import_react_test_renderer.act)(() => setSearchParams({ day: "2026-10-25" }));
  check("un d\xEDa futuro muestra hoy", lastDay() === "2026-10-21", lastDay());
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
function history() {
  const day = (key) => ({
    day: key,
    intakeKcal: 1800,
    burnedKcal: 2300,
    burnedSource: "MEASURED",
    basalKcal: 1700,
    activeKcal: 600,
    targetKcal: 1900,
    steps: 9e3,
    balanceKcal: -500,
    rating: null,
    unratedReason: null,
    inProgress: false
  });
  state.days = [day("2026-10-20"), day("2026-10-15")];
  routerCalls.length = 0;
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HistoryScreen, {}));
  const { root } = renderer;
  press(byText(root, "Alimentos")[0]);
  const rows = pressables(root).filter((node) => node.props.accessibilityHint === "Abre lo que registraste ese d\xEDa");
  check("cada d\xEDa del historial se puede tocar", rows.length === 2, rows.length);
  press(rows[1]);
  const navigate = routerCalls.find(([kind]) => kind === "navigate")?.[1];
  check(
    "tocar un d\xEDa abre Comida en ese d\xEDa",
    JSON.stringify(navigate) === JSON.stringify({ pathname: "/food", params: { day: "2026-10-15" } }),
    navigate
  );
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
var hasText = (root, text) => root.findAll((node) => node.type === "Text" && textOf(node) === text).length > 0;
var buttonByLabel = (root, label) => root.findAll((node) => node.type === Button && node.props.label === label);
var quest = {
  foodId: "f-quest",
  profileId: "p1",
  name: "Barra Quest",
  brand: "Quest",
  quantity: 60,
  unit: "g",
  gramsPerPiece: 60,
  calories: 200,
  proteinG: 20,
  carbsG: 22,
  fatG: 7,
  createdAt: 0,
  updatedAt: 0
};
var kefir = {
  ...quest,
  foodId: "f-kefir",
  name: "K\xE9fir natural",
  brand: null,
  quantity: 250,
  unit: "ml",
  gramsPerPiece: null,
  calories: 160,
  proteinG: 8,
  carbsG: 12,
  fatG: 8
};
async function myFoodsInAddScreen() {
  state.photoItems = [];
  state.frequent = [];
  state.mine = [quest, kefir];
  state.saved = [];
  routerCalls.length = 0;
  setSearchParams({ day: "2026-10-20", meal: "SNACK" });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(AddFoodScreen, {}));
  const { root } = renderer;
  check("agregar alimento muestra Mis alimentos", hasText(root, "Mis alimentos"));
  const row = byLabel(root, "Agregar Barra Quest");
  check("cada alimento guardado tiene su fila", row.length === 1 && byLabel(root, "Agregar K\xE9fir natural").length === 1);
  check("la fila dice porci\xF3n y marca", textOf(row[0]).includes("1 pieza, 60 g \xB7 Quest"), textOf(row[0]));
  press(row[0]);
  const card = root.findAll((node) => node.type === Card && node.props.title === "Barra Quest")[0];
  check("tocarla agrega su tarjeta, marcada como Mis alimentos", card?.props.subtitle === "Mis alimentos", card?.props.subtitle);
  const amount = () => fields(root, "Cantidad")[0];
  const calories = () => fields(root, "Calor\xEDas")[0];
  check("la tarjeta empieza en una pieza", amount().props.value === "1", amount().props.value);
  check("la pista da las kcal por 100 g", calories().props.hint === "333 kcal por 100 g; cambian solas con la cantidad", calories().props.hint);
  type(amount(), "");
  type(amount(), "2");
  check("dos piezas son 400 kcal", calories().props.value === "400", calories().props.value);
  check("y la prote\xEDna se duplica", fields(root, "Prote\xEDna")[0].props.value === "40", fields(root, "Prote\xEDna")[0].props.value);
  check("la fila queda marcada", byLabel(root, "Barra Quest, ya est\xE1 en la lista").length === 1);
  press(byLabel(root, "Nuevo alimento en Mis alimentos")[0]);
  check('"Nuevo" abre el formulario', routerCalls.some(([kind, to]) => kind === "push" && to === "/my-foods/new"), routerCalls);
  const save = root.findAll((node) => node.type === Button && String(node.props.label).startsWith("Guardar"))[0];
  await (0, import_react_test_renderer.act)(async () => {
    await save.props.onPress();
  });
  const saved = state.saved[0];
  check(
    "se guarda con su marca y la cantidad ajustada",
    saved?.foodName === "Barra Quest" && saved.brand === "Quest" && saved.quantity === 120 && Math.round(saved.calories) === 400 && saved.sourceType === "MANUAL" && saved.mealType === "SNACK",
    saved
  );
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
function myFoodsSearch() {
  const extra = ["Arroz integral", "Pan de caja", "Granola", "Queso panela", "Jam\xF3n de pavo"].map(
    (name, index) => ({ ...kefir, foodId: `f-${index}`, name, unit: "g", quantity: 100 })
  );
  state.photoItems = [];
  state.frequent = [];
  state.mine = [quest, kefir, ...extra];
  state.offerManual = true;
  setSearchParams({ day: "2026-10-20", meal: "BREAKFAST" });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(AddFoodScreen, {}));
  const { root } = renderer;
  type(fields(root, "Buscar en Mis alimentos, tu historial y la tabla")[0], "quest");
  check("la b\xFAsqueda sin Gemini tambi\xE9n encuentra Mis alimentos", byLabel(root, "Agregar Barra Quest").length === 2, byLabel(root, "Agregar Barra Quest").length);
  const own = fields(root, "Buscar en Mis alimentos");
  check("con m\xE1s de 6 guardados la secci\xF3n trae su propia b\xFAsqueda", own.length === 1);
  type(own[0], "kef");
  check("filtra sin acentos", byLabel(root, "Agregar K\xE9fir natural").length === 1 && byLabel(root, "Agregar Granola").length === 0);
  check("lo que no coincide sale de la secci\xF3n", byLabel(root, "Agregar Barra Quest").length === 1);
  type(own[0], "zzz");
  check("sin coincidencias lo dice", hasText(root, "Nada con ese nombre en Mis alimentos."));
  state.offerManual = false;
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
async function customFoodForm() {
  const drafts = [];
  const renderer = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
      CustomFoodForm,
      {
        submitLabel: "Guardar alimento",
        onSubmit: async (draft) => {
          drafts.push(draft);
        }
      }
    )
  );
  const { root } = renderer;
  const field = (label) => fields(root, label)[0];
  const submit = async () => {
    await (0, import_react_test_renderer.act)(async () => {
      await buttonByLabel(root, "Guardar alimento")[0].props.onPress();
    });
  };
  check("la porci\xF3n empieza en 100 g", field("Porci\xF3n de la etiqueta").props.value === "100" && field("Porci\xF3n de la etiqueta").props.unit === "g");
  await submit();
  check("sin nombre no se guarda", field("Nombre").props.error === "Ponle un nombre para encontrarlo despu\xE9s" && drafts.length === 0, field("Nombre").props.error);
  check("sin calor\xEDas tampoco", field("Calor\xEDas de esa porci\xF3n").props.error === "Escribe las calor\xEDas de esa porci\xF3n");
  type(field("Nombre"), "  Yogur griego ");
  type(field("Marca"), "Fage");
  type(field("Porci\xF3n de la etiqueta"), "170");
  type(field("Calor\xEDas de esa porci\xF3n"), "97");
  check("muestra las kcal por 100 g", field("Calor\xEDas de esa porci\xF3n").props.hint === "Son 57 kcal por 100 g", field("Calor\xEDas de esa porci\xF3n").props.hint);
  type(field("Prote\xEDna"), "9");
  type(field("Carbos"), "3,6");
  type(field("Grasa"), "abc");
  await submit();
  check("un macro que no es n\xFAmero se marca", field("Grasa").props.error === "Revisa el n\xFAmero" && drafts.length === 0, field("Grasa").props.error);
  type(field("Grasa"), "5");
  check("en gramos se puede poner el peso de una pieza", fields(root, "Peso de una pieza").length === 1);
  press(byText(root, "Mililitros")[0]);
  check("en mililitros no", fields(root, "Peso de una pieza").length === 0 && field("Porci\xF3n de la etiqueta").props.unit === "ml");
  press(byText(root, "Gramos")[0]);
  type(field("Peso de una pieza"), "-3");
  await submit();
  check("un peso de pieza negativo se marca", field("Peso de una pieza").props.error === "Debe ser mayor que cero" && drafts.length === 0);
  type(field("Peso de una pieza"), "");
  await submit();
  check(
    "guarda lo escrito, con coma decimal y sin espacios",
    JSON.stringify(drafts[0]) === JSON.stringify({ name: "Yogur griego", brand: "Fage", quantity: 170, unit: "g", gramsPerPiece: null, calories: 97, proteinG: 9, carbsG: 3.6, fatG: 5 }),
    drafts[0]
  );
  check("sin bot\xF3n de borrar al crear", buttonByLabel(root, "Borrar de Mis alimentos").length === 0);
  (0, import_react_test_renderer.act)(() => renderer.unmount());
  const editing = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CustomFoodForm, { initial: quest, submitLabel: "Guardar cambios", onSubmit: async () => {
  }, onDelete: () => {
  } }));
  const value = (label) => fields(editing.root, label)[0]?.props.value;
  check(
    "al editar trae lo guardado",
    value("Nombre") === "Barra Quest" && value("Marca") === "Quest" && value("Porci\xF3n de la etiqueta") === "60" && value("Calor\xEDas de esa porci\xF3n") === "200" && value("Peso de una pieza") === "60" && value("Grasa") === "7",
    [value("Nombre"), value("Porci\xF3n de la etiqueta"), value("Peso de una pieza")]
  );
  check("y ofrece borrar", buttonByLabel(editing.root, "Borrar de Mis alimentos").length === 1);
  (0, import_react_test_renderer.act)(() => editing.unmount());
}
async function myFoodsScreens() {
  state.mine = [];
  routerCalls.length = 0;
  const empty = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(MyFoodsScreen, {}));
  check("sin alimentos explica para qu\xE9 sirve", hasText(empty.root, "Todav\xEDa no guardas alimentos"));
  press(buttonByLabel(empty.root, "Nuevo alimento")[0]);
  check("y abre el formulario", routerCalls.some(([kind, to]) => kind === "push" && to === "/my-foods/new"));
  (0, import_react_test_renderer.act)(() => empty.unmount());
  state.mine = [quest, kefir];
  routerCalls.length = 0;
  const list = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(MyFoodsScreen, {}));
  const rows = pressables(list.root).filter((node) => node.props.accessibilityHint === "Abre el alimento para editarlo");
  check("una fila por alimento", rows.length === 2, rows.length);
  const first = textOf(rows[0]);
  check("con porci\xF3n, marca, macros y kcal", first.includes("1 pieza, 60 g \xB7 Quest") && first.includes("P 20 g \xB7 C 22 g \xB7 G 7 g") && first.includes("200 kcal"), first);
  check("una bebida en ml", textOf(rows[1]).includes("250 ml"), textOf(rows[1]));
  press(rows[0]);
  const push = routerCalls.find(([kind]) => kind === "push")?.[1];
  check("tocarla abre su edici\xF3n", JSON.stringify(push) === JSON.stringify({ pathname: "/my-foods/[id]", params: { id: "f-quest" } }), push);
  (0, import_react_test_renderer.act)(() => list.unmount());
  state.customFoodCalls = [];
  routerCalls.length = 0;
  const created = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(NewCustomFoodScreen, {}));
  type(fields(created.root, "Nombre")[0], "Galletas Mar\xEDas");
  type(fields(created.root, "Porci\xF3n de la etiqueta")[0], "30");
  type(fields(created.root, "Calor\xEDas de esa porci\xF3n")[0], "130");
  type(fields(created.root, "Peso de una pieza")[0], "5");
  await (0, import_react_test_renderer.act)(async () => {
    await buttonByLabel(created.root, "Guardar alimento")[0].props.onPress();
  });
  const added = state.customFoodCalls[0];
  check("nuevo: guarda el alimento", added?.[0] === "add" && added[1].gramsPerPiece === 5 && added[1].calories === 130, added);
  check("y regresa", routerCalls.some(([kind]) => kind === "back"));
  (0, import_react_test_renderer.act)(() => created.unmount());
  state.customFoodCalls = [];
  routerCalls.length = 0;
  alerts.length = 0;
  setSearchParams({ id: "f-quest" });
  const edit = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(EditCustomFoodScreen, {}));
  await (0, import_react_test_renderer.act)(async () => {
  });
  check("editar: carga el alimento", fields(edit.root, "Nombre")[0]?.props.value === "Barra Quest");
  type(fields(edit.root, "Calor\xEDas de esa porci\xF3n")[0], "210");
  await (0, import_react_test_renderer.act)(async () => {
    await buttonByLabel(edit.root, "Guardar cambios")[0].props.onPress();
  });
  const editCall = state.customFoodCalls[0];
  check("editar: guarda sobre el mismo id", editCall?.[0] === "edit" && editCall[1] === "f-quest" && editCall[2].calories === 210, editCall);
  check("editar: y regresa", routerCalls.filter(([kind]) => kind === "back").length === 1);
  press(buttonByLabel(edit.root, "Borrar de Mis alimentos")[0]);
  const dialog = alerts[0];
  check("borrar pregunta antes", dialog?.title === "Borrar alimento" && (dialog.message ?? "").startsWith("Barra Quest dejar\xE1 de aparecer en Mis alimentos."), dialog);
  check("sin borrar todav\xEDa", !state.customFoodCalls.some(([kind]) => kind === "remove"));
  await (0, import_react_test_renderer.act)(async () => {
    dialog?.buttons?.find((button) => button.style === "destructive")?.onPress?.();
  });
  check("al confirmar lo borra y regresa", state.customFoodCalls.some(([kind, id]) => kind === "remove" && id === "f-quest") && routerCalls.filter(([kind]) => kind === "back").length === 2, [state.customFoodCalls, routerCalls]);
  (0, import_react_test_renderer.act)(() => edit.unmount());
  setSearchParams({ id: "no-existe" });
  const missing = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(EditCustomFoodScreen, {}));
  await (0, import_react_test_renderer.act)(async () => {
  });
  check("un id que ya no existe lo explica", hasText(missing.root, "Alimento no encontrado"));
  (0, import_react_test_renderer.act)(() => missing.unmount());
}
function caloriesView() {
  const at = (hour, minute = 0) => new Date(2026, 9, 22, hour, minute).getTime();
  const result = {
    checkedAt: at(13, 4),
    yesterday: {
      byApp: [
        { origin: "com.google.android.apps.fitness", activeKcal: 450.4, totalKcal: 0, records: 12, lastEndMs: at(23, 50) },
        { origin: "com.sec.android.app.shealth", activeKcal: 0, totalKcal: 300, records: 1, lastEndMs: at(19) }
      ],
      activeKcal: 450.4,
      totalKcal: 2400,
      basalKcal: 1800,
      activeOrigins: ["com.google.android.apps.fitness"]
    },
    today: null,
    watch: { status: { access: "UNAVAILABLE", bodyComposition: false, problem: "NOT_LINKED", detail: null }, yesterday: null, today: null }
  };
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CaloriesCheckView, { result }));
  const { root } = renderer;
  const texts = () => root.findAll((node) => node.type === "Text").map(textOf);
  check("t\xEDtulo con la hora de la revisi\xF3n", hasText(root, "Calor\xEDas por app \xB7 13:04"), texts());
  check("Google Fit con sus activas", hasText(root, "Google Fit") && hasText(root, "450 activas"));
  check("Samsung Health sin activas, con su total", hasText(root, "Samsung Health") && hasText(root, "sin activas") && hasText(root, "300 totales \xB7 1 registro \xB7 hasta 19:00"), texts());
  check("la actividad que usa la app", hasText(root, "Actividad que usa la app") && hasText(root, "450"));
  check(
    "explica de d\xF3nde sale",
    hasText(root, "Son las calor\xEDas activas que junt\xF3 Health Connect de Google Fit. Si escriben varias apps, sigue el orden de sus propios ajustes, no el de esta app."),
    texts()
  );
  check("menciona lo que Samsung no comparte", texts().some((text) => text.startsWith("El reloj puede marcar m\xE1s")));
  check(
    "sin el SDK dice por qu\xE9 no hay cifra directa",
    hasText(root, "Samsung Health, directo") && hasText(root, "sin datos") && hasText(root, "Esta versi\xF3n de la app se compil\xF3 sin el SDK de Samsung Health, as\xED que no puede leerlo directo."),
    texts()
  );
  press(byText(root, "Hoy")[0]);
  check("si hoy no se pudo leer, lo dice", texts().some((text) => text.startsWith("No se pudieron leer las calor\xEDas de Health Connect")), texts());
  (0, import_react_test_renderer.act)(() => renderer.unmount());
  const today = {
    ...result,
    today: { byApp: [], activeKcal: null, totalKcal: 2100, basalKcal: 1500, activeOrigins: [] }
  };
  const second = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CaloriesCheckView, { result: today }));
  press(byText(second.root, "Hoy")[0]);
  check("sin registros lo dice", hasText(second.root, "Ninguna app escribi\xF3 calor\xEDas ese d\xEDa en Health Connect."));
  check("sin activas usa total menos reposo", hasText(second.root, "600"));
  check(
    "y lo explica con las cifras",
    hasText(second.root, "Ninguna app escribi\xF3 calor\xEDas activas, as\xED que es el total de Health Connect (2,100) menos el gasto en reposo (1,500)."),
    second.root.findAll((node) => node.type === "Text").map(textOf)
  );
  (0, import_react_test_renderer.act)(() => second.unmount());
  const granted = { access: "GRANTED", bodyComposition: true, problem: null, detail: null };
  const fromWatch = {
    ...result,
    watch: { status: granted, yesterday: { day: "2026-10-21", activeKcal: 508.4, totalKcal: 2310 }, today: null }
  };
  const third = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CaloriesCheckView, { result: fromWatch }));
  const thirdTexts = () => third.root.findAll((node) => node.type === "Text").map(textOf);
  check(
    "la cifra directa de Samsung con su total",
    hasText(third.root, "508 activas") && hasText(third.root, "2,310 totales \xB7 lo mismo que cuenta el reloj"),
    thirdTexts()
  );
  check("la app usa la cifra de Samsung", hasText(third.root, "508") && !hasText(third.root, "450"), thirdTexts());
  check(
    "explica que es la del reloj",
    hasText(third.root, "Es la actividad del d\xEDa que Samsung Health le da al reloj, le\xEDda directo: reemplaza a la de Health Connect."),
    thirdTexts()
  );
  check("con la cifra del reloj ya no avisa que puede marcar m\xE1s", !thirdTexts().some((text) => text.startsWith("El reloj puede marcar m\xE1s")));
  check("Health Connect sigue desglosado", hasText(third.root, "En Health Connect:") && hasText(third.root, "450 activas"));
  press(byText(third.root, "Hoy")[0]);
  check("con permiso pero sin datos del d\xEDa, lo dice", hasText(third.root, "Samsung Health no tiene actividad de ese d\xEDa."), thirdTexts());
  check("sin ninguna fuente no hay actividad", hasText(third.root, "sin datos"));
  (0, import_react_test_renderer.act)(() => third.unmount());
  const onlyWatch = {
    ...result,
    watch: { status: granted, yesterday: null, today: { day: "2026-10-22", activeKcal: 300, totalKcal: null } }
  };
  const fourth = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CaloriesCheckView, { result: onlyWatch }));
  press(byText(fourth.root, "Hoy")[0]);
  const fourthTexts = () => fourth.root.findAll((node) => node.type === "Text").map(textOf);
  check("sin Health Connect, Samsung basta", hasText(fourth.root, "300") && fourthTexts().some((text) => text.startsWith("No se pudieron leer las calor\xEDas de Health Connect")), fourthTexts());
  check("sin total, solo dice que es lo del reloj", hasText(fourth.root, "lo mismo que cuenta el reloj"), fourthTexts());
  (0, import_react_test_renderer.act)(() => fourth.unmount());
}
function healthCard() {
  const lastResult = {
    measurementsImported: 3,
    daysImported: 30,
    received: ["WEIGHT", "BODY_FAT", "BODY_WATER", "ENERGY_TOTAL"],
    watchDays: 7,
    compositionFilled: 0
  };
  const texts = (root) => root.findAll((node) => node.type === "Text").map(textOf);
  const buttons = (root, label) => buttonByLabel(root, label).length;
  const anyAsk = (root) => buttons(root, "Conectar Samsung Health") + buttons(root, "Reintentar con Samsung Health") + buttons(root, "Permitir m\xFAsculo y agua");
  const handTyped = "El m\xFAsculo esquel\xE9tico se captura a mano: Health Connect no tiene un tipo de registro para ese dato, aunque tu reloj lo mida.";
  const noCompositionPermission = "Samsung Health todav\xEDa no le da permiso a la app de leer tu composici\xF3n corporal, as\xED que se capturan a mano.";
  state.healthCalls = [];
  state.lastResult = lastResult;
  state.watch = { access: "NOT_GRANTED", bodyComposition: false, problem: null, detail: null };
  const first = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check(
    "sin permiso de Samsung lo dice",
    hasText(first.root, "Samsung Health todav\xEDa no le da permiso a la app de leer tu actividad. Mientras, sale de Health Connect, que solo trae la de los ejercicios."),
    texts(first.root)
  );
  check("y que el m\xFAsculo y el agua siguen a mano", hasText(first.root, noCompositionPermission) && hasText(first.root, handTyped), texts(first.root));
  check("ofrece conectar Samsung Health", buttons(first.root, "Conectar Samsung Health") === 1 && anyAsk(first.root) === 1);
  (0, import_react_test_renderer.act)(() => {
    buttonByLabel(first.root, "Conectar Samsung Health")[0].props.onPress();
  });
  check("el bot\xF3n pide acceso a Samsung Health", state.healthCalls.join() === "connectWatch", state.healthCalls);
  check(
    "cuenta los d\xEDas que vinieron directo",
    hasText(first.root, "3 mediciones y 30 d\xEDas de energ\xEDa en la \xFAltima pasada; la actividad de 7 d\xEDas vino directo de Samsung Health."),
    texts(first.root)
  );
  (0, import_react_test_renderer.act)(() => first.unmount());
  state.watch = { access: "GRANTED", bodyComposition: true, problem: null, detail: null };
  state.lastResult = { ...lastResult, watchDays: 1, compositionFilled: 2 };
  const second = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check("con permiso, lee directo", hasText(second.root, "Directo de Samsung Health, la misma que marca el reloj."), texts(second.root));
  check("el m\xFAsculo y el agua tambi\xE9n", hasText(second.root, "Directo de Samsung Health, de cada medici\xF3n del reloj."), texts(second.root));
  check("con los dos permisos no ofrece ning\xFAn bot\xF3n de Samsung", anyAsk(second.root) === 0);
  check("ya no dice que el m\xFAsculo va a mano", !hasText(second.root, handTyped) && !texts(second.root).some((text) => text.startsWith("No lleg\xF3")), texts(second.root));
  check(
    "cuenta las mediciones que llen\xF3, despu\xE9s de los d\xEDas",
    hasText(second.root, "3 mediciones y 30 d\xEDas de energ\xEDa en la \xFAltima pasada; la actividad de 1 d\xEDa vino directo de Samsung Health. El m\xFAsculo y el agua de 2 mediciones llegaron de Samsung Health."),
    texts(second.root)
  );
  (0, import_react_test_renderer.act)(() => second.unmount());
  state.lastResult = { ...lastResult, watchDays: 0, compositionFilled: 1, received: ["BODY_FAT", "ENERGY_TOTAL"] };
  const singular = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check(
    "una medici\xF3n en singular",
    hasText(singular.root, "3 mediciones y 30 d\xEDas de energ\xEDa en la \xFAltima pasada. El m\xFAsculo y el agua de 1 medici\xF3n llegaron de Samsung Health."),
    texts(singular.root)
  );
  check("con el agua de Samsung, solo avisa lo que de verdad falt\xF3", hasText(singular.root, "No lleg\xF3 de Health Connect: Peso."), texts(singular.root));
  (0, import_react_test_renderer.act)(() => singular.unmount());
  state.watch = { access: "GRANTED", bodyComposition: false, problem: null, detail: null };
  state.lastResult = lastResult;
  state.healthCalls = [];
  const partial = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check("con actividad pero sin composici\xF3n, lo dice", hasText(partial.root, noCompositionPermission), texts(partial.root));
  check("y ofrece permitir el m\xFAsculo y el agua", buttons(partial.root, "Permitir m\xFAsculo y agua") === 1 && anyAsk(partial.root) === 1);
  (0, import_react_test_renderer.act)(() => {
    buttonByLabel(partial.root, "Permitir m\xFAsculo y agua")[0].props.onPress();
  });
  check("ese bot\xF3n tambi\xE9n pide acceso a Samsung Health", state.healthCalls.join() === "connectWatch", state.healthCalls);
  (0, import_react_test_renderer.act)(() => partial.unmount());
  state.watch = { access: "UNAVAILABLE", bodyComposition: false, problem: "AUTHORIZATION", detail: "2003: Developer mode is off" };
  state.lastResult = { ...lastResult, watchDays: 0 };
  const third = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check(
    "si Samsung rechaza, apunta al modo desarrollador",
    hasText(third.root, "Samsung Health no dej\xF3 leer tu actividad. Revisa que su modo desarrollador siga activo. Mientras, sale de Health Connect, que solo trae la de los ejercicios."),
    texts(third.root)
  );
  check("y el m\xFAsculo y el agua, a mano mientras", hasText(third.root, "Se capturan a mano mientras la app no pueda leer Samsung Health."), texts(third.root));
  check("y muestra el mensaje de Samsung", hasText(third.root, "Samsung Health dice: 2003: Developer mode is off"));
  check("ofrece reintentar", buttons(third.root, "Reintentar con Samsung Health") === 1 && anyAsk(third.root) === 1);
  check("sin d\xEDas de Samsung, la frase termina ah\xED", hasText(third.root, "3 mediciones y 30 d\xEDas de energ\xEDa en la \xFAltima pasada."), texts(third.root));
  (0, import_react_test_renderer.act)(() => third.unmount());
  state.watch = { access: "UNAVAILABLE", bodyComposition: false, problem: "NOT_LINKED", detail: null };
  const fourth = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check("sin SDK no ofrece un bot\xF3n que no sirve", anyAsk(fourth.root) === 0);
  check("sin SDK lo explica", texts(fourth.root).some((text) => text.startsWith("Esta versi\xF3n de la app se compil\xF3 sin el SDK")));
  check("y no promete m\xFAsculo ni agua", !hasText(fourth.root, "M\xFAsculo y agua"), texts(fourth.root));
  (0, import_react_test_renderer.act)(() => fourth.unmount());
  state.watch = null;
  const fifth = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(HealthConnectCard, {}));
  check("mientras revisa, no muestra el bloque del reloj", !hasText(fifth.root, "Actividad del reloj"));
  (0, import_react_test_renderer.act)(() => fifth.unmount());
}
function calorieBar() {
  const near = (a, b) => Math.abs(a - b) < 0.01;
  const spans = (list) => list.map((span) => `${span.zone} ${span.fromPct.toFixed(1)}-${span.toPct.toFixed(1)}`).join(" | ");
  const under = calorieBarLayout(1200, 1750, 2250);
  check("la escala llega 15 % despu\xE9s de la l\xEDnea del super\xE1vit", near(under.scaleKcal, 2475 * 1.15), under.scaleKcal);
  check("la meta queda marcada a escala", near(under.goalPct, 1750 / 2846.25 * 100), under.goalPct);
  check("las tres zonas cubren la barra", spans(under.zones) === "GREEN 0.0-61.5 | YELLOW 61.5-87.0 | RED 87.0-100.0", spans(under.zones));
  check("debajo de la meta solo hay verde", spans(under.fills) === "GREEN 0.0-42.2", spans(under.fills));
  check("pasando la meta, lo extra es amarillo", spans(calorieBarLayout(2e3, 1750, 2250).fills) === "GREEN 0.0-61.5 | YELLOW 61.5-70.3", spans(calorieBarLayout(2e3, 1750, 2250).fills));
  check("pasando el super\xE1vit, lo extra es rojo", spans(calorieBarLayout(2600, 1750, 2250).fills) === "GREEN 0.0-61.5 | YELLOW 61.5-87.0 | RED 87.0-91.3", spans(calorieBarLayout(2600, 1750, 2250).fills));
  const way = calorieBarLayout(3500, 1750, 2250);
  check("muy por encima, la escala crece y el rojo llega al final", way.scaleKcal === 3500 && near(way.fills[2]?.toPct ?? 0, 100), spans(way.fills));
  const gain = calorieBarLayout(1e3, 2550, 2250);
  check("con la meta arriba de la l\xEDnea no hay amarillo", spans(gain.zones) === "GREEN 0.0-87.0 | RED 87.0-100.0", spans(gain.zones));
  const bar = (eaten, target, burned, width) => {
    const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CalorieBar, { eatenKcal: eaten, targetKcal: target, burnedKcal: burned }));
    const root = renderer.root.find((node) => node.type === "View" && node.props.accessibilityRole === "progressbar");
    const labelsBefore = root.findAll((node) => node.type === "Text").length;
    (0, import_react_test_renderer.act)(() => {
      root.props.onLayout({ nativeEvent: { layout: { width } } });
    });
    const [track, ruler] = root.findAll((node) => node.type === "View" && node.props.style?.overflow === "hidden");
    const colorsOf = (node) => node.findAll((child) => child.type === "View" && Array.isArray(child.props.style)).map((child) => child.props.style[1].backgroundColor);
    const labels = root.findAll((node) => node.type === "Text").map((node) => ({
      text: textOf(node),
      left: Math.round(node.props.style[1].left),
      align: node.props.style[1].textAlign
    }));
    const goal = root.findAll((node) => node.type === "View" && Array.isArray(node.props.style) && node.props.style[1]?.left && !node.props.style[1]?.backgroundColor)[0];
    return { renderer, root, labelsBefore, track: colorsOf(track), ruler: colorsOf(ruler), labels, goal };
  };
  const over = bar(2e3, 1750, 2250, 320);
  check("sin medir el ancho todav\xEDa no pone etiquetas", over.labelsBefore === 0, over.labelsBefore);
  check("la barra se llena de verde y luego de amarillo", over.track.join() === "#059669,#D97706", over.track);
  check("la l\xEDnea de abajo muestra verde, amarillo y rojo", over.ruler.join() === "#059669,#D97706,#DC2626", over.ruler);
  check("la marca de la meta est\xE1 en su lugar", over.goal?.props.style[1].left === `${1750 / 2846.25 * 100}%`, over.goal?.props.style[1]);
  check(
    "etiquetas Meta y Super\xE1vit centradas en sus marcas",
    JSON.stringify(over.labels) === JSON.stringify([
      { text: "Meta", left: Math.round(0.6148 * 320 - 36), align: "center" },
      { text: "Super\xE1vit", left: Math.round(0.8696 * 320 - 36), align: "center" }
    ]),
    over.labels
  );
  check("el lector de pantalla oye las tres zonas", over.root.props.accessibilityLabel === "Verde hasta tu meta de 1,750 kcal, amarillo hasta 2,475 y rojo despu\xE9s", over.root.props.accessibilityLabel);
  check("y lo que llevas", over.root.props.accessibilityValue.now === 2e3 && over.root.props.accessibilityValue.max === 2846, over.root.props.accessibilityValue);
  (0, import_react_test_renderer.act)(() => over.renderer.unmount());
  const maintain = bar(1e3, 2250, 2250, 320);
  check("si las marcas quedan juntas, solo dice Meta", maintain.labels.map((label) => label.text).join() === "Meta", maintain.labels);
  (0, import_react_test_renderer.act)(() => maintain.renderer.unmount());
  const gaining = bar(1e3, 2550, 2250, 200);
  check("sin amarillo, el lector dice verde y rojo", gaining.root.props.accessibilityLabel === "Verde hasta tu meta de 2,550 kcal y rojo despu\xE9s", gaining.root.props.accessibilityLabel);
  check("una etiqueta pegada al borde se alinea a la derecha sin salirse", JSON.stringify(gaining.labels) === JSON.stringify([{ text: "Meta", left: 128, align: "right" }]), gaining.labels);
  check("sin amarillo la l\xEDnea es verde y roja", gaining.ruler.join() === "#059669,#DC2626", gaining.ruler);
  (0, import_react_test_renderer.act)(() => gaining.renderer.unmount());
}
function wholeBudgetView() {
  const deficit = planDeficit({ basalKcal: 1754.6, usualBurnKcal: 2263.5, gender: "MALE", fixedPct: 20, goalDate: null, kgToLose: 5, today: "2026-10-24" });
  const budget = calorieBudget({
    basalKcal: 1754.6,
    entry: { day: "2026-10-24", totalKcal: null, activeKcal: 508.9, basalKcal: null, steps: null, intakeKcal: null },
    usualActiveKcal: 480.4,
    plan: { goal: null, direction: "LOSE", kgToLose: 5, deficit },
    gender: "MALE",
    eatenKcal: 1200.9
  });
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(CalorieBudgetView, { budget, steps: null, isToday: true, syncedAt: null }));
  const texts = renderer.root.findAll((node) => node.type === "Text").map(textOf);
  check("el desglose corta los decimales y suma: 1,754 + 508 \u2212 452 = 1,810", ["1,754", "+508", "\u2212452", "1,810 kcal"].every((text) => texts.includes(text)), texts);
  check("lo que queda es la meta menos lo que llevas", texts.includes("Te quedan 610 kcal") && texts.includes("1,200"), texts);
  check("el promedio tambi\xE9n sin decimales", texts.some((text) => text.includes("tu promedio es 480")), texts);
  (0, import_react_test_renderer.act)(() => renderer.unmount());
}
function observedView() {
  const allTexts = (renderer2) => renderer2.root.findAll((node) => node.type === "Text").map(textOf);
  const bullets = (renderer2) => allTexts(renderer2).filter((text) => text.startsWith("\u2022"));
  const ready = {
    status: "READY",
    kcal: 2375,
    lowKcal: 2137,
    highKcal: 2613,
    intakeKcal: 2100,
    fromStoresKcal: 275,
    estimatedKcal: 2250,
    estimateCheck: "FITS",
    weeklyChangeKg: -0.25,
    loggedDays: 22,
    skippedDays: 2,
    weighInDays: 12,
    weighInSpanDays: 27
  };
  const renderer = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: ready }));
  const texts = allTexts(renderer);
  check(
    "suma lo que comiste y lo que sali\xF3 de tus reservas",
    ["Comiste en promedio", "2,100", "Sali\xF3 de tus reservas", "+275", "Tu mantenimiento", "2,375 kcal"].every((text) => texts.includes(text)),
    texts
  );
  check("dice de d\xF3nde sale cada parte", texts.includes("22 d\xEDas con comida en las \xFAltimas 4 semanas") && texts.includes("tu peso baj\xF3 0.25 kg por semana"), texts);
  check("muestra el rango de 95 %", texts.includes("entre 2,137 y 2,613, con 95 % de confianza"), texts);
  check(
    "lo compara con la estimaci\xF3n de la app y dice que va bien solo con el veredicto",
    texts.includes(
      "Seg\xFAn tu peso gastas 125 kcal m\xE1s de lo que estim\xF3 la app esos d\xEDas (2,250 kcal, +6 %). Cae dentro de tu rango, que ya es de \xB110 % o menos: la estimaci\xF3n va bien."
    ),
    texts
  );
  check(
    "avisa de los d\xEDas que no cuenta, de lo que no cubre el rango y de que no cambia la meta",
    texts.includes(
      "No cuenta 2 d\xEDas con menos de la mitad de lo que gastaste: casi siempre falta algo por registrar. El rango solo cuenta cu\xE1nto var\xEDa tu peso de un d\xEDa a otro: si no registras todo lo que comes, la cifra sale m\xE1s baja. No cambia tu meta."
    ),
    texts
  );
  (0, import_react_test_renderer.act)(() => renderer.unmount());
  const unclear = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { ...ready, lowKcal: 1300, highKcal: 3450, estimateCheck: "UNCLEAR" } }));
  const unclearTexts = allTexts(unclear);
  check(
    "con el rango muy amplio no dice que va bien",
    unclearTexts.includes("entre 1,300 y 3,450, con 95 % de confianza") && unclearTexts.includes(
      "Seg\xFAn tu peso gastas 125 kcal m\xE1s de lo que estim\xF3 la app esos d\xEDas (2,250 kcal, +6 %). Cae dentro de tu rango, pero el rango todav\xEDa es de m\xE1s de \xB110 %, as\xED que a\xFAn no se puede saber si va bien. Se cierra conforme te pesas m\xE1s."
    ),
    unclearTexts
  );
  (0, import_react_test_renderer.act)(() => unclear.unmount());
  const short = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { ...ready, kcal: 2700, lowKcal: 2550, highKcal: 2850, estimateCheck: "UNDER" } }));
  const shortTexts = allTexts(short);
  check(
    "abajo del rango, se queda corta",
    shortTexts.includes(
      "Seg\xFAn tu peso gastas 450 kcal m\xE1s de lo que estim\xF3 la app esos d\xEDas (2,250 kcal, +20 %). Queda abajo de tu rango: la estimaci\xF3n de la app se queda corta."
    ),
    shortTexts
  );
  (0, import_react_test_renderer.act)(() => short.unmount());
  const noEstimate = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { ...ready, estimatedKcal: null, estimateCheck: null } }));
  const noEstimateTexts = allTexts(noEstimate);
  check(
    "sin estimaci\xF3n de la app no compara, pero s\xED da la cifra y el rango",
    noEstimateTexts.includes("2,375 kcal") && noEstimateTexts.includes("entre 2,137 y 2,613, con 95 % de confianza") && !noEstimateTexts.some((text) => text.startsWith("Seg\xFAn tu peso") || text.startsWith("Lo mismo")),
    noEstimateTexts
  );
  (0, import_react_test_renderer.act)(() => noEstimate.unmount());
  const outside = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
      ObservedMaintenanceView,
      {
        observed: { ...ready, kcal: 1900, lowKcal: 1700, highKcal: 2100, intakeKcal: 2010, fromStoresKcal: -110, weeklyChangeKg: 0.1, skippedDays: 0, estimateCheck: "OVER" }
      }
    )
  );
  const outsideTexts = allTexts(outside);
  check(
    "si subiste, lo que se guard\xF3 resta",
    ["Se guard\xF3 en tus reservas", "\u2212110", "tu peso subi\xF3 0.10 kg por semana", "1,900 kcal"].every((text) => outsideTexts.includes(text)),
    outsideTexts
  );
  check(
    "arriba del rango, se pasa",
    outsideTexts.includes(
      "Seg\xFAn tu peso gastas 350 kcal menos de lo que estim\xF3 la app esos d\xEDas (2,250 kcal, -16 %). Queda arriba de tu rango: la estimaci\xF3n de la app se pasa."
    ),
    outsideTexts
  );
  check(
    "sin d\xEDas fuera, solo el aviso",
    outsideTexts.includes("El rango solo cuenta cu\xE1nto var\xEDa tu peso de un d\xEDa a otro: si no registras todo lo que comes, la cifra sale m\xE1s baja. No cambia tu meta."),
    outsideTexts
  );
  (0, import_react_test_renderer.act)(() => outside.unmount());
  const steady = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { ...ready, kcal: 2100, fromStoresKcal: 0, weeklyChangeKg: 1e-3, estimatedKcal: 2100 } })
  );
  const steadyTexts = allTexts(steady);
  check(
    "con el peso quieto, las reservas en 0",
    ["Tus reservas", "0", "tu peso casi no se movi\xF3"].every((text) => steadyTexts.includes(text)) && steadyTexts.includes(
      "Lo mismo que estim\xF3 la app esos d\xEDas (2,100 kcal). Cae dentro de tu rango, que ya es de \xB110 % o menos: la estimaci\xF3n va bien."
    ),
    steadyTexts
  );
  (0, import_react_test_renderer.act)(() => steady.unmount());
  const missing = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { status: "NEEDS_DATA", loggedDays: 9, skippedDays: 1, weighInDays: 3, weighInSpanDays: 5 } })
  );
  check(
    "dice qu\xE9 falta y cu\xE1nto llevas",
    bullets(missing).join("|") === [
      "\u2022 Tu comida registrada 14 d\xEDas de las \xFAltimas 4 semanas: llevas 9; no cuenta 1 d\xEDa con menos de la mitad de lo que gastaste.",
      "\u2022 Pesarte al menos 4 d\xEDas en ese tiempo: llevas 3.",
      "\u2022 2 semanas o m\xE1s entre tu primer y tu \xFAltimo pesaje: van 5 d\xEDas."
    ].join("|"),
    bullets(missing)
  );
  check("sin cifra mientras faltan datos", !allTexts(missing).some((text) => text.includes("kcal")), allTexts(missing));
  (0, import_react_test_renderer.act)(() => missing.unmount());
  const onlySpan = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { status: "NEEDS_DATA", loggedDays: 20, skippedDays: 0, weighInDays: 5, weighInSpanDays: 10 } })
  );
  check("solo lo que falta", bullets(onlySpan).join("|") === "\u2022 2 semanas o m\xE1s entre tu primer y tu \xFAltimo pesaje: van 10 d\xEDas.", bullets(onlySpan));
  (0, import_react_test_renderer.act)(() => onlySpan.unmount());
  const oneWeighIn = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ObservedMaintenanceView, { observed: { status: "NEEDS_DATA", loggedDays: 20, skippedDays: 0, weighInDays: 1, weighInSpanDays: 0 } })
  );
  check("con un solo pesaje no habla del tiempo entre pesajes", bullets(oneWeighIn).join("|") === "\u2022 Pesarte al menos 4 d\xEDas en ese tiempo: llevas 1.", bullets(oneWeighIn));
  (0, import_react_test_renderer.act)(() => oneWeighIn.unmount());
  const deficit = planDeficit({ basalKcal: 1754.6, usualBurnKcal: 2263.5, gender: "MALE", fixedPct: 20, goalDate: null, kgToLose: 5, today: "2026-10-24" });
  const budget = calorieBudget({
    basalKcal: 1754.6,
    entry: { day: "2026-10-24", totalKcal: null, activeKcal: 508.9, basalKcal: null, steps: null, intakeKcal: null },
    usualActiveKcal: 480.4,
    plan: { goal: null, direction: "LOSE", kgToLose: 5, deficit },
    gender: "MALE",
    eatenKcal: 1200.9
  });
  const card = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
      MetabolismCard,
      {
        latest: {
          measurementId: "m1",
          profileId: "p1",
          recordedAt: new Date(2026, 9, 24, 7).getTime(),
          weightKg: 80,
          fatMassKg: 16,
          bodyFatPct: 20,
          skeletalMuscleKg: null,
          bodyWaterKg: null,
          boneMassKg: null,
          notes: null,
          source: "HEALTH_CONNECT",
          externalId: null
        },
        budget,
        steps: null,
        syncedAt: null,
        observed: ready
      }
    )
  );
  const cardTexts = allTexts(card);
  check(
    "Calor\xEDas de hoy lo muestra abajo de su estimaci\xF3n",
    cardTexts.indexOf("Meta del d\xEDa") >= 0 && cardTexts.indexOf("Mantenimiento seg\xFAn tu peso") > cardTexts.indexOf("Meta del d\xEDa"),
    cardTexts
  );
  (0, import_react_test_renderer.act)(() => card.unmount());
}
function goalCard() {
  const allTexts = (renderer) => renderer.root.findAll((node) => node.type === "Text").map(textOf);
  const base = {
    goal: { metric: "weightKg", target: 75 },
    current: 83.36,
    remaining: -8.36,
    status: "NEEDS_DATA",
    etaAt: null,
    daysRemaining: null,
    readingDays: 2,
    spanDays: 5
  };
  const missing = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(GoalCard, { projection: base }));
  const missingTexts = allTexts(missing);
  check(
    "la meta dice que faltan pesajes, cu\xE1ntos hay y cu\xE1ntos hacen falta",
    missingTexts.includes("Faltan pesajes") && missingTexts.includes(
      "En el \xFAltimo mes tienes 2 pesajes, con 5 d\xEDas entre el primero y el \xFAltimo. Para calcular tu ritmo y una fecha hacen falta al menos 4, con 2 semanas o m\xE1s entre el primero y el \xFAltimo."
    ) && missingTexts.includes("Te faltan 8.4 kg.") && !missingTexts.some((text) => text.includes("llegar\xEDas") || text.includes("plana")),
    missingTexts
  );
  (0, import_react_test_renderer.act)(() => missing.unmount());
  const one = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(GoalCard, { projection: { ...base, readingDays: 1, spanDays: 0 } }));
  check(
    "con un pesaje no habla de d\xEDas entre pesajes",
    allTexts(one).some((text) => text.startsWith("En el \xFAltimo mes tienes 1 pesaje. Para calcular")),
    allTexts(one)
  );
  (0, import_react_test_renderer.act)(() => one.unmount());
  const nextDay = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(GoalCard, { projection: { ...base, readingDays: 2, spanDays: 1 } }));
  check("un d\xEDa en singular", allTexts(nextDay).some((text) => text.includes("con 1 d\xEDa entre el primero")), allTexts(nextDay));
  (0, import_react_test_renderer.act)(() => nextDay.unmount());
  const onTrack = render(
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
      GoalCard,
      {
        projection: {
          ...base,
          status: "ON_TRACK",
          etaAt: new Date(2027, 5, 30, 12).getTime(),
          daysRemaining: 246,
          readingDays: 11,
          spanDays: 28
        }
      }
    )
  );
  const onTrackTexts = allTexts(onTrack);
  check(
    "la fecha dice que sale del ritmo del \xFAltimo mes",
    onTrackTexts.includes("Vas en camino") && onTrackTexts.includes("Al ritmo del \xFAltimo mes llegar\xEDas el") && !onTrackTexts.some((text) => text.includes("hacen falta")),
    onTrackTexts
  );
  (0, import_react_test_renderer.act)(() => onTrack.unmount());
  const away = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(GoalCard, { projection: { ...base, status: "MOVING_AWAY", readingDays: 11, spanDays: 28 } }));
  check(
    "alej\xE1ndose tambi\xE9n habla del \xFAltimo mes",
    allTexts(away).some((text) => text.startsWith("En el \xFAltimo mes tu tendencia va en direcci\xF3n contraria a la meta")),
    allTexts(away)
  );
  (0, import_react_test_renderer.act)(() => away.unmount());
  const flat = render(/* @__PURE__ */ (0, import_jsx_runtime26.jsx)(GoalCard, { projection: { ...base, status: "STALLED", readingDays: 11, spanDays: 28 } }));
  check(
    "tendencia plana sin pedir pesajes",
    allTexts(flat).includes("Tendencia plana") && !allTexts(flat).some((text) => text.includes("hacen falta")),
    allTexts(flat)
  );
  (0, import_react_test_renderer.act)(() => flat.unmount());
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
  console.log(`
${passed} correctas, ${failed} fallidas`);
  if (failed > 0) process.exitCode = 1;
}
void main();
