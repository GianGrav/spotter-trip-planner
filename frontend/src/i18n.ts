export type Lang = "en" | "es";

const translations = {
  en: {
    // Header
    appTitle: "Trip Planner — HOS Compliance",
    appSubtitle: "FMCSA 49 CFR Part 395 · Property-Carrying Drivers · 70 h / 8-Day Cycle",

    // Form
    tripDetails: "Trip Details",
    currentLocation: "Current Location",
    pickupLocation: "Pickup Location",
    dropoffLocation: "Dropoff Location",
    cycleHours: "Cycle Hours Used",
    cycleHoursHint: "last 8 days · 0–70",
    planTrip: "Plan Trip",
    planning: "Planning trip…",
    placeholderCurrent: "e.g. Chicago, IL",
    placeholderPickup: "e.g. Indianapolis, IN",
    placeholderDropoff: "e.g. Nashville, TN",

    // Loading / errors
    loadingMsg: "Geocoding locations and computing route…",
    loadingHint: "First request may take 10–30 s (free tier cold start)",

    // Tabs
    routeMap: "Route Map",
    dailyLogs: "Daily Logs",
    timeline: "Timeline",

    // Stats chips
    statDriving: "Driving",
    statTotalTime: "Total time",
    statDistance: "Distance",
    statDays: "Days",
    statBreaks: "Breaks",
    statRests: "Rests",
    statFuel: "Fuel stops",
    statRestarts: "Restarts",

    // Rules
    rulesApplied: "Rules Applied",
    rules: [
      "11 h driving limit per window",
      "14 h on-duty window",
      "30-min break after 8 h driving",
      "70 h / 8-day cycle",
      "Fuel stop every ≤ 1,000 mi",
      "34-h restart on cycle exhaustion",
    ],
    ruleIcons: ["🚛", "🕒", "☕", "🔄", "⛽", "💤"],

    // Empty state
    emptyTitle: "Enter trip details to get started",
    emptySubtitle: "Route map, HOS log sheets, and timeline will appear here",

    // Timeline
    eventLabels: {
      drive:        "Driving",
      pickup:       "Pickup",
      dropoff:      "Dropoff",
      fuel:         "Fuel Stop",
      break_30min:  "30-min Break",
      off_duty_10h: "10h Rest",
      restart_34h:  "34h Restart",
    } as Record<string, string>,
    dayLabel: "Day",
    miDriven: "mi driven",
    eventTimeline: "Event Timeline",

    // Map popups
    stopLabels: {
      fuel:         "Fuel Stop (15 min)",
      break_30min:  "30-min Break",
      off_duty_10h: "10-hour Rest",
      restart_34h:  "34-hour Restart",
    } as Record<string, string>,

    // Trip start date
    tripStartDate: "Trip Start Date",

    // HOS remaining
    hosRemainingTitle: "HOS Status After Trip",
    hosRemainingSubtitle: "Driver's available hours at the end of this trip",
    hosCycle: "70h Cycle",
    hosWindow: "14h Drive Window",
    hosBreak: "8h Since Last Break",
    hosRemaining: "remaining",
    hosExhausted: "EXHAUSTED",
    hosCycleUsed: "of 70h used",

    // Print
    printLogs: "Print Logs",

    // Daily log
    logTitle: "Driver's Daily Log",
    log24h: "(24 hours)",
    logOriginal: "Original — File at home terminal.",
    logDuplicate: "Duplicate — Driver retains for 8 days.",
    logMilesDriving: "Total Miles Driving Today",
    logMileageToday: "Total Mileage Today",
    logRowLabels: [
      "1. Off Duty",
      "2. Sleeper\n   Berth",
      "3. Driving",
      "4. On Duty\n   (not driving)",
    ],
    logRemarks: "Remarks",
    logTotalHours: "Total\nHours",
    logStatusLabels: {
      off:     "Off Duty",
      sleeper: "Sleeper Berth",
      driving: "Driving",
      on_duty: "On Duty (not driving)",
    } as Record<string, string>,
  },

  es: {
    appTitle: "Planificador de Viaje — Cumplimiento HOS",
    appSubtitle: "FMCSA 49 CFR Parte 395 · Conductores de Carga · Ciclo 70 h / 8 días",

    tripDetails: "Detalles del Viaje",
    currentLocation: "Ubicación Actual",
    pickupLocation: "Punto de Carga",
    dropoffLocation: "Punto de Entrega",
    cycleHours: "Horas de Ciclo Usadas",
    cycleHoursHint: "últimos 8 días · 0–70",
    planTrip: "Planificar Viaje",
    planning: "Planificando…",
    placeholderCurrent: "ej. Chicago, IL",
    placeholderPickup: "ej. Indianapolis, IN",
    placeholderDropoff: "ej. Nashville, TN",

    loadingMsg: "Geocodificando ubicaciones y calculando ruta…",
    loadingHint: "La primera solicitud puede tardar 10–30 s (servidor gratuito)",

    routeMap: "Mapa de Ruta",
    dailyLogs: "Registros Diarios",
    timeline: "Cronograma",

    statDriving: "Conducción",
    statTotalTime: "Tiempo total",
    statDistance: "Distancia",
    statDays: "Días",
    statBreaks: "Descansos",
    statRests: "Reposos",
    statFuel: "Paradas de combustible",
    statRestarts: "Reinicios",

    rulesApplied: "Reglas Aplicadas",
    rules: [
      "Límite de 11 h de manejo por ventana",
      "Ventana de servicio de 14 h",
      "Descanso de 30 min después de 8 h manejando",
      "Ciclo de 70 h / 8 días",
      "Carga de combustible cada ≤ 1.000 mi",
      "Reinicio de 34 h al agotar el ciclo",
    ],
    ruleIcons: ["🚛", "🕒", "☕", "🔄", "⛽", "💤"],

    emptyTitle: "Ingresá los detalles del viaje para comenzar",
    emptySubtitle: "El mapa de ruta, los registros HOS y el cronograma aparecerán aquí",

    eventLabels: {
      drive:        "Conduciendo",
      pickup:       "Carga",
      dropoff:      "Entrega",
      fuel:         "Combustible",
      break_30min:  "Descanso 30 min",
      off_duty_10h: "Reposo 10 h",
      restart_34h:  "Reinicio 34 h",
    } as Record<string, string>,
    dayLabel: "Día",
    miDriven: "mi recorridas",
    eventTimeline: "Cronograma de Eventos",

    stopLabels: {
      fuel:         "Carga de combustible (15 min)",
      break_30min:  "Descanso 30 min",
      off_duty_10h: "Reposo 10 h",
      restart_34h:  "Reinicio 34 h",
    } as Record<string, string>,

    // Trip start date
    tripStartDate: "Fecha de Inicio del Viaje",

    // HOS remaining
    hosRemainingTitle: "Estado HOS al Finalizar el Viaje",
    hosRemainingSubtitle: "Horas disponibles del conductor al terminar este viaje",
    hosCycle: "Ciclo 70h",
    hosWindow: "Ventana de Manejo 14h",
    hosBreak: "8h Desde Último Descanso",
    hosRemaining: "restantes",
    hosExhausted: "AGOTADO",
    hosCycleUsed: "de 70h usadas",

    // Print
    printLogs: "Imprimir Registros",

    logTitle: "Registro Diario del Conductor",
    log24h: "(24 horas)",
    logOriginal: "Original — Archivar en terminal de origen.",
    logDuplicate: "Duplicado — El conductor conserva por 8 días.",
    logMilesDriving: "Millas Conducidas Hoy",
    logMileageToday: "Millaje Total Hoy",
    logRowLabels: [
      "1. Fuera de\n   Servicio",
      "2. Litera\n   (Sleeper)",
      "3. Conduciendo",
      "4. En Servicio\n   (sin conducir)",
    ],
    logRemarks: "Observaciones",
    logTotalHours: "Total\nHoras",
    logStatusLabels: {
      off:     "Fuera de Servicio",
      sleeper: "Litera (Sleeper)",
      driving: "Conduciendo",
      on_duty: "En Servicio (sin conducir)",
    } as Record<string, string>,
  },
} as const;

export type Translations = typeof translations.en;

export function useT(lang: Lang): Translations {
  return translations[lang] as unknown as Translations;
}
