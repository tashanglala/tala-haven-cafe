require('dotenv').config();
const prod = process.env.NODE_ENV === 'production';
module.exports = {
  prod,
  port: +process.env.PORT || 3000,
  trustProxy: +process.env.TRUST_PROXY || 0,
  dbPath: process.env.DB_PATH || require('path').join(__dirname, '..', 'data', 'haven.db'),
  admin: { name: process.env.ADMIN_NAME || 'Admin', email: (process.env.ADMIN_EMAIL || '').toLowerCase(), password: process.env.ADMIN_PASSWORD || '' },
  sessionDays: 7,
  bcryptCost: 12,
};
