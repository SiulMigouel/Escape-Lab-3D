// Creation des materiaux Babylon.js et des textures procedurales utilisees dans le laboratoire.
import {
  Color3,
  DynamicTexture,
  Scene,
  StandardMaterial,
} from "@babylonjs/core";

// Type du contexte canvas retourne par DynamicTexture.
type TextureContext = ReturnType<DynamicTexture["getContext"]>;

// Cree tous les materiaux du jeu et les regroupe dans un seul objet reutilisable par game.ts.
export function createMaterials(currentScene: Scene) {
  // Sol metallique principal, texture en dalles industrielles.
  const floor = new StandardMaterial("mat-floor", currentScene);
  floor.diffuseColor = new Color3(0.26, 0.31, 0.31);
  floor.diffuseTexture = createFloorTexture(currentScene, "floor-industrial");
  floor.specularColor = Color3.Black();

  // Murs du laboratoire, avec panneaux, vis et details sombres.
  const wall = new StandardMaterial("mat-wall", currentScene);
  wall.diffuseColor = new Color3(0.25, 0.31, 0.33);
  wall.diffuseTexture = createWallPanelTexture(currentScene, "wall-industrial");
  wall.specularColor = Color3.Black();

  // Bordures de murs, cadres de portes, tuyaux et details metalliques fonces.
  const wallTrim = new StandardMaterial("mat-wall-trim", currentScene);
  wallTrim.diffuseColor = new Color3(0.035, 0.075, 0.09);
  wallTrim.diffuseTexture = createBrushedMetalTexture(currentScene, "trim-metal", "#142025", "#25363b");
  wallTrim.emissiveColor = new Color3(0.0, 0.004, 0.006);
  wallTrim.specularColor = Color3.Black();

  // Corps du personnage.
  const player = new StandardMaterial("mat-player", currentScene);
  player.diffuseColor = new Color3(0.1, 0.45, 0.9);
  player.specularColor = new Color3(0.03, 0.04, 0.05);

  // Materiau metallique generique pour decors et machines.
  const metal = new StandardMaterial("mat-metal", currentScene);
  metal.diffuseColor = new Color3(0.28, 0.32, 0.32);
  metal.diffuseTexture = createBrushedMetalTexture(currentScene, "brushed-metal", "#4b5557", "#2a3437");
  metal.specularColor = Color3.Black();

  // Portes coulissantes futuristes avec texture de panneau.
  const door = new StandardMaterial("mat-door", currentScene);
  door.diffuseColor = new Color3(0.18, 0.35, 0.43);
  door.diffuseTexture = createDoorTexture(currentScene, "door-panels");
  door.emissiveColor = new Color3(0.0, 0.012, 0.018);
  door.specularColor = Color3.Black();

  // Caisse poussable en bois/metal pour la salle physique.
  const crate = new StandardMaterial("mat-crate", currentScene);
  crate.diffuseColor = new Color3(0.82, 0.58, 0.33);
  crate.diffuseTexture = createCrateTexture(currentScene, "crate-wood");
  crate.specularColor = Color3.Black();

  // Laser rouge emissif, lisible comme danger immediat.
  const laser = new StandardMaterial("mat-laser", currentScene);
  laser.diffuseColor = new Color3(0.5, 0.5, 0);
  laser.emissiveColor = new Color3(0.38, 0.0, 0.0);
  laser.specularColor = Color3.Black();

  // Bouton inactif rouge sombre.
  const buttonOff = new StandardMaterial("mat-button-off", currentScene);
  buttonOff.diffuseColor = new Color3(0.45, 0.08, 0.07);
  buttonOff.diffuseTexture = createButtonTexture(currentScene, "button-off", "#641b19", "#250a08");
  buttonOff.specularColor = Color3.Black();

  // Bouton actif vert, avec emissive pour feedback visuel.
  const buttonOn = new StandardMaterial("mat-button-on", currentScene);
  buttonOn.diffuseColor = new Color3(0.08, 0.8, 0.35);
  buttonOn.diffuseTexture = createButtonTexture(currentScene, "button-on", "#21b45d", "#0b3d22");
  buttonOn.emissiveColor = new Color3(0.006, 0.09, 0.028);
  buttonOn.specularColor = Color3.Black();

  // Plaque de pression inactive, texture metallique.
  const plateOff = new StandardMaterial("mat-plate-off", currentScene);
  plateOff.diffuseColor = new Color3(0.4, 0.42, 0.42);
  plateOff.diffuseTexture = createFloorTexture(currentScene, "plate-metal", 2);
  plateOff.specularColor = Color3.Black();

  // Console interactive non utilisee.
  const console = new StandardMaterial("mat-console", currentScene);
  console.diffuseColor = new Color3(0.02, 0.55, 0.52);
  console.diffuseTexture = createConsoleTexture(currentScene, "console-screen");
  console.emissiveColor = new Color3(0.004, 0.11, 0.095);
  console.specularColor = Color3.Black();

  // Zone de sortie transparente et lumineuse.
  const exit = new StandardMaterial("mat-exit", currentScene);
  exit.diffuseColor = new Color3(0.2, 0.95, 0.52);
  exit.emissiveColor = new Color3(0.006, 0.13, 0.04);
  exit.alpha = 0.58;
  exit.specularColor = Color3.Black();

  // Verre des cuves scientifiques.
  const glass = new StandardMaterial("mat-glass", currentScene);
  glass.diffuseColor = new Color3(0.34, 0.85, 0.95);
  glass.alpha = 0.38;
  glass.specularColor = new Color3(0.02, 0.025, 0.025);

  // Rayures danger pour cables, marquages et zones techniques.
  const warning = new StandardMaterial("mat-warning", currentScene);
  warning.diffuseColor = new Color3(0.9, 0.48, 0.06);
  warning.diffuseTexture = createHazardTexture(currentScene, "hazard-stripes");
  warning.specularColor = Color3.Black();

  // Panneaux lumineux bleutes au plafond et sur certains murs.
  const lightPanel = new StandardMaterial("mat-light-panel", currentScene);
  lightPanel.diffuseColor = new Color3(0.045, 0.16, 0.18);
  lightPanel.diffuseTexture = createLightStripTexture(currentScene, "light-strip");
  lightPanel.emissiveColor = new Color3(0.002, 0.012, 0.014);
  lightPanel.specularColor = Color3.Black();

  // Couleur de zone pour la salle d'introduction.
  const zoneIntro = new StandardMaterial("mat-zone-intro", currentScene);
  zoneIntro.diffuseColor = new Color3(0.05, 0.15, 0.16);
  zoneIntro.specularColor = Color3.Black();
  zoneIntro.alpha = 0.28;

  // Couleur de zone pour les salles puzzle.
  const zonePuzzle = new StandardMaterial("mat-zone-puzzle", currentScene);
  zonePuzzle.diffuseColor = new Color3(0.06, 0.17, 0.1);
  zonePuzzle.specularColor = Color3.Black();
  zonePuzzle.alpha = 0.24;

  // Couleur de zone pour les salles dangereuses.
  const zoneDanger = new StandardMaterial("mat-zone-danger", currentScene);
  zoneDanger.diffuseColor = new Color3(0.2, 0.04, 0.035);
  zoneDanger.specularColor = Color3.Black();
  zoneDanger.alpha = 0.26;

  // Couleur de zone pour le sas final.
  const zoneExit = new StandardMaterial("mat-zone-exit", currentScene);
  zoneExit.diffuseColor = new Color3(0.03, 0.2, 0.11);
  zoneExit.specularColor = Color3.Black();
  zoneExit.alpha = 0.24;

  // Retourne tous les materiaux sous des noms explicites pour faciliter leur usage dans game.ts.
  return {
    floor,
    wall,
    wallTrim,
    player,
    metal,
    door,
    crate,
    laser,
    buttonOff,
    buttonOn,
    plateOff,
    console,
    exit,
    glass,
    warning,
    lightPanel,
    zoneIntro,
    zonePuzzle,
    zoneDanger,
    zoneExit,
  };
}

// Type pratique deduit automatiquement depuis createMaterials.
export type GameMaterials = ReturnType<typeof createMaterials>;

// Texture du sol : dalles, lignes, bruit et vis pour casser l'effet "couleur plate".
function createFloorTexture(scene: Scene, name: string, repeat = 7) {
  const size = 512;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  // Base sombre de metal industriel.
  context.fillStyle = "#222b2d";
  context.fillRect(0, 0, size, size);
  // Bruit leger pour simuler usure, poussiere et variations de metal.
  addNoise(context, size, 0.12);
  context.strokeStyle = "#0f1516";
  context.lineWidth = 6;
  // Quadrillage principal des plaques au sol.
  for (let x = 0; x <= size; x += 128) {
    line(context, x, 0, x, size);
  }
  for (let y = 0; y <= size; y += 128) {
    line(context, 0, y, size, y);
  }
  // Petits motifs techniques pour donner une lecture de laboratoire.
  context.strokeStyle = "rgba(120,170,170,0.18)";
  context.lineWidth = 2;
  for (let x = 24; x < size; x += 64) {
    line(context, x, 18, x + 28, 46);
    line(context, x + 28, 46, x, 74);
  }
  // Vis aux coins des dalles.
  context.fillStyle = "#101617";
  for (let x = 18; x < size; x += 128) {
    for (let y = 18; y < size; y += 128) {
      screw(context, x, y, 5);
      screw(context, x + 92, y + 92, 5);
    }
  }
  texture.update();
  texture.uScale = repeat;
  texture.vScale = repeat * 3;
  return texture;
}

// Texture des murs : panneaux industriels, grilles et points de fixation.
function createWallPanelTexture(scene: Scene, name: string) {
  const size = 512;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = "#334044";
  context.fillRect(0, 0, size, size);
  addNoise(context, size, 0.09);
  // Grandes lignes de separation des plaques murales.
  context.strokeStyle = "#182124";
  context.lineWidth = 7;
  for (let y = 0; y <= size; y += 128) {
    line(context, 0, y, size, y);
  }
  for (let x = 0; x <= size; x += 170) {
    line(context, x, 0, x, size);
  }
  // Petites bandes et grilles pour donner du detail sans importer d'image.
  context.fillStyle = "rgba(82,108,114,0.45)";
  for (let y = 24; y < size; y += 128) {
    context.fillRect(28, y, 88, 12);
    context.fillRect(322, y + 48, 122, 10);
  }
  context.fillStyle = "rgba(8,14,16,0.32)";
  for (let y = 68; y < size; y += 128) {
    for (let i = 0; i < 7; i += 1) {
      context.fillRect(344 + (i * 18), y, 10, 26);
    }
  }
  context.fillStyle = "#0e1719";
  for (let x = 22; x < size; x += 170) {
    for (let y = 22; y < size; y += 128) {
      screw(context, x, y, 4);
      screw(context, x + 126, y + 84, 4);
    }
  }
  texture.update();
  texture.uScale = 3;
  texture.vScale = 4;
  return texture;
}

// Texture metal brosse : fines lignes horizontales et bruit.
function createBrushedMetalTexture(scene: Scene, name: string, base: string, detail: string) {
  const size = 256;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = detail;
  context.lineWidth = 1;
  for (let y = 0; y < size; y += 4) {
    line(context, 0, y + (noise(y) * 2), size, y + (noise(y + 3) * 2));
  }
  addNoise(context, size, 0.05);
  texture.update();
  texture.uScale = 2;
  texture.vScale = 6;
  return texture;
}

// Texture des portes : cadre lumineux, separation centrale et marquages techniques.
function createDoorTexture(scene: Scene, name: string) {
  const size = 512;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = "#173140";
  context.fillRect(0, 0, size, size);
  addNoise(context, size, 0.08);
  context.fillStyle = "#0d202a";
  context.fillRect(0, 0, size, 54);
  context.fillRect(0, size - 54, size, 54);
  context.strokeStyle = "#67d6e5";
  context.lineWidth = 5;
  context.strokeRect(44, 76, size - 88, size - 152);
  context.strokeStyle = "#0a161b";
  context.lineWidth = 9;
  line(context, size / 2, 54, size / 2, size - 54);
  context.fillStyle = "#e7a72f";
  for (let i = 0; i < 5; i += 1) {
    context.fillRect(74 + (i * 44), size - 112, 24, 12);
  }
  texture.update();
  texture.uScale = 1.2;
  texture.vScale = 1;
  return texture;
}

// Texture de caisse : cadre, diagonales et lignes de bois.
function createCrateTexture(scene: Scene, name: string) {
  const size = 512;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = "#9b5f2e";
  context.fillRect(0, 0, size, size);
  addNoise(context, size, 0.18);
  context.strokeStyle = "#5a3015";
  context.lineWidth = 22;
  context.strokeRect(26, 26, size - 52, size - 52);
  line(context, 42, 42, size - 42, size - 42);
  line(context, size - 42, 42, 42, size - 42);
  context.strokeStyle = "rgba(255,205,120,0.16)";
  context.lineWidth = 5;
  for (let y = 46; y < size; y += 52) {
    line(context, 36, y, size - 36, y + noise(y) * 10);
  }
  texture.update();
  texture.uScale = 1;
  texture.vScale = 1;
  return texture;
}

// Texture d'ecran de console : lignes systeme et texte SYS.
function createConsoleTexture(scene: Scene, name: string) {
  const size = 512;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = "#062a2f";
  context.fillRect(0, 0, size, size);
  const gradient = context.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, "rgba(61,235,255,0.45)");
  gradient.addColorStop(1, "rgba(0,0,0,0.18)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = "#70f1ff";
  context.lineWidth = 5;
  context.strokeRect(24, 24, size - 48, size - 48);
  context.fillStyle = "rgba(110,241,255,0.75)";
  for (let y = 82; y < 350; y += 54) {
    context.fillRect(70, y, 210 + (noise(y) * 90), 12);
  }
  context.fillStyle = "#c9fbff";
  context.font = "bold 48px Arial";
  context.fillText("SYS", 330, 430);
  texture.update();
  texture.uScale = 1;
  texture.vScale = 1;
  return texture;
}

// Texture circulaire pour les boutons avec effet radial.
function createButtonTexture(scene: Scene, name: string, base: string, ring: string) {
  const size = 256;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = ring;
  context.fillRect(0, 0, size, size);
  const gradient = context.createRadialGradient(128, 112, 18, 128, 128, 116);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.16, base);
  gradient.addColorStop(1, ring);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(128, 128, 108, 0, Math.PI * 2);
  context.fill();
  texture.update();
  return texture;
}

// Texture de danger en bandes diagonales.
function createHazardTexture(scene: Scene, name: string) {
  const size = 256;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = "#141414";
  context.fillRect(0, 0, size, size);
  context.fillStyle = "#e28c16";
  for (let x = -size; x < size * 2; x += 56) {
    context.save();
    context.translate(x, 0);
    context.rotate(-Math.PI / 4);
    context.fillRect(0, -40, 30, size * 2);
    context.restore();
  }
  texture.update();
  texture.uScale = 4;
  texture.vScale = 1;
  return texture;
}

// Texture des panneaux lumineux, avec bande centrale plus claire.
function createLightStripTexture(scene: Scene, name: string) {
  const size = 256;
  const texture = new DynamicTexture(name, { width: size, height: size }, scene);
  const context = texture.getContext();
  context.fillStyle = "#091518";
  context.fillRect(0, 0, size, size);
  const gradient = context.createLinearGradient(0, 0, 0, size);
  gradient.addColorStop(0, "#07171a");
  gradient.addColorStop(0.5, "#24535a");
  gradient.addColorStop(1, "#07171a");
  context.fillStyle = gradient;
  context.fillRect(0, 72, size, 112);
  context.fillStyle = "rgba(120,210,220,0.16)";
  context.fillRect(0, 112, size, 20);
  texture.update();
  texture.uScale = 2;
  texture.vScale = 1;
  return texture;
}

// Ajoute un bruit pixel par pixel sur une texture canvas.
function addNoise(context: TextureContext, size: number, alpha: number) {
  const image = context.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (noise(i) - 0.5) * 255 * alpha;
    image.data[i] = clamp(image.data[i] + n, 0, 255);
    image.data[i + 1] = clamp(image.data[i + 1] + n, 0, 255);
    image.data[i + 2] = clamp(image.data[i + 2] + n, 0, 255);
  }
  context.putImageData(image, 0, 0);
}

// Trace une ligne sur le contexte canvas.
function line(context: TextureContext, x1: number, y1: number, x2: number, y2: number) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

// Dessine une petite vis circulaire et sa fente.
function screw(context: TextureContext, x: number, y: number, radius: number) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(255,255,255,0.18)";
  context.lineWidth = 1;
  line(context, x - radius * 0.6, y, x + radius * 0.6, y);
}

// Bruit pseudo-aleatoire deterministe base sur un seed numerique.
function noise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

// Equivalent local de clamp, garde une valeur entre min et max pour les pixels.
function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
