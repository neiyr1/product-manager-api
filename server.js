// ================================
// server.js – DS « Product Manager API »
// API REST Express + MySQL, authentification JWT + bcrypt
// ================================

// 1. Charger la configuration (.env) et importer les modules
require('dotenv').config();
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const authMiddleware = require('./authMiddleware');
const { validateProduct, isValidId } = require('./validation');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET manquant : copiez .env.example en .env et renseignez une clé secrète.');
  process.exit(1);
}

// 2. Créer l'application et activer le parsing JSON
const app = express();
app.use(express.json());

const PRODUCT_COLUMNS = 'id, name, description, price, quantity';

// 3. Tester la connexion à la base au démarrage
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Connexion à MySQL établie avec succès');
    connection.release();
  } catch (err) {
    console.error('Erreur de connexion à la base MySQL :', err.message);
    process.exit(1);
  }
})();

// 4. Route de base
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Product Manager API' });
});

// ---------- Authentification (Partie 4) ----------

// POST /signup – créer un compte
app.post('/signup', async (req, res) => {
  const { username, password } = req.body || {};

  if (
    typeof username !== 'string' || username.trim() === '' || username.length > 50 ||
    typeof password !== 'string' || password.length < 6
  ) {
    return res.status(400).json({
      error: 'Username non vide (50 caractères max) et mot de passe d’au moins 6 caractères requis.'
    });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username.trim(), hash]
    );
    res.status(201).json({ id: result.insertId, username: username.trim() });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username déjà utilisé.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST /login – vérifier les identifiants et renvoyer un JWT
app.post('/login', async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Username et mot de passe requis.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, password_hash FROM users WHERE username = ?',
      [username.trim()]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const { id, password_hash } = rows[0];
    const valid = await bcrypt.compare(password, password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const token = jwt.sign(
      { userId: id, username: username.trim() },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- CRUD produits (Parties 2 et 3) ----------

// GET /products – lister les produits (public)
app.get('/products', async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY id`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /products/:id – récupérer un produit (public)
app.get('/products/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(404).json({ error: 'Produit non trouvé.' });
  }

  try {
    const [rows] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Produit non trouvé.' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /products – ajouter un produit (authentifié)
app.post('/products', authMiddleware, async (req, res) => {
  const { name, description, price, quantity } = req.body || {};

  const errors = validateProduct({ name, description, price, quantity });
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Données invalides.', details: errors });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO products (name, description, price, quantity) VALUES (?, ?, ?, ?)',
      [name.trim(), description ?? null, price, quantity ?? 0]
    );
    const [rows] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /products/:id – modifier un produit (authentifié)
// Les champs absents du corps conservent leur valeur actuelle.
app.put('/products/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(404).json({ error: 'Produit non trouvé.' });
  }

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length === 0) {
    return res.status(400).json({ error: 'Corps JSON requis avec au moins un champ à modifier.' });
  }

  try {
    const [rows] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Produit non trouvé.' });
    }

    const current = rows[0];
    const updated = {
      name: 'name' in body ? body.name : current.name,
      description: 'description' in body ? body.description : current.description,
      price: 'price' in body ? body.price : current.price,
      quantity: 'quantity' in body ? body.quantity : current.quantity
    };

    const errors = validateProduct(updated);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Données invalides.', details: errors });
    }

    await pool.query(
      'UPDATE products SET name = ?, description = ?, price = ?, quantity = ? WHERE id = ?',
      [updated.name.trim(), updated.description ?? null, updated.price, updated.quantity, id]
    );
    const [after] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [id]);
    res.json(after[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /products/:id – supprimer un produit (authentifié)
app.delete('/products/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(404).json({ error: 'Produit non trouvé.' });
  }

  try {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Produit non trouvé.' });
    }
    res.sendStatus(204);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Gestion des erreurs génériques ----------

// JSON mal formé dans le corps de la requête → 400
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON mal formé.' });
  }
  res.status(500).json({ error: 'Erreur interne du serveur.' });
});

// Route inconnue → 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route non trouvée.' });
});

// 5. Démarrer le serveur
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Serveur Express démarré sur le port ${port}`);
});
