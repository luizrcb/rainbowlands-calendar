import { rainbowlandsCalendar } from "./rainbowlands.js";

const MODULE_ID = "rainbowlands-calendar";
const CALENDAR_ID = "rainbowlands";

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "applied", {
    scope: "world",
    config: false,
    type: Boolean,
    default: false,
  });
});

Hooks.on("calendaria.ready", async ({ api }) => {
  await api.addCalendar(CALENDAR_ID, rainbowlandsCalendar);

  if (!game.user.isGM || game.settings.get(MODULE_ID, "applied")) return;

  await api.switchCalendar(CALENDAR_ID);
  await game.settings.set(MODULE_ID, "applied", true);
});
