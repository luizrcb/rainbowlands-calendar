# Rainbowlands Calendar for Calendaria

## Overview

This module adds the Rainbowlands calendar for WTF (When Time Fades), UVG (Ultraviolet Grasslands), and OGA (Our Golden Age) as an option in [Calendaria](https://foundryvtt.com/packages/calendaria).

## Features

- Adds the Rainbowlands calendar with 12 months, 7-day weeks, and four 13-week seasons.
- Seasonal week numbering based on the Rainbowlands week cycle.
- Week number badges in the HUD date bar, BigCal month view, and MiniCal month view.
- Quick `±1 day` and `±1 week` controls in the HUD and MiniCal, with localized labels.
- Dynamic daylight with solstices and equinoxes for sunrise/sunset and daylight curves.
- Date formats and day tooltips follow the client language automatically (English month-first, pt-BR day-first), and the Rainbowlands week is included in the tooltip, while keeping explicit Display Formats overrides intact.
- Rainbowlands climate zone with monthly temperature ranges and weather preset temperature bands.
- UVG monthly Unusual Weather and Catastrophe hazards as manually triggered custom weather presets or chat events.
- 33 custom 3DS:ATLAS themes: one for every SDM Chromatype color plus Rainbowlands, UVG, OGA, and When Time Fades themes.
- Optional automatic sync between the SDM Chromatype selection and the matching Calendaria theme.

## Weather and UVG hazards

To use automatic weather generation, enable **Auto Generate Weather** in Calendaria's weather settings. Grant **View Weather Forecast** permission to players/trusted users if they should see forecast icons.

The module syncs UVG hazards from the books as custom Calendaria weather presets (or chat notices for terrain events). They are never selected by automatic weather generation; trigger them manually from the Weather Picker or through the module API after rolling a weekly travel/misfortune check.

## Display formats and macros

Calendaria's display format tokens `[namedWeek]` and `[namedWeekAbbr]` can be used in **Settings → Display Formats** for headers and tooltips if you want the week name embedded directly in a date string. The calendar's week-view header uses `[namedWeek] QQQQ`.

The module exposes helpers on `game.modules.get("calendaria-sdm").api`:

```js
const api = game.modules.get("calendaria-sdm").api;
await api.advanceDays(1);
await api.advanceWeeks(1);
await api.openTravelDialog();
api.getCurrentWeek();
api.getUvgMonthHazards();
await api.triggerUvgHazard("icy-galestorm");
```

## Themes

The module registers 29 `WTF Chromatype — ...` themes and 4 thematic themes (`WTF: Rainbowlands`, `WTF: UVG`, `WTF: OGA`, `WTF: When Time Fades`) with 3DS:ATLAS. Choose them under **Configure Themes → Calendaria → Custom**. If the Calendaria theme is left on Default, it follows the user's SDM Chromatype selection automatically; explicit theme choices are preserved.

## Disclaimer

This module is an independent community project. It is **not affiliated with or endorsed by Calendaria or 3 Death Saves**. It simply adds the Rainbowlands calendar option to Calendaria using its API.

This module is also not affiliated with [Luka Rejec](https://patreon.com/wizardthieffighter) or [WTF Studio](https://www.wizardthieffighter.com/).

Please seek help with this module on its own [issue tracker](https://github.com/luizrcb/rainbowlands-calendar/issues), not from the Calendaria authors or 3 Death Saves.

## Acknowledgements

Huge thanks and praise to the Calendaria author and the team at 3 Death Saves for their amazing work and for building and sharing the Calendaria API that makes this module possible.

## Credits

When Time Fades (WTF), Ultraviolet Grasslands (UVG), Our Golden Age (OGA), and the Vastlands Guidebook (VLG) are copyright [Luka Rejec](https://patreon.com/wizardthieffighter).

## Installation

You can use one of the following installation methods:

1. Paste the following URL into the **Install Module** dialog on the Setup menu of the application:

       https://github.com/luizrcb/rainbowlands-calendar/releases/latest/download/module.json

2. Browse the repository's [Releases](https://github.com/luizrcb/rainbowlands-calendar/releases) page, where you can copy any `module.json` link for use in the Install Module dialog.
3. Download one of the .zip archives from the Releases page and extract it into your Foundry Data folder, under `Data/modules/calendaria-sdm`.

## Licenses

- **Source Code:** All source code files (javascript, css) are licensed under the [MIT License](https://en.wikipedia.org/wiki/MIT_License).
- **Foundry VTT:** The project is created following the Foundry VTT [Limited License Agreement for module development](https://foundryvtt.com/article/license/).
