---
layout: page
title: "Les problèmes de référence"
description: "Dix histoires modèles pour reconnaître un problème : réunir, changer, comparer, groupes égaux, partage, fois plus, deux étapes, deux changements, lignes et colonnes. Chacune avec son schéma et son calcul."
permalink: /fr/problemes-de-reference/
templateEngineOverride: njk,md
---

Devant un nouveau problème, demande-toi : **à quelle histoire de cette page ressemble-t-il ?** Ce ne sont pas les mots (« de plus », « en tout ») qui disent le calcul, c'est l'histoire. Fais le schéma, puis calcule.

{% set bar = 'not-prose my-3 max-w-md' %}
<!-- cspell:ignore problemes referenceBars barModelSvg chainHtml gridHtml rows cols cell safe reunir changer comparer groupes partage combien fois -->

## 1. Deux parties et le tout

> Léa a **12 billes rouges** et **7 billes bleues**. Combien de billes a-t-elle en tout ?

<div class="{{ bar }}">{{ referenceBars.reunir | barModelSvg | safe }}</div>

- On connaît **les deux parties**, on cherche le tout : 12 + 7 = 19.
- On connaît **le tout et une partie**, on cherche l'autre partie : 19 − 12 = 7.

## 2. Quelque chose change

> Tom a **15 billes**. À la récréation, il gagne **6 billes**. Combien de billes a-t-il maintenant ?

<div class="{{ bar }}">{{ referenceBars.changer | barModelSvg | safe }}</div>

- On cherche **la fin** : 15 + 6 = 21.
- On cherche **ce qui a changé** (« Ce matin il avait 15 billes, ce soir il en a 21 ») : 21 − 15 = 6.
- On cherche **le début** (« Il gagne 6 billes, maintenant il en a 21 ; combien avant ? ») : 21 − 6 = 15. **Piège :** il a gagné, et pourtant on enlève, car on remonte le temps.

Quand on perd, le tout est **le début** : il est coupé en ce qui reste et ce qui est perdu.

## 3. On compare deux enfants

> Léa a **10 billes**. Paul a **3 billes de plus** que Léa. Combien de billes Paul a-t-il ?

<div class="{{ bar }}">{{ referenceBars.comparer | barModelSvg | safe }}</div>

- On cherche **l'enfant comparé** : 10 + 3 = 13.
- On cherche **l'écart** (« Combien Paul en a-t-il de plus que Léa ? ») : 13 − 10 = 3.
- On cherche **l'autre enfant** : « Luc a 10 billes. Il a 3 billes de plus que Léa. Combien Léa en a-t-elle ? » **Piège :** « de plus », mais c'est Luc qui en a le plus, donc Léa en a moins : 10 − 3 = 7. Dessine d'abord la barre la plus longue.

## 4. Des groupes égaux

> Nora achète **4 sachets** de billes. Dans chaque sachet, il y a **6 billes**. Combien de billes cela fait-il en tout ?

<div class="{{ bar }}">{{ referenceBars.groupes | barModelSvg | safe }}</div>

On cherche le tout, et toutes les parties sont pareilles : 4 × 6 = 24.

## 5. Le partage

> Hugo partage équitablement **24 billes** entre **4 amis**. Combien de billes chaque ami reçoit-il ?

<div class="{{ bar }}">{{ referenceBars.partage | barModelSvg | safe }}</div>

On connaît le tout et le **nombre de parts**, on cherche **une part** : 24 ÷ 4 = 6.

## 6. Combien de groupes ?

> Zoé range **24 billes** dans des sachets de **6**. Combien de sachets remplit-elle ?

<div class="{{ bar }}">{{ referenceBars.combien | barModelSvg | safe }}</div>

On connaît le tout et **une part**, on cherche **le nombre de parts** : combien de fois 6 dans 24 ? 24 ÷ 6 = 4. C'est le même calcul que le partage, mais pas la même question.

## 7. Fois plus

> Léa a **6 billes**. Tom a **3 fois plus** de billes que Léa. Combien de billes Tom a-t-il ?

<div class="{{ bar }}">{{ referenceBars.fois | barModelSvg | safe }}</div>

- On cherche **l'enfant comparé** : 6 × 3 = 18.
- On cherche **combien de fois plus** (« Léa a 6 billes, Tom en a 18 ») : 18 ÷ 6 = 3.
- On cherche **l'autre enfant** : « Tom a 18 billes. Il a 3 fois plus de billes que Léa. » **Piège :** « fois plus », mais c'est Tom le plus grand, donc on divise : 18 ÷ 3 = 6.

## 8. Une question cachée : deux étapes

> Léa a **12 billes**. Tom a **5 billes de plus** que Léa. Combien de billes ont-ils **en tout** ?

- On ne peut pas répondre tout de suite : il manque le nombre de billes de Tom. C'est **la question cachée**.
- **Étape 1** · Combien de billes Tom a-t-il ? 12 + 5 = 17.
- **Étape 2** · Combien en tout ? 12 + 17 = 29.
- **Piège :** 17 n'est pas la réponse, c'est seulement la réponse de l'étape 1. Relis la question de l'histoire.

Même chose avec un prix : « **8 livres** coûtent **192 €**. Maëlle veut acheter **6 livres**. Combien va-t-elle payer ? » La question cachée : combien coûte **un** livre ? 192 ÷ 8 = 24, puis 24 × 6 = 144 €.

## 9. Deux changements de suite

> Lundi, Lucas gagne **56 billes**. Mardi, il perd **12 billes**. Sur les deux jours, a-t-il gagné ou perdu des billes ? Combien ?

{{ [['Lundi', '+56'], ['Mardi', '−12'], ['Sur les deux jours', '?']] | chainHtml | safe }}

- On ne sait pas combien de billes Lucas a dans sa poche, et on n'en a pas besoin : on regarde seulement **ce qui change**.
- Il a gagné plus qu'il n'a perdu : sur les deux jours, il a **gagné** 56 − 12 = 44 billes.
- On cherche **le changement de mardi** (« Lundi il gagne 20 billes ; sur les deux jours, il a perdu 5 billes. Qu'est-il arrivé mardi ? ») : pour finir à −5, il a d'abord rendu ses 20 billes, puis encore 5. Mardi, il a **perdu** 20 + 5 = 25 billes.

## 10. Des lignes et des colonnes

> À la cantine, il y a **3 entrées** et **4 desserts**. Un menu, c'est une entrée et un dessert. Combien de menus différents peut-on composer ?

{{ { rows: [['🥕', 'carottes'], ['🍅', 'tomates'], ['🥚', 'œuf']], cols: [['🍎', 'pomme'], ['🍌', 'banane'], ['🍰', 'gâteau'], ['🍦', 'glace']], cell: 'Une entrée par ligne, un dessert par colonne : chaque case est un menu' } | gridHtml | safe }}

- Chaque case est un menu. Avec les carottes, on peut prendre chacun des 4 desserts : 4 menus sur la ligne. Il y a une ligne par entrée : 3 × 4 = 12 menus.
- **Piège :** 3 + 4 = 7 compte les plats, pas les menus.
- C'est le même calcul que des chaises rangées en 3 rangées de 4, ou l'aire d'un rectangle de 3 m sur 4 m : 3 × 4 = 12.

## Pour t'entraîner

Range des histoires selon leur structure, sans calculer, et trouve l'**histoire jumelle** : celle qui se résout de la même façon, même si elle parle d'autre chose.

- [CE1]({{ '/fr/applications/bc064b27/' | url }})
- [CE2]({{ '/fr/applications/d8242ecd/' | url }})
- [CM1]({{ '/fr/applications/e3bd3df0/' | url }})
- [CM2]({{ '/fr/applications/fc91fa08/' | url }})

Les problèmes en deux étapes, avec un exemple pour commencer :

- [CE1]({{ '/fr/applications/10cbf7a4/' | url }})
- [CE2]({{ '/fr/applications/901b8c0a/' | url }})
- [CM1]({{ '/fr/applications/84d0d1ea/' | url }})
- [CM2]({{ '/fr/applications/620d3648/' | url }})

Deux changements de suite : [CM1]({{ '/fr/applications/86bacd73/' | url }}) · [CM2]({{ '/fr/applications/8921169d/' | url }}). Lignes et colonnes : [CE2]({{ '/fr/applications/bb194794/' | url }}) · [CM1]({{ '/fr/applications/184512a1/' | url }}) · [CM2]({{ '/fr/applications/2fd915b7/' | url }}).
