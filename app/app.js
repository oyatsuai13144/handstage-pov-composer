// ============================================================
// 🎬 Handstage POV Composer - 3D POV Hand Composer
// ============================================================
import * as THREE from 'three';

// ============================================================
// DOM ELEMENTS
// ============================================================
const canvas = document.getElementById('three-canvas');
const container = document.getElementById('canvas-container');
const viewport = document.getElementById('viewport');
const dropOverlay = document.getElementById('drop-overlay');
const noImageHint = document.getElementById('no-image-hint');
const bgUpload = document.getElementById('bg-upload');
const btnExport = document.getElementById('btn-export');
const poseGrid = document.getElementById('pose-grid');
const objectGrid = document.getElementById('object-grid');
const fingerControls = document.getElementById('finger-controls');
const handSideSelect = document.getElementById('hand-side');
const skinColorInput = document.getElementById('skin-color');

// ============================================================
// SCENE SETUP
// ============================================================
const scene = new THREE.Scene();

// Background plane for uploaded image
const bgPlaneGeom = new THREE.PlaneGeometry(20, 20);
// Create default gradient background
const bgGradCanvas = document.createElement('canvas');
bgGradCanvas.width = 512; bgGradCanvas.height = 512;
const bgGradCtx = bgGradCanvas.getContext('2d');
const bgGradient = bgGradCtx.createLinearGradient(0, 0, 0, 512);
bgGradient.addColorStop(0, '#1a1a3e');
bgGradient.addColorStop(0.5, '#2a2a5e');
bgGradient.addColorStop(1, '#0d0d2a');
bgGradCtx.fillStyle = bgGradient;
bgGradCtx.fillRect(0, 0, 512, 512);
const defaultBgTexture = new THREE.CanvasTexture(bgGradCanvas);
defaultBgTexture.colorSpace = THREE.SRGBColorSpace;
const bgPlaneMat = new THREE.MeshBasicMaterial({ map: defaultBgTexture, side: THREE.DoubleSide });
const bgPlane = new THREE.Mesh(bgPlaneGeom, bgPlaneMat);
bgPlane.position.z = -6;
bgPlane.visible = true;
bgPlane.name = 'bgPlane';
scene.add(bgPlane);

// Subtle ground shadow disc
const shadowGeom = new THREE.CircleGeometry(1.5, 32);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
const shadowDisc = new THREE.Mesh(shadowGeom, shadowMat);
shadowDisc.rotation.x = -Math.PI / 2;
shadowDisc.position.y = -2.5;
shadowDisc.name = 'shadowDisc';
scene.add(shadowDisc);

// Camera
const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 50);
camera.position.set(0.35, 0.45, 3.0);
camera.lookAt(0, 0.0, 0);

// Renderer
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

// ============================================================
// ANIME / TOON LIGHTING
// ============================================================
// Gradient map for toon shading
const gradCanvas = document.createElement('canvas');
gradCanvas.width = 16; gradCanvas.height = 1;
const gctx = gradCanvas.getContext('2d');
const gradient = gctx.createLinearGradient(0, 0, 16, 0);
gradient.addColorStop(0.0, '#3a1a1a');   // shadow
gradient.addColorStop(0.35, '#9a5a4a');  // mid-shadow
gradient.addColorStop(0.5, '#fdbcb4');   // base skin
gradient.addColorStop(0.75, '#ffd5cc');  // highlight
gradient.addColorStop(1.0, '#fff5f0');   // bright highlight
gctx.fillStyle = gradient;
gctx.fillRect(0, 0, 16, 1);
const toonGradientMap = new THREE.CanvasTexture(gradCanvas);
toonGradientMap.minFilter = THREE.NearestFilter;
toonGradientMap.magFilter = THREE.NearestFilter;

// Lighting
const ambientLight = new THREE.AmbientLight('#8899cc', 1.8);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight('#ffffff', 3.5);
keyLight.position.set(2, 3, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 20;
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
keyLight.shadow.bias = -0.0001;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#8899ff', 1.5);
fillLight.position.set(-2, 1, -1);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight('#ffffff', 2.5);
rimLight.position.set(0, -0.5, -2);
scene.add(rimLight);

// ============================================================
// MATERIALS
// ============================================================
function createSkinMaterial(colorHex) {
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(colorHex),
    gradientMap: toonGradientMap,
    roughness: 0.5,
    metalness: 0.0,
  });
}

function createOutlineMaterial() {
  return new THREE.MeshBasicMaterial({
    color: 0x1a0a0a,
    side: THREE.BackSide,
  });
}

let skinMaterial = createSkinMaterial('#fdbcb4');
let outlineMaterial = createOutlineMaterial();

// ============================================================
// HAND MODEL
// ============================================================
const handRoot = new THREE.Group();
scene.add(handRoot);

// Finger definitions: { name, baseX, baseY, baseZ, segments: [{len, rad}, ...], spreadAngle }
const FINGER_DEFS = [
  {
    name: 'index',
    baseX: 0.18, baseY: 0.15, baseZ: -0.08,
    segments: [
      { len: 0.22, rad: 0.065 },
      { len: 0.18, rad: 0.052 },
      { len: 0.14, rad: 0.042 },
    ],
    spreadAngle: -5,
  },
  {
    name: 'middle',
    baseX: 0.05, baseY: 0.22, baseZ: -0.1,
    segments: [
      { len: 0.26, rad: 0.07 },
      { len: 0.21, rad: 0.056 },
      { len: 0.15, rad: 0.045 },
    ],
    spreadAngle: 0,
  },
  {
    name: 'ring',
    baseX: -0.07, baseY: 0.18, baseZ: -0.08,
    segments: [
      { len: 0.23, rad: 0.064 },
      { len: 0.19, rad: 0.05 },
      { len: 0.14, rad: 0.042 },
    ],
    spreadAngle: 5,
  },
  {
    name: 'pinky',
    baseX: -0.17, baseY: 0.1, baseZ: -0.05,
    segments: [
      { len: 0.17, rad: 0.055 },
      { len: 0.13, rad: 0.044 },
      { len: 0.1, rad: 0.036 },
    ],
    spreadAngle: 12,
  },
];

const THUMB_DEF = {
  name: 'thumb',
  baseX: 0.3, baseY: -0.05, baseZ: 0.05,
  segments: [
    { len: 0.13, rad: 0.07 },
    { len: 0.2, rad: 0.058 },
    { len: 0.13, rad: 0.046 },
  ],
};

// Store references to all joint groups for pose control
const jointControls = {};  // { 'fingerName-jointName': THREE.Group }

function createSegmentMesh(radius, length) {
  const geom = new THREE.CapsuleGeometry(radius, length, 8, 16);
  const group = new THREE.Group();

  const mesh = new THREE.Mesh(geom, skinMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Outline
  const outlineGeom = new THREE.CapsuleGeometry(radius * 1.06, length * 1.03, 8, 16);
  const outline = new THREE.Mesh(outlineGeom, outlineMaterial);
  group.add(outline);

  return group;
}

function createFinger(def) {
  const fingerGroup = new THREE.Group();
  fingerGroup.position.set(def.baseX, def.baseY, def.baseZ);
  fingerGroup.name = def.name;

  // Spread rotation at base
  const spreadGroup = new THREE.Group();
  spreadGroup.rotation.z = THREE.MathUtils.degToRad(def.spreadAngle);
  spreadGroup.name = def.name + '-spread';
  fingerGroup.add(spreadGroup);

  // Build segment chain
  let parent = spreadGroup;
  const joints = [];

  for (let i = 0; i < def.segments.length; i++) {
    const seg = def.segments[i];
    const jointGroup = new THREE.Group();
    jointGroup.name = `${def.name}-joint${i}`;
    parent.add(jointGroup);

    const meshGroup = createSegmentMesh(seg.rad, seg.len);
    meshGroup.position.y = seg.len / 2;
    jointGroup.add(meshGroup);

    joints.push(jointGroup);

    // Next joint at end of this segment
    const nextJoint = new THREE.Group();
    nextJoint.position.y = seg.len;
    jointGroup.add(nextJoint);
    parent = nextJoint;
  }

  // Store references
  jointControls[`${def.name}-base`] = joints[0];
  if (joints[1]) jointControls[`${def.name}-mid`] = joints[1];
  if (joints[2]) jointControls[`${def.name}-tip`] = joints[2];

  return fingerGroup;
}

function createThumb(def) {
  const thumbGroup = new THREE.Group();
  thumbGroup.position.set(def.baseX, def.baseY, def.baseZ);
  thumbGroup.name = 'thumb';

  let parent = thumbGroup;
  const joints = [];

  for (let i = 0; i < def.segments.length; i++) {
    const seg = def.segments[i];
    const jointGroup = new THREE.Group();
    jointGroup.name = `thumb-joint${i}`;
    parent.add(jointGroup);

    const meshGroup = createSegmentMesh(seg.rad, seg.len);
    meshGroup.position.y = seg.len / 2;
    jointGroup.add(meshGroup);

    joints.push(jointGroup);

    const nextJoint = new THREE.Group();
    nextJoint.position.y = seg.len;
    jointGroup.add(nextJoint);
    parent = nextJoint;
  }

  jointControls['thumb-base'] = joints[0];
  if (joints[1]) jointControls['thumb-mid'] = joints[1];
  if (joints[2]) jointControls['thumb-tip'] = joints[2];

  return thumbGroup;
}

// Palm
function createPalm() {
  const palmGroup = new THREE.Group();
  palmGroup.name = 'palm';

  // Main palm body
  const palmGeom = new THREE.SphereGeometry(0.38, 32, 32);
  palmGeom.scale(1.25, 0.85, 0.35);

  const palmMesh = new THREE.Mesh(palmGeom, skinMaterial);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  palmGroup.add(palmMesh);

  // Outline
  const outlineGeom = new THREE.SphereGeometry(0.38, 32, 32);
  outlineGeom.scale(1.28, 0.88, 0.37);
  const outline = new THREE.Mesh(outlineGeom, outlineMaterial);
  palmGroup.add(outline);

  // Wrist - extends down off-screen for POV effect
  const wristGeom = new THREE.CylinderGeometry(0.22, 0.35, 1.2, 16);
  const wristMesh = new THREE.Mesh(wristGeom, skinMaterial);
  wristMesh.position.y = -0.85;
  wristMesh.castShadow = true;
  palmGroup.add(wristMesh);

  const wristOutlineGeom = new THREE.CylinderGeometry(0.23, 0.37, 1.22, 16);
  const wristOutline = new THREE.Mesh(wristOutlineGeom, outlineMaterial);
  wristOutline.position.y = -0.85;
  palmGroup.add(wristOutline);

  return palmGroup;
}

// Build the complete hand
function buildHand() {
  // Clear existing
  while (handRoot.children.length > 0) {
    handRoot.remove(handRoot.children[0]);
  }

  // Clear joint controls
  for (const key in jointControls) delete jointControls[key];

  const palm = createPalm();
  handRoot.add(palm);

  for (const def of FINGER_DEFS) {
    const finger = createFinger(def);
    handRoot.add(finger);
  }

  const thumb = createThumb(THUMB_DEF);
  handRoot.add(thumb);
}

buildHand();

// ============================================================
// POSE SYSTEM
// ============================================================
function setJoint(finger, jointIdx, angleDeg) {
  const key = `${finger}-joint${jointIdx}`;
  // Handle thumb joint naming
  const keyAlt = `${finger}-${jointIdx === 0 ? 'base' : jointIdx === 1 ? 'mid' : 'tip'}`;
  const group = jointControls[key] || jointControls[keyAlt];
  if (group) {
    group.rotation.x = THREE.MathUtils.degToRad(angleDeg);
  }
}

// Apply pose to thumb with special rotations
function setThumbPose(baseAngle, midAngle, tipAngle) {
  const base = jointControls['thumb-base'];
  const mid = jointControls['thumb-mid'];
  const tip = jointControls['thumb-tip'];
  if (base) {
    base.rotation.x = THREE.MathUtils.degToRad(baseAngle * 0.5);
    base.rotation.z = THREE.MathUtils.degToRad(baseAngle * 0.7);
  }
  if (mid) mid.rotation.x = THREE.MathUtils.degToRad(midAngle);
  if (tip) tip.rotation.x = THREE.MathUtils.degToRad(tipAngle);
}

function applyPose(poseName) {
  switch (poseName) {
    case 'open':
      setJoint('index', 0, 0); setJoint('index', 1, 0); setJoint('index', 2, 0);
      setJoint('middle', 0, 0); setJoint('middle', 1, 0); setJoint('middle', 2, 0);
      setJoint('ring', 0, 0); setJoint('ring', 1, 0); setJoint('ring', 2, 0);
      setJoint('pinky', 0, 0); setJoint('pinky', 1, 0); setJoint('pinky', 2, 0);
      setThumbPose(30, 20, 15);
      break;

    case 'point':
      setJoint('index', 0, 0); setJoint('index', 1, 0); setJoint('index', 2, 0);
      setJoint('middle', 0, 85); setJoint('middle', 1, 90); setJoint('middle', 2, 70);
      setJoint('ring', 0, 85); setJoint('ring', 1, 90); setJoint('ring', 2, 70);
      setJoint('pinky', 0, 85); setJoint('pinky', 1, 90); setJoint('pinky', 2, 70);
      setThumbPose(25, 35, 20);
      break;

    case 'peace':
      setJoint('index', 0, -5); setJoint('index', 1, 0); setJoint('index', 2, 0);
      setJoint('middle', 0, -5); setJoint('middle', 1, 0); setJoint('middle', 2, 0);
      setJoint('ring', 0, 85); setJoint('ring', 1, 90); setJoint('ring', 2, 70);
      setJoint('pinky', 0, 85); setJoint('pinky', 1, 90); setJoint('pinky', 2, 70);
      setThumbPose(15, 70, 50);
      break;

    case 'fist':
      setJoint('index', 0, 85); setJoint('index', 1, 90); setJoint('index', 2, 70);
      setJoint('middle', 0, 85); setJoint('middle', 1, 90); setJoint('middle', 2, 70);
      setJoint('ring', 0, 85); setJoint('ring', 1, 90); setJoint('ring', 2, 70);
      setJoint('pinky', 0, 85); setJoint('pinky', 1, 90); setJoint('pinky', 2, 70);
      setThumbPose(55, 60, 55);
      break;

    case 'grab':
      setJoint('index', 0, 55); setJoint('index', 1, 60); setJoint('index', 2, 45);
      setJoint('middle', 0, 55); setJoint('middle', 1, 60); setJoint('middle', 2, 45);
      setJoint('ring', 0, 55); setJoint('ring', 1, 60); setJoint('ring', 2, 45);
      setJoint('pinky', 0, 55); setJoint('pinky', 1, 60); setJoint('pinky', 2, 45);
      setThumbPose(40, 35, 30);
      break;

    case 'thumbsup':
      setJoint('index', 0, 80); setJoint('index', 1, 85); setJoint('index', 2, 65);
      setJoint('middle', 0, 80); setJoint('middle', 1, 85); setJoint('middle', 2, 65);
      setJoint('ring', 0, 80); setJoint('ring', 1, 85); setJoint('ring', 2, 65);
      setJoint('pinky', 0, 80); setJoint('pinky', 1, 85); setJoint('pinky', 2, 65);
      setThumbPose(-30, -15, -5);
      break;

    case 'ok':
      setJoint('index', 0, 40); setJoint('index', 1, 45); setJoint('index', 2, 30);
      setJoint('middle', 0, 0); setJoint('middle', 1, 0); setJoint('middle', 2, 0);
      setJoint('ring', 0, 0); setJoint('ring', 1, 0); setJoint('ring', 2, 0);
      setJoint('pinky', 0, 0); setJoint('pinky', 1, 0); setJoint('pinky', 2, 0);
      setThumbPose(45, 40, 55);
      break;

    case 'rock':
      setJoint('index', 0, -5); setJoint('index', 1, 0); setJoint('index', 2, 0);
      setJoint('middle', 0, 85); setJoint('middle', 1, 90); setJoint('middle', 2, 70);
      setJoint('ring', 0, 85); setJoint('ring', 1, 90); setJoint('ring', 2, 70);
      setJoint('pinky', 0, -5); setJoint('pinky', 1, 0); setJoint('pinky', 2, 0);
      setThumbPose(15, 70, 50);
      break;

    default: break;
  }

  // Sync sliders
  syncSlidersToJoints();
}

// ============================================================
// HOLDABLE OBJECTS
// ============================================================
const objectHolder = new THREE.Group();
objectHolder.name = 'heldObject';
handRoot.add(objectHolder);

const objectMeshes = {};

function createSmartphone() {
  const group = new THREE.Group();
  const bodyGeom = new THREE.BoxGeometry(0.22, 0.42, 0.03);
  const bodyMat = new THREE.MeshToonMaterial({ color: 0x111111, roughness: 0.3 });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  group.add(body);

  const screenGeom = new THREE.PlaneGeometry(0.18, 0.34);
  const screenMat = new THREE.MeshToonMaterial({ color: 0x4488ff, roughness: 0.2 });
  const screen = new THREE.Mesh(screenGeom, screenMat);
  screen.position.z = 0.016;
  group.add(screen);

  // Outline
  const outlineGeom = new THREE.BoxGeometry(0.23, 0.43, 0.04);
  const outlineMesh = new THREE.Mesh(outlineGeom, outlineMaterial);
  group.add(outlineMesh);

  group.position.set(0, 0.3, 0);
  group.rotation.x = THREE.MathUtils.degToRad(-15);
  return group;
}

function createPen() {
  const group = new THREE.Group();
  const bodyGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8);
  const bodyMat = new THREE.MeshToonMaterial({ color: 0x3344aa, roughness: 0.3 });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  group.add(body);

  const tipGeom = new THREE.ConeGeometry(0.02, 0.06, 8);
  const tipMat = new THREE.MeshToonMaterial({ color: 0xddcc88, roughness: 0.5 });
  const tip = new THREE.Mesh(tipGeom, tipMat);
  tip.position.y = -0.23;
  group.add(tip);

  group.position.set(0.08, 0.25, 0.05);
  group.rotation.z = THREE.MathUtils.degToRad(30);
  return group;
}

function createCup() {
  const group = new THREE.Group();
  const cupGeom = new THREE.CylinderGeometry(0.12, 0.1, 0.28, 16);
  const cupMat = new THREE.MeshToonMaterial({ color: 0xffffff, roughness: 0.4 });
  const cup = new THREE.Mesh(cupGeom, cupMat);
  cup.position.y = 0.14;
  group.add(cup);

  // Coffee surface
  const coffeeGeom = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16);
  const coffeeMat = new THREE.MeshToonMaterial({ color: 0x4a2c0a, roughness: 0.5 });
  const coffee = new THREE.Mesh(coffeeGeom, coffeeMat);
  coffee.position.y = 0.27;
  group.add(coffee);

  // Outline
  const outlineGeom = new THREE.CylinderGeometry(0.125, 0.105, 0.29, 16);
  const outlineMesh = new THREE.Mesh(outlineGeom, outlineMaterial);
  outlineMesh.position.y = 0.14;
  group.add(outlineMesh);

  group.position.set(0.05, 0.35, 0.05);
  return group;
}

function createFlower() {
  const group = new THREE.Group();
  // Stem
  const stemGeom = new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8);
  const stemMat = new THREE.MeshToonMaterial({ color: 0x44aa44, roughness: 0.5 });
  const stem = new THREE.Mesh(stemGeom, stemMat);
  stem.position.y = 0.2;
  group.add(stem);

  // Petals
  const petalColors = [0xff99bb, 0xffaacc, 0xff88aa, 0xffbbcc, 0xff99bb];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const petalGeom = new THREE.SphereGeometry(0.06, 8, 8);
    petalGeom.scale(0.6, 0.2, 1);
    const petalMat = new THREE.MeshToonMaterial({ color: petalColors[i], roughness: 0.4 });
    const petal = new THREE.Mesh(petalGeom, petalMat);
    petal.position.set(Math.cos(angle) * 0.05, 0.42, Math.sin(angle) * 0.05);
    group.add(petal);
  }

  // Center
  const centerGeom = new THREE.SphereGeometry(0.04, 8, 8);
  const centerMat = new THREE.MeshToonMaterial({ color: 0xffdd44, roughness: 0.3 });
  const center = new THREE.Mesh(centerGeom, centerMat);
  center.position.y = 0.42;
  group.add(center);

  group.position.set(0.05, 0.3, 0.05);
  group.rotation.z = THREE.MathUtils.degToRad(-10);
  return group;
}

function createCard() {
  const group = new THREE.Group();
  const cardGeom = new THREE.BoxGeometry(0.26, 0.16, 0.01);
  const cardMat = new THREE.MeshToonMaterial({ color: 0x2255cc, roughness: 0.3 });
  const card = new THREE.Mesh(cardGeom, cardMat);
  group.add(card);

  // Outline
  const outlineGeom = new THREE.BoxGeometry(0.27, 0.17, 0.015);
  const outlineMesh = new THREE.Mesh(outlineGeom, outlineMaterial);
  group.add(outlineMesh);

  group.position.set(0, 0.28, 0.02);
  group.rotation.x = THREE.MathUtils.degToRad(-20);
  return group;
}

function createSword() {
  const group = new THREE.Group();
  // Blade
  const bladeGeom = new THREE.BoxGeometry(0.04, 0.5, 0.01);
  const bladeMat = new THREE.MeshToonMaterial({ color: 0xccccdd, roughness: 0.2, metalness: 0.8 });
  const blade = new THREE.Mesh(bladeGeom, bladeMat);
  blade.position.y = 0.25;
  group.add(blade);

  // Guard
  const guardGeom = new THREE.BoxGeometry(0.15, 0.04, 0.03);
  const guardMat = new THREE.MeshToonMaterial({ color: 0xaa8844, roughness: 0.3, metalness: 0.6 });
  const guard = new THREE.Mesh(guardGeom, guardMat);
  guard.position.y = 0.0;
  group.add(guard);

  // Handle
  const handleGeom = new THREE.CylinderGeometry(0.025, 0.03, 0.2, 8);
  const handleMat = new THREE.MeshToonMaterial({ color: 0x664422, roughness: 0.6 });
  const handle = new THREE.Mesh(handleGeom, handleMat);
  handle.position.y = -0.12;
  group.add(handle);

  group.position.set(0.05, 0.3, 0.05);
  group.rotation.z = THREE.MathUtils.degToRad(20);
  return group;
}

function createMoney() {
  const group = new THREE.Group();
  const stackGeom = new THREE.BoxGeometry(0.2, 0.1, 0.08);
  const stackMat = new THREE.MeshToonMaterial({ color: 0x88aa66, roughness: 0.5 });
  const stack = new THREE.Mesh(stackGeom, stackMat);
  group.add(stack);

  // Band
  const bandGeom = new THREE.BoxGeometry(0.21, 0.04, 0.09);
  const bandMat = new THREE.MeshToonMaterial({ color: 0xdddddd, roughness: 0.4 });
  const band = new THREE.Mesh(bandGeom, bandMat);
  group.add(band);

  // Outline
  const outlineGeom = new THREE.BoxGeometry(0.21, 0.11, 0.09);
  const outlineMesh = new THREE.Mesh(outlineGeom, outlineMaterial);
  group.add(outlineMesh);

  group.position.set(0, 0.28, 0.05);
  return group;
}

const objectFactories = {
  none: null,
  smartphone: createSmartphone,
  pen: createPen,
  cup: createCup,
  flower: createFlower,
  card: createCard,
  sword: createSword,
  money: createMoney,
};

function setHeldObject(objName) {
  // Clear
  while (objectHolder.children.length > 0) {
    objectHolder.remove(objectHolder.children[0]);
  }

  if (objName === 'none' || !objectFactories[objName]) return;

  const factory = objectFactories[objName];
  const obj = factory();
  objectHolder.add(obj);
}

// ============================================================
// FINGER SLIDER UI (dynamically generated)
// ============================================================
const FINGERS = [
  { name: 'thumb', label: '👍 親指', joints: [
    { id: 'thumb-base', label: '付け根', min: -60, max: 90, default: 30 },
    { id: 'thumb-mid', label: '第一', min: -30, max: 90, default: 20 },
    { id: 'thumb-tip', label: '先端', min: -20, max: 90, default: 15 },
  ]},
  { name: 'index', label: '☝️ 人差し指', joints: [
    { id: 'index-base', label: '付け根', min: -10, max: 100, default: 0 },
    { id: 'index-mid', label: '第二', min: 0, max: 100, default: 0 },
    { id: 'index-tip', label: '先端', min: 0, max: 90, default: 0 },
  ]},
  { name: 'middle', label: '中指', joints: [
    { id: 'middle-base', label: '付け根', min: -10, max: 100, default: 0 },
    { id: 'middle-mid', label: '第二', min: 0, max: 100, default: 0 },
    { id: 'middle-tip', label: '先端', min: 0, max: 90, default: 0 },
  ]},
  { name: 'ring', label: '💍 薬指', joints: [
    { id: 'ring-base', label: '付け根', min: -10, max: 100, default: 0 },
    { id: 'ring-mid', label: '第二', min: 0, max: 100, default: 0 },
    { id: 'ring-tip', label: '先端', min: 0, max: 90, default: 0 },
  ]},
  { name: 'pinky', label: '🤙 小指', joints: [
    { id: 'pinky-base', label: '付け根', min: -10, max: 100, default: 0 },
    { id: 'pinky-mid', label: '第二', min: 0, max: 100, default: 0 },
    { id: 'pinky-tip', label: '先端', min: 0, max: 90, default: 0 },
  ]},
];

function buildFingerControls() {
  fingerControls.innerHTML = '';
  for (const finger of FINGERS) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'finger-group';
    groupDiv.dataset.finger = finger.name;

    const label = document.createElement('span');
    label.className = 'finger-label';
    label.textContent = finger.label;
    groupDiv.appendChild(label);

    const slidersDiv = document.createElement('div');
    slidersDiv.className = 'joint-sliders';

    for (const joint of finger.joints) {
      const lbl = document.createElement('label');
      lbl.textContent = joint.label;

      const input = document.createElement('input');
      input.type = 'range';
      input.min = joint.min;
      input.max = joint.max;
      input.value = joint.default;
      input.dataset.joint = joint.id;

      input.addEventListener('input', () => {
        handleSliderChange(joint.id, parseInt(input.value));
      });

      lbl.appendChild(input);
      slidersDiv.appendChild(lbl);
    }

    groupDiv.appendChild(slidersDiv);
    fingerControls.appendChild(groupDiv);
  }
}

function syncSlidersToJoints() {
  const sliderIds = [
    'index-base', 'index-mid', 'index-tip',
    'middle-base', 'middle-mid', 'middle-tip',
    'ring-base', 'ring-mid', 'ring-tip',
    'pinky-base', 'pinky-mid', 'pinky-tip',
    'thumb-base', 'thumb-mid', 'thumb-tip',
  ];

  for (const sliderId of sliderIds) {
    const slider = document.querySelector(`input[data-joint="${sliderId}"]`);
    const group = jointControls[sliderId];
    if (slider && group) {
      slider.value = Math.round(THREE.MathUtils.radToDeg(group.rotation.x));
    }
  }
}

function handleSliderChange(jointId, value) {

  const group = jointControls[jointId];
  if (group) {
    group.rotation.x = THREE.MathUtils.degToRad(value);
    if (jointId.startsWith('thumb')) {
      group.rotation.z = THREE.MathUtils.degToRad(value * 0.3);
    }
  }

  // Deactivate pose buttons when manually adjusting
  document.querySelectorAll('.pose-btn').forEach(b => b.classList.remove('active'));
}

buildFingerControls();

// ============================================================
// INTERACTION - Drag rotate, right-drag pan, scroll zoom
// ============================================================
let isDragging = false;
let isRightDragging = false;
let prevMouse = { x: 0, y: 0 };
let handRotation = { x: -0.35, y: 0.15 };
let handPosition = { x: 0.25, y: -0.6 };
let zoomLevel = 3.2;

viewport.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    isDragging = true;
  } else if (e.button === 2) {
    isRightDragging = true;
  }
  prevMouse.x = e.clientX;
  prevMouse.y = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging && !isRightDragging) return;
  const dx = e.clientX - prevMouse.x;
  const dy = e.clientY - prevMouse.y;
  prevMouse.x = e.clientX;
  prevMouse.y = e.clientY;

  if (isDragging) {
    handRotation.y += dx * 0.005;
    handRotation.x += dy * 0.005;
    handRotation.x = Math.max(-1.0, Math.min(1.0, handRotation.x));
  }

  if (isRightDragging) {
    handPosition.x += dx * 0.003;
    handPosition.y -= dy * 0.003;
    handPosition.x = Math.max(-2, Math.min(2, handPosition.x));
    handPosition.y = Math.max(-2, Math.min(2, handPosition.y));
  }
});

window.addEventListener('mouseup', () => {
  isDragging = false;
  isRightDragging = false;
});

viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomLevel += e.deltaY * 0.005;
  zoomLevel = Math.max(1.5, Math.min(8, zoomLevel));
});

viewport.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch support
viewport.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    isDragging = true;
    prevMouse.x = e.touches[0].clientX;
    prevMouse.y = e.touches[0].clientY;
  } else if (e.touches.length === 2) {
    isDragging = false;
    isRightDragging = true;
    prevMouse.x = (e.touches[0].clientX + e.touches[1].clientX) / 2;
    prevMouse.y = (e.touches[0].clientY + e.touches[1].clientY) / 2;
  }
}, { passive: false });

viewport.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (isDragging && e.touches.length === 1) {
    const dx = e.touches[0].clientX - prevMouse.x;
    const dy = e.touches[0].clientY - prevMouse.y;
    prevMouse.x = e.touches[0].clientX;
    prevMouse.y = e.touches[0].clientY;
    handRotation.y += dx * 0.005;
    handRotation.x += dy * 0.005;
    handRotation.x = Math.max(-1.0, Math.min(1.0, handRotation.x));
  } else if (isRightDragging && e.touches.length === 2) {
    const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
    const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    const dx = cx - prevMouse.x;
    const dy = cy - prevMouse.y;
    prevMouse.x = cx;
    prevMouse.y = cy;
    handPosition.x += dx * 0.003;
    handPosition.y -= dy * 0.003;
  }
}, { passive: false });

viewport.addEventListener('touchend', () => {
  isDragging = false;
  isRightDragging = false;
});

// ============================================================
// IMAGE UPLOAD & DROP
// ============================================================
let backgroundImage = null;
const textureLoader = new THREE.TextureLoader();

function setBackgroundImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      backgroundImage = img;
      // Update 3D background plane
      const texture = new THREE.CanvasTexture(img);
      texture.colorSpace = THREE.SRGBColorSpace;
      bgPlane.material.map = texture;
      bgPlane.material.color.set(0xffffff);
      bgPlane.material.needsUpdate = true;

      // Scale plane to match image aspect ratio
      const aspect = img.width / img.height;
      const planeHeight = 10;
      const planeWidth = planeHeight * aspect;
      bgPlane.scale.set(planeWidth / 10, planeHeight / 10, 1);

      noImageHint.classList.add('has-image');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

bgUpload.addEventListener('change', (e) => {
  if (e.target.files[0]) {
    setBackgroundImage(e.target.files[0]);
  }
});

// Drag and drop
viewport.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropOverlay.classList.remove('hidden');
});

viewport.addEventListener('dragleave', () => {
  dropOverlay.classList.add('hidden');
});

viewport.addEventListener('drop', (e) => {
  e.preventDefault();
  dropOverlay.classList.add('hidden');
  if (e.dataTransfer.files[0]) {
    setBackgroundImage(e.dataTransfer.files[0]);
  }
});

// ============================================================
// EXPORT
// ============================================================
btnExport.addEventListener('click', () => {
  // Render current frame
  updateHandTransform();
  renderer.render(scene, camera);

  const w = renderer.domElement.width;
  const h = renderer.domElement.height;

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = w;
  exportCanvas.height = h;
  const ctx = exportCanvas.getContext('2d');

  // Draw background image if exists
  if (backgroundImage) {
    // Calculate fit
    const imgAspect = backgroundImage.width / backgroundImage.height;
    const canvasAspect = w / h;
    let dw, dh, dx, dy;
    if (imgAspect > canvasAspect) {
      dh = h;
      dw = dh * imgAspect;
      dx = (w - dw) / 2;
      dy = 0;
    } else {
      dw = w;
      dh = dw / imgAspect;
      dx = 0;
      dy = (h - dh) / 2;
    }
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(backgroundImage, dx, dy, dw, dh);
  } else {
    // Dark background
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, w, h);
  }

  // Draw the 3D hand render on top
  ctx.drawImage(renderer.domElement, 0, 0);

  // Download
  const link = document.createElement('a');
  link.download = 'handstage-pov.png';
  link.href = exportCanvas.toDataURL('image/png');
  link.click();
});

// ============================================================
// UI EVENT HANDLERS
// ============================================================
// Pose buttons
poseGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.pose-btn');
  if (!btn) return;
  const pose = btn.dataset.pose;
  applyPose(pose);
  document.querySelectorAll('.pose-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
});

// Object buttons - when selecting an object, auto-switch to grab pose
objectGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('.obj-btn');
  if (!btn) return;
  const obj = btn.dataset.obj;
  setHeldObject(obj);
  document.querySelectorAll('.obj-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  // Auto-switch to grab pose when selecting an object
  if (obj !== 'none') {
    applyPose('grab');
    document.querySelectorAll('.pose-btn').forEach(b => b.classList.remove('active'));
    const grabBtn = document.querySelector('.pose-btn[data-pose="grab"]');
    if (grabBtn) grabBtn.classList.add('active');
  }
});

// Hand side
handSideSelect.addEventListener('change', () => {
  const isLeft = handSideSelect.value === 'left';
  handRoot.scale.x = isLeft ? -1 : 1;
});

// Skin color
skinColorInput.addEventListener('input', () => {
  const color = skinColorInput.value;
  // Update gradient map
  const gctx2 = gradCanvas.getContext('2d');
  const baseColor = new THREE.Color(color);
  const shadowColor = baseColor.clone().multiplyScalar(0.25);
  const midColor = baseColor.clone().multiplyScalar(0.6);
  const highlightColor = baseColor.clone().multiplyScalar(1.3);
  const brightColor = baseColor.clone().multiplyScalar(1.6);

  const grad2 = gctx2.createLinearGradient(0, 0, 16, 0);
  grad2.addColorStop(0.0, '#' + shadowColor.getHexString());
  grad2.addColorStop(0.35, '#' + midColor.getHexString());
  grad2.addColorStop(0.5, '#' + baseColor.getHexString());
  grad2.addColorStop(0.75, '#' + highlightColor.getHexString());
  grad2.addColorStop(1.0, '#' + brightColor.getHexString());
  gctx2.fillStyle = grad2;
  gctx2.fillRect(0, 0, 16, 1);
  toonGradientMap.needsUpdate = true;

  skinMaterial.color.set(color);
});

// ============================================================
// RENDER LOOP
// ============================================================
function updateHandTransform() {
  // Apply rotation and position to hand root
  handRoot.rotation.set(handRotation.x, handRotation.y, 0);
  handRoot.position.set(handPosition.x, handPosition.y, 0);
  handRoot.position.z = 0;
}

function resize() {
  const rect = viewport.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;

  if (width === 0 || height === 0) return;

  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);

  updateHandTransform();

  // Update camera zoom
  camera.position.z = zoomLevel;
  camera.lookAt(handPosition.x, handPosition.y + 0.15, 0);

  renderer.render(scene, camera);
}

// ============================================================
// INIT
// ============================================================
window.addEventListener('resize', resize);
resize();
applyPose('open');
animate();

console.log('🖐️ Handstage POV Composer ready!');
console.log('  - Drag left mouse: rotate hand');
console.log('  - Drag right mouse: move hand');
console.log('  - Scroll: zoom');
console.log('  - Upload image or drag & drop for background');
console.log('  - Select pose presets or adjust individual fingers');
console.log('  - Add holdable objects');
