# Raphaël Flipo — Portfolio

Je suis commercial et développeur à Lille. Ce portfolio réunit mes applications, mes projets de modélisation 3D et mon parcours professionnel.

**[Portfolio en français](https://raphaelflipo.github.io/)** · **[Portfolio in English](https://raphaelflipo.github.io/en/)** · [CV et téléchargements](https://raphaelflipo.github.io/telechargements/)

[![Aperçu du portfolio de Raphaël Flipo avec sa charte verte et son portrait](img/og.jpg)](https://raphaelflipo.github.io/)

## Projets à découvrir

| Projet | Ce que tu peux ouvrir |
| --- | --- |
| **La Boussole** | Une démo interactive pour organiser des sorties et des déplacements associatifs. [Démo 1.0](https://raphaelflipo.github.io/la-boussole/demo.html) · [Dépôt](https://github.com/raphaelflipo/la-boussole) |
| **Jarvis** | Un assistant personnel local, avec conversation sur l’appareil et une édition agent pour Mac. [Version web](https://raphaelflipo.github.io/jarvis/app/) · [Dépôt](https://github.com/raphaelflipo/jarvis) |
| **Studio 3D Mercedes** | Quatre modèles Blender, de la W13 à la W16, et un comparateur à l’échelle graphique commune. [Garage](https://raphaelflipo.github.io/studio-3d/) · [Comparateur](https://raphaelflipo.github.io/mercedes-comparateur/) |
| **Aileron arrière de Formule 1** | Projet de sciences de l’ingénieur avec consultation interactive du modèle CAO et téléchargement GLB. [Voir le projet](https://raphaelflipo.github.io/aileron-f1/) |

[Tous les projets et études de cas](https://raphaelflipo.github.io/projets/) · [Toutes les études en anglais](https://raphaelflipo.github.io/en/projets/)

## Parcours et contact

Mon CV est disponible en ligne ainsi qu’en PDF et Word. [CV français](https://raphaelflipo.github.io/cv/) · [CV in English](https://raphaelflipo.github.io/cv/en/) · [LinkedIn](https://www.linkedin.com/in/raphaelflipo)

## Faire tourner le site

Le portfolio est un site statique bilingue en HTML, CSS et JavaScript. Les scènes 3D sont chargées à la demande à partir de modèles GLB.

```sh
python3 -m http.server 8000
node scripts/audit.mjs
```

Ouvrir l’adresse `http://localhost:8000/` pendant que le serveur tourne. Utiliser un second terminal pour l’audit. Le guide décrit les fichiers, les tests de navigateur, les étapes de publication Pages et la mise à jour des CV. [Guide de maintenance](MAINTENANCE.md)
