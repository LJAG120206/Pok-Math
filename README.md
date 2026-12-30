# PokéMath : Le Défi des Arènes

Application web progressive (**PWA**) mobile-first et ludique permettant aux enfants (7–10 ans) de réviser leurs tables de multiplication dans l'univers Pokémon avec la [PokéAPI](https://pokeapi.co/).

## Fonctionnalités
- **Multi-profils locaux (`localStorage`)** : profils isolés pour jouer en fratrie/famille, choix du genre (**Garçon / Dresseur** ou **Fille / Dresseuse**) et du Starter parmi les **9 générations** (27 starters).
- **Hub & Défi Quotidien** : mission du jour générée dynamiquement, série quotidienne (*streak*) et récompense garantie (**Pokémon Légendaire** ou **Pokémon Shiny**).
- **Combat zéro-scroll mobile** : pavé numérique tactile custom (`0–9`, `Effacer`, `ATTAQUER`), bonus de vitesse `< 5s` (*Coup critique !*), correction bienveillante, animations Framer Motion et onomatopées BD/Manga **`KO !`** et **`ATTRAPÉ !`**.
- **Vraies évolutions (9 Générations)** : utilisation de l'endpoint `evolution-chain` de la PokéAPI avec respect des vrais `min_level` et scène d'évolution dédiée.
- **Pokédex complet (`#0001` à `#1025`)** : chargement paresseux paginé par génération (Kanto → Paldea), silhouettes noires, noms en français, support **Shiny ✨** et cache partagé `localStorage`.
- **Système de 26 titres genrés** et **effets sonores rétro 8-bit** générés en pure Web Audio API.

## Développement local
```bash
npm install
npm run dev
```

## Déploiement Docker (VPS OVH — port `47392`)
```bash
git clone https://github.com/LJAG120206/Pok-Math.git /opt/pokemath
cd /opt/pokemath
docker compose up -d --build
```
L'application est exposée sur `127.0.0.1:47392`, prête à être reliée à un reverse proxy Nginx + Certbot HTTPS.
