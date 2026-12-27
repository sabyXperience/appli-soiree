// Contenu des jeux À vue de nez, Même idée et La Bonne Lettre. Une ligne = une entrée.
const lignes = s => s.trim().split('\n').map(l => l.split('|').map(x => x.trim()));

// Question | réponse | unité. Des nombres stables, à vérifier avant tout ajout.
export const NOMBRES = lignes(`
Combien y a-t-il d'os dans le corps d'un adulte ?|206|os
Combien de touches a un piano classique ?|88|touches
Quelle est la longueur d'un marathon, en mètres ?|42195|mètres
Combien de secondes y a-t-il dans une journée ?|86400|secondes
Combien de minutes y a-t-il dans une semaine ?|10080|minutes
Combien mesure la tour Eiffel, antennes comprises ?|330|mètres
À quelle distance moyenne se trouve la Lune ?|384400|kilomètres
Combien de kilomètres la lumière parcourt-elle en une seconde ?|299792|kilomètres
Combien y a-t-il de dominos dans un jeu classique ?|28|dominos
Combien de points y a-t-il en tout sur un dé à six faces ?|21|points
Combien y a-t-il de départements français ?|101|départements
Combien d'États sont membres de l'ONU ?|193|États
À quelle température l'or fond-il ?|1064|degrés
Combien de cordes a une grande harpe de concert ?|47|cordes
Combien de petits carrés colorés y a-t-il sur un Rubik's Cube ?|54|carrés
Combien de cases y a-t-il sur un plateau de Monopoly ?|40|cases
Combien mesure la tour Burj Khalifa, à Dubaï ?|828|mètres
Combien de jours terrestres dure une année sur Mars ?|687|jours
Combien de jours terrestres dure une année sur Mercure ?|88|jours
Quelle était la longueur du Titanic ?|269|mètres
Combien de lettres a l'alphabet russe ?|33|lettres
Combien de lettres a l'alphabet grec ?|24|lettres
Combien de jetons y a-t-il dans un Scrabble français ?|102|jetons
À quelle hauteur est accroché un panier de basket ?|305|centimètres
Quelle est la largeur d'un but de football ?|732|centimètres
Quelle est la longueur d'une table de ping-pong ?|274|centimètres
Combien d'années a duré la guerre de Cent Ans ?|116|ans
Combien d'années Louis XIV a-t-il régné ?|72|ans
Jusqu'à quel âge a vécu Jeanne Calment ?|122|ans
Quelle est l'altitude de l'Everest ?|8849|mètres
Combien y a-t-il de cartes dans un jeu de tarot ?|78|cartes
Combien d'heures y a-t-il dans une année de 365 jours ?|8760|heures
Combien de cases y a-t-il sur un échiquier ?|64|cases
Combien de dents a un adulte, dents de sagesse comprises ?|32|dents
Combien de temps dure la gestation d'une éléphante, environ ?|22|mois
Combien d'éléments compte le tableau périodique ?|118|éléments
Quelle est la longueur d'un bassin olympique ?|50|mètres
Combien de numéros y a-t-il sur une roulette de casino européenne, zéro compris ?|37|numéros
Combien de kilomètres mesure l'équateur, environ ?|40075|kilomètres
Combien de pièces y a-t-il sur un échiquier au début d'une partie ?|32|pièces
`).map(([q, r, u]) => ({ q, r: +r, u }));

export const THEMES = `Un fruit rouge|Un animal de la ferme|Un pays où il fait chaud|Un parfum de glace|Une chose qu'on emporte à la plage|Un métier dangereux|Un super-héros|Une garniture de pizza|Un sport qui se joue avec un ballon|Une ville d'Italie|Un légume que les enfants détestent|Une chose qui fait du bruit la nuit|Un objet dans une salle de bains|Un animal qui fait peur|Une couleur de voiture|Un instrument de musique|Une chose ronde|Un dessert de Noël|Un moyen de transport|Une boisson du matin|Un vêtement d'hiver|Un personnage de conte|Une chose qu'on perd tout le temps|Un animal d'Afrique|Une excuse pour arriver en retard|Une chose jaune|Un jour de la semaine|Une planète|Un fromage|Une chose dans un frigo|Un mot qui rime avec chat|Un cadeau d'anniversaire|Une partie du visage|Un plat de cantine|Une chose qui colle|Une danse|Un insecte|Un outil|Une chose qu'on fait le dimanche|Une fleur|Un chiffre entre 1 et 10|Un prénom de grand-mère|Un prénom de chien|Une chose qui vole|Une chose qui pique|Un monument célèbre|Un jeu de société|Une chose froide|Une épice|Un bruit d'animal`.split('|');

export const LETTRES = [...'ABCDEFGLMNPRST'];
export const CATEGORIES = `Un prénom|Un animal|Un pays ou une ville|Un métier|Un fruit ou un légume|Un objet de la maison|Un sport ou un loisir|Un plat ou un dessert|Une célébrité|Un film ou une série|Une marque|Une partie du corps|Un vêtement|Une chose qu'on trouve à la plage|Une excuse pour être en retard|Une insulte toute gentille|Un cadeau raté|Une chose qui fait peur|Une chose dans un sac|Un nom de bateau|Un mot doux|Une chose qui sent mauvais|Un personnage de fiction|Une chose plus petite qu'une main`.split('|');
