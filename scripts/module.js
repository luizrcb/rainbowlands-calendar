import { buildAtlasThemes } from "./atlas-themes.js";
import { rainbowlandsCalendar } from "./rainbowlands.js";
import { buildUvgWeatherPresets, getAllUvgHazards, getUvgHazard, getUvgMonthHazards } from "./uvg-hazards.js";

const MODULE_ID = "calendaria-sdm";
const CALENDAR_ID = "rainbowlands";


const CALENDARIA_MODULE_ID = "calendaria";
const CUSTOM_CALENDARS_SETTING = "customCalendars";

/**
 * Expose the module calendar in Calendaria's active-calendar dropdown by syncing
 * it into the custom calendars setting (the dropdown only lists bundled and
 * custom calendars). Also refreshes the registered instance if the setting
 * contains an older copy of the definition.
 */
async function syncCustomCalendarOption() {
  if (!game.user.isGM) return;
  const namespace = globalThis.CALENDARIA;
  const CalendariaCalendar = namespace?.models?.CalendariaCalendar;
  const CalendarManager = namespace?.managers?.CalendarManager;
  if (!CalendariaCalendar || !CalendarManager) return;

  try {
    const fresh = new CalendariaCalendar(rainbowlandsCalendar).toObject();
    const customCalendars =
      game.settings.get(CALENDARIA_MODULE_ID, CUSTOM_CALENDARS_SETTING) || {};

    if (customCalendars[CALENDAR_ID]) {
      if (foundry.utils.equals(customCalendars[CALENDAR_ID], fresh)) return;
      await CalendarManager.updateCustomCalendar(CALENDAR_ID, rainbowlandsCalendar);
      return;
    }

    customCalendars[CALENDAR_ID] = fresh;
    await game.settings.set(
      CALENDARIA_MODULE_ID,
      CUSTOM_CALENDARS_SETTING,
      customCalendars,
    );
  } catch (error) {
    console.error("calendaria-sdm | Failed to sync calendar option:", error);
  }
}


/**
 * Add a compact week badge to a day cell when the active calendar defines weeks.
 * @param {HTMLElement} cell - Day cell carrying data-year/month/day attributes
 * @param {object} calendar - Active Calendaria calendar instance
 * @param {"bigcal"|"minical"} variant - Badge style variant
 */
function addWeekBadge(cell, calendar, variant) {
  if (!cell || cell.querySelector(":scope > .calendaria-sdm-week-badge")) return;
  const yearZero = calendar.years?.yearZero ?? 0;
  const year = Number(cell.dataset.year) - yearZero;
  const month = Number(cell.dataset.month);
  const dayOfMonth = Number(cell.dataset.day);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(dayOfMonth)) return;

  const week = calendar.getCurrentWeek?.({ year, month, dayOfMonth });
  if (!week) return;

  const badge = document.createElement("span");
  badge.className = `calendaria-sdm-week-badge ${variant}`;
  badge.textContent = game.i18n.format("CALENDARIA.Calendar.rainbowlands.WeekBadge", {
    week: week.weekNumber,
  });
  badge.dataset.tooltip = week.weekName;
  badge.setAttribute("aria-label", week.weekName);
  cell.append(badge);
}

/**
 * Inject week badges into the BigCal month grid.
 * @param {HTMLElement} element - BigCal root element
 * @param {object} calendar - Active calendar
 */
function decorateBigCalWeeks(element, calendar) {
  if (!element?.querySelector(".calendar-grid")) return;
  const rows = element.querySelectorAll(".calendar-week:not(.intercalary-row)");
  for (const row of rows) {
    const firstCell = row.querySelector(".calendar-day[data-year][data-month][data-day]");
    addWeekBadge(firstCell, calendar, "bigcal");
  }
}

/**
 * Inject week badges into the MiniCal month grid.
 * @param {HTMLElement} element - MiniCal root element
 * @param {object} calendar - Active calendar
 */
function decorateMiniCalWeeks(element, calendar) {
  const grid = element?.querySelector(".minical-days");
  if (!grid) return;
  const daysInWeek = calendar.daysInWeek || calendar.weekdaysArray?.length || 7;
  const cells = Array.from(grid.children).filter(
    (child) => !child.classList.contains("intercalary-row"),
  );
  for (let i = 0; i < cells.length; i += daysInWeek) {
    const firstCell = cells
      .slice(i, i + daysInWeek)
      .find((cell) => cell.matches("[data-year][data-month][data-day]"));
    addWeekBadge(firstCell, calendar, "minical");
  }
}


/**
 * Inject the current week badge into the HUD date panel.
 * @param {HTMLElement} element - HUD root element
 * @param {object} calendar - Active calendar
 */
function decorateHudWeek(element, calendar) {
  const panel = element?.querySelector(".info-panel");
  const dateEl = panel?.querySelector(".date");
  if (!panel || !dateEl) return;
  panel.querySelector(":scope > .calendaria-sdm-week-badge.hud")?.remove();
  const week = calendar.getCurrentWeek?.(game.time.components);
  if (!week) return;
  const badge = document.createElement("span");
  badge.className = "calendaria-sdm-week-badge hud";
  badge.textContent = game.i18n.format("CALENDARIA.Calendar.rainbowlands.WeekBadge", {
    week: week.weekNumber,
  });
  badge.dataset.tooltip = week.weekName;
  badge.setAttribute("aria-label", week.weekName);
  panel.append(badge);
}


/**
 * Put Day and Week first in a Calendaria increment dropdown.
 * @param {HTMLSelectElement|null} select - Increment select element
 */
function prioritizeIncrementOptions(select) {
  if (!select) return;
  const priority = ["week", "day", "month", "hour", "minute", "round", "second"];
  Array.from(select.options)
    .sort((a, b) => {
      const ai = priority.indexOf(a.value);
      const bi = priority.indexOf(b.value);
      return (ai === -1 ? priority.length : ai) - (bi === -1 ? priority.length : bi);
    })
    .forEach((option) => select.append(option));
}

/**
 * Update an increment dropdown and advance time by a number of days.
 * @param {HTMLSelectElement|null} select - Increment dropdown to update
 * @param {"week"|"day"} incrementKey - Increment to select
 * @param {number} days - Number of days to advance (negative reverses)
 * @returns {Promise<number>}
 */
async function applyQuickJump(select, incrementKey, days) {
  if (select) {
    select.value = incrementKey;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  await globalThis.CALENDARIA?.api?.advanceTime?.({ day: days });
  return days;
}

/**
 * Create a quick day/week jump button for the MiniCal tray.
 * @param {string} label - Visible button text
 * @param {string} tooltipKey - Localization key for the tooltip
 * @param {number} days - Number of days to advance (negative reverses)
 * @param {"week"|"day"} incrementKey - Increment to select for future jumps
 * @param {HTMLSelectElement|null} select - Increment dropdown to update
 * @returns {HTMLButtonElement}
 */
function createQuickJumpButton(label, tooltipKey, days, incrementKey, select) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "time-btn calendaria-sdm-quick-jump";
  button.textContent = label;
  const tooltip = game.i18n.localize(tooltipKey);
  button.dataset.tooltip = tooltip;
  button.setAttribute("aria-label", tooltip);
  button.addEventListener("click", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    await applyQuickJump(select, incrementKey, days);
  });
  return button;
}

/**
 * Add quick day/week controls to the HUD time tray.
 * @param {HTMLElement} element - HUD root element
 * @param {object} calendar - Active calendar
 */
function decorateHudQuickJumps(element, _calendar) {
  prioritizeIncrementOptions(element?.querySelector('.select[data-action="setIncrement"]'));
}

/**
 * Register official Calendaria Widget API buttons for the HUD time tray.
 * MiniCal has no tray widget insertion point, so its buttons stay injected.
 * @param {object} api - Calendaria API
 */
function registerQuickJumpWidgets(api) {
  if (!api?.registerWidget) return;
  const canShow = () =>
    !!getActiveRainbowlandsCalendar() &&
    (globalThis.CALENDARIA?.permissions?.canChangeDateTime?.() ?? game.user.isGM);

  const definitions = [
    {
      id: "quick-prev-week",
      labelKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.WeekDelta",
      n: "-1",
      tooltipKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.PreviousWeek",
      incrementKey: "week",
      days: (calendar) => -(calendar.daysInWeek || calendar.weekdaysArray?.length || 7),
    },
    {
      id: "quick-prev-day",
      labelKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.DayDelta",
      n: "-1",
      tooltipKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.PreviousDay",
      incrementKey: "day",
      days: () => -1,
    },
    {
      id: "quick-next-day",
      labelKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.DayDelta",
      n: "+1",
      tooltipKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.NextDay",
      incrementKey: "day",
      days: () => 1,
    },
    {
      id: "quick-next-week",
      labelKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.WeekDelta",
      n: "+1",
      tooltipKey: "CALENDARIA.Calendar.rainbowlands.QuickJump.NextWeek",
      incrementKey: "week",
      days: (calendar) => calendar.daysInWeek || calendar.weekdaysArray?.length || 7,
    },
  ];

  for (const definition of definitions) {
    api.registerWidget(MODULE_ID, {
      id: definition.id,
      type: "button",
      insertAt: "hud.tray",
      label: () => game.i18n.format(definition.labelKey, { n: definition.n }),
      tooltip: () => game.i18n.localize(definition.tooltipKey),
      onClick: async () => {
        const calendar = getActiveRainbowlandsCalendar();
        if (!calendar) return;
        const hud = foundry.applications.instances.get("calendaria-hud");
        const select = hud?.element?.querySelector('.select[data-action="setIncrement"]');
        await applyQuickJump(select, definition.incrementKey, definition.days(calendar));
      },
      onAttach: (el) => {
        el.style.display = canShow() ? "" : "none";
      },
    });
  }
}

/**
 * Add quick day/week controls to the MiniCal time display.
 * They live outside the hidden time-controls tray so they don't widen the window.
 * @param {HTMLElement} element - MiniCal root element
 * @param {object} calendar - Active calendar
 */
function decorateMiniCalQuickJumps(element, calendar) {
  const select = element?.querySelector('.increment-select[data-action="increment"]');
  prioritizeIncrementOptions(select);
  element?.querySelectorAll(".minical-time-controls .controls-group > .calendaria-sdm-quick-jump").forEach((el) => el.remove());
  element?.querySelectorAll(".calendaria-sdm-minical-jumps").forEach((el) => el.remove());
  const display = element?.querySelector(".minical-time-display");
  if (!display) return;
  const canChange = globalThis.CALENDARIA?.permissions?.canChangeDateTime?.() ?? game.user.isGM;
  if (!canChange) return;

  const daysInWeek = calendar.daysInWeek || calendar.weekdaysArray?.length || 7;
  const weekLabel = (n) => game.i18n.format("CALENDARIA.Calendar.rainbowlands.QuickJump.WeekDelta", { n });
  const dayLabel = (n) => game.i18n.format("CALENDARIA.Calendar.rainbowlands.QuickJump.DayDelta", { n });
  const prevWeek = createQuickJumpButton(weekLabel("-1"), "CALENDARIA.Calendar.rainbowlands.QuickJump.PreviousWeek", -daysInWeek, "week", select);
  const prevDay = createQuickJumpButton(dayLabel("-1"), "CALENDARIA.Calendar.rainbowlands.QuickJump.PreviousDay", -1, "day", select);
  const nextDay = createQuickJumpButton(dayLabel("+1"), "CALENDARIA.Calendar.rainbowlands.QuickJump.NextDay", 1, "day", select);
  const nextWeek = createQuickJumpButton(weekLabel("+1"), "CALENDARIA.Calendar.rainbowlands.QuickJump.NextWeek", daysInWeek, "week", select);

  const wrapper = document.createElement("div");
  wrapper.className = "calendaria-sdm-minical-jumps";
  const left = document.createElement("div");
  left.className = "calendaria-sdm-jump-group";
  const right = document.createElement("div");
  right.className = "calendaria-sdm-jump-group";
  left.append(prevWeek, prevDay);
  right.append(nextDay, nextWeek);
  wrapper.append(left, right);
  display.append(wrapper);
}

/**
 * Get the active calendar if it is the Rainbowlands calendar.
 * @returns {object|null}
 */
function getActiveRainbowlandsCalendar() {
  const calendar = globalThis.CALENDARIA?.managers?.CalendarManager?.getActiveCalendar?.();
  const id = calendar?.metadata?.id ?? calendar?.id;
  return id === CALENDAR_ID ? calendar : null;
}

/**
 * Re-apply Rainbowlands decorations to all open Calendaria applications.
 */
function refreshCalendarDecorations() {
  const calendar = getActiveRainbowlandsCalendar();
  for (const id of ["calendaria-big-cal", "calendaria-mini-cal", "calendaria-hud"]) {
    const element = foundry.applications.instances.get(id)?.element;
    if (!element) continue;
    element.querySelectorAll(".calendaria-sdm-week-badge").forEach((el) => el.remove());
    if (!calendar) continue;
    if (id === "calendaria-big-cal") decorateBigCalWeeks(element, calendar);
    else if (id === "calendaria-mini-cal") {
      decorateMiniCalWeeks(element, calendar);
      decorateMiniCalQuickJumps(element, calendar);
    } else {
      decorateHudWeek(element, calendar);
      decorateHudQuickJumps(element, calendar);
    }
  }
}

Hooks.on("calendaria.renderCalendar", ({ app, element, displayMode }) => {
  if (app?.id !== "calendaria-big-cal") return;
  if (displayMode && displayMode !== "month") return;
  const calendar = getActiveRainbowlandsCalendar();
  if (!calendar) return;
  decorateBigCalWeeks(element, calendar);
});

Hooks.on("renderApplicationV2", (app, element) => {
  if (app?.id === "calendaria-mini-cal") {
    const calendar = getActiveRainbowlandsCalendar();
    if (!calendar) return;
    decorateMiniCalWeeks(element, calendar);
    decorateMiniCalQuickJumps(element, calendar);
    return;
  }
  if (app?.id === "calendaria-hud") {
    const calendar = getActiveRainbowlandsCalendar();
    if (!calendar) return;
    decorateHudWeek(element, calendar);
    decorateHudQuickJumps(element, calendar);
  }
});

for (const hook of [
  "calendaria.dayChange",
  "calendaria.seasonChange",
  "calendaria.calendarSwitched",
  "calendaria.displayFormatsChanged",
]) {
  Hooks.on(hook, refreshCalendarDecorations);
}



/**
 * Open a small travel/time-skip dialog using Calendaria's advanceTime API.
 * @returns {Promise<number|null>} Days advanced, or null if cancelled.
 */
async function openTravelDialog() {
  const api = globalThis.CALENDARIA?.api;
  const canChange = globalThis.CALENDARIA?.permissions?.canChangeDateTime?.() ?? game.user.isGM;
  if (!api?.advanceTime || !canChange) return null;

  const result = await foundry.applications.api.DialogV2.prompt({
    classes: ["calendaria"],
    window: { title: game.i18n.localize("CALENDARIA.Calendar.rainbowlands.Travel.Title") },
    content: `<form>
      <div class="form-group">
        <label>${game.i18n.localize("CALENDARIA.Calendar.rainbowlands.Travel.Amount")}</label>
        <div class="form-fields"><input type="number" name="amount" value="1" step="1" autofocus></div>
      </div>
      <div class="form-group">
        <label>${game.i18n.localize("CALENDARIA.Calendar.rainbowlands.Travel.Unit")}</label>
        <div class="form-fields"><select name="unit">
          <option value="day">${game.i18n.localize("CALENDARIA.Calendar.rainbowlands.Travel.Days")}</option>
          <option value="week">${game.i18n.localize("CALENDARIA.Calendar.rainbowlands.Travel.Weeks")}</option>
        </select></div>
      </div>
    </form>`,
    ok: {
      label: game.i18n.localize("CALENDARIA.Calendar.rainbowlands.Travel.Confirm"),
      icon: "fas fa-person-walking",
      callback: (_event, button) => ({
        amount: Number(button.form.elements.amount.value) || 0,
        unit: button.form.elements.unit.value,
      }),
    },
    rejectClose: false,
  });
  if (!result || !Number.isFinite(result.amount) || result.amount === 0) return null;

  const calendar = getActiveRainbowlandsCalendar();
  const daysInWeek = calendar?.daysInWeek || calendar?.weekdaysArray?.length || 7;
  const days = result.unit === "week" ? result.amount * daysInWeek : result.amount;
  await api.advanceTime({ day: days });
  return days;
}

/**
 * Create the public module API exposed on game.modules.get(MODULE_ID).api.
 * @returns {object}
 */
function createModuleApi() {
  return {
    calendarId: CALENDAR_ID,
    getCalendar: getActiveRainbowlandsCalendar,
    getCurrentWeek: (components = game.time.components) =>
      getActiveRainbowlandsCalendar()?.getCurrentWeek?.(components) ?? null,
    getCurrentWeekNumber: () =>
      getActiveRainbowlandsCalendar()?.getCurrentWeek?.(game.time.components)?.weekNumber ?? null,
    advanceDays: async (days, options = {}) => {
      const amount = Number(days);
      if (!Number.isFinite(amount) || amount === 0) return game.time.worldTime;
      return (await globalThis.CALENDARIA?.api?.advanceTime?.({ day: amount }, options)) ?? game.time.worldTime;
    },
    advanceWeeks: async (weeks, options = {}) => {
      const amount = Number(weeks);
      if (!Number.isFinite(amount) || amount === 0) return game.time.worldTime;
      const calendar = getActiveRainbowlandsCalendar();
      const daysInWeek = calendar?.daysInWeek || calendar?.weekdaysArray?.length || 7;
      return (await globalThis.CALENDARIA?.api?.advanceTime?.({ day: amount * daysInWeek }, options)) ?? game.time.worldTime;
    },
    getChromatypeThemeKey,
    openTravelDialog,
    getUvgMonthHazards,
    getAllUvgHazards,
    triggerUvgHazard,
  };
}


/**
 * Sync UVG atmospheric hazard presets into Calendaria's custom weather presets.
 * These presets never auto-generate; they are intended to be triggered manually.
 */
async function syncUvgWeatherPresets() {
  if (!game.user.isGM) return;
  try {
    const existing = game.settings.get(CALENDARIA_MODULE_ID, "customWeatherPresets") || [];
    const ours = buildUvgWeatherPresets();
    const ownIds = new Set(ours.map((p) => p.id));
    const merged = existing.filter((p) => !ownIds.has(p.id));
    merged.push(...ours);
    if (foundry.utils.equals(existing, merged)) return;
    await game.settings.set(CALENDARIA_MODULE_ID, "customWeatherPresets", merged);
  } catch (error) {
    console.error("calendaria-sdm | Failed to sync UVG weather presets:", error);
  }
}

/**
 * Trigger a UVG hazard by id: set its weather preset, or post a chat notice for terrain events.
 * @param {string} id - Hazard id
 * @param {object} [options] - Additional options passed to setWeather
 * @returns {Promise<object|null>}
 */
async function triggerUvgHazard(id, options = {}) {
  const hazard = getUvgHazard(id);
  if (!hazard) return null;
  if (hazard.kind === "weather") {
    await globalThis.CALENDARIA?.api?.setWeather?.(hazard.preset, options);
    return hazard;
  }
  const content = `<p><strong>${foundry.utils.escapeHTML(hazard.name)}</strong></p>`;
  await ChatMessage.create({ content, speaker: { alias: hazard.name } });
  return hazard;
}

const ATLAS_MODULE_ID = "3ds-atlas";
const ATLAS_CUSTOM_THEMES_SETTING = "customThemes";
const CHROMATYPE_THEME_PREFIX = "custom_wtf_chromatype_";

/**
 * Register the WTF/Chromatype custom themes with 3DS:ATLAS on this client.
 * Custom themes are stored per client in ATLAS, so each connected user gets
 * the same theme keys and the GM can select or force them.
 */
async function syncAtlasThemes() {
  if (!game.modules.get(ATLAS_MODULE_ID)?.active) return;
  try {
    const atlas = globalThis.ATLAS;
    const existing =
      atlas?.theme?.getCustomThemes?.() ||
      game.settings.get(ATLAS_MODULE_ID, ATLAS_CUSTOM_THEMES_SETTING) ||
      {};
    const themes = buildAtlasThemes();
    const merged = { ...existing };
    let changed = false;
    for (const [key, theme] of Object.entries(themes)) {
      const current = existing[key];
      if (
        current &&
        current.name === theme.name &&
        current.basePreset === theme.basePreset &&
        foundry.utils.equals(current.colors, theme.colors)
      ) {
        continue;
      }
      merged[key] = theme;
      changed = true;
    }
    if (!changed) return;

    await game.settings.set(ATLAS_MODULE_ID, ATLAS_CUSTOM_THEMES_SETTING, merged);

    // Re-apply registered module themes so newly synced/forced themes take effect immediately.
    const registered = atlas?.getRegisteredModules?.();
    if (registered) {
      for (const id of registered.keys()) atlas?.theme?.applyModuleTheme?.(id);
    }
  } catch (error) {
    console.error("calendaria-sdm | Failed to sync 3DS:ATLAS themes:", error);
  }
}


/**
 * Resolve the ATLAS theme key matching the current SDM Chromatype accent.
 * @returns {string|null}
 */
function getChromatypeThemeKey() {
  if (!game.settings.settings.has?.("sdm.chromatype")) return null;
  const color = game.settings.get("sdm", "chromatype");
  if (!color) return null;
  return `${CHROMATYPE_THEME_PREFIX}${String(color).toLowerCase()}`;
}

/**
 * Sync Calendaria (and any 3DS module already using a WTF Chromatype theme)
 * with the user's current SDM Chromatype selection.
 */
async function syncChromatypeTheme() {
  if (!game.modules.get(ATLAS_MODULE_ID)?.active) return;
  const key = getChromatypeThemeKey();
  const atlas = globalThis.ATLAS;
  if (!key || !atlas?.theme?.setModuleTheme) return;

  try {
    const selections = atlas.theme.getModuleThemes?.() || {};
    const calendariaTheme = selections.calendaria?.theme;

    // First-time/default selection follows the Chromatype accent.
    // Explicit non-Chromatype choices (e.g. WTF: Rainbowlands) are preserved.
    if (!calendariaTheme || calendariaTheme === "none") {
      await atlas.theme.setModuleTheme("calendaria", key);
      return;
    }

    for (const [moduleId, selection] of Object.entries(selections)) {
      if (selection?.theme?.startsWith(CHROMATYPE_THEME_PREFIX) && selection.theme !== key) {
        await atlas.theme.setModuleTheme(moduleId, key);
      }
      for (const [appKey, appTheme] of Object.entries(selection?.apps || {})) {
        if (appTheme?.startsWith(CHROMATYPE_THEME_PREFIX) && appTheme !== key) {
          await atlas.theme.setModuleTheme(moduleId, key, appKey);
        }
      }
    }
  } catch (error) {
    console.error("calendaria-sdm | Failed to sync Chromatype theme:", error);
  }
}

Hooks.once("ready", async () => {
  await syncAtlasThemes();
  await syncChromatypeTheme();
});

Hooks.on("updateSetting", (setting) => {
  if (setting?.key === "sdm.chromatype") {
    syncChromatypeTheme();
  }
});

Hooks.once("ready", () => {
  const module = game.modules.get(MODULE_ID);
  if (module) module.api = createModuleApi();
});

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "applied", {
    scope: "world",
    config: false,
    type: Boolean,
    default: false,
  });
});

// Calendaria initializes its calendar registry during its own ready hook,
// so register the calendar during calendaria.init (before that happens).
Hooks.once("calendaria.init", async () => {
  const api = globalThis.CALENDARIA?.api;
  if (!api) return;
  await api.addCalendar(CALENDAR_ID, rainbowlandsCalendar);
  registerQuickJumpWidgets(api);
});

Hooks.on("calendaria.ready", async ({ api }) => {
  if (!api.getCalendar?.(CALENDAR_ID)) {
    await api.addCalendar(CALENDAR_ID, rainbowlandsCalendar);
  }

  await syncCustomCalendarOption();
  await syncUvgWeatherPresets();

  if (!game.user.isGM || game.settings.get(MODULE_ID, "applied")) return;

  await api.switchCalendar(CALENDAR_ID);
  await game.settings.set(MODULE_ID, "applied", true);
});
