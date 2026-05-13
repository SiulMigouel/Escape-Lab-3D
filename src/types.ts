// Types partages du projet : decrit les objets interactifs manipules par game.ts.
import type { Mesh, PhysicsAggregate } from "@babylonjs/core";

// Porte animee verticalement, avec un collider physique supprime quand elle est ouverte.
export type Door = {
  mesh: Mesh;
  aggregate: PhysicsAggregate;
  closedY: number;
  openY: number;
  isOpen: boolean;
};

// Bouton active par le joueur, generalement utilise pour ouvrir une porte simple.
export type ButtonPad = {
  mesh: Mesh;
  active: boolean;
  door: Door;
};

// Plaque de pression activee par une caisse physique, pas directement par le joueur.
export type PressurePlate = {
  mesh: Mesh;
  active: boolean;
  door: Door;
};

// Laser mortel fixe, desactive par une console.
export type LaserGate = {
  mesh: Mesh;
  active: boolean;
};

// Console cliquee avec la souris : elle desactive des lasers et peut ouvrir une porte.
export type ConsoleTerminal = {
  mesh: Mesh;
  used: boolean;
  label: string;
  targetLasers: LaserGate[];
  targetDoor?: Door;
};

// Cle logique de l'objectif courant affiche dans le HUD.
export type ObjectiveKey = "intro" | "box" | "laser" | "combo" | "exit";
