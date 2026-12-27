// Contenu des jeux Le Baratin, Gribouille, Qui de nous ? et Le Curseur. Une ligne = une entrée.
const lignes = s => s.trim().split('\n').map(l => l.split('|').map(x => x.trim()));

// Question à trou | vraie réponse. Des faits réels, à vérifier avant tout ajout.
export const BARATINS = lignes(`
L'animal national de l'Écosse est…|La licorne
En anglais, un groupe de flamants roses s'appelle une…|Flamboyance
Les crottes du wombat ont la forme d'un…|Cube
En 1932, l'armée australienne est partie en guerre contre des…|Émeus
Le Bluetooth porte le surnom d'un…|Roi viking
En 1974, le premier article scanné par code-barres en supermarché était un paquet de…|Chewing-gums
Au Moyen Âge, en Europe, on a jugé au tribunal des…|Cochons
Le logo des sucettes Chupa Chups a été dessiné par…|Salvador Dalí
Avant l'invention de la gomme, on effaçait le crayon avec…|De la mie de pain
En 1923, le jockey Frank Hayes a gagné une course de chevaux alors qu'il était…|Mort
On raconte que Napoléon a dû fuir une attaque de…|Lapins
En Suisse, il est interdit de n'avoir qu'un seul…|Cochon d'Inde
Pour ne pas se perdre en dormant, des loutres de mer se tiennent parfois par…|La patte
Le tout premier produit de la société devenue Sony était un…|Cuiseur à riz
À sa création, en 1889, Nintendo fabriquait des…|Cartes à jouer
Avant les voitures de sport, Lamborghini fabriquait des…|Tracteurs
La pâte à modeler Play-Doh servait d'abord à nettoyer…|Le papier peint
Le vrai nom de famille de la poupée Barbie est…|Roberts
Une pieuvre possède trois…|Cœurs
Sur Vénus, une journée dure plus longtemps qu'une…|Année
D'après des astronautes, l'espace sent…|Le steak grillé
Dans les années 1830, aux États-Unis, on vendait des extraits de tomate en guise de…|Médicament
L'île japonaise d'Okunoshima est envahie par des…|Lapins
Au zoo d'Édimbourg, Sir Nils Olav, haut gradé de la garde royale norvégienne, est un…|Manchot
Pendant près de vingt ans, le maire honoraire de Talkeetna, en Alaska, a été un…|Chat
D'après l'historien Suétone, l'empereur Caligula voulait nommer consul son…|Cheval
Pour blanchir leur linge, les Romains utilisaient…|De l'urine
À Londres, Mary Smith réveillait les ouvriers en soufflant sur leurs fenêtres des…|Petits pois
D'après des chercheurs, les vaches ont des…|Meilleures amies
Chaque chien peut être reconnu grâce à l'empreinte de sa…|Truffe
Au Danemark, si tu es célibataire le jour de tes 25 ans, on te couvre de…|Cannelle
Au carnaval d'Ivrée, en Italie, on se bat à coups de…|Oranges
Chaque année, à Cooper's Hill, en Angleterre, on dévale une colline à la poursuite d'un…|Fromage
La Finlande organise un championnat du monde de porter d'…|Épouse
Au Nouvel An, pour la chance, les Espagnols avalent douze…|Raisins
Au Japon, le repas de Noël à la mode est…|Du poulet frit
En Ukraine, on décore le sapin de Noël avec de fausses…|Toiles d'araignée
À Caracas, la tradition est d'aller à la messe de Noël en…|Patins à roulettes
En Colombie, au Nouvel An, on fait le tour du quartier avec une…|Valise vide
Le koala a des empreintes digitales qui ressemblent à celles de…|L'être humain
La langue d'une baleine bleue pèse à peu près autant qu'un…|Éléphant
L'idée du four à micro-ondes est venue d'un ingénieur dont la poche contenait…|Une barre chocolatée
Le papier bulle a d'abord été inventé pour servir de…|Papier peint
Le Velcro a été inventé en observant, sur les poils d'un chien, des…|Fleurs de bardane
Le sport officiel du Maryland, aux États-Unis, est…|La joute à cheval
De 1912 à 1948, on pouvait gagner une médaille olympique de…|Peinture
Chaque hiver, en Suède, on reconstruit un hôtel entièrement en…|Neige et glace
Le premier objet vendu sur eBay était un pointeur laser…|Cassé
Pour les botanistes, la banane est…|Une baie
À la naissance, le duvet des flamants roses est…|Gris
Dans son cou, une girafe a autant de vertèbres qu'…|Un être humain
Chez les hippocampes, celui qui porte les petits est…|Le père
La toute première webcam surveillait une…|Cafetière
Le mot « robot » vient d'un mot tchèque qui veut dire…|Corvée
Le mot « muscle » vient d'un mot latin qui veut dire…|Petite souris
En malais, « orang-outan » veut dire…|Homme de la forêt
Le drapeau du Népal est le seul drapeau national qui n'est pas…|Rectangulaire
Sur le drapeau du Mozambique, on voit un livre, une houe et…|Un fusil
En Islande, des travaux de route ont été retardés pour ne pas déranger des…|Elfes
Environ une fois par semaine, le paresseux descend de son arbre pour…|Faire ses besoins
Les papillons sentent le goût avec leurs…|Pattes
Quand il fait très chaud, la tour Eiffel…|Grandit
À ses débuts, en 1865, Nokia fabriquait de la…|Pâte à papier
Avant les voitures, Peugeot fabriquait des…|Moulins à café
À ses débuts, en 1938, Samsung vendait du poisson séché et des…|Nouilles
Le nom du Frisbee vient d'une marque de…|Tartes
Une partie des cendres de l'inventeur du tube Pringles repose dans…|Une boîte de Pringles
En 1919, un quartier de Boston a été ravagé par une vague de…|Mélasse
En 1814, une rue de Londres a été inondée par des tonnes de…|Bière
En 1518, à Strasbourg, des centaines de personnes n'arrivaient plus à s'arrêter de…|Danser
En 1962, au Tanganyika, des écoles ont fermé à cause d'une épidémie de…|Fou rire
Selon Hérodote, à la mort de leur chat, les Égyptiens se rasaient…|Les sourcils
Au XVIIIe siècle, pour impressionner ses invités, on pouvait louer un…|Ananas
Selon la légende, la Tour de Londres s'effondrera si elle perd ses…|Corbeaux
À Lopburi, en Thaïlande, on offre chaque année un grand banquet à des…|Singes
À Buñol, en Espagne, on se bat chaque été à coups de…|Tomates
Au pays de Galles, une course oppose chaque année des coureurs à des…|Chevaux
La Finlande a inventé le championnat du monde de lancer de…|Téléphone portable
À Noël, en Catalogne, les enfants tapent avec un bâton sur une…|Bûche
En Italie, à l'Épiphanie, les enfants reçoivent les cadeaux d'une…|Sorcière
En Islande, avant Noël, les enfants pas sages trouvent dans leur chaussure une…|Pomme de terre
Le nom scientifique du gorille des plaines de l'Ouest est Gorilla gorilla…|Gorilla
Pour séduire sa belle, le manchot Adélie lui offre un…|Caillou
Hors du Japon, le wasabi en tube est le plus souvent du…|Raifort
Le mot « denim » vient du nom d'une ville française…|Nîmes
Avant les citrouilles d'Halloween, les Irlandais creusaient des…|Navets
En 1783, une montgolfière a emporté un mouton, un coq et un…|Canard
En 1963, la France a envoyé dans l'espace une…|Chatte
En 1971, sur la Lune, l'astronaute Alan Shepard a joué au…|Golf
`);

export const DESSINABLES = `Parapluie|Escargot|Château|Pizza|Vélo|Fantôme|Sirène|Volcan|Lunettes|Cactus|Fusée|Bonhomme de neige|Pieuvre|Guitare|Baignoire|Dragon|Tente|Ananas|Robot|Phare|Girafe|Avion|Crocodile|Lampe|Araignée|Pirate|Arc-en-ciel|Chaussette|Montagne|Train|Tortue|Moulin|Couronne|Requin|Brosse à dents|Échelle|Hibou|Bougie|Pingouin|Ciseaux|Balançoire|Sorcière|Glace|Dinosaure|Ballon|Marteau|Cerf-volant|Papillon|Pyramide|Canard|Clé|Tasse|Igloo|Éléphant|Banane|Trésor|Toboggan|Champignon|Moustache|Serpent|Horloge|Hamburger|Bateau|Lapin|Télévision|Pont|Vampire|Poubelle|Trompette|Carotte|Hélicoptère|Lit|Vache|Fourchette|Palmier|Ampoule|Cheminée|Chauve-souris|Cadeau|Camion|Gâteau|Aspirateur|Tracteur|Épée|Livre|Nuage|Fraise|Souris|Extraterrestre|Squelette|Ski|Baleine|Téléphone|Pomme|Tour Eiffel|Licorne|Feu d'artifice|Mouton|Appareil photo|Maison|Parachute|Hérisson|Coccinelle|Sapin|Étoile de mer|Perroquet|Trottinette|Sous-marin|Ancre|Boussole|Sablier|Cerise|Pastèque|Aubergine|Poire|Raisin|Croissant|Baguette|Œuf|Fromage|Sucette|Pop-corn|Frites|Théière|Casserole|Couteau|Bouteille|Parasol|Bouée|Seau|Pelle|Râteau|Arrosoir|Tondeuse|Scie|Tournevis|Perceuse|Pinceau|Crayon|Règle|Cartable|Globe|Loupe|Microscope|Tambour|Piano|Violon|Accordéon|Micro|Casque|Ordinateur|Manette|Réveil|Bague|Collier|Chapeau|Botte|Gant|Écharpe|Cravate|Robe|Bikini|Couche|Biberon|Poussette|Berceau|Fauteuil|Escalier|Fenêtre|Porte|Toilettes|Douche|Savon|Peigne|Miroir|Rouge à lèvres|Menottes|Bombe|Catapulte|Canon|Bouclier|Casque de chevalier|Momie|Zombie|Ange|Diable|Clown|Roi|Ninja|Cow-boy|Plongeur|Pêcheur|Cygne|Flamant rose|Autruche|Kangourou|Koala|Panda|Zèbre|Rhinocéros|Chameau|Écureuil|Crabe|Méduse|Dauphin|Homard|Abeille|Mouche|Ver de terre|Toile d'araignée|Os|Cœur|Œil|Oreille|Pied|Dent|Éclair|Tornade|Île déserte|Feu de camp|Pont-levis|Gratte-ciel|Église|Métro|Ambulance|Montgolfière|Feu rouge`.split('|');

// Des questions gentilles : on vote pour quelqu'un du groupe.
export const NOUS = lignes(`
Qui tiendrait le moins longtemps sur une île déserte ?
Qui parle encore à ses plantes ?
Qui rit au pire moment ?
Qui survivrait à une invasion de zombies ?
Qui arrive en retard, même quand c'est chez soi ?
Qui raconte le mieux les histoires ?
Qui s'endort devant tous les films ?
Qui pourrait adopter dix chats sans prévenir ?
Qui se perdrait avec un GPS ?
Qui ferait le meilleur agent secret ?
Qui mange dans l'assiette des autres ?
Qui gagnerait un concours de danse ridicule ?
Qui a le plus d'onglets ouverts sur son téléphone ?
Qui pleure devant les dessins animés ?
Qui négocierait avec un extraterrestre ?
Qui triche aux jeux de société ?
Qui deviendrait célèbre par accident ?
Qui a le pire réveil du monde ?
Qui répond aux messages trois jours après ?
Qui chanterait en public sans qu'on le demande ?
Qui saurait construire une cabane ?
Qui achète des choses inutiles en promo ?
Qui ferait le meilleur président d'un pays imaginaire ?
Qui aurait peur de son propre fantôme ?
Qui garde un secret le plus longtemps ?
Qui dévoilerait une surprise trop tôt ?
Qui partirait en voyage demain, sans valise ?
Qui a toujours froid ?
Qui a toujours faim ?
Qui donne les meilleurs conseils ?
Qui ferait brûler des pâtes ?
Qui serait le méchant dans un film ?
Qui lirait vraiment les conditions générales ?
Qui parlerait à un inconnu pendant deux heures ?
Qui gagnerait à cache-cache ?
Qui perdrait ses clés aujourd'hui ?
Qui prend le plus de photos ?
Qui résisterait le moins à un dessert ?
Qui ouvrirait la porte qu'il ne faut pas ouvrir ?
Qui inventerait une excuse parfaite ?
Qui dort avec trois couvertures en été ?
Qui ferait un discours émouvant ?
Qui casserait quelque chose dans un musée ?
Qui connaît toutes les paroles des génériques ?
Qui apprivoiserait un dragon ?
Qui demanderait son chemin à une statue ?
Qui finirait le puzzle de mille pièces ?
Qui oublierait son propre anniversaire ?
Qui commande toujours la même chose au restaurant ?
Qui danserait avant même que la musique commence ?
Qui survivrait le moins longtemps sans téléphone ?
Qui finirait par vivre avec un perroquet ?
Qui répond « j'arrive » en étant encore sous la douche ?
Qui gagnerait un jeu télé de culture générale ?
Qui mettrait du sucre à la place du sel ?
Qui se ferait gronder dans une bibliothèque ?
Qui aurait un discours prêt pour les Oscars ?
Qui passerait la nuit dans un château hanté ?
Qui parle le plus aux animaux ?
Qui a le rire le plus contagieux ?
Qui ferait le tour du monde à vélo ?
Qui se tromperait de jour pour un rendez-vous ?
Qui garde tout, au cas où ?
Qui pourrait vendre du sable dans le désert ?
Qui réparerait n'importe quoi avec du ruban adhésif ?
Qui chante faux avec le plus de conviction ?
Qui ferait le meilleur prof ?
Qui lirait la fin du livre en premier ?
Qui serait incapable de tenir un régime une journée ?
Qui trouverait un trésor sans faire exprès ?
Qui prendrait la parole à un mariage sans prévenir ?
Qui sursaute le plus facilement ?
Qui se lèverait à cinq heures pour voir le soleil ?
Qui aurait besoin d'un assistant personnel ?
Qui gagnerait au poker rien qu'avec son visage ?
Qui serait le premier à goûter un plat inconnu ?
Qui envoie les messages les plus longs ?
Qui tomberait dans une piscine tout habillé ?
Qui ferait la meilleure voix de dessin animé ?
Qui connaît tous les potins ?
Qui emporterait trop de bagages pour un week-end ?
Qui saurait calmer un bébé qui pleure ?
Qui gagnerait une bataille de boules de neige ?
Qui parle en dormant ?
Qui pourrait écrire un roman ?
Qui regarde la météo dix fois par jour ?
Qui demanderait un autographe à la mauvaise personne ?
Qui serait à l'aise sur une scène ?
Qui oublie toujours pourquoi il est entré dans une pièce ?
Qui ferait le meilleur pirate ?
`).map(l => l[0]);

// Les deux bouts du curseur.
export const CURSEURS = lignes(`
Glacial|Brûlant
Inutile|Indispensable
Ennuyeux|Passionnant
Facile à faire|Impossible à faire
Bon marché|Hors de prix
Silencieux|Assourdissant
Mauvais cadeau|Cadeau parfait
Démodé|À la mode
Tout doux|Très piquant
Minuscule|Gigantesque
Sans danger|Très dangereux
Animal moche|Animal magnifique
Plat triste|Plat de fête
Sent mauvais|Sent très bon
Lent|Rapide
Film à éviter|Film culte
Métier tranquille|Métier stressant
Mauvaise habitude|Bonne habitude
Pas drôle|Hilarant
Pour les enfants|Pour les adultes
Léger|Très lourd
Rare|Partout
Ne fait pas peur|Terrifiant
Mauvais super-pouvoir|Super-pouvoir génial
Pire vacances|Vacances de rêve
Se mange à la main|Se mange avec des couverts
Fragile|Incassable
Oublié demain|Souvenir pour la vie
Matin|Soir
Malpoli|Très poli
Vieux comme le monde|Tout récent
Bruit agréable|Bruit insupportable
Simple|Compliqué
Pas romantique|Très romantique
Mou|Dur
Gentil|Méchant
Sucré|Salé
Petit bruit|Gros vacarme
Se fait seul|Se fait en groupe
Pour l'été|Pour l'hiver
Mauvaise excuse|Excuse parfaite
Discret|Très voyant
Naturel|Artificiel
Vite fait|Interminable
Sous-estimé|Surestimé
Sain|Mauvais pour la santé
Propre|Dégoûtant
Rend triste|Rend heureux
Prénom rare|Prénom très courant
Facile à dessiner|Impossible à dessiner
Reposant|Épuisant
Ne sert qu'une fois|Dure toute la vie
Ville calme|Ville agitée
Cadeau pour un ennemi|Cadeau pour un ami
Pas grave|Catastrophique
Chanson pour dormir|Chanson pour danser
Se dit à un enfant|Ne se dit pas à un enfant
Facile à cacher|Impossible à cacher
Animal idiot|Animal très malin
Sec|Trempé
Mauvais premier rendez-vous|Premier rendez-vous parfait
Terre à terre|Magique
Bizarre|Tout à fait normal
Petit plaisir|Grand luxe
Se fait assis|Se fait debout
Facile à voler|Impossible à voler
Rassurant|Inquiétant
Droit|Tordu
Personne ne connaît|Tout le monde connaît
Collant|Glissant
Mauvais nom de chien|Nom de chien parfait
`);
