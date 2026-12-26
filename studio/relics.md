# Relics of the Drowned Foundry

The 1254 × 1254 master in [relics.png](../assets/relics.png) was generated for Last Vespers using the built-in OpenAI ImageGen tool. The project's existing [inventory art](../assets/items.png) supplied the painting reference. No external assets were used.

| Row | Left | Center | Right |
| --- | --- | --- | --- |
| First | Floodmark | Mooring cuffs | Bell keeper’s knot |
| Second | Ferryman’s boots | Wardplate | Tongue of fire |
| Third | Glass slippers | Last light | Winged bell, spare |

## Sampling

The image preserves the unaltered generation. Its painted column seams land at horizontal positions 417 and 836. The painted row seams land at vertical positions 390–391 and 809. Use 300% background width and horizontal positions 0%, 50% and 100%. Per-row heights and positions isolate each illustration for a square viewport.

| Row | Height | Vertical position | Approximate source interval |
| --- | --- | --- | --- |
| First | 321.54% | 0% | 0–389 px |
| Second | 301.44% | 46.78% | 392–807 px |
| Third | 289.38% | 98.72% | 810–1242 px |

## Generation prompt

```text
Use case: stylized-concept
Asset type: one square inventory texture atlas for the original fantasy roleplaying game Last Vespers. Exactly 3 columns and 3 rows of equal square cells. Nine icons, no text.
Image 1 supplies painting style only. This new atlas is THREE by THREE.
Give each icon a strong distinct shape and large color blocks readable at 46 pixels, rich dimensional highlights and fine oil-painted detailing, warm gilded leaf motifs, diffused light from above left, bright crisp edges against a very dark, almost black subtly brushed midnight navy ground, matching the reference artwork. Full bleed, invisible gutters. Precisely align centers to 1/6, 3/6 and 5/6 of the canvas on each axis. One item or matched pair centered inside each cell filling 85 percent of its square, entirely visible with a little navy breathing room on all sides. Keep pairs close together.
Read row by row, placed exactly as follows.
Top left, a silver-blue steel open coronet with engraved curling waves and a large sapphire-colored teardrop jewel.
Top center, a pair of teal leather forearm bracers tightly wrapped with heavy ivory mooring rope and brass rings.
Top right, a single broad polished brass ring threaded with a heavy, vivid red braided cord tied into a decorative sailor's knot.
Middle left, a pair of tarred brown tall leather ferryman's boots with bright brass buckles.
Middle center, a complete ornate breastplate of burnt black enamel with rounded brass pauldrons and an unmistakable branching kintsugi crack sealed in radiant gold down the center.
Middle right, a pair of deep crimson articulated gauntlets with orange-gold flame ornaments.
Bottom left, a pair of translucent ice-blue glass slippers edged with spiky sparkling frost crystals.
Bottom center, a radiant gold brooch shaped as an eight-pointed solar star with a luminous ivory pearl at its heart.
Bottom right, a small gilded handbell with brass wings on a burgundy silk ribbon.
Square 3 by 3 sprite atlas. No words, logos, hands, people, labels, borders, tile decorations or blank panels.
```

