// Tout le contenu des jeux : c'est ici qu'on ajoute des mots, des paires et des dates.
export const PAIRES = `Café/Thé|Plage/Piscine|Chat/Lapin|Pizza/Quiche|Guitare/Violon|Vampire/Zombie|Château/Manoir|Train/Métro|Neige/Grêle|Fromage/Beurre
Pirate/Corsaire|Boulanger/Pâtissier|Lune/Étoile|Loup/Renard|Hôtel/Camping|Cinéma/Théâtre|Bougie/Lampe de poche|Montre/Horloge|Roi/Président|Miel/Confiture
Dentiste/Coiffeur|Avion/Hélicoptère|Mariage/Anniversaire|Fantôme/Squelette|Magicien/Clown|Forêt/Jungle|Rivière/Canal|Bibliothèque/Librairie|Parapluie/Imperméable|Oreiller/Couette
Moustique/Guêpe|Requin/Orque|Ski/Luge|Volcan/Geyser|Croissant/Brioche|Détective/Espion|Trésor/Héritage|Clé/Mot de passe|Prison/Couvent|Miroir/Fenêtre
Dragon/Dinosaure|Sorcière/Fée|Tatouage/Maquillage|Ascenseur/Escalator|Valise/Sac à dos|Football/Rugby|Karaoké/Concert|Barbecue/Raclette|Sapin/Cactus|Pharaon/Empereur`
  .split(/[|\n]/).map(p => p.split('/'));

export const MOTS = `Astronaute|Tire-bouchon|Chauve-souris|Tour Eiffel|Dentiste|Escargot|Tondeuse|Père Noël|Trampoline|Kangourou|Aspirateur|Pirate|Cornemuse|Parachute|Moustique
Sumo|Baguette|Vampire|Karaoké|Brosse à dents|Pingouin|Bouée|Chef d'orchestre|Marteau-piqueur|Girafe|Licorne|Selfie|Somnambule|Toboggan|Raclette
Cléopâtre|Sherlock Holmes|Napoléon|Dracula|Zorro|Robin des Bois|Tarzan|Frankenstein|Charlie Chaplin|Mona Lisa|Einstein|Cendrillon|King Kong|Jules César|Mozart
Pharaon|Labyrinthe|Boussole|Coffre-fort|Fantôme|Sarcophage|Loupe|Menottes|Cadenas|Trésor|Grimoire|Sorcière|Momie|Passage secret|Empreinte
Machine à laver|Embouteillage|Photocopieuse|Contrôleur|Déménagement|Coup de soleil|Feu d'artifice|Chasse d'eau|Tapis roulant|Gilet jaune|Bouchon d'oreille|Boule à neige|Pièce montée|Cerf-volant|Barbe à papa
Judoka|Ventriloque|Plongeur|Bûcheron|Acrobate|Facteur|Pompier|Hypnotiseur|Apiculteur|Maître-nageur|Jardinier|Cow-boy|Ninja|Magicien|Sculpteur
Autruche|Crocodile|Hérisson|Méduse|Paresseux|Caméléon|Pieuvre|Coq|Écureuil|Hippopotame|Taupe|Phoque|Flamant rose|Scorpion|Gorille
Ascenseur|Hamac|Extincteur|Skateboard|Échasses|Accordéon|Fondue|Sushi|Spaghetti|Chewing-gum|Sablier|Catapulte|Canne à pêche|Tronçonneuse|Télécommande
Insomnie|Vertige|Coup de foudre|Éternuement|Bâillement|Grasse matinée|Chatouille|Fou rire|Hoquet|Trac|Jet-lag|Gueule de bois|Régime|Pari|Mensonge`
  .split(/[|\n]/);

// [année, événement]. Les années négatives sont avant J.-C.
export const DATES = `-753 Fondation légendaire de Rome
-44 Assassinat de Jules César
79 L'éruption du Vésuve ensevelit Pompéi
800 Charlemagne est couronné empereur
1066 Bataille d'Hastings
1163 Début du chantier de Notre-Dame de Paris
1431 Mort de Jeanne d'Arc
1453 Chute de Constantinople
1492 Christophe Colomb atteint l'Amérique
1515 Bataille de Marignan
1598 Signature de l'édit de Nantes
1682 Louis XIV installe la cour à Versailles
1776 Déclaration d'indépendance des États-Unis
1783 Premier vol habité en montgolfière
1789 Prise de la Bastille
1804 Sacre de Napoléon
1815 Bataille de Waterloo
1818 Parution de Frankenstein
1848 Abolition définitive de l'esclavage en France
1862 Parution des Misérables
1869 Ouverture du canal de Suez
1876 Brevet du téléphone de Graham Bell
1886 Inauguration de la statue de la Liberté à New York
1889 Inauguration de la tour Eiffel
1895 Première séance publique payante du cinématographe Lumière
1897 Parution de Dracula
1900 Ouverture du métro de Paris
1903 Premier Tour de France
1911 Hiram Bingham fait connaître le Machu Picchu
1912 Naufrage du Titanic
1914 Début de la Première Guerre mondiale
1922 Découverte du tombeau de Toutânkhamon
1928 Découverte de la pénicilline
1929 Première apparition de Tintin
1930 Première Coupe du monde de football
1937 Sortie de Blanche-Neige de Disney
1943 Parution du Petit Prince
1944 Débarquement de Normandie
1947 Affaire de Roswell
1953 Première ascension de l'Everest
1955 Ouverture de Disneyland en Californie
1957 Lancement de Spoutnik
1959 Première apparition d'Astérix
1961 Youri Gagarine va dans l'espace
1963 Assassinat de John F. Kennedy
1969 Premiers pas sur la Lune
1974 Invention du Rubik's Cube
1977 Sortie du premier Star Wars
1979 Lancement du Walkman
1980 Sortie de Pac-Man
1981 Abolition de la peine de mort en France
1982 Sortie de l'album Thriller
1984 Création de Tetris
1986 Catastrophe de Tchernobyl
1989 Chute du mur de Berlin
1992 Ouverture de Disneyland Paris
1994 Inauguration du tunnel sous la Manche
1995 Sortie de Toy Story
1997 Parution du premier Harry Potter en anglais
1998 La France gagne sa première Coupe du monde de football
2001 Création de Wikipédia
2002 Arrivée des pièces et billets en euros
2004 Ouverture du viaduc de Millau
2005 Création de YouTube
2007 Sortie du premier iPhone
2010 Inauguration du Burj Khalifa à Dubaï
2016 Sortie de Pokémon Go
2019 Incendie de Notre-Dame de Paris
2021 Lancement du télescope James Webb
2024 Jeux olympiques d'été de Paris`
  .split('\n').map(l => { const i = l.indexOf(' '); return { a: +l.slice(0, i), t: l.slice(i + 1) }; });

export const NOMS_CRYPTE = [
  ['SARCOPHAGE', "Le dernier lit d'un pharaon."],
  ['LABYRINTHE', 'On y entre facilement. En sortir, c\'est autre chose.'],
  ['CATACOMBES', 'Une ville sous la ville, où personne ne parle.'],
  ['NECROPOLE', 'La cité de ceux qui ne se réveillent plus.'],
  ['PARCHEMIN', 'Une peau qui garde les secrets par écrit.'],
  ['SORTILEGE', 'Quelques mots suffisent à le jeter.'],
  ['GARGOUILLE', 'Elle grimace sur le toit et crache quand il pleut.'],
  ['ALCHIMISTE', 'Il cherche à changer le plomb en or.'],
  ['CHANDELIER', 'Il porte la lumière à bout de bras.'],
  ['SENTINELLE', 'Elle veille quand tout le monde dort.'],
];
