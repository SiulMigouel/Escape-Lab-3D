// Constantes globales du jeu : regroupe les valeurs de gameplay reutilisees par plusieurs fichiers.
import { Vector3 } from "@babylonjs/core";

// Duree totale du compte a rebours, en secondes.
export const START_SECONDS = 190;
// Vitesse normale du personnage quand le joueur marche.
export const PLAYER_SPEED = 4.2;
// Vitesse du personnage quand le joueur maintient Shift.
export const PLAYER_SPRINT_SPEED = 7.1;
// Rayon utilise pour les tests de collision simples du joueur.
export const PLAYER_RADIUS = 0.42;
// Position de depart du joueur dans la premiere salle.
export const SPAWN = new Vector3(0, 1.1, 31);
// Position du sas final qui declenche la victoire.
export const EXIT_POSITION = new Vector3(0, 0.2, -34.5);
