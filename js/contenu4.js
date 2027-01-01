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
Je n'ai jamais chanté sous la douche.
Je n'ai jamais mangé au lit.
Je n'ai jamais oublié un anniversaire important.
Je n'ai jamais pris le mauvais bus.
Je n'ai jamais fini le dessert de quelqu'un d'autre.
Je n'ai jamais dormi dans un aéroport ou une gare.
Je n'ai jamais fait brûler un plat au point de le jeter.
Je n'ai jamais poussé une porte marquée « Tirez ».
Je n'ai jamais fait semblant d'être au téléphone pour éviter quelqu'un.
Je n'ai jamais parlé à un animal comme à un bébé.
Je n'ai jamais porté deux chaussettes différentes.
Je n'ai jamais perdu mon téléphone alors qu'il était dans ma poche.
Je n'ai jamais aimé par erreur une très vieille photo de quelqu'un.
Je n'ai jamais raconté la fin d'un film à quelqu'un qui ne l'avait pas vu.
Je n'ai jamais pris une photo avec un inconnu.
Je n'ai jamais chanté les mauvaises paroles avec assurance.
Je n'ai jamais gardé un vêtement avec son étiquette pendant un an.
Je n'ai jamais dit « toi aussi » à un serveur qui me souhaitait bon appétit.
Je n'ai jamais couru après un bus sans l'attraper.
Je n'ai jamais fait tomber mon téléphone sur mon visage.
Je n'ai jamais mangé du fromage râpé directement dans le sachet.
Je n'ai jamais commencé un sport pour l'arrêter au bout d'une semaine.
Je n'ai jamais ouvert un cadeau en cachette avant l'heure.
Je n'ai jamais eu un fou rire en pleine réunion ou en classe.
Je n'ai jamais marché dans la rue avec du papier collé à la chaussure.
Je n'ai jamais salué un inconnu en croyant le connaître.
Je n'ai jamais oublié où j'avais garé la voiture.
Je n'ai jamais renversé un verre sur quelqu'un.
Je n'ai jamais regardé une émission pour enfants sans enfant.
Je n'ai jamais dit que j'avais lu un livre sans l'avoir ouvert.
Je n'ai jamais coupé mes propres cheveux.
Je n'ai jamais fait un château de sable à l'âge adulte.
Je n'ai jamais envoyé un message vocal de plus de cinq minutes.
Je n'ai jamais utilisé un parapluie cassé quand même.
Je n'ai jamais pleuré en coupant des oignons.
Je n'ai jamais dormi plus de douze heures d'affilée.
Je n'ai jamais fait demi-tour pour vérifier que la porte était fermée.
Je n'ai jamais demandé « quoi ? » trois fois avant de hocher la tête sans comprendre.
Je n'ai jamais mangé une part de gâteau au petit-déjeuner.
Je n'ai jamais pris l'ascenseur pour un seul étage.
Je n'ai jamais donné un prénom à une plante ou à un objet.
Je n'ai jamais tué une plante par oubli.
Je n'ai jamais répondu à un message avec trois semaines de retard.
Je n'ai jamais fait un vœu à 11 h 11.
Je n'ai jamais partagé une nouvelle qui était fausse.
Je n'ai jamais dansé dans ma cuisine quand personne ne regardait.
Je n'ai jamais acheté quelque chose juste parce que c'était en promotion.
Je n'ai jamais sursauté à cause de ma propre alarme.
Je n'ai jamais oublié ma valise ou mon sac quelque part.
Je n'ai jamais raconté une blague qui n'a fait rire personne.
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
Parler en rimes|Parler en chuchotant
Un dragon de compagnie|Une licorne de compagnie
Ne plus jamais faire la vaisselle|Ne plus jamais faire la queue
Manger la même chose toute ta vie|Ne jamais manger deux fois la même chose
Vivre dans une cabane dans un arbre|Vivre sur un bateau
Avoir un majordome|Avoir un cuisinier
Porter un maillot de bain en hiver|Porter un manteau en été
Connaître tous les secrets|N'avoir aucun secret
Un café gratuit à vie|Un resto gratuit par mois
Rire comme un cochon|Éternuer comme un éléphant
Dormir debout|Manger debout
Revivre ta journée d'hier|Sauter directement à demain
Être le meilleur joueur d'une équipe nulle|Être le pire joueur d'une équipe championne
Avoir des mains à la place des pieds|Avoir des pieds à la place des mains
Une machine à arrêter le temps|Une machine à te téléporter
Passer un an seul sur une île|Passer un an sans jamais être seul
Un film qui ne finit jamais|Un film sans la fin
Ne manger qu'avec les doigts|Ne manger qu'avec des baguettes
Une pluie de bonbons|Une pluie de frites
Ton patron lit tes messages|Ta mère lit tes messages
Travailler quatre longues journées|Travailler six petites matinées
Vivre au temps des chevaliers|Vivre au temps des dinosaures
Un tatouage choisi par tes amis|Une coiffure choisie par tes amis
Oublier tous les prénoms|Oublier tous les visages
Une douche toujours glacée|Un café toujours froid
Gagner au loto une fois|Trouver dix euros chaque jour
Un chat qui parle|Un chien qui cuisine
Passer la nuit dans un musée|Passer la nuit dans un zoo
Un pouce vert à vie|Une oreille musicale à vie
Ne plus pouvoir mentir|Croire tout ce qu'on te dit
Des vacances sans valise|Des vacances sans photos
Un repas avec ton idole|Un repas avec ton arrière-grand-mère
Te lever toujours à cinq heures|Te coucher toujours à vingt heures
Avoir une voix de robot|Avoir une voix de canard
Un frigo toujours plein|Un réservoir toujours plein
Savoir jouer de tous les instruments|Savoir cuisiner tous les plats
Un mois sans sucre|Un mois sans séries
Marcher à reculons|Avancer à cloche-pied
Être ami avec un fantôme|Être ami avec un extraterrestre
Un été de canicule|Un été de pluie
Toujours gagner aux cartes|Toujours trouver une place de parking
Un nez rouge en permanence|Des cheveux verts en permanence
Refaire ton année de sixième|Repasser ton permis de conduire
Un saut en parachute|Une plongée avec les requins
Manger un piment entier|Manger un citron entier
Vivre sans miroir|Vivre sans horloge
Une piscine chez toi|Un cinéma chez toi
Faire le tour du monde à pied|Faire le tour du monde en tracteur
Avoir toujours le hoquet|Avoir toujours envie d'éternuer
Être le héros d'un film d'horreur|Être le méchant d'un dessin animé
Ne boire que de l'eau|Ne manger que de la soupe
Parler à ton toi de dix ans|Parler à ton toi de quatre-vingts ans
Une chanson coincée dans la tête|Un caillou coincé dans la chaussure
Un mariage sans musique|Un mariage sans gâteau
Devenir tout petit|Devenir géant
Écrire un livre à succès|Composer un tube de l'été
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
Quel film fais-tu semblant d'aimer ?
Quelle est la dernière chose qui t'a fait pleurer de rire ?
Quel métier voulais-tu faire quand tu étais enfant ?
Quelle manie bizarre as-tu chez toi ?
Quel objet sauverais-tu en premier chez toi ?
Qui, ici, appellerais-tu à trois heures du matin ?
Qui, ici, raconte le mieux les histoires ?
Quel compliment t'a fait le plus plaisir ?
Quelle est ta plus grande fierté ?
Quelle mode as-tu suivie et regrettes-tu aujourd'hui ?
Quelle est la photo la plus gênante de ton téléphone ?
Quel mot écris-tu toujours avec une faute ?
Quelle tâche ménagère évites-tu le plus ?
Quelle est la pire note que tu aies eue ?
Quelle règle enfreins-tu régulièrement ?
De quoi parles-tu beaucoup trop ?
Quel aliment caches-tu pour ne pas le partager ?
Quel est ton pire souvenir de vacances ?
Quelle chanson te fait danser à coup sûr ?
Quel gadget as-tu acheté et jamais utilisé ?
Qu'as-tu fait croire à quelqu'un pendant des années ?
À quoi croyais-tu quand tu étais enfant ?
Quel personnage de fiction te ressemble le plus ?
Quelle est ta plus grosse bêtise d'enfant ?
Combien d'heures par jour passes-tu sur ton téléphone ?
Quel est ton pire défaut en voiture ?
Qui, ici, survivrait le mieux à une invasion de zombies ?
Qui, ici, ferait le meilleur président ?
Quelle qualité envies-tu à la personne à ta gauche ?
Quelle a été ta première impression de la personne à ta droite ?
Quel est ton pire souvenir de coiffeur ?
Quelle série as-tu regardée en entier sans l'aimer ?
Quel est le plat de ta famille que tu n'aimes pas ?
Quel rêve bizarre te revient souvent ?
Qu'est-ce qui te met de mauvaise humeur en deux secondes ?
Quelle dépense ridicule fais-tu chaque mois ?
Quel est le plus long moment que tu aies passé sans te doucher ?
Quel conseil donnes-tu sans jamais le suivre ?
Quel animal serais-tu, et pourquoi ?
Quel est ton record de retard à un rendez-vous ?
Quel souvenir de soirée préfères-tu oublier ?
Qu'achèterais-tu en premier avec un million ?
Quelle est la chose la plus étrange dans ton frigo en ce moment ?
Quelle langue fais-tu semblant de parler ?
Quel jeu te met en rage quand tu perds ?
Quel bruit ne supportes-tu pas ?
Qu'as-tu fait de plus courageux dans ta vie ?
Quel est ton meilleur souvenir avec quelqu'un d'ici ?
Quelle question n'aimes-tu pas qu'on te pose ?
Quel vêtement gardes-tu alors qu'il est fichu ?
Que dirais-tu à ton toi de quinze ans ?
Quelle est la pire chose que tu aies cuisinée ?
Qui, ici, garderait le mieux un secret ?
Quel petit mensonge dis-tu chaque semaine ?
Quel est l'endroit le plus étrange où tu aies dormi ?
Quelle célébrité inviterais-tu ce soir ?
Quelle habitude de tes parents as-tu prise malgré toi ?
Qu'as-tu cassé sans jamais l'avouer ?
Quel est ton plus gros fou rire ?
Quel talent aimerais-tu avoir demain matin ?
`);
