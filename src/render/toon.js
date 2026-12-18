import * as THREE from 'three';

const gradientData = new Uint8Array([
  55, 55, 55, 255,
  155, 155, 155, 255,
  255, 255, 255, 255,
]);
const gradientMap = new THREE.DataTexture(gradientData, 3, 1, THREE.RGBAFormat);
gradientMap.magFilter = THREE.NearestFilter;
gradientMap.minFilter = THREE.NearestFilter;
gradientMap.needsUpdate = true;

export function toonMaterial(color, options = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap,
    flatShading: true,
    ...options,
  });
}

export function addOutlined(parent, geometry, color, position = [0, 0, 0], scale = [1, 1, 1], options = {}) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.scale.set(...scale);
  const outline = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: options.outlineColor ?? 0x151712, side: THREE.BackSide })
  );
  outline.scale.setScalar(options.outlineScale ?? 1.055);
  outline.renderOrder = 1;
  const face = new THREE.Mesh(geometry, toonMaterial(color, options.material || {}));
  face.renderOrder = 2;
  group.add(outline, face);
  parent.add(group);
  return group;
}

export function addFlatMesh(parent, geometry, color, position = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

export function makeTextSprite(text, options = {}) {
  // Logical canvas size follows the sprite's world aspect ratio (no stretched text); drawn at 2x for crispness.
  const k = 2;
  const W = options.width ?? 512;
  const H = options.height ?? Math.round(W * (options.worldHeight ?? .7) / (options.worldWidth ?? 2.2));
  const canvas = document.createElement('canvas');
  canvas.width = W * k;
  canvas.height = H * k;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(options.worldWidth ?? 2.2, options.worldHeight ?? .7, 1);
  let current = text;
  let currentOverride = {};
  const draw = (nextText, override = {}) => {
    current = nextText;
    currentOverride = override;
    const background = override.background ?? options.background;
    const color = override.color ?? options.color ?? '#141a12';
    ctx.clearRect(0, 0, W, H);
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = options.border ?? '#171b14';
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, W - 12, H - 12);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // The canvas is not attached to the page, so it defaults to left-to-right. That puts "!" and numbers on the
    // wrong side of Hebrew text ("!קישטה"). Force a right-to-left base direction.
    ctx.direction = 'rtl';
    ctx.lineJoin = 'round';
    // Hebrew lines get an explicit right-to-left embedding as well (works even where ctx.direction is unsupported).
    // Lines that already carry their own direction mark (the LTR "+5" / "-60" popups) are left alone.
    const lines = String(nextText).split('\n').map((line) => (/[\u0590-\u05FF]/.test(line) && !/[\u202A-\u202E]/.test(line) ? `\u202B${line}\u202C` : line));
    const sizes = lines.map((line, i) => {
      let size = (options.fontSize ?? 48) * (i === 0 ? (options.firstLineScale ?? 1) : 1);
      ctx.font = `900 ${size}px Rubik, Arial, sans-serif`;
      const width = ctx.measureText(line).width;
      if (width > W - 36) size *= (W - 36) / width; // shrink long text to fit the sign
      return size;
    });
    const total = sizes.reduce((sum, size) => sum + size * 1.15, 0);
    let y = (H - total) / 2;
    lines.forEach((line, i) => {
      const size = sizes[i];
      ctx.font = `900 ${size}px Rubik, Arial, sans-serif`;
      const cy = y + size * .575;
      ctx.strokeStyle = color; // stroke in the text color makes the letters heavier and easier to read
      ctx.lineWidth = Math.max(1.5, size * .06);
      ctx.strokeText(line, W / 2, cy);
      ctx.fillStyle = color;
      ctx.fillText(line, W / 2, cy);
      y += size * 1.15;
    });
    texture.needsUpdate = true;
  };
  sprite.userData.setText = draw;
  draw(text);
  // Redraw once the web font is ready so the first frame doesn't keep the fallback font.
  document.fonts?.load?.('900 40px Rubik', 'אבגדהוזחטיכלמנסעפצקרשת0123456789').then(() => draw(current, currentOverride)).catch(() => {});
  return sprite;
}
