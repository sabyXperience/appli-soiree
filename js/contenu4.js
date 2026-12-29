// Les cartes de « À la tienne ! ». Une ligne = une carte. Des textes légers : personne ne doit être mis mal à l'aise.
const lignes = s => s.trim().split('\n');

// « Je n'ai jamais… »
export const JAMAIS = lignes(`
Je n'ai jamais fait semblant de connaître une chanson.
Je n'ai jamais oublié le prénom de quelqu'un en pleine conversation.
Je n'ai jamais envoyé un message à la mauvaise personne.
Je n'ai jamais dansé sur une table.
Je n'ai jamais inventé une excuse pour quitter une soirée.
Je n'ai jamais mangé un plat tombé par terre.
Je n'ai jamais chanté dans un karaoké.
Je n'ai jamais raté un train ou un avion.
Je n'ai jamais pleuré devant un dessin animé.
Je n'ai jamais dormi pendant un film au cinéma.
Je n'ai jamais menti sur mon âge.
Je n'ai jamais offert un cadeau que j'avais reçu.
Je n'ai jamais ri au mauvais moment.
Je n'ai jamais porté un vêtement à l'envers toute la journée.
Je n'ai jamais commandé un plat sans savoir ce que c'était.
Je n'ai jamais regardé le téléphone de mon voisin dans les transports.
Je n'ai jamais fait croire que j'étais malade pour rester à la maison.
Je n'ai jamais terminé une série entière en deux jours.
Je n'ai jamais appelé un prof « maman » ou « papa ».
Je n'ai jamais parlé tout seul en public.
Je n'ai jamais relu tous les messages d'une vieille dispute.
Je n'ai jamais perdu mes clés en les ayant dans la main.
Je n'ai jamais mangé des pâtes trois jours de suite.
Je n'ai jamais dit « j'arrive » en étant encore sous la douche.
Je n'ai jamais fait signe à quelqu'un qui saluait une autre personne.
Je n'ai jamais triché à un jeu de société.
Je n'ai jamais cassé un objet chez des amis sans le dire.
Je n'ai jamais passé une nuit blanche à jouer.
Je n'ai jamais eu peur d'un tout petit insecte.
Je n'ai jamais imité quelqu'un qui était juste derrière moi.
`);

// « Tu préfères » : deux choix, le camp le moins nombreux boit.
export const PREFERES = lignes(`
Vivre sans musique|Vivre sans films
Parler aux animaux|Parler toutes les langues
Voyager dans le passé|Voyager dans le futur
Toujours dix minutes en retard|Toujours une heure en avance
Ne plus manger de fromage|Ne plus manger de chocolat
Être invisible|Savoir voler
Une semaine sans téléphone|Une semaine sans douche
Dormir dans un château hanté|Dormir dans la jungle
Chanter tout ce que tu dis|Danser dès que tu marches
L'été toute l'année|L'hiver toute l'année
Lire dans les pensées|Connaître l'avenir
Avoir trois bras|Avoir trois yeux
Vivre à la mer|Vivre à la montagne
Dîner avec un pirate|Dîner avec un astronaute
Perdre tes clés chaque jour|Perdre ton téléphone chaque mois
Un petit-déjeuner à tous les repas|Un dîner à tous les repas
Rire à chaque enterrement|Pleurer à chaque mariage
Être célèbre et fauché|Être riche et inconnu
Manger toujours trop salé|Manger toujours trop sucré
Combattre cent canards|Combattre une autruche géante
`).map(l => l.split('|'));

// « Vérité ou gorgée » : une personne répond à voix haute, ou boit.
export const VERITES = lignes(`
Quelle est la pire excuse que tu aies inventée ?
Quel est ton plaisir le plus honteux à la télé ?
Quelle chanson connais-tu par cœur sans l'assumer ?
Quel est le dernier mensonge que tu as dit ?
Quelle est ta pire coupe de cheveux ?
Quel est ton plus grand moment de honte à l'école ?
Quel est l'achat le plus inutile que tu aies fait ?
Que fais-tu quand personne ne te regarde ?
Quelle habitude des autres t'agace le plus ?
Quel était ton surnom quand tu étais enfant ?
Quel plat rates-tu à chaque fois ?
Quelle est la chose la plus bizarre que tu aies mangée ?
Quelle célébrité t'a fait rêver à l'adolescence ?
Quel message n'aurais-tu jamais dû envoyer ?
Avec qui, ici, partirais-tu sur une île déserte ?
Quelle est ta peur la plus ridicule ?
Quel est le pire cadeau que tu aies reçu ?
Quel talent caché peux-tu nous montrer tout de suite ?
Qui, ici, ferait le pire colocataire ?
Quelle est la dernière chose que tu as cherchée sur Internet ?
`);
