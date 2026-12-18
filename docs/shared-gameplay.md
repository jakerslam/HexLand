# Shared gameplay registry

This inventory is the starting baseline for incremental standardization. Classic,
Seafarers, Cities & Knights and Traders & Barbarians currently use the standard
game shell. Explorers & Pirates uses a separate state model and an adapter for
the world renderer. The combined mode remains out of scope.

## Canonical components and interactions

| Capability | Canonical implementation | Current adoption |
| --- | --- | --- |
| Mode selection | GameModePicker, ScenarioMapPreview | All five |
| HUD frame | GameHudHeader | All five |
| Resources and standings | StandardGameHud | All five; expedition gold is an additional row |
| Construction drawer and cards | GameBuildDrawer, ConstructionTool | All five |
| Placement | worldInteraction.resolveWorldAction | Standard build/upgrade and expedition setup/basic construction |
| World rendering | WorldView | All five, with ruleset-specific projections |
| Upgrade confirmation | BuildingUpgradePopup | Standard structures and city development |
| Guidance | GuidancePrompt, contextualGuidance | Shared presentation, separate rule queries |
| Dialog focus | useDialogAccessibility | Shared primitive, adoption still in progress |
| Navigation icons | HudNavigationIcon, InterfaceIcon | Shared HUD |
| Trades | TradeDialog, PlayerTradeDialog | Standard shell; expansion-specific goods and expedition panels remain |
| Movement and cargo | WorldView and engine commands | Separate route and independent-unit rules |
| Save and replay | gameSaves and mode-specific replay adapters | Shared storage, distinct state formats |

## Interaction standards

Select a meaningful entity, show its highlight and relevant status, expose
available actions, preview where useful, then submit through the engine.
Immediate placement uses the shared target resolver. Actions requiring an
explicit decision retain a confirmation step. The resolver maps targets into
commands and never establishes legality. The engine validates every command.

Use progressive disclosure. Show required decisions and immediate objectives
first. Keep previously available actions discoverable when temporarily
unavailable, with their prerequisites or disabled reason. Put detailed
analysis and optional management in contextual views. HUD, construction
cards and world selection should lead to the same canonical interaction.
New mechanics should explain themselves through the relevant object or
notification where possible.

## Duplicate implementation audit

| Area | Classification | Status and next work |
| --- | --- | --- |
| Expedition placement confirmation | Unnecessary inconsistency | Direct placement migrated to shared target resolution |
| Expedition construction cards | Unnecessary inconsistency | Shared cards and costs in use |
| Development detail panel | Legacy implementation | Shared upgrade popup in use |
| Expedition HUD gold | Unnecessary inconsistency | Standard resource row styling in use |
| Expedition movement and manifests | Entity-specific functionality | Retain cargo and movement rules; compare shared selection and preview primitives next |
| Seafarers route ships and expedition vessels | Required by gameplay rules | Keep route ownership separate from moving units |
| Commodity and expedition trade | Legacy implementation | Audit shared exchange controls and differing restrictions |
| Card and required-decision panels | Justified rule differences, mixed styling | Migrate presentation and focus handling incrementally |
| Victory and replay | Legacy implementation | Compare presentation and preserve separate replay formats |
| Mobile camera and selection | Shared primitive with defects to monitor | Verify touch targets and camera behavior in all five modes |

## Capability inventory

| Capability | Modes or scenarios | Dependency or restriction |
| --- | --- | --- |
| Standard construction | All | Placement and costs vary by scenario |
| Maritime routes | Seafarers | Edge ownership and route connectivity |
| Independent ships and cargo | Explorers & Pirates | Movement allowance and capacity |
| City development and knights | Cities & Knights | City ownership, commodities and activation |
| Wonders | Seafarers wonder scenario | Scenario-specific claims and scoring |
| Rivers and bridges | Traders & Barbarians rivers | Crossings and gold rules |
| Caravans and wagons | Traders & Barbarians trade scenarios | Route and voting rules vary |
| Fishing and missions | Relevant expansion scenarios | Distinct tokens, cargo and delivery rules |
| Exploration | Seafarers and Explorers & Pirates | Different discovery and visibility rules |

The inventory describes supported configurations. It does not enable arbitrary
combinations. See [standard mode compatibility](standard-mode-compatibility.md)
for mechanical distinctions.

## Migration backlog

- Completed shared HUD frame, construction cards and immediate target mapping.
- Complete contextual entity selection for ships, wagons and mission locations.
- Compare movement previews and manifests while preserving distinct rules.
- Extract shared trading controls and resource transaction presentation.
- Consolidate required decisions, notifications, victory and replay presentation.
- Add matched desktop and mobile screenshots for each migrated interaction.
- Record performance baselines before and after each significant migration.

Independent adapters remain necessary where state and commands differ.
Document their dependencies and maintenance costs when changing them.
Run the cross-mode browser checks and engine tests after each migration.
