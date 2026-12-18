# Daily weather and mounted presentation

Weather is cosmetic and follows the saved world clock. `weatherForDay` derives each day's condition and base wind from the world seed and day number. A day may repeat the previous condition. Weather does not change game rules or consume the game random stream.

| Condition | Cloud cover | Rain | Base wind |
| --- | --- | --- | --- |
| Clear | None | None | 18–48% |
| Slightly cloudy | Light | None | 35–72% |
| Overcast | Heavy, dark | None | 48–95% |
| Rainstorm | Full, dark | Yes | 85–135% |

Settings and Environment Lab can override daily weather for inspection. Wind also varies over time. The renderer blends changes over several seconds and uses wind to adjust wave amplitude, spacing, speed and component count. Rain uses the ambience volume setting and respects background suspension.

Knight cards and Cities & Knights robber chases use mounted presentation. The robber's movement starts when the rider reaches its old location, then the rider returns. Classic cards choose the nearest owned building as the visual departure point. Cities & Knights uses the deployed knight's location. Hoofbeats follow movement and respect sound effects settings. Reduced-motion settings skip travel animations.

Recording credits are in [ASSET-SOURCES.md](../apps/web/public/audio/ASSET-SOURCES.md).
