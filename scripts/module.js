import { rainbowlandsCalendar } from "./rainbowlands.js";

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
});

Hooks.on("calendaria.ready", async ({ api }) => {
  if (!api.getCalendar?.(CALENDAR_ID)) {
    await api.addCalendar(CALENDAR_ID, rainbowlandsCalendar);
  }

  await syncCustomCalendarOption();

  if (!game.user.isGM || game.settings.get(MODULE_ID, "applied")) return;

  await api.switchCalendar(CALENDAR_ID);
  await game.settings.set(MODULE_ID, "applied", true);
});
