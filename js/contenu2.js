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
`);

export const DESSINABLES = `Parapluie|Escargot|Château|Pizza|Vélo|Fantôme|Sirène|Volcan|Lunettes|Cactus|Fusée|Bonhomme de neige|Pieuvre|Guitare|Baignoire|Dragon|Tente|Ananas|Robot|Phare|Girafe|Avion|Crocodile|Lampe|Araignée|Pirate|Arc-en-ciel|Chaussette|Montagne|Train|Tortue|Moulin|Couronne|Requin|Brosse à dents|Échelle|Hibou|Bougie|Pingouin|Ciseaux|Balançoire|Sorcière|Glace|Dinosaure|Ballon|Marteau|Cerf-volant|Papillon|Pyramide|Canard|Clé|Tasse|Igloo|Éléphant|Banane|Trésor|Toboggan|Champignon|Moustache|Serpent|Horloge|Hamburger|Bateau|Lapin|Télévision|Pont|Vampire|Poubelle|Trompette|Carotte|Hélicoptère|Lit|Vache|Fourchette|Palmier|Ampoule|Cheminée|Chauve-souris|Cadeau|Camion|Gâteau|Aspirateur|Tracteur|Épée|Livre|Nuage|Fraise|Souris|Extraterrestre|Squelette|Ski|Baleine|Téléphone|Pomme|Tour Eiffel|Licorne|Feu d'artifice|Mouton|Appareil photo|Maison`.split('|');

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
`);
