// ==========================================
// 1. SCÈNE & RENDU MOTEUR
// ==========================================

// Création de la scène 3D (l'univers virtuel où seront placés tous nos objets)
const scene = new THREE.Scene();

// Initialisation du moteur de rendu WebGL avec anticrénelage (antialias) pour lisser les bordures des planètes
const renderer = new THREE.WebGLRenderer({ antialias: true });

// Activer le support XR (Réalité Virtuelle / Augmentée) sur le moteur
renderer.xr.enabled = true;

// Ajustement de la taille du rendu pour qu'il prenne tout l'écran du navigateur
renderer.setSize(window.innerWidth, window.innerHeight);

// Configuration du Tone Mapping (ACES Filmic) pour obtenir un rendu des couleurs réaliste, proche du cinéma
renderer.toneMapping = THREE.ACESFilmicToneMapping;

// Réglage de l'exposition globale de la lumière dans la scène
renderer.toneMappingExposure = 1.2;

// Injection du canevas de rendu (l'affichage 3D) directement dans le corps HTML de la page
document.body.appendChild(renderer.domElement);

// ==========================================
// 2. CAMÉRA & CONTRÔLES (Via la variable globale THREE)
// ==========================================

// Définition de la caméra perspective : 
// 60° d'angle de vue, ratio de l'écran, distance d'affichage min (0.1) et max (1000)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

// Positionnement initial de la caméra dans l'espace (X = 0, Y = 35 en hauteur, Z = 45 en recul)
camera.position.set(0, 35, 45);

// Configuration du système de caméra OrbitControls pour pouvoir tourner et zoomer à la souris
const controls = new THREE.OrbitControls(camera, renderer.domElement);

// Activation de l'amorti (damping) pour rendre les mouvements de caméra fluides et progressifs
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Limitation du zoom maximum (pour ne pas se perdre dans le vide noir)
controls.maxDistance = 150;

// Limitation du zoom minimum (pour ne pas entrer à l'intérieur du Soleil)
controls.minDistance = 5;

// ==========================================
// 3. ÉCLAIRAGES
// ==========================================

// Ajout d'une lumière ambiante très faible pour que la face cachée des planètes reste légèrement visible
const ambientLight = new THREE.AmbientLight(0x333333); 
scene.add(ambientLight);

// Création d'une lumière ponctuelle (PointLight) placée au centre (0,0,0) représentant le rayonnement du Soleil
// Paramètres : couleur blanche, intensité de 3, et portée de rayon de 300 unités
const sunLight = new THREE.PointLight(0xffffff, 3, 300); 
scene.add(sunLight);

// ==========================================
// 4. CRÉATION DU CHAMP D'ÉTOILES
// ==========================================

// Création d'une géométrie vide pour stocker les coordonnées de nos futures étoiles
const starsGeometry = new THREE.BufferGeometry();
const starsCount = 2000; // Nombre total d'étoiles à générer

// Tableau de float qui va contenir 3 coordonnées (X, Y, Z) pour chaque étoile (2000 * 3 = 6000 valeurs)
const starPositions = new Float32Array(starsCount * 3);

// Boucle pour attribuer des positions aléatoires dans l'espace à chaque coordonnée
for (let i = 0; i < starsCount * 3; i++) {
    // Math.random() - 0.5 donne une valeur entre -0.5 et 0.5. Multiplié par 400, ça étale les étoiles entre -200 et 200
    starPositions[i] = (Math.random() - 0.5) * 400; 
}

// Assignation des positions générées à la géométrie sous forme d'un attribut "position" 3D
starsGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));

// Création du matériau des étoiles (des points blancs d'une taille de 0.5 avec atténuation selon la distance)
const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, sizeAttenuation: true });

// Assemblage de la géométrie et du matériau dans un objet de type "Points" de Three.js
const starField = new THREE.Points(starsGeometry, starsMaterial);

// Ajout du champ d'étoiles complet dans l'espace de la scène
scene.add(starField);

// ==========================================
// 5. CRÉATION DU SOLEIL
// ==========================================

// Création d'une sphère de rayon 4 avec 32 segments de précision pour le Soleil
const sunGeo = new THREE.SphereGeometry(4, 32, 32);

// Utilisation d'un MeshBasicMaterial (jaune) car le Soleil produit sa propre lumière : il ne doit pas recevoir d'ombres
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd700 }); 

// Assemblage de la forme et de la couleur pour créer l'objet final du Soleil
const sun = new THREE.Mesh(sunGeo, sunMat);

// Positionnement du Soleil au centre absolu de l'univers virtuel
scene.add(sun);

// ==========================================
// 6. DONNÉES ET CONFIGURATION DES PLANÈTES
// ==========================================

// Tableau d'objets contenant les caractéristiques physiques et de mouvement de chaque planète
const planetsData = [
    { name: "Mercury", size: 0.4, distance: 7,  speed: 0.04,  color: 0xaaaaaa },
    { name: "Venus",   size: 0.9, distance: 10, speed: 0.015, color: 0xe3bb76 },
    { name: "Earth",   size: 1.0, distance: 14, speed: 0.01,  color: 0x2277ff },
    { name: "Mars",    size: 0.6, distance: 18, speed: 0.008, color: 0xcc4400 },
    { name: "Jupiter", size: 2.5, distance: 25, speed: 0.002, color: 0xd4a373 },
    { name: "Saturn",  size: 2.0, distance: 32, speed: 0.0009, color: 0xf4e2bb, hasRings: true },
    { name: "Uranus",  size: 1.4, distance: 39, speed: 0.0004, color: 0x70d6ff },
    { name: "Neptune", size: 1.3, distance: 45, speed: 0.0001, color: 0x3a86ff }
];

// Tableau vide destiné à stocker les références des planètes pour pouvoir les animer par la suite
const planets = [];

// Parcours de notre tableau de données pour générer chaque planète une par une
planetsData.forEach(data => {
    
    // --- 1. Dessin de la ligne d'orbite au sol ---
    // Création d'un anneau plat (RingGeometry) calé sur la distance de la planète
    const orbitGeo = new THREE.RingGeometry(data.distance - 0.05, data.distance + 0.05, 64);
    
    // DoubleSide permet de voir la ligne aussi bien du dessus que du dessous
    const orbitMat = new THREE.MeshBasicMaterial({ color: 0x444444, side: THREE.DoubleSide });
    const orbit = new THREE.Mesh(orbitGeo, orbitMat);
    
    // Par défaut, l'anneau est vertical. On lui applique une rotation de 90° (PI/2) sur l'axe X pour le coucher à plat
    orbit.rotation.x = Math.PI / 2; 
    scene.add(orbit);

    // --- 2. Construction de la planète ---
    // Création de la forme sphérique selon la taille définie dans les données
    const planetGeo = new THREE.SphereGeometry(data.size, 32, 32);
    
    // MeshStandardMaterial réagit aux lumières (ce qui créera des faces éclairées et des faces sombres réalistes)
    const planetMat = new THREE.MeshStandardMaterial({ 
        color: data.color,
        roughness: 0.5, // Gère l'aspect mat de la surface
        metalness: 0.1  // Faible réflectivité métallique
    });
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);

    // --- 3. Cas particulier de Saturne (les anneaux) ---
    if (data.hasRings) {
        // Création d'un anneau proportionnel à la taille de la planète Saturne
        const ringGeo = new THREE.RingGeometry(data.size * 1.4, data.size * 2.3, 32);
        const ringMat = new THREE.MeshStandardMaterial({ color: 0xe2c792, side: THREE.DoubleSide, roughness: 0.6 });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        
        // On couche l'anneau à plat pour qu'il entoure la planète horizontalement
        ringMesh.rotation.x = Math.PI / 2;
        
        // On imbrique l'anneau DIRECTEMENT dans le maillage de la planète. Si la planète bouge, l'anneau suit !
        planetMesh.add(ringMesh);
    }

    // Ajout de la planète finale dans l'espace de la scène
    scene.add(planetMesh);

    // Stockage de la planète créée dans notre tableau d'animation avec ses variables de trajectoire
    planets.push({
        mesh: planetMesh,
        distance: data.distance,
        speed: data.speed,
        angle: Math.random() * Math.PI * 2 // Position de départ aléatoire (en radians) sur son cercle d'orbite
    });
});

// ==========================================
// 7. BOUCLE D'ANIMATION FORMATÉE POUR LA VR
// ==========================================
renderer.setAnimationLoop(function () {
    // Rend les contrôles fluides à la souris (si tu es sur PC)
    controls.update();

    // Rotation du Soleil
    sun.rotation.y += 0.002;

    // Déplacement des planètes
    planets.forEach(planet => {
        planet.angle += planet.speed;
        planet.mesh.position.x = Math.cos(planet.angle) * planet.distance;
        planet.mesh.position.z = Math.sin(planet.angle) * planet.distance;
        planet.mesh.rotation.y += 0.01;
    });

    // Le moteur gère automatiquement la double image (œil gauche / œil droit) en VR
    renderer.render(scene, camera);
});

// Premier lancement manuel de la boucle d'animation pour démarrer le moteur de rendu
animate();

// ==========================================
// 8. RESPONSIVE
// ==========================================
// Écouteur d'événement pour recalculer le ratio d'affichage si l'utilisateur redimensionne son navigateur
window.addEventListener('resize', () => {
    // Mise à jour du ratio d'aspect de la caméra pour éviter que les planètes s'écrasent ou s'étirent
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    
    // Redimensionnement de la zone d'affichage WebGL
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Injecter le bouton "ENTER VR" en bas de la page web
document.body.appendChild(VRButton.createButton(renderer));