// Tout le contenu des jeux : c'est ici qu'on ajoute des mots, des paires et des dates.
export const PAIRES = `Café/Thé|Plage/Piscine|Chat/Lapin|Pizza/Quiche|Guitare/Violon|Vampire/Zombie|Château/Manoir|Train/Métro|Neige/Grêle|Fromage/Beurre
Pirate/Corsaire|Boulanger/Pâtissier|Lune/Étoile|Loup/Renard|Hôtel/Camping|Cinéma/Théâtre|Bougie/Lampe de poche|Montre/Horloge|Roi/Président|Miel/Confiture
Dentiste/Coiffeur|Avion/Hélicoptère|Mariage/Anniversaire|Fantôme/Squelette|Magicien/Clown|Forêt/Jungle|Rivière/Canal|Bibliothèque/Librairie|Parapluie/Imperméable|Oreiller/Couette
Moustique/Guêpe|Requin/Orque|Ski/Luge|Volcan/Geyser|Croissant/Brioche|Détective/Espion|Trésor/Héritage|Clé/Mot de passe|Prison/Couvent|Miroir/Fenêtre
Dragon/Dinosaure|Sorcière/Fée|Tatouage/Maquillage|Ascenseur/Escalator|Valise/Sac à dos|Football/Rugby|Karaoké/Concert|Barbecue/Raclette|Sapin/Cactus|Pharaon/Empereur
Crêpe/Gaufre|Moto/Vélo|Lac/Mer|Hiver/Automne|Chaussette/Gant|Lunettes/Jumelles|Pompier/Policier|Professeur/Entraîneur|Abeille/Papillon|Tigre/Lion
Frites/Chips|Chocolat/Caramel|Canapé/Lit|Douche/Bain|Peinture/Dessin|Journal/Magazine|Opéra/Comédie musicale|Astronaute/Pilote|Désert/Savane|Île/Presqu'île
Tarte/Gâteau|Limonade/Sirop|Ordinateur/Tablette|Appareil photo/Caméra|Radio/Podcast|Escargot/Tortue|Corbeau/Pigeon|Grenouille/Crapaud|Zoo/Cirque|Cave/Grenier
Tempête/Orage|Éclipse/Coucher de soleil|Collier/Bracelet|Casquette/Chapeau|Écharpe/Cravate|Pyjama/Peignoir|Fourchette/Baguettes|Moutarde/Mayonnaise|Poire/Pomme|Citron/Pamplemousse
Médecin/Vétérinaire|Juge/Arbitre|Voisin/Colocataire|Jumeau/Sosie|Rêve/Souvenir|Secret/Rumeur|Examen/Entretien d'embauche|Sieste/Grasse matinée|Pique-nique/Barbecue|Boîte de nuit/Bar`
  .split(/[|\n]/).map(p => p.split('/'));

export const MOTS = `Astronaute|Tire-bouchon|Chauve-souris|Tour Eiffel|Dentiste|Escargot|Tondeuse|Père Noël|Trampoline|Kangourou|Aspirateur|Pirate|Cornemuse|Parachute|Moustique
Sumo|Baguette|Vampire|Karaoké|Brosse à dents|Pingouin|Bouée|Chef d'orchestre|Marteau-piqueur|Girafe|Licorne|Selfie|Somnambule|Toboggan|Raclette
Cléopâtre|Sherlock Holmes|Napoléon|Dracula|Zorro|Robin des Bois|Tarzan|Frankenstein|Charlie Chaplin|Mona Lisa|Einstein|Cendrillon|King Kong|Jules César|Mozart
Pharaon|Labyrinthe|Boussole|Coffre-fort|Fantôme|Sarcophage|Loupe|Menottes|Cadenas|Trésor|Grimoire|Sorcière|Momie|Passage secret|Empreinte
Machine à laver|Embouteillage|Photocopieuse|Contrôleur|Déménagement|Coup de soleil|Feu d'artifice|Chasse d'eau|Tapis roulant|Gilet jaune|Bouchon d'oreille|Boule à neige|Pièce montée|Cerf-volant|Barbe à papa
Judoka|Ventriloque|Plongeur|Bûcheron|Acrobate|Facteur|Pompier|Hypnotiseur|Apiculteur|Maître-nageur|Jardinier|Cow-boy|Ninja|Magicien|Sculpteur
Autruche|Crocodile|Hérisson|Méduse|Paresseux|Caméléon|Pieuvre|Coq|Écureuil|Hippopotame|Taupe|Phoque|Flamant rose|Scorpion|Gorille
Ascenseur|Hamac|Extincteur|Skateboard|Échasses|Accordéon|Fondue|Sushi|Spaghetti|Chewing-gum|Sablier|Catapulte|Canne à pêche|Tronçonneuse|Télécommande
Insomnie|Vertige|Coup de foudre|Éternuement|Bâillement|Grasse matinée|Chatouille|Fou rire|Hoquet|Trac|Jet-lag|Gueule de bois|Régime|Pari|Mensonge
Trottinette|Montgolfière|Sous-marin|Téléphérique|Caravane|Limousine|Tractopelle|Pédalo|Gondole|Fauteuil roulant|Poussette|Tricycle|Ambulance|Dirigeable|Remorque
Ornithorynque|Tatou|Moufette|Homard|Coccinelle|Perroquet|Mammouth|Suricate|Castor|Lama|Hyène|Koala|Dromadaire|Libellule|Hamster
Magicien d'Oz|Chat botté|Barbe-Bleue|Pinocchio|Peter Pan|Aladin|Merlin|Robinson Crusoé|D'Artagnan|Arsène Lupin|Louis XIV|Jeanne d'Arc|Marie Curie|Vercingétorix|Léonard de Vinci
Croque-monsieur|Ratatouille|Mousse au chocolat|Choucroute|Guacamole|Œuf à la coque|Ketchup|Pop-corn|Omelette|Camembert|Soufflé|Cornichon|Vinaigrette|Galette des rois|Wasabi
Épouvantail|Girouette|Paratonnerre|Gyrophare|Mètre ruban|Perceuse|Rétroviseur|Cocotte-minute|Essuie-glace|Thermomètre|Stéthoscope|Trombone|Agrafeuse|Boomerang|Kaléidoscope
Croque-mort|Funambule|Cascadeur|Doublure|Mannequin|Arbitre|Chirurgien|Souffleur de verre|Ramoneur|Croupier|Garde du corps|Steward|Éboueur|Notaire|Plombier
Poisson d'avril|Vide-grenier|Enterrement de vie de garçon|Bal masqué|Crémaillère|Carte postale|File d'attente|Panne de réveil|Mot de passe oublié|Appel manqué|Colonie de vacances|Porte-bonheur|Chaise musicale|Bataille de polochons|Photo de classe`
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
2024 Jeux olympiques d'été de Paris
-490 Bataille de Marathon
-52 Siège d'Alésia
476 Chute de l'Empire romain d'Occident
732 Bataille de Poitiers
987 Hugues Capet devient roi des Francs
1215 Le roi d'Angleterre accepte la Magna Carta
1347 La peste noire arrive en Europe
1519 Départ de l'expédition de Magellan autour du monde
1610 Assassinat d'Henri IV
1635 Fondation de l'Académie française
1666 Grand incendie de Londres
1687 Newton publie la loi de la gravitation
1791 Mort de Mozart
1793 Exécution de Louis XVI
1799 Découverte de la pierre de Rosette
1822 Champollion perce le secret des hiéroglyphes
1837 Victoria devient reine du Royaume-Uni
1859 Darwin publie L'Origine des espèces
1865 Abolition de l'esclavage aux États-Unis
1871 Commune de Paris
1885 Pasteur vaccine un enfant contre la rage
1896 Premiers Jeux olympiques modernes, à Athènes
1901 Remise des premiers prix Nobel
1905 Séparation des Églises et de l'État en France
1909 Louis Blériot traverse la Manche en avion
1911 Vol de la Joconde au Louvre
1918 Armistice de la Première Guerre mondiale
1927 Charles Lindbergh traverse l'Atlantique sans escale
1931 Inauguration de l'Empire State Building
1936 Premiers congés payés en France
1939 Début de la Seconde Guerre mondiale
1944 Les Françaises obtiennent le droit de vote
1945 Création de l'ONU
1946 Premier Festival de Cannes
1948 Présentation de la 2 CV au public
1956 Premier concours Eurovision
1958 Naissance de la Ve République
1962 Sortie du premier film James Bond
1967 Première greffe du cœur
1972 Sortie de Pong
1973 Inauguration de l'opéra de Sydney
1975 Promulgation de la loi Veil
1976 Premiers vols commerciaux du Concorde
1978 Arrivée de Goldorak à la télévision française
1981 Inauguration du premier TGV, entre Paris et Lyon
1985 On retrouve l'épave du Titanic
1985 Sortie de Super Mario Bros.
1990 Libération de Nelson Mandela
1991 Fin de l'URSS
1993 Sortie de Jurassic Park
1996 Naissance de la brebis clonée Dolly
1999 Éclipse totale de Soleil visible en France
2000 Sortie du jeu Les Sims
2004 Création de Facebook
2006 Pluton n'est plus une planète
2008 Première élection de Barack Obama
2009 Sortie du premier Avatar
2012 Le robot Curiosity se pose sur Mars
2015 Accord de Paris sur le climat
2018 La France gagne sa deuxième Coupe du monde de football
2020 Premier confinement en France
2022 Lancement de ChatGPT
2023 Couronnement de Charles III
2024 Réouverture de Notre-Dame de Paris`
  .split('\n').map(l => { const i = l.indexOf(' '); return { a: +l.slice(0, i), t: l.slice(i + 1) }; }).sort((x, y) => x.a - y.a);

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
  ['HIEROGLYPHE', 'Un dessin qui se lit.'],
  ['OUBLIETTES', 'Le cachot dont le nom dit tout.'],
  ['AMULETTE', 'On la porte au cou pour éloigner le mauvais sort.'],
  ['MALEDICTION', 'Elle frappe ceux qui ouvrent les tombeaux.'],
  ['SQUELETTE', 'Tu en as un, mais tu ne le verras jamais.'],
  ['CREPUSCULE', 'Le jour s\'en va, la nuit hésite.'],
  ['SOUTERRAIN', 'Un chemin que le soleil ne connaît pas.'],
  ['PROPHETIE', 'Elle raconte demain avec les mots d\'hier.'],
  ['MAUSOLEE', 'Un palais pour un seul habitant, immobile.'],
  ['FORTERESSE', 'Des murs si épais que même le vent renonce.'],
  ['ARCHEOLOGUE', 'Il fouille le passé avec un pinceau.'],
  ['CHAUDRON', 'La sorcière y fait mijoter ses secrets.'],
  ['TALISMAN', 'Petit objet, grande protection.'],
  ['REVENANT', 'Il était parti pour toujours. Presque.'],
  ['PYRAMIDE', 'Quatre faces, une pointe et un roi au milieu.'],
];
