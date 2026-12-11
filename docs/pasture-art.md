# Pasture tile art

Pasture tiles use a seeded meadow texture with instanced 3D sheep, short grass tufts, and small wildflowers. Sheep have separate fleece, face, ears, muzzle, eyes, and legs so each animal reads clearly at board scale. Grass and flowers are distributed across the field without a fixed clearing around the production marker.

The renderer fades small details where they cross built roads. It keeps sheep away from the small footprint occupied by a village or city, without drawing a circular clearing. The production marker stays a 2D screen-space overlay.

Open **Pasture Gallery** from the main menu to inspect a single pasture, mixed terrain, a village, a road corridor, or larger map layouts. The art pass changes no resource, production, construction, or map-generation rules.
