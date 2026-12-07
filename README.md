# product-manager-api

API REST de gestion d'un catalogue de produits : Node.js, Express, MySQL (mysql2), authentification JWT et hachage des mots de passe avec bcrypt.

## Prérequis

- Node.js 18 ou plus récent
- MySQL (XAMPP avec phpMyAdmin, par exemple)
- Postman ou Thunder Client pour les tests

## Installation et configuration

1. **Cloner le dépôt et installer les dépendances**
   ```bash
   git clone <url-du-depot>
   cd product-manager-api
   npm install
   ```

2. **Créer la base de données**
   Démarrer MySQL (dans XAMPP : *Start* sur Apache et MySQL), ouvrir http://localhost/phpmyadmin/, onglet **SQL**, coller le contenu de [`database.sql`](database.sql) puis cliquer sur **Exécuter**.
   En ligne de commande : `mysql -u root < database.sql`

   Le script crée la base `product_manager`, les tables `products` et `users`, et ajoute 3 produits d'exemple.

3. **Configurer les variables d'environnement**
   Copier `.env.example` en `.env` (Windows : `copy .env.example .env`), puis renseigner une clé secrète longue et aléatoire dans `JWT_SECRET`. Pour en générer une :
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Le fichier `.env` n'est pas versionné.

| Variable | Rôle | Valeur par défaut |
|---|---|---|
| `PORT` | Port du serveur | `3000` |
| `DB_HOST`, `DB_PORT` | Serveur MySQL | `localhost`, `3306` |
| `DB_USER`, `DB_PASSWORD` | Identifiants MySQL | `root`, vide |
| `DB_NAME` | Base de données | `product_manager` |
| `JWT_SECRET` | Clé de signature des tokens (**obligatoire**) | – |
| `JWT_EXPIRES_IN` | Durée de validité du token | `1h` |

## Lancement

```bash
npm start      # ou : node server.js
```

La console doit afficher :
```
Serveur Express démarré sur le port 3000
Connexion à MySQL établie avec succès
```

## Endpoints

| Méthode | Route | Accès | Codes de réponse |
|---|---|---|---|
| POST | `/signup` | public | 201, 400, 409 |
| POST | `/login` | public | 200 (`{ token }`), 400, 401 |
| GET | `/products` | public | 200 |
| GET | `/products/:id` | public | 200, 404 |
| POST | `/products` | JWT | 201, 400, 401 |
| PUT | `/products/:id` | JWT | 200, 400, 401, 404 |
| DELETE | `/products/:id` | JWT | 204, 401, 404 |

Les routes protégées attendent l'en-tête `Authorization: Bearer <token>`, avec le token obtenu par `POST /login`.

**Corps d'un produit :**
```json
{ "name": "Casque audio", "description": "Bluetooth", "price": 79.9, "quantity": 15 }
```

Le `PUT` accepte une mise à jour partielle : les champs absents gardent leur valeur actuelle.

## Règles de validation (réponse 400)

- `name` : chaîne non vide, obligatoire (255 caractères max).
- `price` : nombre strictement positif, obligatoire.
- `quantity` : entier positif ou nul (0 par défaut).
- `description` : chaîne facultative.
- Un JSON mal formé renvoie aussi 400.

Une ressource inexistante renvoie 404.

## Tests

La collection [`ProductManager.postman_collection.json`](ProductManager.postman_collection.json) s'importe dans Postman ou Thunder Client. Exécuter `POST /signup`, puis `POST /login` : le token est enregistré automatiquement dans la variable `{{token}}` et utilisé par les routes protégées.

Les captures des tests réalisés sont dans le dossier [`captures/`](captures) :

| Capture | Contenu |
|---|---|
| [01](captures/01_routes_publiques_GET.png) | Routes GET publiques (200, 404) |
| [02](captures/02_acces_non_autorises_401.png) | POST / PUT / DELETE refusés sans token ou avec un token invalide (401) |
| [03](captures/03_inscription_connexion_JWT.png) | Inscription (201, 409) et connexion (401, 200 + JWT) |
| [04](captures/04_creation_modification_autorisees.png) | Création et modification avec JWT (201, 200, 404) |
| [05](captures/05_suppression_autorisee.png) | Suppression avec JWT (204, puis 404) |
| [06](captures/06_validation_400_partie1.png), [07](captures/07_validation_400_partie2.png) | Données invalides (400) |

## Structure

```
product-manager-api/
├── server.js            # Application Express et routes
├── db.js                # Pool de connexions MySQL
├── authMiddleware.js    # Vérification du JWT
├── validation.js        # Règles de validation d'un produit
├── database.sql         # Création de la base et des tables
├── .env.example         # Modèle de configuration
├── ProductManager.postman_collection.json
└── captures/            # Captures d'écran des tests
```
