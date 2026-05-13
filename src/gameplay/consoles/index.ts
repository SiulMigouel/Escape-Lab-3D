// Gestion des consoles : creation et interaction souris par raycast.
import { Engine, MeshBuilder, PhysicsAggregate, PhysicsShapeType, Scene, Vector3 } from "@babylonjs/core";

import type { GameMaterials } from "../../materials";
import type { ConsoleTerminal, Door, LaserGate } from "../../types";

export function createConsole(
  scene: Scene,
  materials: GameMaterials,
  name: string,
  position: Vector3,
  rotationY: number,
  label: string,
  targetLasers: LaserGate[],
  targetDoor?: Door,
): ConsoleTerminal {
  const base = MeshBuilder.CreateBox(`${name}-base`, { width: 1.25, height: 0.85, depth: 0.75 }, scene);
  base.position = position;
  base.rotation.y = rotationY;
  base.material = materials.metal;
  new PhysicsAggregate(base, PhysicsShapeType.BOX, { mass: 0, friction: 0.8, restitution: 0 }, scene);

  const screen = MeshBuilder.CreateBox(name, { width: 1, height: 0.55, depth: 0.08 }, scene);
  screen.position = position.add(new Vector3(Math.sin(rotationY) * -0.42, 0.58, Math.cos(rotationY) * -0.42));
  screen.rotation.y = rotationY;
  screen.rotation.x = -0.32;
  screen.material = materials.console;
  screen.metadata = { kind: "console", name };

  return { mesh: screen, used: false, label, targetLasers, targetDoor };
}

export function interactWithConsole(
  scene: Scene,
  engine: Engine,
  consoles: ConsoleTerminal[],
  playerPosition: Vector3,
  message: HTMLElement,
  openDoor: (door: Door) => void,
) {
  const pick = scene.pick(engine.getRenderWidth() / 2, engine.getRenderHeight() / 2, (mesh) => mesh.metadata?.kind === "console");
  const pickedConsole = consoles.find((terminal) => terminal.mesh === pick?.pickedMesh);
  const nearestConsole = consoles.find((terminal) => !terminal.used && Vector3.Distance(terminal.mesh.position, playerPosition) < 2.8);
  const terminal = pickedConsole && Vector3.Distance(pickedConsole.mesh.position, playerPosition) < 4 ? pickedConsole : nearestConsole;

  if (!terminal || terminal.used) {
    message.textContent = "Aucune console a portee";
    return;
  }

  terminal.used = true;
  terminal.targetLasers.forEach((laser) => {
    laser.active = false;
  });
  if (terminal.targetDoor) {
    openDoor(terminal.targetDoor);
  }
  message.textContent = `${terminal.label} activee`;
}
