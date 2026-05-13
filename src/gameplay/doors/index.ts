// Gestion des portes : creation, ouverture et mise a jour de leur position/collider.
import { MeshBuilder, PhysicsAggregate, PhysicsShapeType, Scene, ShadowGenerator, Vector3 } from "@babylonjs/core";

import type { GameMaterials } from "../../materials";
import type { Door } from "../../types";

export function createDoor(scene: Scene, materials: GameMaterials, shadows: ShadowGenerator, name: string, position: Vector3, width: number): Door {
  const mesh = MeshBuilder.CreateBox(name, { width, height: 2.8, depth: 0.35 }, scene);
  mesh.position = position;
  mesh.material = materials.door;
  shadows.addShadowCaster(mesh);

  const aggregate = new PhysicsAggregate(mesh, PhysicsShapeType.BOX, { mass: 0, friction: 0.7, restitution: 0 }, scene);

  const frameTop = MeshBuilder.CreateBox(`${name}-frame-top`, { width: width + 0.65, height: 0.18, depth: 0.55 }, scene);
  frameTop.position = position.add(new Vector3(0, 1.55, 0));
  frameTop.material = materials.wallTrim;

  const frameLeft = MeshBuilder.CreateBox(`${name}-frame-left`, { width: 0.2, height: 2.9, depth: 0.55 }, scene);
  frameLeft.position = position.add(new Vector3(-(width / 2) - 0.25, 0, 0));
  frameLeft.material = materials.wallTrim;

  const frameRight = MeshBuilder.CreateBox(`${name}-frame-right`, { width: 0.2, height: 2.9, depth: 0.55 }, scene);
  frameRight.position = position.add(new Vector3((width / 2) + 0.25, 0, 0));
  frameRight.material = materials.wallTrim;

  return {
    mesh,
    aggregate,
    closedY: position.y,
    openY: position.y + 4.2,
    isOpen: false,
  };
}

export function openDoor(door: Door) {
  door.isOpen = true;
}

export function updateDoors(doors: Door[]) {
  doors.forEach((door) => {
    door.mesh.position.y = door.isOpen ? door.openY : door.closedY;
    if (door.isOpen && door.aggregate.body && !door.aggregate.body.isDisposed) {
      door.aggregate.body.dispose();
    }
  });
}
