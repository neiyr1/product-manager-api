// validation.js – Règles de validation d'un produit (Partie 3)

// Renvoie un tableau de messages d'erreur (vide si le produit est valide)
function validateProduct({ name, description, price, quantity }) {
  const errors = [];

  if (typeof name !== 'string' || name.trim() === '') {
    errors.push('"name" est obligatoire et doit être une chaîne non vide.');
  } else if (name.length > 255) {
    errors.push('"name" ne doit pas dépasser 255 caractères.');
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    errors.push('"description" doit être une chaîne de caractères.');
  }

  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    errors.push('"price" est obligatoire et doit être un nombre strictement positif.');
  } else if (price >= 1e8) {
    errors.push('"price" doit être inférieur à 100 000 000.');
  }

  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0)) {
    errors.push('"quantity" doit être un entier positif ou nul.');
  }

  return errors;
}

// Un id de ressource valide est un entier strictement positif
function isValidId(id) {
  return /^[1-9]\d*$/.test(String(id));
}

module.exports = { validateProduct, isValidId };
