// Gestion des boutons et plaques de pression qui ouvrent les portes.
import { Mesh, MeshBuilder, Scene, Vector3 } from "@babylonjs/core";

import type { GameMaterials } from "../../materials";
import type { ButtonPad, Door, PressurePlate } from "../../types";
import { distance2D } from "../../utils";

export function createButton(scene: Scene, materials: GameMaterials, name: string, position: Vector3, door: Door): ButtonPad {
  const mesh = MeshBuilder.CreateCylinder(name, { height: 0.14, diameter: 1.45, tessellation: 32 }, scene);
  mesh.position = position;
  mesh.material = materials.buttonOff;
  return { mesh, active: false, door };
}

export function createPressurePlate(scene: Scene, materials: GameMaterials, name: string, position: Vector3, door: Door, size = 2.2): PressurePlate {
  const mesh = MeshBuilder.CreateBox(name, { width: size, height: 0.12, depth: size }, scene);
  mesh.position = position;
  mesh.material = materials.plateOff;
  return { mesh, active: false, door };
}

export function updateButtons(buttons: ButtonPad[], playerPosition: Vector3, materials: GameMaterials, openDoor: (door: Door) => void) {
  buttons.forEach((button) => {
    const active = distance2D(button.mesh.position, playerPosition) < 0.85;
    button.active = active;
    button.mesh.material = active ? materials.buttonOn : materials.buttonOff;
    if (active) {
      openDoor(button.door);
    }
  });
}

export function updatePressurePlates(
  plates: PressurePlate[],
  crates: Mesh[],
  materials: GameMaterials,
  openDoor: (door: Door) => void,
) {
  plates.forEach((plate) => {
    const active = crates.some((crate) => distance2D(plate.mesh.position, crate.position) < 1.1);
    plate.active = active;
    plate.mesh.material = active ? materials.buttonOn : materials.plateOff;
    if (active) {
      openDoor(plate.door);
    }
  });
}
