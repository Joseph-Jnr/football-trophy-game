# ⚽ Football Trophy Replica

Un jeu de football typé arcade haute performance, développé avec **TypeScript** et **CSS Moderne**. Prenez le contrôle du gardien, protégez votre but et tentez de battre le record.

**🚀 Démo en direct :** [https://football-trophy-replica.netlify.app/](https://football-trophy-replica.netlify.app/)

---

## 🛠 Installation et Développement Local

Ce projet utilise TypeScript pour garantir la sécurité du typage et la performance. Suivez ces étapes pour exécuter le jeu localement.

### 1. Prérequis

- **Node.js** installé sur votre machine.
- **VS Code** avec l'extension **Live Server** installée.

### 2. Compilation

Avant de jouer, vous devez compiler le fichier TypeScript (`.ts`) en JavaScript (`.js`). Ouvrez votre terminal dans le dossier du projet et exécutez :

```bash
# Installer TypeScript globalement (si ce n'est pas déjà fait)
npm install -g typescript

# Lancer le compilateur en mode "watch"
tsc -w

```

_Le compilateur surveillera les modifications et mettra à jour automatiquement `assets/js/app.js` à chaque sauvegarde._

### 3. Lancer le jeu

1. Ouvrez le dossier du projet dans **VS Code**.
2. Faites un clic droit sur `index.html`.
3. Sélectionnez **"Open with Live Server"**.
4. Le jeu se lancera automatiquement dans votre navigateur à l'adresse `http://127.0.0.1:5500`.

---

## 🎮 Comment Jouer

### Objectif

Attrapez autant de ballons que possible. Si un seul ballon touche le sol, la partie est terminée !

### Commandes

#### Ordinateur (PC)

- **Flèches Gauche/Droite :** Changer de couloir.
- **Barre d'espace :** Jouer ou mettre le jeu en pause.

#### Mobile/Tablette

- **Appuyez sur les couloirs :** Déplace le gardien instantanément sur cette position.

### Audio

- Activez ou désactivez le son via le bouton "Activer/Désactiver le son" dans le menu.

---

## 🚀 Points Techniques Clés

- **Rendu Accéléré par GPU :** Les mouvements sont gérés via des transformations `translate3d`, évitant la phase de "Layout" coûteuse pour le CPU et utilisant le GPU pour une action fluide à 60 FPS.
- **Boucle de Jeu Haute Performance :** Utilisation de `requestAnimationFrame` pour synchroniser la logique du jeu avec le taux de rafraîchissement du moniteur, évitant les saccades et économisant la batterie.
- **Progression Persistante :** Sauvegarde de votre meilleur score localement via l'API `Web Storage` (LocalStorage).
- **Optimisation des Événements Pointeurs :** Implémentation des événements de pointeurs modernes pour éliminer le "temps de latence" de 300ms propre aux navigateurs mobiles.
