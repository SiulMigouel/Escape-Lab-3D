// Gestion du HUD : cree l'interface, le menu d'accueil, l'ecran de fin et le classement local.
import type { ObjectiveKey } from "./types";

// Options fournies par game.ts pour connecter l'interface a la logique du jeu.
type CreateHudOptions = {
  // Canvas Babylon.js a focus quand le joueur lance la partie.
  canvas: HTMLCanvasElement;
  // Callback appele quand le bouton Commencer est clique.
  onStart: () => void;
  // Callback appele quand le bouton Rejouer est clique.
  onRestart: () => void;
};

// Ensemble des elements HTML que game.ts doit mettre a jour pendant la partie.
export type HudElements = {
  // Affichage du timer principal.
  timer: HTMLElement;
  // Affichage de l'objectif courant.
  objective: HTMLElement;
  // Message systeme dans la liste des taches.
  message: HTMLElement;
  // Conteneur de l'ecran de fin.
  endScreen: HTMLElement;
  // Petit texte au-dessus du titre de fin.
  endKicker: HTMLElement;
  // Titre victoire/echec.
  endTitle: HTMLElement;
  // Message detaille de fin, incluant le temps en cas de victoire.
  endMessage: HTMLElement;
  // Element contenant le temps final.
  finalTime: HTMLElement;
  // Affichage du meilleur temps sauvegarde.
  bestTime: HTMLElement;
  // Liste HTML du classement local.
  leaderboard: HTMLElement;
  // Formulaire de saisie du nom du joueur.
  scoreForm: HTMLFormElement;
};

// Cree tous les elements d'interface en JavaScript pour eviter de surcharger index.html.
export function createHud({ canvas, onStart, onRestart }: CreateHudOptions) {
  // HUD visible pendant le jeu : timer, objectif, taches et viseur central.
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.innerHTML = `
    <div class="hud-panel">
      <strong>Escape Lab 3D</strong>
      <span>Timer <b data-timer>04:00</b></span>
      <span>Objectif <b data-objective>Active le bouton pour ouvrir la porte</b></span>
    </div>
    <aside class="task-list">
      <strong>Systeme d'urgence</strong>
      <span data-message>Explosion du reacteur en cours</span>
      <span>ZQSD / WASD : deplacement</span>
      <span>Shift : courir</span>
      <span>Clic gauche : console</span>
    </aside>
    <div class="reticle"></div>
    <div class="hud-help">Souris pour regarder - clic gauche sur une console - R pour relancer</div>
  `;
  document.body.appendChild(hud);

  // Menu d'accueil affiche avant le lancement effectif du timer.
  const startMenu = document.createElement("div");
  startMenu.className = "start-menu";
  startMenu.innerHTML = `
    <div class="start-content">
      <span class="start-kicker">Alerte critique</span>
      <h1>Escape Lab 3D</h1>
      <p>Le reacteur va exploser. Traverse le laboratoire, resous les salles et atteins le sas avant la fin du compte a rebours.</p>
      <button type="button" data-start>Commencer</button>
    </div>
  `;
  document.body.appendChild(startMenu);

  // Ecran de fin reutilise pour la victoire et la defaite.
  const endScreen = document.createElement("div");
  endScreen.className = "end-screen is-hidden";
  endScreen.innerHTML = `
    <div class="end-content">
      <span class="start-kicker" data-end-kicker>Mission terminee</span>
      <h2 data-end-title>Mission reussie</h2>
      <p data-end-message>Temps realise : <strong data-final-time>0s</strong></p>
      <p>Record actuel : <strong data-best-time>-</strong></p>
      <form data-score-form>
        <label for="playerName">Nom pour le classement</label>
        <input id="playerName" name="playerName" type="text" maxlength="18" autocomplete="off" placeholder="Ton nom" />
        <button type="submit">Enregistrer</button>
      </form>
      <ol data-leaderboard></ol>
      <button type="button" data-restart>Rejouer</button>
    </div>
  `;
  document.body.appendChild(endScreen);

  // Le clic sur Commencer cache le menu, focus le canvas et active le pointer lock.
  startMenu.querySelector("[data-start]")?.addEventListener("click", () => {
    onStart();
    startMenu.classList.add("is-hidden");
    canvas.focus();
    canvas.requestPointerLock();
  });

  // Le bouton Rejouer delegue le reset a game.ts, qui recharge actuellement la page.
  endScreen.querySelector("[data-restart]")?.addEventListener("click", onRestart);

  // Le formulaire sert uniquement en cas de victoire pour sauvegarder un record local.
  const scoreForm = endScreen.querySelector("[data-score-form]") as HTMLFormElement;
  const nameInput = endScreen.querySelector("#playerName") as HTMLInputElement;

  // Objet centralise retourne a game.ts pour eviter de refaire des querySelector partout.
  const ui = {
    timer: hud.querySelector("[data-timer]") as HTMLElement,
    objective: hud.querySelector("[data-objective]") as HTMLElement,
    message: hud.querySelector("[data-message]") as HTMLElement,
    endScreen,
    endKicker: endScreen.querySelector("[data-end-kicker]") as HTMLElement,
    endTitle: endScreen.querySelector("[data-end-title]") as HTMLElement,
    endMessage: endScreen.querySelector("[data-end-message]") as HTMLElement,
    finalTime: endScreen.querySelector("[data-final-time]") as HTMLElement,
    bestTime: endScreen.querySelector("[data-best-time]") as HTMLElement,
    leaderboard: endScreen.querySelector("[data-leaderboard]") as HTMLElement,
    scoreForm,
  };

  // Sauvegarde le score dans localStorage, puis rafraichit le classement affiche.
  scoreForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveScore(nameInput.value.trim() || "Joueur", Number(ui.finalTime.textContent?.replace("s", "")));
    scoreForm.classList.add("is-hidden");
    renderLeaderboard(ui);
  });

  return ui;
}

// Affiche l'ecran de fin avec un contenu different selon victoire ou defaite.
export function showEndScreen(ui: HudElements, success: boolean, finalTime: number) {
  ui.endKicker.textContent = success ? "Mission terminee" : "Complexe detruit";
  ui.endTitle.textContent = success ? "Mission reussie" : "Echec";
  ui.endMessage.innerHTML = success
    ? `Temps realise : <strong data-final-time>${finalTime}s</strong>`
    : "Le reacteur a explose avant ton evacuation.";
  ui.finalTime = ui.endMessage.querySelector("[data-final-time]") as HTMLElement;
  const best = getLeaderboard()[0];
  ui.bestTime.textContent = best ? `${best.time}s par ${best.name}` : "Aucun record";
  ui.scoreForm.classList.toggle("is-hidden", !success);
  ui.endScreen.classList.remove("is-hidden");
  renderLeaderboard(ui);
}

// Transforme la cle d'objectif logique en texte lisible pour le joueur.
export function getObjectiveText(objective: ObjectiveKey) {
  const labels: Record<ObjectiveKey, string> = {
    intro: "Active le bouton pour ouvrir la porte.",
    box: "Pousse la caisse sur la plaque.",
    laser: "Clique sur la console pour desactiver les lasers.",
    combo: "Combine console, caisse et plaque pour ouvrir la zone securisee.",
    exit: "Cours vers le sas de sortie.",
  };
  return labels[objective];
}

// Lit le classement stocke dans le navigateur et le nettoie pour eviter les donnees invalides.
function getLeaderboard() {
  const raw = localStorage.getItem("escape-lab-leaderboard");
  if (!raw) {
    return [] as Array<{ name: string; time: number }>;
  }
  try {
    const parsed = JSON.parse(raw) as Array<{ name: string; time: number }>;
    return parsed
      .filter((entry) => typeof entry.name === "string" && Number.isFinite(entry.time))
      .sort((a, b) => a.time - b.time)
      .slice(0, 5);
  } catch {
    return [];
  }
}

// Ajoute un score, trie les meilleurs temps et limite le classement a cinq entrees.
function saveScore(name: string, time: number) {
  const scores = getLeaderboard();
  scores.push({ name: name.slice(0, 18), time });
  localStorage.setItem("escape-lab-leaderboard", JSON.stringify(scores.sort((a, b) => a.time - b.time).slice(0, 5)));
}

// Met a jour le HTML du classement visible sur l'ecran de fin.
function renderLeaderboard(ui: HudElements) {
  const scores = getLeaderboard();
  ui.leaderboard.innerHTML = scores.length
    ? scores.map((entry) => `<li><span>${entry.name}</span><strong>${entry.time}s</strong></li>`).join("")
    : "<li><span>Aucun score</span><strong>-</strong></li>";
}
