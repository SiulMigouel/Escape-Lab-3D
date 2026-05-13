// Logique principale d'Escape Lab 3D : initialise Babylon.js, construit le niveau et gere tout le gameplay.
import {
  Color3,
  Color4,
  DynamicTexture,
  Engine,
  FreeCamera,
  HavokPlugin,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  ParticleSystem,
  PhysicsAggregate,
  PhysicsShapeType,
  PointLight,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Texture,
  Vector3,
} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";

import { EXIT_POSITION, SPAWN, START_SECONDS } from "./constants";
import { createButton, createPressurePlate, updateButtons, updatePressurePlates } from "./gameplay/buttons";
import { interactWithConsole, createConsole } from "./gameplay/consoles";
import { createCrate } from "./gameplay/crates";
import { createDoor, openDoor, updateDoors } from "./gameplay/doors";
import { createLaserGate, updateLasers } from "./gameplay/lasers";
import { createPlayer, resetPlayerToCheckpoint, updatePlayer } from "./gameplay/player";
import { createHud, getObjectiveText, showEndScreen } from "./hud";
import { createMaterials } from "./materials";
import type { ButtonPad, ConsoleTerminal, Door, LaserGate, ObjectiveKey, PressurePlate } from "./types";
import { clamp, formatTime } from "./utils";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
// Rend le canvas focusable pour que les controles clavier soient fiables apres le clic sur Commencer.
canvas.tabIndex = 0;

// Creation du moteur et de la scene Babylon.js.
const engine = new Engine(canvas, true);
const scene = new Scene(engine);
// Couleur de fond et brouillard pour renforcer l'ambiance de laboratoire sombre.
scene.clearColor = new Color4(0.025, 0.03, 0.035, 1);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogColor = new Color3(0.025, 0.035, 0.04);
scene.fogDensity = 0.008;
// Exposition reduite pour eviter les zones blanches brulees et les reflets trop forts.
scene.imageProcessingConfiguration.exposure = 0.72;
scene.imageProcessingConfiguration.contrast = 1.08;

const havok = await HavokPhysics({
  // Le wasm est place dans public/ pour etre servi a la racine par Vite et Vercel.
  locateFile: () => "/HavokPhysics.wasm",
});
// Activation de la physique Havok pour le joueur, les murs, portes et caisses.
scene.enablePhysics(new Vector3(0, -9.81, 0), new HavokPlugin(true, havok));

// Tous les materiaux sont crees dans materials.ts afin de garder game.ts centre sur le gameplay.
const materials = createMaterials(scene);
// Creation du HUD et connexion des boutons HTML a la logique du jeu.
const ui = createHud({
  canvas,
  onStart: () => {
    gameStarted = true;
    lastTick = performance.now();
  },
  onRestart: () => window.location.reload(),
});
// Ensemble des touches actuellement maintenues.
const keys = new Set<string>();


// Etat global du run : le jeu reste dans une seule scene, on pilote seulement les objectifs et la fin.
let gameStarted = false;
let gameOver = false;
let victory = false;
let secondsLeft = START_SECONDS;
let lastTick = performance.now();
let currentObjective: ObjectiveKey = "intro";
let mouseYaw = Math.PI;
let mousePitch = 0.25;
let playerLastSafePosition = SPAWN.clone();
let finalTime = 0;

const doors: Door[] = [];
const buttons: ButtonPad[] = [];
const plates: PressurePlate[] = [];
const lasers: LaserGate[] = [];
const consoles: ConsoleTerminal[] = [];
const crates: Mesh[] = [];

// Personnage cree dans son propre module pour isoler le deplacement et la physique joueur.
const player = createPlayer(scene, materials);

// Camera TPS geree manuellement pour suivre le joueur avec la souris.
const camera = new FreeCamera("camera", new Vector3(0, 5.6, 39), scene);
camera.minZ = 0.1;
camera.maxZ = 120;
scene.activeCamera = camera;

// Lumiere ambiante faible pour ne pas surexposer les textures.
const ambient = new HemisphericLight("ambient", new Vector3(0, 1, 0), scene);
ambient.intensity = 0.28;
ambient.groundColor = new Color3(0.015, 0.02, 0.02);

// Lumiere principale douce au-dessus du laboratoire.
const mainLight = new PointLight("main-light", new Vector3(0, 10, 4), scene);
mainLight.intensity = 16;
mainLight.radius = 26;

// Ombres dynamiques pour donner plus de volume aux objets et murs.
const shadows = new ShadowGenerator(1024, mainLight);
shadows.useBlurExponentialShadowMap = true;
shadows.blurKernel = 18;

// Construction du laboratoire continu : toutes les salles sont dans le meme niveau.
buildLevel();
createSmokeEffect(new Vector3(-9, 0.35, -25));
createSmokeEffect(new Vector3(8, 0.35, 11));
createSmokeEffect(new Vector3(-8.5, 0.35, 27));
createSmokeEffect(new Vector3(9, 0.35, -8));
createFireEffect(new Vector3(-9.6, 0.15, 10.5));
createFireEffect(new Vector3(8.9, 0.15, -25.5));

window.addEventListener("contextmenu", (event) => event.preventDefault());

// Gestion clavier : ZQSD/WASD, Shift et R pour relancer.
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["z", "q", "s", "d", "w", "a", "shift", "arrowup", "arrowleft", "arrowdown", "arrowright", "r"].includes(key)) {
    event.preventDefault();
  }
  if (key === "r") {
    window.location.reload();
    return;
  }
  keys.add(key);
});

// Retire les touches relachees de l'ensemble keys.
document.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

// Rotation camera uniquement quand le jeu est lance et que le pointer lock est actif.
window.addEventListener("mousemove", (event) => {
  if (!gameStarted || gameOver || document.pointerLockElement !== canvas) {
    return;
  }
  mouseYaw += event.movementX * 0.0038;
  mousePitch = clamp(mousePitch + event.movementY * 0.0024, -0.35, 0.75);
});

// Clic souris : capture le pointeur puis tente l'interaction avec une console.
window.addEventListener("mousedown", (event) => {
  if (!gameStarted || gameOver) {
    return;
  }
  if (document.pointerLockElement !== canvas) {
    canvas.requestPointerLock();
  }
  if (event.button === 0) {
    interactWithConsole(scene, engine, consoles, player.sensor.position, ui.message, openDoor);
  }
});

// Evite qu'une touche reste bloquee si la fenetre perd le focus.
window.addEventListener("blur", () => {
  keys.clear();
});

// Boucle principale : update gameplay puis rendu de la scene.
engine.runRenderLoop(() => {
  const now = performance.now();
  const delta = Math.min((now - lastTick) / 1000, 0.05);
  lastTick = now;

  if (gameStarted && !gameOver) {
    updateTimer(delta);
    updatePlayer(player, keys, mouseYaw, resetToCheckpoint);
    updateCamera();
    updateMechanisms();
    updateObjective();
  }

  updateHud();
  scene.render();
});

// Adapte le rendu si la fenetre change de taille.
window.addEventListener("resize", () => engine.resize());

function buildLevel() {
  // Ordre important : le sol et les murs existent avant les objets interactifs.
  createGround();
  createOuterWalls();
  createRoomDividers();
  createDecor();

  // Les quatre portes marquent la progression entre les salles du laboratoire.
  const doorIntro = createDoor(scene, materials, shadows, "door-intro", new Vector3(0, 1.45, 21.5), 5.2);
  const doorBox = createDoor(scene, materials, shadows, "door-box", new Vector3(0, 1.45, 8.5), 5.2);
  const doorLaser = createDoor(scene, materials, shadows, "door-laser", new Vector3(0, 1.45, -5.5), 5.2);
  const doorCombo = createDoor(scene, materials, shadows, "door-combo", new Vector3(0, 1.45, -20.5), 5.2);
  doors.push(doorIntro, doorBox, doorLaser, doorCombo);

  // Salle 1 : apprentissage du bouton, avec un laser fixe pour ajouter une premiere contrainte.
  buttons.push(createButton(scene, materials, "button-intro", new Vector3(-5.8, 0.08, 26.3), doorIntro));
  const introLaser = createLaserGate(scene, materials, "intro-timed-laser", new Vector3(-3.5, 0.65, 27.4), new Vector3(0.16, 1.25, 4.4));
  lasers.push(introLaser);

  // Salle 2 : pousser la caisse dans un couloir plus etroit jusqu'a une plaque reduite.
  const crateA = createCrate(scene, materials, shadows, "crate-a", new Vector3(-5.6, 0.65, 16.8));
  crates.push(crateA);
  plates.push(createPressurePlate(scene, materials, "plate-box", new Vector3(5.4, 0.06, 13.4), doorBox, 1.55));

  // Salle 3 : un laser protege la porte, un autre coupe l'acces direct a la console.
  const laserA = createLaserGate(scene, materials, "laser-corridor-a", new Vector3(0, 0.65, -4.65), new Vector3(8.6, 1.3, 0.18));
  const laserB = createLaserGate(scene, materials, "laser-corridor-b", new Vector3(-6.65, 0.65, 3.4), new Vector3(0.18, 1.3, 3.8));
  const laserC = createLaserGate(scene, materials, "laser-corridor-c", new Vector3(2.6, 0.65, 1.4), new Vector3(0.18, 1.3, 4.6));
  lasers.push(laserA, laserB, laserC);
  consoles.push(createConsole(scene, materials, "console-laser", new Vector3(-8.7, 0.65, 3.4), Math.PI / 2, "Console lasers", [laserA, laserB, laserC], doorLaser));

  // Salle 4 : combinaison de console, lasers, caisse et plaque sous pression de temps.
  // Les lasers dessinent un mini-labyrinthe : il faut desactiver la console avant de traverser.
  const crateB = createCrate(scene, materials, shadows, "crate-b", new Vector3(7.4, 0.65, -10.8));
  crates.push(crateB);
  const laserD = createLaserGate(scene, materials, "laser-combo-a", new Vector3(0, 0.65, -9.55), new Vector3(8.8, 1.3, 0.18));
  const laserE = createLaserGate(scene, materials, "laser-combo-b", new Vector3(5.7, 0.65, -12.0), new Vector3(0.18, 1.3, 5.2));
  const laserF = createLaserGate(scene, materials, "laser-combo-c", new Vector3(1.8, 0.65, -14.5), new Vector3(7.2, 1.3, 0.18));
  const laserG = createLaserGate(scene, materials, "laser-combo-d", new Vector3(-5.3, 0.65, -17.0), new Vector3(0.18, 1.3, 4.9));
  const laserH = createLaserGate(scene, materials, "laser-combo-e", new Vector3(0, 0.65, -19.1), new Vector3(8.8, 1.3, 0.18));
  lasers.push(laserD, laserE, laserF, laserG, laserH);
  plates.push(createPressurePlate(scene, materials, "plate-combo", new Vector3(-6.8, 0.06, -17.8), doorCombo, 1.45));
  consoles.push(createConsole(scene, materials, "console-combo", new Vector3(8.8, 0.65, -9.2), -Math.PI / 2, "Console securite", [laserD, laserE, laserF, laserG, laserH]));

  createExitZone();
}

function createGround() {
  // Grand bloc statique utilise comme sol physique.
  const ground = MeshBuilder.CreateBox("ground", { width: 24, height: 0.35, depth: 72 }, scene);
  ground.position = new Vector3(0, -0.2, 0);
  ground.material = materials.floor;
  ground.receiveShadows = true;
  new PhysicsAggregate(ground, PhysicsShapeType.BOX, { mass: 0, friction: 0.8, restitution: 0 }, scene);
  // Zones colorees transparentes : elles indiquent les salles sans masquer la texture du sol.
  createFloorZone("zone-intro", new Vector3(0, 0.01, 28.8), new Vector3(20, 0.035, 11.2), materials.zoneIntro);
  createFloorZone("zone-box", new Vector3(0, 0.012, 15), new Vector3(20, 0.035, 11.2), materials.zonePuzzle);
  createFloorZone("zone-laser", new Vector3(0, 0.014, 1.5), new Vector3(20, 0.035, 11.2), materials.zoneDanger);
  createFloorZone("zone-combo", new Vector3(0, 0.016, -13.2), new Vector3(20, 0.035, 12.4), materials.zonePuzzle);
  createFloorZone("zone-exit", new Vector3(0, 0.018, -29.2), new Vector3(20, 0.035, 11.6), materials.zoneExit);
  createLaneMarker(new Vector3(0, 0.045, 21.5), new Vector3(5.6, 0.04, 0.12));
  createLaneMarker(new Vector3(0, 0.045, 8.5), new Vector3(5.6, 0.04, 0.12));
  createLaneMarker(new Vector3(0, 0.045, -5.5), new Vector3(5.6, 0.04, 0.12));
  createLaneMarker(new Vector3(0, 0.045, -20.5), new Vector3(5.6, 0.04, 0.12));
}

function createFloorZone(name: string, position: Vector3, scaling: Vector3, material: StandardMaterial) {
  // Une zone est uniquement visuelle, donc elle n'a pas de physique.
  const zone = MeshBuilder.CreateBox(name, { size: 1 }, scene);
  zone.position = position;
  zone.scaling = scaling;
  zone.material = material;
  zone.isPickable = false;
}

function createLaneMarker(position: Vector3, scaling: Vector3) {
  // Marquage au sol en texture danger pour signaler les separations de salle.
  const marker = MeshBuilder.CreateBox("lane-marker", { size: 1 }, scene);
  marker.position = position;
  marker.scaling = scaling;
  marker.material = materials.warning;
  marker.isPickable = false;
}

function createOuterWalls() {
  // Murs exterieurs du laboratoire continu.
  createWall("wall-left", new Vector3(-12.2, 1.4, 0), new Vector3(0.4, 2.8, 72));
  createWall("wall-right", new Vector3(12.2, 1.4, 0), new Vector3(0.4, 2.8, 72));
  createWall("wall-start", new Vector3(0, 1.4, 36.2), new Vector3(24, 2.8, 0.4));
  createWall("wall-exit-left", new Vector3(-7, 1.4, -36.2), new Vector3(10, 2.8, 0.4));
  createWall("wall-exit-right", new Vector3(7, 1.4, -36.2), new Vector3(10, 2.8, 0.4));
}

function createRoomDividers() {
  // Cloisons entre salles, avec ouverture centrale pour les portes.
  createDoorDivider(21.5);
  createDoorDivider(8.5);
  createDoorDivider(-5.5);
  createDoorDivider(-20.5);

  createWall("box-room-guide-a", new Vector3(-7.8, 1.0, 14.2), new Vector3(0.35, 2, 7.5));
  createWall("box-room-guide-b", new Vector3(1.2, 1.0, 17.8), new Vector3(0.35, 2, 4.6));
  createWall("box-room-guide-c", new Vector3(-1.2, 1.0, 12.2), new Vector3(0.35, 2, 4.8));
  createWall("box-room-backstop", new Vector3(5.5, 1.0, 16.8), new Vector3(4.4, 2, 0.35));
  createWall("laser-room-cover", new Vector3(7.4, 1.0, 2.8), new Vector3(5.4, 2, 0.35));
  createWall("laser-room-cover-b", new Vector3(-6.4, 1.0, -2.5), new Vector3(5.6, 2, 0.35));
  createWall("laser-room-pocket", new Vector3(5.0, 1.0, -1.0), new Vector3(0.35, 2, 4.2));
  createWall("combo-wall-a", new Vector3(0, 1.0, -13.8), new Vector3(0.35, 2, 6.4));
  createWall("combo-wall-b", new Vector3(4.4, 1.0, -12.0), new Vector3(0.35, 2, 5.2));
  createWall("combo-wall-c", new Vector3(-4.2, 1.0, -16.0), new Vector3(0.35, 2, 5.6));
  createWall("exit-zigzag-left", new Vector3(-3.2, 1.0, -27.2), new Vector3(0.35, 2, 5.4));
  createWall("exit-zigzag-right", new Vector3(3.2, 1.0, -31.0), new Vector3(0.35, 2, 5.4));
}

function createDoorDivider(z: number) {
  // Deux segments de mur laissent un passage central bloque par une porte.
  createWall(`divider-left-${z}`, new Vector3(-7.4, 1.4, z), new Vector3(9.2, 2.8, 0.35));
  createWall(`divider-right-${z}`, new Vector3(7.4, 1.4, z), new Vector3(9.2, 2.8, 0.35));
}

function createWall(name: string, position: Vector3, scaling: Vector3) {
  // Chaque mur est a la fois visible et physique.
  const wall = MeshBuilder.CreateBox(name, { size: 1 }, scene);
  wall.position = position;
  wall.scaling = scaling;
  wall.material = materials.wall;
  wall.receiveShadows = true;
  shadows.addShadowCaster(wall);
  new PhysicsAggregate(wall, PhysicsShapeType.BOX, { mass: 0, friction: 0.8, restitution: 0 }, scene);
  // Cap superieur pour casser la forme de boite simple.
  const cap = MeshBuilder.CreateBox(`${name}-cap`, { size: 1 }, scene);
  cap.position = position.add(new Vector3(0, scaling.y * 0.52, 0));
  cap.scaling = new Vector3(scaling.x + 0.08, 0.08, scaling.z + 0.08);
  cap.material = materials.wallTrim;
  cap.isPickable = false;
  // Rails decoratifs bas et haut pour donner un style industriel.
  const lowerRail = MeshBuilder.CreateBox(`${name}-lower-rail`, { size: 1 }, scene);
  lowerRail.position = position.add(new Vector3(0, -scaling.y * 0.35, 0));
  lowerRail.scaling = scaling.z > scaling.x
    ? new Vector3(0.055, 0.08, scaling.z + 0.05)
    : new Vector3(scaling.x + 0.05, 0.08, 0.055);
  lowerRail.material = materials.wallTrim;
  lowerRail.isPickable = false;
  const upperRail = MeshBuilder.CreateBox(`${name}-upper-rail`, { size: 1 }, scene);
  upperRail.position = position.add(new Vector3(0, scaling.y * 0.22, 0));
  upperRail.scaling = lowerRail.scaling.clone();
  upperRail.material = materials.lightPanel;
  upperRail.isPickable = false;
  return wall;
}

function createExitZone() {
  // Zone finale visible : si le joueur entre dedans avec l'objectif exit, il gagne.
  const exit = MeshBuilder.CreateBox("exit-zone", { width: 4.2, height: 0.12, depth: 1.8 }, scene);
  exit.position = EXIT_POSITION;
  exit.material = materials.exit;
  exit.isPickable = false;
}

function createDecor() {
  // Decoration repartie dans tout le laboratoire pour eviter un niveau vide.
  createLightPanel(new Vector3(0, 3.1, 28));
  createLightPanel(new Vector3(0, 3.1, 15));
  createLightPanel(new Vector3(0, 3.1, 1));
  createLightPanel(new Vector3(0, 3.1, -14));
  createLightPanel(new Vector3(0, 3.1, -30));

  createServerRack(new Vector3(-10.5, 0.9, 29));
  createServerRack(new Vector3(10.5, 0.9, 17));
  createServerRack(new Vector3(-10.5, 0.9, -1));
  createServerRack(new Vector3(10.5, 0.9, -24));
  createTank(new Vector3(-10.4, 1.1, 11));
  createTank(new Vector3(10.4, 1.1, -11));
  createWorkstation(new Vector3(7.8, 0.72, 27.4), -Math.PI / 2);
  createWorkstation(new Vector3(-8.1, 0.72, -15.5), Math.PI / 2);
  createWallPipe(new Vector3(-11.75, 2.25, 22), 15, "z");
  createWallPipe(new Vector3(11.75, 2.25, 5), 18, "z");
  createWallPipe(new Vector3(-5, 2.35, -35.85), 9, "x");
  createCable(new Vector3(0, 0.05, 24), new Vector3(8, 0.08, 0.16));
  createCable(new Vector3(-7, 0.05, -9), new Vector3(0.16, 0.08, 8));
  createCable(new Vector3(5, 0.05, -27), new Vector3(7, 0.08, 0.16));
}

function createLightPanel(position: Vector3) {
  // Panneau lumineux au plafond : mesh emissif + petite lumiere locale.
  const panel = MeshBuilder.CreateBox("ceiling-light", { width: 3.4, height: 0.06, depth: 0.5 }, scene);
  panel.position = position;
  panel.material = materials.lightPanel;
  const casing = MeshBuilder.CreateBox("ceiling-light-casing", { width: 3.7, height: 0.08, depth: 0.7 }, scene);
  casing.position = position.add(new Vector3(0, 0.035, 0));
  casing.material = materials.wallTrim;
  const glow = new PointLight("soft-panel-light", position.add(new Vector3(0, -0.35, 0)), scene);
  glow.diffuse = new Color3(0.12, 0.28, 0.32);
  glow.intensity = 1.2;
  glow.radius = 2.8;
}

function createServerRack(position: Vector3) {
  // Rack serveur statique qui sert de decor et d'obstacle physique.
  const rack = MeshBuilder.CreateBox("server-rack", { width: 0.7, height: 1.8, depth: 1.1 }, scene);
  rack.position = position;
  rack.material = materials.metal;
  shadows.addShadowCaster(rack);
  new PhysicsAggregate(rack, PhysicsShapeType.BOX, { mass: 0, friction: 0.8, restitution: 0 }, scene);

  // Vents horizontaux en facade pour lire l'objet comme un serveur.
  const faceZ = position.z > 0 ? -0.57 : 0.57;
  for (let i = 0; i < 5; i += 1) {
    const vent = MeshBuilder.CreateBox("server-vent", { width: 0.58, height: 0.035, depth: 0.035 }, scene);
    vent.position = position.add(new Vector3(0, 0.56 - (i * 0.18), faceZ));
    vent.material = materials.wallTrim;
    vent.isPickable = false;
  }
  // LEDs colorees pour donner du feedback visuel de laboratoire actif.
  for (let i = 0; i < 3; i += 1) {
    const led = MeshBuilder.CreateBox("server-led", { width: 0.055, height: 0.055, depth: 0.04 }, scene);
    led.position = position.add(new Vector3(-0.24 + (i * 0.12), 0.76, faceZ));
    led.material = i === 1 ? materials.buttonOn : materials.console;
    led.isPickable = false;
  }
}

function createTank(position: Vector3) {
  // Cuve scientifique transparente avec liquide interne.
  const tank = MeshBuilder.CreateCylinder("science-tank", { height: 1.8, diameter: 0.86, tessellation: 32 }, scene);
  tank.position = position;
  tank.material = materials.glass;
  shadows.addShadowCaster(tank);
  const liquid = MeshBuilder.CreateCylinder("science-liquid", { height: 1.25, diameter: 0.72, tessellation: 32 }, scene);
  liquid.position = position.add(new Vector3(0, -0.13, 0));
  liquid.material = materials.console;
  liquid.isPickable = false;
  const capTop = MeshBuilder.CreateCylinder("tank-cap-top", { height: 0.14, diameter: 1, tessellation: 24 }, scene);
  capTop.position = position.add(new Vector3(0, 0.98, 0));
  capTop.material = materials.metal;
  const capBottom = MeshBuilder.CreateCylinder("tank-cap-bottom", { height: 0.14, diameter: 1, tessellation: 24 }, scene);
  capBottom.position = position.add(new Vector3(0, -0.98, 0));
  capBottom.material = materials.metal;
}

function createCable(position: Vector3, scaling: Vector3) {
  // Cable/tray au sol avec texture danger.
  const cable = MeshBuilder.CreateBox("cable-tray", { size: 1 }, scene);
  cable.position = position;
  cable.scaling = scaling;
  cable.material = materials.warning;
}

function createWallPipe(position: Vector3, length: number, axis: "x" | "z") {
  // Tuyau mural cylindrique, oriente sur X ou Z selon l'axe donne.
  const pipe = MeshBuilder.CreateCylinder("wall-pipe", { height: length, diameter: 0.12, tessellation: 16 }, scene);
  pipe.position = position;
  pipe.rotation[axis === "x" ? "z" : "x"] = Math.PI / 2;
  pipe.material = materials.metal;
  pipe.isPickable = false;
  // Colliers de fixation pour rendre le tuyau plus credible visuellement.
  for (let i = -1; i <= 1; i += 1) {
    const clampMesh = MeshBuilder.CreateBox("pipe-clamp", { width: 0.38, height: 0.08, depth: 0.18 }, scene);
    clampMesh.position = axis === "x"
      ? position.add(new Vector3(i * length * 0.32, 0, 0))
      : position.add(new Vector3(0, 0, i * length * 0.32));
    clampMesh.rotation.y = axis === "x" ? 0 : Math.PI / 2;
    clampMesh.material = materials.wallTrim;
    clampMesh.isPickable = false;
  }
}

function createWorkstation(position: Vector3, rotationY: number) {
  // Petite table de laboratoire avec monitor et clavier.
  const desk = MeshBuilder.CreateBox("lab-workstation", { width: 2.2, height: 0.18, depth: 0.78 }, scene);
  desk.position = position;
  desk.rotation.y = rotationY;
  desk.material = materials.metal;
  new PhysicsAggregate(desk, PhysicsShapeType.BOX, { mass: 0, friction: 0.8, restitution: 0 }, scene);

  const monitor = MeshBuilder.CreateBox("lab-monitor", { width: 0.85, height: 0.48, depth: 0.08 }, scene);
  monitor.position = position.add(new Vector3(Math.sin(rotationY) * -0.34, 0.42, Math.cos(rotationY) * -0.34));
  monitor.rotation.y = rotationY;
  monitor.material = materials.console;
  monitor.isPickable = false;

  const keyboard = MeshBuilder.CreateBox("lab-keyboard", { width: 0.8, height: 0.035, depth: 0.22 }, scene);
  keyboard.position = position.add(new Vector3(Math.sin(rotationY) * 0.16, 0.12, Math.cos(rotationY) * 0.16));
  keyboard.rotation.y = rotationY;
  keyboard.material = materials.wallTrim;
  keyboard.isPickable = false;
}

function createSmokeEffect(position: Vector3) {
  // Texture procedurale ronde et transparente utilisee par les particules de fumee.
  const texture = new DynamicTexture("smoke-dot", { width: 64, height: 64 }, scene);
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, "rgba(255,255,255,0.55)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  texture.update();

  // Systeme de particules simple pour l'ambiance d'urgence.
  const smoke = new ParticleSystem("smoke", 120, scene);
  smoke.particleTexture = texture as unknown as Texture;
  smoke.emitter = position;
  smoke.minEmitBox = new Vector3(-0.2, 0, -0.2);
  smoke.maxEmitBox = new Vector3(0.2, 0, 0.2);
  smoke.color1 = new Color4(0.45, 0.5, 0.52, 0.28);
  smoke.color2 = new Color4(0.22, 0.24, 0.25, 0.12);
  smoke.minSize = 0.35;
  smoke.maxSize = 1.3;
  smoke.minLifeTime = 1.8;
  smoke.maxLifeTime = 3.2;
  smoke.emitRate = 18;
  smoke.direction1 = new Vector3(-0.2, 0.8, -0.2);
  smoke.direction2 = new Vector3(0.2, 1.2, 0.2);
  smoke.start();
}

function createFireEffect(position: Vector3) {
  // Texture procedurale de flamme : centre opaque, bords transparents.
  const texture = new DynamicTexture("fire-dot", { width: 64, height: 64 }, scene);
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(32, 40, 2, 32, 32, 31);
  gradient.addColorStop(0, "rgba(255,255,210,0.95)");
  gradient.addColorStop(0.28, "rgba(255,126,18,0.75)");
  gradient.addColorStop(0.65, "rgba(205,24,8,0.35)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  texture.update();

  // Petites flammes decoratives pour montrer que le laboratoire est en panne critique.
  const fire = new ParticleSystem("fire", 180, scene);
  fire.particleTexture = texture as unknown as Texture;
  fire.emitter = position;
  fire.minEmitBox = new Vector3(-0.18, 0, -0.18);
  fire.maxEmitBox = new Vector3(0.18, 0.05, 0.18);
  fire.color1 = new Color4(1, 0.55, 0.08, 0.9);
  fire.color2 = new Color4(0.9, 0.08, 0.02, 0.55);
  fire.colorDead = new Color4(0.12, 0.03, 0.02, 0);
  fire.minSize = 0.16;
  fire.maxSize = 0.55;
  fire.minLifeTime = 0.22;
  fire.maxLifeTime = 0.7;
  fire.emitRate = 80;
  fire.direction1 = new Vector3(-0.15, 0.8, -0.15);
  fire.direction2 = new Vector3(0.15, 1.35, 0.15);
  fire.minEmitPower = 0.25;
  fire.maxEmitPower = 0.75;
  fire.updateSpeed = 0.015;
  fire.start();

  // Lueur orange locale pour rendre le feu visible meme dans une scene sombre.
  const fireLight = new PointLight("fire-light", position.add(new Vector3(0, 0.8, 0)), scene);
  fireLight.diffuse = new Color3(1, 0.32, 0.06);
  fireLight.intensity = 5;
  fireLight.radius = 3.5;
}

function updateTimer(delta: number) {
  // Le timer descend uniquement quand la partie est lancee.
  secondsLeft = Math.max(0, secondsLeft - delta);
  if (secondsLeft <= 0) {
    endGame(false);
  }
}

function updateCamera() {
  // Camera suiveuse : elle reste derriere le joueur tout en gardant la souris libre pour tourner.
  const forward = new Vector3(Math.sin(mouseYaw), 0, Math.cos(mouseYaw)).normalize();
  const target = player.sensor.position.add(new Vector3(0, 1.25, 0));
  const distance = 8.4;
  const height = 3.2 + (mousePitch * 3.2);
  const desiredPosition = target.subtract(forward.scale(distance)).add(new Vector3(0, height, 0));
  camera.position = Vector3.Lerp(camera.position, desiredPosition, 0.18);
  camera.setTarget(target.add(forward.scale(2.4)));
}

function updateMechanisms() {
  updateButtons(buttons, player.sensor.position, materials, openDoor);
  updatePressurePlates(plates, crates, materials, openDoor);
  updateDoors(doors);
  updateLasers(lasers, player.sensor, () => endGame(false));

  if (Vector3.Distance(player.sensor.position, EXIT_POSITION) < 2 && currentObjective === "exit") {
    endGame(true);
  }

  if (secondsLeft < 30) {
    scene.clearColor = new Color4(0.11, 0.025, 0.02, 1);
  }
}

function updateObjective() {
  if (!doors[0].isOpen) {
    currentObjective = "intro";
  } else if (!doors[1].isOpen) {
    currentObjective = "box";
  } else if (!doors[2].isOpen) {
    currentObjective = "laser";
  } else if (!doors[3].isOpen) {
    currentObjective = "combo";
  } else {
    currentObjective = "exit";
  }
}

function resetToCheckpoint() {
  // Pour l'instant le checkpoint est la derniere position sure enregistree.
  resetPlayerToCheckpoint(player, playerLastSafePosition);
}

function endGame(success: boolean) {
  // Bloque les updates de gameplay et affiche l'ecran de fin.
  gameOver = true;
  victory = success;
  finalTime = Math.floor(START_SECONDS - secondsLeft);
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
  showEndScreen(ui, success, finalTime);
}

function updateHud() {
  // Synchronise les valeurs de jeu avec le HTML a chaque frame.
  const remaining = Math.ceil(secondsLeft);
  ui.timer.textContent = formatTime(remaining);
  ui.timer.classList.toggle("critical", remaining <= 30);
  ui.objective.textContent = getObjectiveText(currentObjective);
  ui.message.textContent = gameOver ? (victory ? "Mission reussie" : "Explosion du laboratoire") : ui.message.textContent;
}
