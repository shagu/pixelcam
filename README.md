# PixelCam

A GameBoy webcam in the browser. Zero dependencies, zero backend. Runs completely client-side - no data is ever transmitted or stored.

Crops the camera feed to 160×144 (GameBoy resolution) and maps it through retro color palettes and effects.

## Color Schemes

| Palette | Colors |
|---------|--------|
| GameBoy Classic | 4 |
| GameBoy Pocket | 4 |
| GameBoy Color | 56 |
| Standard EGA | 16 |
| Standard VGA | 256 |
| Original | ∞ |

Cycle through them with the **Mode** button.

## Rendering Modes

| Mode | Description |
|------|-------------|
| Closest Match | Picks the palette colour nearest to each pixel (Euclidean in RGB space) |
| Full Palette | Stretches luminance so the darkest pixel maps to black and brightest to white, then quantizes |

Toggle between them with the **Color Range** button.

## Capture Variants

Each snapshot produces **3 image variants**:

| Variant | Resolution | Description |
|---------|-----------|-------------|
| Raw | 160×144 | Cropped camera feed, no processing |
| Processed | 160×144 | Palettized with current effects applied |
| Dot-Matrix | 480×432 | 3× upscaled with LCD grid pattern |

## Screenshot

![screenshot](./screenshot.png)
