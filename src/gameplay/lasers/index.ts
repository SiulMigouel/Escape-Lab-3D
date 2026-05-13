// Gestion des lasers : creation, activation/desactivation et collision mortelle.
import { Mesh, MeshBuilder, Scene, Vector3 } from "@babylonjs/core";

import type { GameMaterials } from "../../materials";
import type { LaserGate } from "../../types";
import { intersectsXZ } from "../../utils";

export function createLaserGate(scene: Scene, materials: GameMaterials, name: string, position: Vector3, scaling: Vector3): LaserGate {
  const mesh = MeshBuilder.CreateBox(name, { size: 1 }, scene);
  mesh.position = position;
  mesh.scaling = scaling;
  mesh.material = materials.laser;
  mesh.isPickable = false;

  const horizontal = scaling.x > scaling.z;
  const offset = horizontal ? new Vector3(scaling.x / 2, 0, 0) : new Vector3(0, 0, scaling.z / 2);

  const postA = MeshBuilder.CreateBox(`${name}-post-a`, { width: 0.25, height: 1.6, depth: 0.25 }, scene);
  postA.position = position.add(offset);
  postA.material = materials.metal;

  const postB = MeshBuilder.CreateBox(`${name}-post-b`, { width: 0.25, height: 1.6, depth: 0.25 }, scene);
  postB.position = position.subtract(offset);
  postB.material = materials.metal;

  return { mesh, active: true };
}

export function updateLasers(lasers: LaserGate[], playerSensor: Mesh, onLaserHit: () => void) {
  lasers.forEach((laser) => {
    laser.mesh.setEnabled(laser.active);
    if (laser.active && intersectsXZ(playerSensor, laser.mesh)) {
      onLaserHit();
    }
  });
}
