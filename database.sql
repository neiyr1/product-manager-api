-- database.sql – DS « Product Manager API »
-- À exécuter dans phpMyAdmin (onglet SQL) ou : mysql -u root < database.sql

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS product_manager
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE product_manager;

-- Table des produits (Partie 1)
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 0
);

-- Table des utilisateurs (Partie 4 – authentification)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(60) NOT NULL
);

-- Quelques produits d'exemple
INSERT INTO products (name, description, price, quantity) VALUES
('Clavier mécanique', 'Clavier AZERTY rétroéclairé, switches rouges', 89.90, 25),
('Souris sans fil', 'Souris ergonomique 2.4 GHz', 29.99, 60),
('Écran 27 pouces', 'Écran IPS 2560x1440, 75 Hz', 249.00, 8);
