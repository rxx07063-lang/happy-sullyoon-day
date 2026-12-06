import {
  AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, OrthographicCamera, PlaneGeometry, PMREMGenerator,
  RingGeometry, RoomEnvironment, Scene, SRGBColorSpace, WebGLRenderer,
} from './three-jewel.js';

const CASE_WIDTH = 1.44;
const CASE_HEIGHT = 1.27;
const EDITIONS = {
  all: { paper: '#ecd7cc', ink: '#39232e', accent: '#9e6170', number: '00', label: 'COMPLETE EDITION', title: ['Happy', 'Sullyoon Day'], disc: 'SULLYOON DAY' },
  a: { paper: '#dce1cc', ink: '#2c4033', accent: '#617950', number: '01', label: 'SIDE A', title: ['Spring', 'Letter'], disc: 'SPRING LETTER' },
  b: { paper: '#e4dbe9', ink: '#41334a', accent: '#776088', number: '02', label: 'SIDE B', title: ['Little', 'Stars'], disc: 'LITTLE STARS' },
};

async function loadImage(name) {
  const image = new Image();
  image.src = new URL(name, import.meta.url);
  await image.decode();
  return image;
}

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function cropToFit(ctx, image, source, x, y, width, height) {
  const [sx, sy, sw, sh] = source;
  const scale = Math.max(width / sw, height / sh);
  const cropW = width / scale;
  const cropH = height / scale;
  ctx.drawImage(image, sx + (sw - cropW) / 2, sy + (sh - cropH) / 2,
    cropW, cropH, x, y, width, height);
}

function printCover(edition, photo, source) {
  return canvasTexture(840, 790, (ctx, width, height) => {
    ctx.fillStyle = edition.paper;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = edition.ink;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('READY×52', 38, 49);
    ctx.textAlign = 'right';
    ctx.fillText(edition.label, width - 38, 49);
    ctx.textAlign = 'left';

    ctx.save();
    ctx.filter = 'saturate(.70) contrast(.91)';
    cropToFit(ctx, photo, source, 38, 82, width - 76, 480);
    ctx.restore();

    ctx.save();
    ctx.translate(703, 493);
    ctx.rotate(.10);
    ctx.shadowColor = '#22132138';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#fcf1e8';
    ctx.fillRect(-62, -76, 124, 139);
    ctx.shadowColor = 'transparent';
    ctx.filter = 'saturate(.25) contrast(.90)';
    const [sx, sy, sw, sh] = source;
    cropToFit(ctx, photo, [sx + sw * .48, sy + sh * .02, sw * .49, sh * .54],
      -53, -67, 106, 110);
    ctx.filter = 'none';
    ctx.fillStyle = '#ead5a3ba';
    ctx.fillRect(-33, -88, 66, 18);
    ctx.restore();

    ctx.fillStyle = edition.ink;
    ctx.font = '65px Georgia, serif';
    ctx.fillText(edition.title[0], 42, 644);
    ctx.fillStyle = edition.accent;
    ctx.font = 'italic 79px Georgia, serif';
    ctx.fillText(edition.title[1], 42, 720, width - 160);
    ctx.strokeStyle = edition.accent;
    ctx.beginPath();
    ctx.moveTo(38, 745);
    ctx.lineTo(width - 38, 745);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(edition.number, width - 38, 720);
  });
}

function printInsert(edition) {
  return canvasTexture(640, 590, (ctx, width, height) => {
    ctx.fillStyle = edition.paper;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = edition.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(29, 29, width - 58, height - 58);
    ctx.textAlign = 'center';
    ctx.fillStyle = edition.accent;
    ctx.font = '18px monospace';
    ctx.fillText('READY×52 / ' + edition.label, width / 2, 106);
    ctx.fillStyle = edition.ink;
    ctx.font = 'italic 64px Georgia, serif';
    ctx.fillText('Happy birthday.', width / 2, 309, width - 90);
  });
}

function printDisc(edition) {
  return canvasTexture(720, 720, (ctx, width) => {
    const center = width / 2;
    const sheen = ctx.createConicGradient(-.65, center, center);
    const reflection = ['#a7aaa5','#f8e7d8','#c0c5d2','#a1b5ac','#e6deba','#f0c9d6','#b3b2c4','#e3e3d6','#a7aaa5'];
    reflection.forEach((color, index) => sheen.addColorStop(index / (reflection.length - 1), color));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, width);
    ctx.fillStyle = edition.paper;
    ctx.beginPath();
    ctx.arc(center, center, 142, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = edition.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(center, center, 137, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = edition.ink;
    ctx.textAlign = 'center';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(edition.disc, center, 298);
    ctx.font = '16px monospace';
    ctx.fillText('READY×52', center, 432);
  });
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function buildCase(edition, photo, source) {
  const object = new Group();
  object.name = 'CD jewel case';
  const rim = new MeshPhysicalMaterial({
    color: '#e9e5e6', metalness: .28, roughness: .22, clearcoat: 1,
    transparent: true, opacity: .48,
  });
  const window = new MeshPhysicalMaterial({
    color: '#fff5f9', metalness: .26, roughness: .14, clearcoat: 1,
    transparent: true, opacity: .08, depthWrite: false,
  });
  const tray = new MeshStandardMaterial({color: '#24262a', roughness: .46});
  const trayDetail = new MeshStandardMaterial({color: '#525357', roughness: .34, metalness: .24});
  const print = new MeshStandardMaterial({map: printCover(edition, photo, source), roughness: .92});
  const insert = new MeshStandardMaterial({map: printInsert(edition), roughness: .96});
  const label = new MeshPhysicalMaterial({
    map: printDisc(edition), metalness: .38, roughness: .29,
    iridescence: .42, iridescenceIOR: 1.36, iridescenceThicknessRange: [155, 295],
    side: DoubleSide,
  });

  const base = mesh(object, new BoxGeometry(CASE_WIDTH, CASE_HEIGHT, .064), rim, 0, 0, -.035);
  base.renderOrder = 1;
  mesh(object, new BoxGeometry(CASE_WIDTH - .045, CASE_HEIGHT - .048, .066), tray, 0, 0, -.025);
  const rearPaper = mesh(object, new PlaneGeometry(1.30, 1.17), insert, .037, 0, -.069);
  rearPaper.rotation.y = Math.PI;
  mesh(object, new BoxGeometry(.079, 1.235, .076), trayDetail, -.668, 0, .004);
  for (let index = 0; index < 5; index++) {
    mesh(object, new BoxGeometry(.005, 1.215, .014), rim, -.698 + index * .013, 0, .048);
  }

  const well = mesh(object, new RingGeometry(.478, .547, 100), trayDetail, .033, 0, .016);
  const wellLining = mesh(object, new CircleGeometry(.477, 100), tray, .033, 0, .013);
  const hub = mesh(object, new CylinderGeometry(.088, .097, .028, 18), trayDetail, .033, 0, .026);
  hub.rotation.x = Math.PI / 2;
  well.renderOrder = wellLining.renderOrder = 1;

  const lid = new Group();
  lid.name = 'Hinged clear lid';
  lid.position.set(-.706, 0, .085);
  object.add(lid);
  const lidX = .706;
  const glass = mesh(lid, new BoxGeometry(1.435, 1.264, .016), window, lidX, 0, .009);
  glass.renderOrder = 3;
  for (const y of [-.619, .619]) {
    mesh(lid, new BoxGeometry(1.435, .025, .046), rim, lidX, y);
  }
  for (const x of [.001, 1.414]) {
    mesh(lid, new BoxGeometry(.024, 1.24, .043), rim, x, 0);
  }
  for (const y of [-.467, .467]) {
    const tab = mesh(lid, new BoxGeometry(.075, .132, .035), rim, .019, y, -.019);
    tab.name = 'Clear hinge tab';
    const pin = mesh(object, new CylinderGeometry(.016, .016, .095, 12), trayDetail, -.699, y, .043);
    pin.name = 'Hinge pin';
  }
  for (const y of [-.42, .42]) {
    const catchTab = mesh(lid, new BoxGeometry(.045, .089, .028), rim, 1.387, y, -.013);
    catchTab.name = 'Lid snap catch';
  }
  for (const y of [-.591, .591]) {
    mesh(lid, new BoxGeometry(1.34, .008, .015), rim, .728, y, .022);
  }
  mesh(lid, new PlaneGeometry(1.306, 1.181), print, lidX + .026, 0, -.006);
  const inside = mesh(lid, new PlaneGeometry(1.306, 1.181), insert, lidX + .026, 0, -.014);
  inside.rotation.y = Math.PI;

  const discPivot = new Group();
  discPivot.name = 'Removable optical disc';
  discPivot.position.set(.033, 0, .028);
  object.add(discPivot);
  const discFace = new RingGeometry(.078, .516, 120);
  const discGeometry = new CylinderGeometry(.517, .517, .008, 120, 1, true);
  const edge = mesh(discPivot, discGeometry, rim);
  edge.rotation.x = Math.PI / 2;
  mesh(discPivot, discFace, label, 0, 0, .004);
  mesh(discPivot, discFace, label, 0, 0, -.004).rotation.y = Math.PI;
  return { object, lid, discPivot };
}

function makeCanvas(host, className) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  return canvas;
}

const angles = {
  closed: { x: .04, y: .01, tilt: -.27, rotate: -.16, hinge: 0, discX: .033, discY: 0, discZ: .028, discTilt: 0 },
  open: { x: .43, y: 0, tilt: -.17, rotate: -.075, hinge: -2.46, discX: .033, discY: 0, discZ: .028, discTilt: 0 },
  lifted: { x: .43, y: -.13, tilt: -.17, rotate: -.075, hinge: -2.46, discX: .29, discY: .54, discZ: .48, discTilt: -.36 },
};

const radians = degrees => degrees * Math.PI / 180;
const cssValue = (element, name) => Number.parseFloat(element.style.getPropertyValue(name)) || 0;

export async function mountJewelRenderer({ gallery, intro, stage, reduced }) {
  const surface = document.createElement('canvas');
  const context = surface.getContext('webgl2', {alpha: true, antialias: true});
  if (!context) throw new Error('WebGL 2 is unavailable');
  const [flowers, collage] = await Promise.all([loadImage('flowers.jpg'), loadImage('collage-photos.jpg')]);
  const renderer = new WebGLRenderer({canvas: surface, context, alpha: true, antialias: true});
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const environment = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(environment, .08).texture;
  environment.dispose();
  pmrem.dispose();

  scene.environmentIntensity = .49;
  const fill = new AmbientLight('#ffefea', .42);
  scene.add(fill);
  const key = new DirectionalLight('#fff1df', 1.48);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new DirectionalLight('#e4dcff', .65);
  rim.position.set(3, 1, -.8);
  scene.add(rim);
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 30);
  camera.position.set(0, 0, 7);

  const imageWidth = collage.naturalWidth / 2;
  const imageHeight = collage.naturalHeight / 2;
  const models = {
    all: buildCase(EDITIONS.all, flowers, [0, 0, flowers.naturalWidth, flowers.naturalHeight]),
    a: buildCase(EDITIONS.a, collage, [imageWidth, 0, imageWidth, imageHeight]),
    b: buildCase(EDITIONS.b, collage, [0, imageHeight, imageWidth, imageHeight]),
  };
  const thumbnails = [...gallery.querySelectorAll('[data-gallery-edition]')].map(button => {
    const canvas = makeCanvas(button.querySelector('.scroll-case'), 'jewel-thumbnail');
    return {button, canvas, context:canvas.getContext('2d')};
  });
  const thumbnailFrames = new WeakMap();
  const featured = makeCanvas(stage, 'jewel-feature');
  const featuredContext = featured.getContext('2d');
  let frame = 0;
  let available = true;
  let previousScene = '';
  let currentPose;

  function draw(model, canvas, context, viewHeight) {
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    if (!width || !height) return;
    const pixelRatio = Math.min(devicePixelRatio, canvas === featured ? 1.35 : 1.15);
    const displayWidth = Math.round(width * pixelRatio);
    const displayHeight = Math.round(height * pixelRatio);
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }
    if (renderer.domElement.width !== displayWidth || renderer.domElement.height !== displayHeight) {
      renderer.setSize(displayWidth, displayHeight, false);
    }
    const halfWidth = viewHeight * width / height / 2;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    scene.add(model.object);
    renderer.render(scene, camera);
    scene.remove(model.object);
    context.clearRect(0, 0, displayWidth, displayHeight);
    context.drawImage(renderer.domElement, 0, 0);
  }

  function render() {
    frame = 0;
    if (!available) return;
    if (!gallery.hidden) {
      gallery.classList.add('jewel-webgl');
      for (const {button, canvas, context} of thumbnails) {
        const rect = button.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > innerHeight + 120) continue;
        const signature = [canvas.offsetWidth, canvas.offsetHeight, devicePixelRatio,
          ...['--pitch', '--yaw', '--roll', '--float'].map(name => cssValue(button, name))].join('/');
        if (thumbnailFrames.get(canvas) === signature) continue;
        thumbnailFrames.set(canvas, signature);
        const model = models[button.dataset.galleryEdition];
        model.object.position.set(0, cssValue(button, '--float') * -.004, 0);
        model.object.rotation.set(radians(cssValue(button, '--pitch')),
          radians(cssValue(button, '--yaw')), radians(cssValue(button, '--roll')));
        model.lid.rotation.y = 0;
        model.discPivot.position.set(.033, 0, .028);
        model.discPivot.rotation.set(0, 0, 0);
        draw(model, canvas, context, 1.53);
      }
      previousScene = 'gallery';
    } else if (!intro.hidden) {
      intro.classList.add('jewel-webgl');
      const model = models[intro.dataset.edition];
      const target = angles[intro.dataset.case];
      if (previousScene !== 'intro' || reduced.matches) currentPose = {...target};
      const moving = Object.keys(target).reduce((active, key) => {
        const delta = target[key] - currentPose[key];
        currentPose[key] = Math.abs(delta) < .002 ? target[key] : currentPose[key] + delta * .18;
        return active || currentPose[key] !== target[key];
      }, false);
      const aspect = stage.clientWidth / stage.clientHeight;
      const horizontalOffset = aspect < 1.7 ? currentPose.x * .18 : 0;
      model.object.position.set(currentPose.x + horizontalOffset, currentPose.y, 0);
      model.object.rotation.set(radians(cssValue(stage, '--tilt-x')) + .15,
        radians(cssValue(stage, '--tilt-y')) + currentPose.tilt, currentPose.rotate);
      model.lid.rotation.y = currentPose.hinge;
      model.discPivot.position.set(currentPose.discX, currentPose.discY, currentPose.discZ);
      model.discPivot.rotation.x = currentPose.discTilt;
      draw(model, featured, featuredContext, Math.max(1.93, 3.22 / aspect));
      previousScene = 'intro';
      if (moving) refresh();
    } else {
      previousScene = '';
      currentPose = undefined;
    }
  }

  function refresh() {
    if (!frame && available) frame = requestAnimationFrame(render);
  }

  renderer.domElement.addEventListener('webglcontextlost', () => {
    available = false;
    gallery.classList.remove('jewel-webgl');
    intro.classList.remove('jewel-webgl');
  });
  refresh();
  return { refresh };
}
