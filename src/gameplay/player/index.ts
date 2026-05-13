// Gestion du joueur : creation du mesh visible, collider physique et deplacement.
import { MeshBuilder, PhysicsAggregate, PhysicsShapeType, Quaternion, Scene, Vector3 } from "@babylonjs/core";

import { PLAYER_RADIUS, PLAYER_SPEED, PLAYER_SPRINT_SPEED, SPAWN } from "../../constants";
import type { GameMaterials } from "../../materials";

export type PlayerController = {
  body: ReturnType<typeof MeshBuilder.CreateCapsule>;
  sensor: ReturnType<typeof MeshBuilder.CreateCapsule>;
  aggregate: PhysicsAggregate;
};

export function createPlayer(scene: Scene, materials: GameMaterials): PlayerController {
  const body = MeshBuilder.CreateCapsule("player", { radius: 0.32, height: 1.25, tessellation: 18 }, scene);
  body.position = SPAWN.add(new Vector3(0, 0.62, 0));
  body.material = materials.player;

  const sensor = MeshBuilder.CreateCapsule("player-sensor", { radius: PLAYER_RADIUS, height: 1.25, tessellation: 12 }, scene);
  sensor.position = SPAWN.clone();
  sensor.isVisible = false;

  const aggregate = new PhysicsAggregate(
    sensor,
    PhysicsShapeType.CAPSULE,
    { mass: 1.1, friction: 0.2, restitution: 0 },
    scene,
  );

  return { body, sensor, aggregate };
}

export function updatePlayer(player: PlayerController, keys: Set<string>, mouseYaw: number, onFall: () => void) {
  const horizontal = Number(keys.has("q") || keys.has("arrowright")) - Number(keys.has("d") || keys.has("a") || keys.has("arrowleft"));
  const vertical = Number(keys.has("z") || keys.has("w") || keys.has("arrowup")) - Number(keys.has("s") || keys.has("arrowdown"));
  const forward = new Vector3(Math.sin(mouseYaw), 0, Math.cos(mouseYaw)).normalize();
  const right = new Vector3(-forward.z, 0, forward.x).normalize();
  const input = forward.scale(vertical).add(right.scale(horizontal));
  const speed = keys.has("shift") ? PLAYER_SPRINT_SPEED : PLAYER_SPEED;
  const currentVelocity = player.aggregate.body.getLinearVelocity();

  if (input.lengthSquared() > 0.001) {
    input.normalize();
    player.aggregate.body.setLinearVelocity(new Vector3(input.x * speed, currentVelocity.y, input.z * speed));
    player.body.rotationQuaternion = Quaternion.FromEulerAngles(0, Math.atan2(input.x, input.z), 0);
  } else {
    player.aggregate.body.setLinearVelocity(new Vector3(0, currentVelocity.y, 0));
  }

  player.aggregate.body.setAngularVelocity(Vector3.Zero());
  player.sensor.rotationQuaternion = Quaternion.Identity();
  player.body.position.copyFrom(player.sensor.position.add(new Vector3(0, 0.62, 0)));

  if (player.sensor.position.y < -3) {
    onFall();
  }
}

export function resetPlayerToCheckpoint(player: PlayerController, checkpoint: Vector3) {
  player.sensor.position.copyFrom(checkpoint);
  player.aggregate.body.setTargetTransform(checkpoint, Quaternion.Identity());
  player.aggregate.body.setLinearVelocity(Vector3.Zero());
  player.aggregate.body.setAngularVelocity(Vector3.Zero());
}
