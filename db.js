// db.js – Pool de connexions MySQL (mysql2 en version Promise)
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'product_manager',
  decimalNumbers: true // renvoie les DECIMAL (price) en nombre et non en chaîne
});

module.exports = pool;
