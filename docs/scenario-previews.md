# Scenario selection previews

The new-game selector shows a seeded board preview and a short description for each Seafarers, Traders & Barbarians, and Explorers & Pirates scenario. Previews use the same world generation as the selected ruleset. Fogged tiles are projected through the expedition player view or replaced with neutral placeholders for Seafarers. River courses are drawn from the scenario state. The previews are illustrative seeds, and the playable match can use a different seed.

The mode and scenario dropdowns share the keyboard-accessible styled control. Scenario selectors avoid nesting interactive controls in HTML labels.

The [browser check](../scripts/scenario-preview-browser-check.ts) selects every available desktop scenario and representative landscape mobile scenarios, verifies the selected value and preview, and checks for page errors. The captures include [Seafarers](visuals/scenarios/seafarers-desktop.png), [Traders & Barbarians](visuals/scenarios/traders-desktop.png) and [Explorers & Pirates](visuals/scenarios/explorers-mobile.png). Mobile validation uses Chromium emulation.
