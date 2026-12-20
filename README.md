# Noob Palm

Jeu sandbox solo 3D dans le navigateur (Three.js + TypeScript + Vite) d'infiltration, braquage, conduite arcade, courses-poursuites et gestion d'empire criminel. **100 % procédural** : aucun asset externe (modèles 3D, icônes SVG et effets audio Web Audio API générés par code).

## Jouer en ligne

Après activation de GitHub Pages : `https://mathiss29.github.io/Noob-Palm/`

## Installation & Commandes

```bash
npm install
npm run dev      # Serveur de développement Vite
npm run build    # Vérification TypeScript (tsc --noEmit) + build de production
npm run preview  # Prévisualisation du build dist/
```

## Contrôles

| Touche | Action |
| --- | --- |
| `ZQSD` / `WASD` | Se déplacer à pied / Conduire (via `event.code`) |
| `Shift` | Sprint (à pied) |
| `Espace` | Sauter (à pied) / Frein à main & Drift (en voiture) |
| `Souris` | Caméra 3e personne (PointerLock) |
| `E` | Interagir (fouiller, coffre de voiture, station, Receleur, PC) |
| `F` | Entrer / Sortir d'un véhicule (crochetage 3s si vol en mode Criminel) |
| `Tab` ou `I` | Ouvrir / Fermer l'inventaire |
| `R` | Pivoter un objet tenu dans l'inventaire |
| `M` | Mettre / Enlever le masque (`Civil` ↔ `Criminel`) |
| `G` | Se rendre à la police pendant une poursuite |
| `Échap` | Pause / Sauvegarder / Réinitialiser |

## Boucle de Gameplay

1. **Préparation** au **Motel Cactus** (zone sûre) : équipement, coffre et PC du Marché Noir.
2. **Repérage** en mode **Civil**, puis passage en **Criminel** (`M`) pour braquer :
   - **Supérette** (Facile)
   - **Station-Service** (Moyen — Kit de crochetage requis pour le casier)
   - **Bijouterie** (Difficile — Boîtier d'alarme extérieur + Mini-Perceuse pour le coffre-fort)
   - **Bennes à ordures** (sans risque pour débuter)
3. **Extraction & Revente** au **Van du Receleur** (`$` sur la minimap) pour obtenir de l'Argent Sale (+10 % par niveau de Notoriété, jusqu'à +50 %).
4. **Empire** : achetez la **Planque** (8 000 $) et ses 3 stations (Bureau de Blanchiment, Établi de Contrebande, Table de Collection).
5. **Objectif MVP** : remboursez les **50 000 $** d'argent propre dus à Vinnie depuis le PC du Marché Noir.
