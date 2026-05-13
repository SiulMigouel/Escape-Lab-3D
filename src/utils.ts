// Fonctions utilitaires mathematiques et collision simple utilisees par la logique de jeu.
import type { Mesh, Vector3 } from "@babylonjs/core";

import { PLAYER_RADIUS } from "./constants";

// Convertit un nombre de secondes en format minutes:secondes pour le HUD.
export function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

// Test de collision 2D simplifie sur le plan XZ entre le joueur et une zone dangereuse.
export function intersectsXZ(subject: Mesh, zone: Mesh) {
  const size = zone.getBoundingInfo().boundingBox.extendSizeWorld;
  return Math.abs(subject.position.x - zone.position.x) < size.x + PLAYER_RADIUS
    && Math.abs(subject.position.z - zone.position.z) < size.z + PLAYER_RADIUS;
}

// Distance horizontale entre deux points, sans prendre en compte la hauteur Y.
export function distance2D(a: Vector3, b: Vector3) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt((dx * dx) + (dz * dz));
}

// Bloque une valeur dans une plage min/max.
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
