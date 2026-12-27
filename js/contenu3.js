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
Combien de marches compte la tour Eiffel, du sol au sommet ?|1665|marches
Quelle est la longueur totale de la Grande Muraille de Chine, selon la mesure de 2012 ?|21196|kilomètres
Quelle est la longueur du pont du Golden Gate ?|2737|mètres
Quelle est la longueur du viaduc de Millau ?|2460|mètres
Quelle est la hauteur de la statue de la Liberté, socle compris ?|93|mètres
Quelle est la hauteur de la tour de Pise, environ ?|56|mètres
Quelle était la hauteur de la pyramide de Khéops à l'origine, environ ?|147|mètres
Quelle est la hauteur de l'Empire State Building, antenne comprise ?|443|mètres
Quelle est la hauteur de Big Ben ?|96|mètres
Quelle est la longueur du tunnel sous la Manche, environ ?|50|kilomètres
Quelle est la longueur de la Loire, environ ?|1006|kilomètres
Quelle est la longueur du Nil, environ ?|6650|kilomètres
Quelle est l'altitude du mont Fuji ?|3776|mètres
Quelle est l'altitude du Kilimandjaro ?|5895|mètres
À combien de millions de kilomètres se trouve le Soleil, environ ?|150|millions de km
Combien de secondes met la lumière du Soleil pour nous atteindre, environ ?|499|secondes
Combien d'années terrestres dure une année sur Neptune, environ ?|165|ans
Combien de jours terrestres met Vénus pour faire un tour sur elle-même ?|243|jours
Combien de mètres le son parcourt-il en une seconde dans l'air, environ ?|340|mètres
Combien de points y a-t-il en tout sur un jeu de 28 dominos ?|168|points
Combien de cases y a-t-il sur un plateau de Scrabble ?|225|cases
Combien de cases y a-t-il au jeu de l'oie classique ?|63|cases
Combien de cases a un damier de dames international ?|100|cases
Combien de cases y a-t-il dans une grille de sudoku ?|81|cases
Quelle est la longueur d'un court de tennis ?|2377|centimètres
Quelle est la hauteur du filet de tennis, au milieu ?|91|centimètres
Quelle est la hauteur du filet de volley-ball chez les hommes ?|243|centimètres
Quelle est la hauteur d'un but de football ?|244|centimètres
Combien pèse le poids lancé par les hommes en athlétisme ?|7260|grammes
Combien de kilomètres à vélo y a-t-il dans un Ironman ?|180|kilomètres
Combien de pays y a-t-il dans l'Union européenne ?|27|pays
Combien de cantons compte la Suisse ?|26|cantons
Combien de pays africains sont membres de l'ONU ?|54|pays
Combien de régions compte la France, outre-mer compris ?|18|régions
Combien d'os y a-t-il dans une main ?|27|os
Combien de dents de lait a un enfant ?|20|dents
Combien de chromosomes contient une cellule humaine ?|46|chromosomes
Combien de jours une poule couve-t-elle ses œufs, environ ?|21|jours
Combien de mois dure la gestation d'une jument, environ ?|11|mois
Combien de mètres y a-t-il dans un mile ?|1609|mètres
Combien de mètres y a-t-il dans un mille marin ?|1852|mètres
Combien de vibrations par seconde fait la note la du diapason ?|440|hertz
À quelle température le fer fond-il ?|1538|degrés
Combien de minutes y a-t-il dans une année de 365 jours ?|525600|minutes
Combien d'heures y a-t-il dans une semaine ?|168|heures
Combien de bouteilles normales contient un nabuchodonosor ?|20|bouteilles
Combien d'années Elizabeth II a-t-elle régné ?|70|ans
Combien d'années la reine Victoria a-t-elle régné ?|63|ans
À quel âge Mozart est-il mort ?|35|ans
Combien de caractères de base compte l'hiragana japonais ?|46|caractères
`).map(([q, r, u]) => ({ q, r: +r, u }));

export const THEMES = `Un fruit rouge|Un animal de la ferme|Un pays où il fait chaud|Un parfum de glace|Une chose qu'on emporte à la plage|Un métier dangereux|Un super-héros|Une garniture de pizza|Un sport qui se joue avec un ballon|Une ville d'Italie|Un légume que les enfants détestent|Une chose qui fait du bruit la nuit|Un objet dans une salle de bains|Un animal qui fait peur|Une couleur de voiture|Un instrument de musique|Une chose ronde|Un dessert de Noël|Un moyen de transport|Une boisson du matin|Un vêtement d'hiver|Un personnage de conte|Une chose qu'on perd tout le temps|Un animal d'Afrique|Une excuse pour arriver en retard|Une chose jaune|Un jour de la semaine|Une planète|Un fromage|Une chose dans un frigo|Un mot qui rime avec chat|Un cadeau d'anniversaire|Une partie du visage|Un plat de cantine|Une chose qui colle|Une danse|Un insecte|Un outil|Une chose qu'on fait le dimanche|Une fleur|Un chiffre entre 1 et 10|Un prénom de grand-mère|Un prénom de chien|Une chose qui vole|Une chose qui pique|Un monument célèbre|Un jeu de société|Une chose froide|Une épice|Un bruit d'animal|Une chose blanche|Un pays d'Europe|Une ville de France|Un poisson|Un oiseau|Un arbre|Une chose qu'on trouve dans une trousse|Un jouet|Une chose qui tourne|Une partie d'une voiture|Un bonbon|Un gâteau|Une sauce|Une chose qu'on mange avec les doigts|Un sport d'hiver|Un sport olympique|Un métier où on porte un uniforme|Une matière à l'école|Une chose qu'on fait avant de dormir|Un meuble|Une pièce de la maison|Un appareil de cuisine|Une chose qu'on casse souvent|Un liquide|Une chose verte|Un légume vert|Un animal domestique|Un animal marin|Une créature imaginaire|Un méchant célèbre|Un roi ou une reine|Une chose qui brille|Une chose lourde|Une chose qu'on offre à la Saint-Valentin|Une chose qu'on trouve dans une forêt|Un bijou|Une chaussure|Un tissu|Une forme géométrique|Un mois de l'année|Un sentiment|Une chose qui sent bon|Une chose qu'on achète en boulangerie|Une phobie|Un super-pouvoir|Une chose qu'on prête et qu'on ne revoit jamais|Un prétexte pour raccrocher|Une chose qu'on dit à un bébé|Une chose qu'on trouve à la fête foraine|Un ingrédient de crêpe`.split('|');

export const LETTRES = [...'ABCDEFGLMNPRST'];
export const CATEGORIES = `Un prénom|Un animal|Un pays ou une ville|Un métier|Un fruit ou un légume|Un objet de la maison|Un sport ou un loisir|Un plat ou un dessert|Une célébrité|Un film ou une série|Une marque|Une partie du corps|Un vêtement|Une chose qu'on trouve à la plage|Une excuse pour être en retard|Une insulte toute gentille|Un cadeau raté|Une chose qui fait peur|Une chose dans un sac|Un nom de bateau|Un mot doux|Une chose qui sent mauvais|Un personnage de fiction|Une chose plus petite qu'une main|Un oiseau|Un personnage historique|Une chanson ou un groupe|Un titre de livre|Un moyen de transport|Une boisson|Un ingrédient de cuisine|Un outil|Une chose qu'on trouve au bureau|Une chose qu'on trouve à l'école|Une chose qui fait du bruit|Une chose qui coûte cher|Un adjectif pour ton voisin|Un super-pouvoir|Un nom de potion magique|Une raison de rire|Une chose qu'on fait en vacances|Un verbe|Une chose en bois|Une chose ronde|Un nom de chien|Un jeu ou un jouet|Une chose qu'on trouve en forêt|Une mauvaise idée de déguisement|Une chose qu'on cache`.split('|');
