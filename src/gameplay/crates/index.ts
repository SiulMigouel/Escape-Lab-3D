// Gestion des caisses physiques que le joueur peut pousser.
import { MeshBuilder, PhysicsAggregate, PhysicsShapeType, Scene, ShadowGenerator, Vector3 } from "@babylonjs/core";

import type { GameMaterials } from "../../materials";

export function createCrate(scene: Scene, materials: GameMaterials, shadows: ShadowGenerator, name: string, position: Vector3) {
  const crate = MeshBuilder.CreateBox(name, { width: 1.3, height: 1.3, depth: 1.3 }, scene);
  crate.position = position;
  crate.material = materials.crate;
  crate.receiveShadows = true;
  shadows.addShadowCaster(crate);
  new PhysicsAggregate(crate, PhysicsShapeType.BOX, { mass: 25.2, friction: 40.9, restitution: 0.02 }, scene);
  return crate;
}
