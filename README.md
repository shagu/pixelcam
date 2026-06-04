# PixelCam

A lightweight GameBoy-style webcam in your browser. It crops your camera feed to 160×144 pixels, applies retro color palettes, dithering and generates nostalgic dot-matrix effects.

**100% Privacy-Friendly • Zero dependencies • Zero backend • Runs completely client-side.**

### > [Try the Live Demo](https://shagu.github.io/pixelcam/)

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
