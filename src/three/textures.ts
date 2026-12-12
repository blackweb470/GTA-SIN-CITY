import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  windowFacadeMap: THREE.CanvasTexture;
  oceanMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Asphalt Road Texture with subtle aggregate grain and yellow double center dashed lines
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = '#2a2c36';
  actx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 36 + Math.floor(Math.random() * 24);
    actx.fillStyle = `rgb(${v},${v + 1},${v + 5})`;
    actx.fillRect(x, y, 2, 2);
  }
  // Subtle tire wear tracks
  actx.fillStyle = 'rgba(18, 20, 26, 0.25)';
  actx.fillRect(58, 0, 26, 256);
  actx.fillRect(172, 0, 26, 256);
  // Crisp yellow center lane dashes
  actx.fillStyle = '#eab308';
  actx.fillRect(123, 18, 4, 88);
  actx.fillRect(129, 18, 4, 88);
  actx.fillRect(123, 148, 4, 88);
  actx.fillRect(129, 148, 4, 88);
  // Edge white lines
  actx.fillStyle = 'rgba(241, 245, 249, 0.65)';
  actx.fillRect(10, 0, 5, 256);
  actx.fillRect(241, 0, 5, 256);
  const asphaltMap = finalizeTexture(asphaltCanvas, maxAnisotropy, true, 1, 1);

  // 2. Sidewalk Warm Coastal Concrete Paver Tiles
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 256;
  sideCanvas.height = 256;
  const sctx = sideCanvas.getContext('2d')!;
  sctx.fillStyle = '#d9cfc2';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 200 + Math.floor(Math.random() * 28);
    sctx.fillStyle = `rgb(${v},${v - 8},${v - 18})`;
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  sctx.strokeStyle = 'rgba(120, 108, 96, 0.35)';
  sctx.lineWidth = 2;
  for (let p = 0; p <= 256; p += 64) {
    sctx.beginPath();
    sctx.moveTo(p, 0);
    sctx.lineTo(p, 256);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, p);
    sctx.lineTo(256, p);
    sctx.stroke();
  }
  const sidewalkMap = finalizeTexture(sideCanvas, maxAnisotropy, true, 24, 24);

  // 3. Stucco / Concrete Bump Map (Linear space)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 128;
  bumpCanvas.height = 128;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2400; i++) {
    const v = 90 + Math.floor(Math.random() * 76);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const stuccoBump = finalizeTexture(bumpCanvas, maxAnisotropy, false, 3, 3);

  // 4. Art Deco Lit Architectural Window Facade (Color map, neutral light base to tint cleanly)
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 256;
  winCanvas.height = 256;
  const wctx = winCanvas.getContext('2d')!;
  wctx.fillStyle = '#ffffff';
  wctx.fillRect(0, 0, 256, 256);
  // Subtle horizontal Art Deco trim bands
  wctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < 256; y += 64) {
    wctx.fillRect(0, y, 256, 6);
  }
  // Recessed windows with warm/cool sunset sky reflections
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 12 + col * 62;
      const wy = 14 + row * 64;
      wctx.fillStyle = '#1e293b';
      wctx.fillRect(wx, wy, 42, 38);
      const grad = wctx.createLinearGradient(wx, wy, wx, wy + 38);
      if ((row + col) % 3 === 0) {
        grad.addColorStop(0, '#fde68a');
        grad.addColorStop(1, '#f59e0b');
      } else {
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(1, '#1e3a5f');
      }
      wctx.fillStyle = grad;
      wctx.fillRect(wx + 3, wy + 3, 36, 32);
      // Window mullion
      wctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      wctx.fillRect(wx + 19, wy + 3, 3, 32);
    }
  }
  const windowFacadeMap = finalizeTexture(winCanvas, maxAnisotropy, true, 2, 2);

  // 5. Turquoise Ocean Ripple Texture
  const oceanCanvas = document.createElement('canvas');
  oceanCanvas.width = 256;
  oceanCanvas.height = 256;
  const octx = oceanCanvas.getContext('2d')!;
  octx.fillStyle = '#0891b2';
  octx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 18 + Math.random() * 44;
    octx.fillStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.32)' : 'rgba(14, 116, 144, 0.35)';
    octx.fillRect(x, y, w, 4);
  }
  const oceanMap = finalizeTexture(oceanCanvas, maxAnisotropy, true, 16, 16);

  // 6. Warm Golden Beach Sand / Desert Ground
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const dctx = sandCanvas.getContext('2d')!;
  dctx.fillStyle = '#e7c697';
  dctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    dctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 244, 214, 0.35)' : 'rgba(186, 134, 80, 0.25)';
    dctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const sandMap = finalizeTexture(sandCanvas, maxAnisotropy, true, 18, 18);

  // 7. Radial Contact Shadow Disc (for actors, cars, pickups)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const radGrad = shctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  radGrad.addColorStop(0, 'rgba(8, 6, 16, 0.62)');
  radGrad.addColorStop(0.55, 'rgba(8, 6, 16, 0.28)');
  radGrad.addColorStop(1, 'rgba(8, 6, 16, 0)');
  shctx.fillStyle = radGrad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.needsUpdate = true;

  return {
    asphaltMap,
    sidewalkMap,
    stuccoBump,
    windowFacadeMap,
    oceanMap,
    sandMap,
    contactShadowMap,
    dispose: () => {
      asphaltMap.dispose();
      sidewalkMap.dispose();
      stuccoBump.dispose();
      windowFacadeMap.dispose();
      oceanMap.dispose();
      sandMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
