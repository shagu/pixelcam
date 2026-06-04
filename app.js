(() => {
  'use strict'

  // dimensions
  const SRC_W = 160
  const SRC_H = 144
  const DOT_SCALE = 3
  const DOT_W = SRC_W * DOT_SCALE + 1
  const DOT_H = SRC_H * DOT_SCALE + 1

  // 2x2 Bayer threshold matrix (values 0-3)
  const BAYER_2X2 = [
    [0, 2],
    [3, 1],
  ]

  // 4x4 Bayer threshold matrix (values 0-15)
  const BAYER_4X4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5],
  ]

  // 8x8 Bayer threshold matrix (values 0-63)
  const BAYER_8X8 = [
    [ 0, 48, 12, 60,  3, 51, 15, 63],
    [32, 16, 44, 28, 35, 19, 47, 31],
    [ 8, 56,  4, 52, 11, 59,  7, 55],
    [40, 24, 36, 20, 43, 27, 39, 23],
    [ 2, 50, 14, 62,  1, 49, 13, 61],
    [34, 18, 46, 30, 33, 17, 45, 29],
    [10, 58,  6, 54,  9, 57,  5, 53],
    [42, 26, 38, 22, 41, 25, 37, 21],
  ]

  // palette data — each entry: { id, name, colors: [[r,g,b], ...] | null }
  // colors is null for the passthrough 'original' palette
  const PALETTES = [
    {
      id: 'gb-classic',
      name: 'GameBoy Classic',
      colors: [
        [8, 24, 32],
        [52, 104, 86],
        [136, 192, 112],
        [224, 248, 208],
      ],
    },
    {
      id: 'gb-pocket',
      name: 'GameBoy Pocket',
      // 4-shade grayscale
      colors: [
        [0, 0, 0],
        [85, 85, 85],
        [170, 170, 170],
        [255, 255, 255],
      ],
    },
    {
      id: 'gb-color',
      name: 'GameBoy Color',
      // 56 colors: 7 hue groups × 8 brightness levels (matches GBC hardware)
      colors: [
        // grays
        [0, 0, 0], [64, 64, 64], [100, 100, 100], [160, 160, 160],
        [128, 128, 128], [192, 192, 192], [224, 224, 224], [255, 255, 255],
        // reds
        [128, 32, 32], [192, 48, 48], [220, 90, 90], [244, 108, 108],
        [232, 120, 120], [255, 160, 160], [255, 200, 200], [255, 224, 224],
        // greens
        [32, 128, 32], [48, 192, 48], [90, 220, 90], [108, 244, 108],
        [120, 232, 120], [160, 255, 160], [200, 255, 200], [224, 255, 224],
        // blues
        [32, 32, 128], [48, 48, 192], [90, 90, 220], [108, 108, 244],
        [120, 120, 232], [160, 160, 255], [200, 200, 255], [224, 224, 255],
        // yellows / oranges
        [128, 80, 32], [192, 112, 32], [220, 144, 64], [244, 172, 32],
        [232, 168, 80], [255, 192, 112], [255, 216, 144], [255, 240, 176],
        // purples / magentas
        [128, 32, 128], [192, 48, 192], [220, 80, 220], [244, 108, 244],
        [200, 112, 200], [232, 144, 232], [244, 176, 244], [255, 208, 255],
        // cyans / teals
        [32, 128, 128], [48, 192, 192], [80, 220, 220], [108, 244, 244],
        [112, 216, 216], [144, 240, 240], [176, 255, 255], [208, 255, 255],
      ],
    },
    {
      id: 'ega-16',
      name: 'Standard EGA',
      // IBM EGA 16-color palette (DAC values × 51 to approximate standard EGA colors)
      colors: [
        [0, 0, 0],         // black
        [0, 0, 170],       // blue
        [0, 170, 0],       // green
        [0, 170, 170],     // cyan
        [170, 0, 0],       // red
        [170, 0, 170],     // magenta
        [139, 119, 42],    // brown
        [170, 170, 170],   // light gray
        [85, 85, 85],      // dark gray
        [85, 85, 255],     // light blue
        [85, 255, 85],     // light green
        [85, 255, 255],    // light cyan
        [255, 85, 85],     // light red
        [255, 85, 255],    // light magenta
        [255, 255, 85],    // yellow
        [255, 255, 255],   // white
      ],
    },
    {
      id: 'vga-256',
      name: 'Standard VGA',
      // xterm-256: 16 ansi base + 6x6x6 color cube (levels 0/95/135/175/215/255) + 24 gray steps
      colors: (() => {
        const arr = [
          [0, 0, 0], [128, 0, 0], [0, 128, 0], [128, 128, 0],
          [0, 0, 128], [128, 0, 128], [0, 128, 128], [192, 192, 192],
          [128, 128, 128], [255, 0, 0], [0, 255, 0], [255, 255, 0],
          [0, 0, 255], [255, 0, 255], [0, 255, 255], [255, 255, 255],
        ]
        const levels = [0, 95, 135, 175, 215, 255]
        for (let r = 0; r < 6; r++)
          for (let g = 0; g < 6; g++)
            for (let b = 0; b < 6; b++)
              arr.push([levels[r], levels[g], levels[b]])
        for (let i = 0; i < 24; i++) {
          const v = 8 + i * 10
          arr.push([v, v, v])
        }
        return arr
      })(),
    },
    {
      id: 'original',
      name: 'Original',
      colors: null,
    },
  ]

  // dom references
  const video = document.getElementById('video')
  const viewport = document.getElementById('viewport')
  const vctx = viewport.getContext('2d')
  const bufCrop = document.getElementById('buf-crop')
  const bufCropCtx = bufCrop.getContext('2d', { willReadFrequently: true })
  const bufProc = document.getElementById('buf-proc')
  const bufProcCtx = bufProc.getContext('2d')
  const bufDot = document.getElementById('buf-dot')
  const bufDotCtx = bufDot.getContext('2d')

  const btnMode = document.getElementById('btn-mode')
  const btnStream = document.getElementById('btn-stream')
  const btnFacing = document.getElementById('btn-facing')
  const btnDot = document.getElementById('btn-dotmatrix')
  const btnDither = document.getElementById('btn-dithering')
  const btnRange = document.getElementById('btn-range')
  const btnSnap = document.getElementById('btn-snapshot')
  const btnBurst = document.getElementById('btn-burst')
  const btnGallery = document.getElementById('btn-gallery')
  const galleryCount = document.getElementById('gallery-count')
  const galleryPreview = document.getElementById('gallery-preview')
  const galleryPreviewCtx = galleryPreview.getContext('2d')
  const modeName = document.getElementById('mode-name')
  const modeCount = document.getElementById('mode-count')
  const rangeName = document.getElementById('range-name')
  const rangeCount = document.getElementById('range-count')
  const errorMsg = document.getElementById('error-msg')

  const modal = document.getElementById('modal')
  const snapGrid = document.getElementById('snap-grid')
  const modalTitle = document.getElementById('modal-title')
  const btnDownloadAll = document.getElementById('btn-download-all')
  const btnClearGallery = document.getElementById('btn-clear-gallery')
  const btnCloseModal = document.getElementById('btn-close-modal')
  const countdown = document.getElementById('countdown')

  // no smoothing anywhere
  for (const c of [vctx, bufCropCtx, bufProcCtx, bufDotCtx]) {
    c.imageSmoothingEnabled = false
  }

  // state
  let paletteIndex = 0       // gb classic default
  let pixelcamMode = true    // filtered vs passthrough
  let dotMatrixDesired = true // user intent
  let dotMatrixOn = false    // effective (needs scale ≥ 3)
  let fullRangeMode = false  // false = nearest-color, true = stretch luma first
  let ditherDesiredMode = 2  // remember user choice: 0=off, 1=2x2, 2=4x4 (default), 3=8x8
  let ditherMode = 2         // effective runtime state used by loops
  let currentScale = 1
  let currentFacingMode = 'user'

  // palette quantization with per-palette LUT cache
  const paletteCache = new WeakMap()

  function getPaletteFlat(palette) {
    if (!palette.colors) return null
    let cache = paletteCache.get(palette)
    if (!cache) {
      const flat = new Uint8Array(palette.colors.length * 3)
      for (let i = 0; i < palette.colors.length; i++) {
        flat[i * 3] = palette.colors[i][0]
        flat[i * 3 + 1] = palette.colors[i][1]
        flat[i * 3 + 2] = palette.colors[i][2]
      }
      cache = { flat, lut: new Int16Array(1 << 15).fill(-1) }
      paletteCache.set(palette, cache)
    }
    return cache
  }

  // saturation boost: pushes channels away from luma to keep chromatic palette colors vivid
  // auto-disabled for pure-grayscale palettes
  const SAT_BOOST = 1.6

  function boostSaturation(r, g, b) {
    const luma = 0.299 * r + 0.587 * g + 0.114 * b
    let nr = luma + (r - luma) * SAT_BOOST
    let ng = luma + (g - luma) * SAT_BOOST
    let nb = luma + (b - luma) * SAT_BOOST
    if (nr < 0) nr = 0; else if (nr > 255) nr = 255
    if (ng < 0) ng = 0; else if (ng > 255) ng = 255
    if (nb < 0) nb = 0; else if (nb > 255) nb = 255
    return [nr | 0, ng | 0, nb | 0]
  }

  // nearest-color quantization with 5-bit LUT cache for speed
  function quantizeImageData(imageData, palette) {
    // passthrough mode — no palette, skip quantization
    if (!palette.colors) return
    const cache = getPaletteFlat(palette)
    const flat = cache.flat
    const lut = cache.lut
    const nColors = flat.length / 3
    const data = imageData.data
    // skip saturation boost for grayscale-only palettes
    let isGrayPalette = true
    for (let p = 0; p < nColors; p++) {
      if (flat[p * 3] !== flat[p * 3 + 1] || flat[p * 3] !== flat[p * 3 + 2]) {
        isGrayPalette = false
        break
      }
    }
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i], g = data[i + 1], b = data[i + 2]
      if (!isGrayPalette) {
        const boosted = boostSaturation(r, g, b)
        r = boosted[0]; g = boosted[1]; b = boosted[2]
      }
      // 5-bit key for LUT lookup
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)
      let idx = lut[key]
      if (idx < 0) {
        let best = 0
        let bestD = Infinity
        for (let p = 0; p < nColors; p++) {
          const dr = r - flat[p * 3]
          const dg = g - flat[p * 3 + 1]
          const db = b - flat[p * 3 + 2]
          const d = dr * dr + dg * dg + db * db
          if (d < bestD) { bestD = d; best = p }
        }
        idx = best
        lut[key] = idx
      }
      data[i] = flat[idx * 3]
      data[i + 1] = flat[idx * 3 + 1]
      data[i + 2] = flat[idx * 3 + 2]
    }
  }

  // luma min/max measurement
  let lastLumaMin = 0, lastLumaMax = 255
  function measureLuma(imageData) {
    const data = imageData.data
    let lo = 255, hi = 0
    for (let i = 0; i < data.length; i += 4) {
      const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      if (l < lo) lo = l
      if (l > hi) hi = l
    }
    lastLumaMin = lo | 0
    lastLumaMax = hi | 0
  }

  // stretch luma so darkest pixel → black, brightest → white, preserving chroma offsets
  function stretchLuminance(imageData) {
    measureLuma(imageData)
    const data = imageData.data
    const range = lastLumaMax - lastLumaMin
    if (range < 1) return
    const lumaMin = lastLumaMin
    const scale = 255 / range
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const l = 0.299 * r + 0.587 * g + 0.114 * b
      const newL = (l - lumaMin) * scale
      const dl = newL - l
      let nr = r + dl, ng = g + dl, nb = b + dl
      if (nr < 0) nr = 0; else if (nr > 255) nr = 255
      if (ng < 0) ng = 0; else if (ng > 255) ng = 255
      if (nb < 0) nb = 0; else if (nb > 255) nb = 255
      data[i] = nr | 0
      data[i + 1] = ng | 0
      data[i + 2] = nb | 0
    }
  }

  // unified dithering: adapts to ditherMode (0=Off, 1=2x2, 2=4x4, 3=8x8)
  // grayscale dither via normalized Bayer threshold offset
  function applyDithering(imageData, palette) {
    if (ditherMode === 0 || !palette || !palette.colors) return

    const data = imageData.data
    const w = imageData.width
    const h = imageData.height

    // select matrix properties depending on the state
    let size, matrix
    if (ditherMode === 1) { size = 2; matrix = BAYER_2X2 }
    else if (ditherMode === 2) { size = 4; matrix = BAYER_4X4 }
    else { size = 8; matrix = BAYER_8X8 }

    const maxVal = size * size

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const r = data[i], g = data[i + 1], b = data[i + 2]

        const mx = x % size
        const my = y % size

        // extract perceived luminance
        const brightness = 0.299 * r + 0.587 * g + 0.114 * b

        // scale Bayer index into a clean normalized 0.0–1.0 range
        const bayerNormalized = (matrix[my][mx] + 0.5) / maxVal

        // apply contrast shift (dampened to 52 for optimal checkerboards)
        const ditherOffset = (bayerNormalized - 0.5) * 52

        // apply offset directly to original R, G, B channels to preserve color
        data[i]     = Math.max(0, Math.min(255, r + ditherOffset)) | 0
        data[i + 1] = Math.max(0, Math.min(255, g + ditherOffset)) | 0
        data[i + 2] = Math.max(0, Math.min(255, b + ditherOffset)) | 0
      }
    }
  }

  // expand 1x → 3x: 2x2 source block + black gutter per pixel
  function expandDotMatrix(srcImageData, dstImageData, gutter = [0, 0, 0]) {
    const sw = srcImageData.width, sh = srcImageData.height
    const dw = dstImageData.width
    const sd = srcImageData.data
    const dd = dstImageData.data
    const gR = gutter[0], gG = gutter[1], gB = gutter[2]

    // Fill entire destination with gutter color (black frame on all 4 edges)
    for (let i = 0; i < dd.length; i += 4) {
      dd[i] = gR; dd[i + 1] = gG; dd[i + 2] = gB; dd[i + 3] = 255
    }

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const si = (y * sw + x) * 4
        const r = sd[si], g = sd[si + 1], b = sd[si + 2]
        const dx = x * 3 + 1, dy = y * 3 + 1
        for (let oy = 0; oy < 3; oy++) {
          for (let ox = 0; ox < 3; ox++) {
            const di = ((dy + oy) * dw + (dx + ox)) * 4
            const isGutter = ox === 2 || oy === 2
            if (isGutter) {
              dd[di] = gR; dd[di + 1] = gG; dd[di + 2] = gB
            } else {
              dd[di] = r; dd[di + 1] = g; dd[di + 2] = b
            }
            dd[di + 3] = 255
          }
        }
      }
    }
  }

  // crop video to 160x144 centered, maintaining 10:9 ratio
  function drawCroppedVideo(ctx) {
    const vw = video.videoWidth
    const vh = video.videoHeight
    if (!vw || !vh) return false
    const targetAspect = SRC_W / SRC_H
    const srcAspect = vw / vh
    let sx, sy, sW, sH
    if (srcAspect > targetAspect) {
      // crop sides
      sH = vh
      sW = Math.round(vh * targetAspect)
      sx = Math.floor((vw - sW) / 2)
      sy = 0
    } else {
      sW = vw
      sH = Math.round(vw / targetAspect)
      sx = 0
      sy = Math.floor((vh - sH) / 2)
    }
    ctx.drawImage(video, sx, sy, sW, sH, 0, 0, SRC_W, SRC_H)
    return true
  }

  // returns { scale, canDot }
  // scale     = 1, 2, 3, 4, 5, ... — linear integer scaling
  // canDot    = true only when scale ≥ 3 AND the dot-matrix canvas fits
  function computeScale() {
    const wrap = document.getElementById('viewport-wrap')
    if (!wrap) return { scale: 1, canDot: false }

    /* read exact layout dimensions computed by css flexbox */
    const availW = wrap.clientWidth
    const availH = wrap.clientHeight

    if (availW <= 0 || availH <= 0) return { scale: 1, canDot: false }

    /* largest integer scale that fits as 160×scale × 144×scale */
    const scale = Math.max(1, Math.min(Math.floor(availW / SRC_W), Math.floor(availH / SRC_H)))

    /* dot-matrix is available for every scale ≥ 3.  The
       unifiedMultiplier is computed in applyScale() and clamped
       there if the scaled canvas would overflow. */
    let canDot = scale >= DOT_SCALE

    return { scale, canDot }
  }

  function applyScale() {
    const wrap = document.getElementById('viewport-wrap')
    const availW = wrap.clientWidth
    const availH = wrap.clientHeight

    const result = computeScale()
    /* harmonize scale with the 3×3 dot-matrix grid: round down
       to nearest multiple of DOT_SCALE so both modes render at
       identical CSS dimensions (160·3k+correction = 481·k) */
    let scale = result.scale
    if (result.canDot) {
      scale = Math.floor(result.scale / DOT_SCALE) * DOT_SCALE
    }
    currentScale = scale

    const canDot = result.canDot
    btnDot.disabled = !canDot
    dotMatrixOn = dotMatrixDesired && canDot
    btnDither.disabled = !pixelcamMode
    // if not in pixelcam mode, effective dither is off but preference is remembered
    ditherMode = pixelcamMode ? ditherDesiredMode : 0

    if (pixelcamMode && dotMatrixOn) {
      if (viewport.width !== DOT_W) viewport.width = DOT_W
      if (viewport.height !== DOT_H) viewport.height = DOT_H

      let unifiedMultiplier = Math.max(1, Math.round(currentScale / DOT_SCALE))
      // clamp to what actually fits
      const maxM = Math.min(Math.floor(availW / DOT_W), Math.floor(availH / DOT_H))
      if (maxM < 1) {
        // dot-matrix canvas doesn't fit at all — disable it
        dotMatrixOn = false
        btnDot.disabled = true
        btnDither.disabled = true
      } else {
        unifiedMultiplier = Math.max(1, Math.min(unifiedMultiplier, maxM))
        viewport.style.width = (DOT_W * unifiedMultiplier) + 'px'
        viewport.style.height = (DOT_H * unifiedMultiplier) + 'px'
      }
    } else {
      /* linear integer scaling: 1x = 160×144, 2x = 320×288, 3x = 480×432, etc.
         +1px per 3× block moiré prevention / size consistency with dot-matrix mode */
      if (viewport.width !== SRC_W) viewport.width = SRC_W
      if (viewport.height !== SRC_H) viewport.height = SRC_H

      const cssCorrection = Math.floor(currentScale / DOT_SCALE)
      const cssW = SRC_W * currentScale + cssCorrection
      const cssH = SRC_H * currentScale + cssCorrection
      viewport.style.width = cssW + 'px'
      viewport.style.height = cssH + 'px'
    }

    vctx.imageSmoothingEnabled = false

    updateOverlayButtons()
  }

  function updateOverlayButtons() {
    btnStream.classList.toggle('active', pixelcamMode)
    btnStream.title = `Toggle original / pixelcam (current: ${pixelcamMode ? 'PixelCam' : 'Original'})`
    btnFacing.classList.toggle('active', currentFacingMode === 'user')
    btnFacing.title = `Facing Mode: ${currentFacingMode}`
    btnDot.classList.toggle('active', dotMatrixOn)
    btnDot.title = `Toggle dot-matrix LCD effect (current: ${dotMatrixOn ? 'On' : 'Off'})`
    // single .active class for any enabled dither mode
    btnDither.classList.toggle('active', ditherMode > 0)
    if (ditherMode === 2) btnDither.title = 'Dithering: Bayer 4x4'
    else btnDither.title = 'Dithering: OFF'
  }

  // main render loop
  function render() {
    if (video.readyState >= 2) {
      vctx.fillRect(0, 0, viewport.width, viewport.height)
      drawCroppedVideo(bufCropCtx)

      const palette = PALETTES[paletteIndex]

      if (!pixelcamMode) {
        vctx.drawImage(bufCrop, 0, 0)
      } else {
        // quantize, dither, and optionally expand
        const img = bufCropCtx.getImageData(0, 0, SRC_W, SRC_H)
        if (fullRangeMode) stretchLuminance(img)
        else measureLuma(img)
        if (ditherMode > 0) applyDithering(img, palette)
        quantizeImageData(img, palette)
        bufProcCtx.putImageData(img, 0, 0)

        if (dotMatrixOn && currentScale >= DOT_SCALE) {
          const dotImg = bufDotCtx.createImageData(DOT_W, DOT_H)
          expandDotMatrix(img, dotImg)
          bufDotCtx.putImageData(dotImg, 0, 0)
          vctx.drawImage(bufDot, 0, 0)
        } else {
          vctx.drawImage(bufProc, 0, 0)
        }
      }
    }
    requestAnimationFrame(render)
  }

  // each shot produces 3 variants: raw (160x144), processed (160x144), dot-matrix (480x432)
  function captureSnapshot() {
    if (video.readyState < 2) return null
    drawCroppedVideo(bufCropCtx)
    const rawImg = bufCropCtx.getImageData(0, 0, SRC_W, SRC_H)

    const palette = PALETTES[paletteIndex]
    const procImg = new ImageData(
      new Uint8ClampedArray(rawImg.data),
      SRC_W,
      SRC_H,
    )
    if (fullRangeMode) stretchLuminance(procImg)
    else measureLuma(procImg)
    if (ditherMode > 0) applyDithering(procImg, palette)
    quantizeImageData(procImg, palette)

    // raw 1x
    const rawCanvas = document.createElement('canvas')
    rawCanvas.width = SRC_W; rawCanvas.height = SRC_H
    rawCanvas.getContext('2d').putImageData(rawImg, 0, 0)

    // processed 1x
    const procCanvas = document.createElement('canvas')
    procCanvas.width = SRC_W; procCanvas.height = SRC_H
    procCanvas.getContext('2d').putImageData(procImg, 0, 0)

    // processed 3x + dot-matrix
    const dotCanvas = document.createElement('canvas')
    dotCanvas.width = DOT_W; dotCanvas.height = DOT_H
    const dctx = dotCanvas.getContext('2d')
    const dotImg = dctx.createImageData(DOT_W, DOT_H)
    expandDotMatrix(procImg, dotImg)
    dctx.putImageData(dotImg, 0, 0)

    const shot = {
      ts: new Date().toISOString().replace(/[:.]/g, '-'),
      rawUrl: '',
      procUrl: '',
      dotUrl: '',
    }
    addToGallery(shot)
    // blob URLs (not data:) so browsers don't block them
    canvasToBlobUrl(rawCanvas).then((u) => { shot.rawUrl = u; refreshGalleryUrls(shot) })
    canvasToBlobUrl(procCanvas).then((u) => { shot.procUrl = u; refreshGalleryUrls(shot) })
    canvasToBlobUrl(dotCanvas).then((u) => { shot.dotUrl = u; refreshGalleryUrls(shot) })
    return shot
  }

  function canvasToBlobUrl(canvas) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob ? URL.createObjectURL(blob) : '')
      }, 'image/png')
    })
  }

  // update gallery DOM when blob URLs resolve
  function refreshGalleryUrls(shot) {
    // Update gallery button preview when processed URL is ready (always)
    if (shot.procUrl) updateGalleryPreview()

    // Only update grid items if modal is open
    if (modal.hidden) return
    const nodes = snapGrid.querySelectorAll(`[data-shot-ts="${shot.ts}"]`)
    nodes.forEach((el) => {
      const url = shot[el.dataset.shotKey]
      if (!url) return
      if (el.tagName === 'IMG') el.src = url
      else el.href = url
    })
  }

  // gallery: newest first, stored as blob URLs
  const gallery = []

  function addToGallery(shot) {
    gallery.unshift(shot)
    updateGalleryButton()
  }
  function updateGalleryButton() {
    galleryCount.textContent = String(gallery.length)
    btnGallery.disabled = gallery.length === 0
    // update preview: show last processed image or dark placeholder
    updateGalleryPreview()
  }

  // track last previewed shot ts so stale onload callbacks don't overwrite
  let previewedShotTs = ''
  let previewRawImg = null
  let previewProcImg = null

  function updateGalleryPreview() {
    if (gallery.length === 0) {
      galleryPreview.hidden = true
      return
    }
    const last = gallery[0]
    const hasData = last.rawUrl || last.procUrl
    if (!hasData) {
      galleryPreview.hidden = true
      return
    }
    // bail out if we already rendered this shot
    if (previewedShotTs === last.ts) return

    const needsRaw = last.rawUrl && previewRawImg?.src !== last.rawUrl
    const needsProc = last.procUrl && previewProcImg?.src !== last.procUrl
    let loaded = 0
    const total = (needsRaw ? 1 : 0) + (needsProc ? 1 : 0)
    // if nothing new to load, just redraw with cached images
    if (total === 0) {
      drawPreview(last)
      return
    }

    function onImageLoad() {
      loaded++
      if (loaded < total) return
      previewedShotTs = last.ts
      drawPreview(last)
    }

    if (needsRaw) {
      const img = new Image()
      img.onload = () => { previewRawImg = img; onImageLoad() }
      img.src = last.rawUrl
    }
    if (needsProc) {
      const img = new Image()
      img.onload = () => { previewProcImg = img; onImageLoad() }
      img.src = last.procUrl
    }
  }

  function drawPreview(last) {
    galleryPreview.hidden = false
    galleryPreviewCtx.imageSmoothingEnabled = false
    galleryPreviewCtx.imageSmoothingQuality = 'nearest'
    // dark background
    galleryPreviewCtx.fillStyle = '#0a0f0a'
    galleryPreviewCtx.fillRect(0, 0, 320, 144)
    // 1px divider line
    galleryPreviewCtx.fillStyle = '#2a3a2a'
    galleryPreviewCtx.fillRect(159, 0, 2, 144)
    // raw on left half
    if (previewRawImg) {
      galleryPreviewCtx.drawImage(previewRawImg, 0, 0, 160, 144)
    }
    // processed on right half
    if (previewProcImg) {
      galleryPreviewCtx.drawImage(previewProcImg, 161, 0, 159, 144)
    }
  }
  function clearGallery() {
    for (const shot of gallery) {
      if (shot.rawUrl) URL.revokeObjectURL(shot.rawUrl)
      if (shot.procUrl) URL.revokeObjectURL(shot.procUrl)
      if (shot.dotUrl) URL.revokeObjectURL(shot.dotUrl)
    }
    gallery.length = 0
    updateGalleryButton()
    modal.hidden = true
  }

  const VARIANTS = [
    { key: 'rawUrl',  label: 'Raw',           suffix: 'raw' },
    { key: 'procUrl', label: 'Processed',     suffix: 'processed' },
    { key: 'dotUrl', label: 'Dot-Matrix 3×', suffix: 'dotmatrix' },
  ]

  // stagger downloads so browsers don't throttle them
  function downloadAll(shots) {
    let delay = 0
    shots.forEach((shot, i) => {
      const idxSuffix = shots.length === 1 ? '' : '-' + String(i + 1).padStart(2, '0')
      VARIANTS.forEach((v) => {
        const filename = `pixelcam-${shot.ts}-${v.suffix}${idxSuffix}.png`
        setTimeout(() => triggerDownload(shot[v.key], filename), delay)
        delay += 150
      })
    })
  }
  function triggerDownload(url, filename) {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  function renderShotsInto(container, shots) {
    container.innerHTML = ''
    shots.forEach((shot, i) => {
      const idxSuffix = shots.length === 1 ? '' : '-' + String(i + 1).padStart(2, '0')
      const group = document.createElement('div')
      group.className = 'snap-group'
      VARIANTS.forEach((v) => {
        const fig = document.createElement('figure')
        const cap = document.createElement('figcaption')
        cap.textContent = v.label
        fig.appendChild(cap)

        const link = document.createElement('a')
        link.href = shot[v.key] || '#'
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        link.className = 'snap-img-link'
        link.title = 'Open image in new tab'
        link.dataset.shotTs = shot.ts
        link.dataset.shotKey = v.key
        const img = document.createElement('img')
        img.src = shot[v.key] || ''
        img.alt = `${v.label} snapshot`
        img.dataset.shotTs = shot.ts
        img.dataset.shotKey = v.key
        link.appendChild(img)
        fig.appendChild(link)

        const dl = document.createElement('a')
        dl.href = shot[v.key] || '#'
        dl.download = `pixelcam-${shot.ts}-${v.suffix}${idxSuffix}.png`
        dl.textContent = 'Download'
        dl.dataset.shotTs = shot.ts
        dl.dataset.shotKey = v.key
        fig.appendChild(dl)

        group.appendChild(fig)
      })
      container.appendChild(group)
    })
  }

  let currentModalShots = []

  function showGallery() {
    if (!gallery.length) return
    currentModalShots = gallery.slice()
    modalTitle.textContent = `Gallery (${gallery.length})`
    btnClearGallery.hidden = false
    renderShotsInto(snapGrid, currentModalShots)
    modal.hidden = false
  }

  // white flash overlay on capture
  const flashEl = document.getElementById('flash')
  function positionFlash() {
    const r = viewport.getBoundingClientRect()
    const wrapR = viewport.parentElement.getBoundingClientRect()
    flashEl.style.left = (r.left - wrapR.left) + 'px'
    flashEl.style.top = (r.top - wrapR.top) + 'px'
    flashEl.style.width = r.width + 'px'
    flashEl.style.height = r.height + 'px'
  }
  function flashCapture() {
    positionFlash()
    flashEl.hidden = false
    // restart css animation
    flashEl.classList.remove('active')
    void flashEl.offsetWidth
    flashEl.classList.add('active')
    clearTimeout(flashCapture._t)
    flashCapture._t = setTimeout(() => {
      flashEl.classList.remove('active')
      flashEl.hidden = true
    }, 240)
  }

  function takeSnapshot() {
    const shot = captureSnapshot()
    if (shot) flashCapture()
  }

  // burst: 5s countdown then 5 shots at 1/sec
  const BURST_DELAY_S = 5
  const BURST_COUNT = 5
  const BURST_INTERVAL_MS = 1000
  let burstActive = false

  function showCountdown(text) {
    countdown.textContent = text
    countdown.hidden = false
  }
  function hideCountdown() {
    countdown.hidden = true
  }

  async function runBurst() {
    if (burstActive) return
    burstActive = true
    btnBurst.disabled = true
    btnSnap.disabled = true
    try {
      // countdown
      for (let s = BURST_DELAY_S; s > 0; s--) {
        showCountdown(String(s))
        await new Promise((r) => setTimeout(r, 1000))
      }
      hideCountdown()
      // shoot frames
      for (let i = 0; i < BURST_COUNT; i++) {
        captureSnapshot()
        flashCapture()
        if (i < BURST_COUNT - 1) {
          await new Promise((r) => setTimeout(r, BURST_INTERVAL_MS))
        }
      }
    } finally {
      hideCountdown()
      burstActive = false
      btnBurst.disabled = false
      btnSnap.disabled = false
    }
  }

  function paletteLabel(p) {
    return p.colors ? `${p.name} (${p.colors.length})` : p.name
  }

  function updateModeButton() {
    const p = PALETTES[paletteIndex]
    modeName.textContent = p.name
    modeCount.textContent = p.colors
      ? `(${p.colors.length} Colors)`
      : '(16.7M Colors)'
  }

  // event handlers
  btnMode.addEventListener('click', () => {
    paletteIndex = (paletteIndex + 1) % PALETTES.length
    updateModeButton()
  })

  btnStream.addEventListener('click', () => {
    pixelcamMode = !pixelcamMode
    btnDither.disabled = !pixelcamMode
    updateOverlayButtons()
    applyScale()
  })

  btnFacing.addEventListener('click', async () => {
    currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user'
    updateOverlayButtons()
    await startCamera(currentFacingMode)
  })

  btnDot.addEventListener('click', () => {
    if (btnDot.disabled) return
    dotMatrixDesired = !dotMatrixDesired
    applyScale()
  })

  btnDither.addEventListener('click', () => {
    if (btnDither.disabled) return
    // cycle user preference through Off (0) → 4x4 (2) → Off
    ditherDesiredMode = ditherDesiredMode === 0 ? 2 : 0
    updateOverlayButtons()
    applyScale()
  })

  btnRange.addEventListener('click', () => {
    fullRangeMode = !fullRangeMode
    rangeName.textContent = fullRangeMode ? 'Full Palette' : 'Closest Match'
    rangeCount.textContent = fullRangeMode
      ? `(${lastLumaMin}\u2013${lastLumaMax})`
      : '(Auto)'
  })

  // update color range button every 250ms for live luma readout
  setInterval(() => {
    rangeCount.textContent = fullRangeMode
      ? `(${lastLumaMin}\u2013${lastLumaMax})`
      : '(Auto)'
  }, 250)

  btnSnap.addEventListener('click', takeSnapshot)
  btnBurst.addEventListener('click', runBurst)
  btnGallery.addEventListener('click', showGallery)
  btnDownloadAll.addEventListener('click', () => {
    if (currentModalShots.length) downloadAll(currentModalShots)
  })
  btnClearGallery.addEventListener('click', () => {
    if (confirm('Clear all ' + gallery.length + ' snapshots from the gallery?')) {
      clearGallery()
    }
  })
  btnCloseModal.addEventListener('click', () => { modal.hidden = true })

  modal.addEventListener('click', (e) => {
    // close only on backdrop click
    if (e.target === modal) modal.hidden = true
  })

  window.addEventListener('resize', applyScale)

  async function startCamera(facingMode) {
    if (video.srcObject) {
      video.srcObject.getTracks().forEach(track => track.stop())
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: facingMode },
        audio: false,
      })
      video.srcObject = stream
      await video.play()
      applyScale()
    } catch (err) {
      showError('Camera access denied or unavailable: ' + (err && err.message ? err.message : err))
    }
  }

  // detect if both facing modes map to different physical cameras
  async function detectFacingModes() {
    const otherMode = currentFacingMode === 'user' ? 'environment' : 'user'
    try {
      const [streamA, streamB] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: currentFacingMode }, audio: false }),
        navigator.mediaDevices.getUserMedia({ video: { facingMode: otherMode }, audio: false }),
      ])
      const idA = streamA.getVideoTracks()[0].getSettings().deviceId
      const idB = streamB.getVideoTracks()[0].getSettings().deviceId
      streamA.getTracks().forEach(t => t.stop())
      streamB.getTracks().forEach(t => t.stop())
      if (idA !== idB) {
        btnFacing.hidden = false
        btnFacing.style.display = ''
        return true
      }
      btnFacing.hidden = true
      btnFacing.style.display = 'none'
      return false
    } catch {
      btnFacing.hidden = true
      btnFacing.style.display = 'none'
      return false
    }
  }

  // init: request camera, start render loop
  async function init() {
    updateModeButton()
    updateOverlayButtons()
    rangeName.textContent = 'Closest Match'
    rangeCount.textContent = '(Auto)'
    updateGalleryButton()

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showError('getUserMedia not supported in this browser.')
      return
    }

    // Detect if both facing modes are available before showing the toggle button
    const hasBothModes = await detectFacingModes()
    if (!hasBothModes) {
      currentFacingMode = 'user'
    }

    await startCamera(currentFacingMode)
    requestAnimationFrame(render)
  }

  function showError(msg) {
    errorMsg.textContent = msg
    errorMsg.hidden = false
    viewport.hidden = true
  }

  init()
})()
