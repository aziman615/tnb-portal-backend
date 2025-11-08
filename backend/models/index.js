const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: false
  }
);

const User = sequelize.define('User', {
  username: { type: Sequelize.STRING, unique: true, allowNull: false },
  email: { type: Sequelize.STRING, unique: true, allowNull: false },
  password: { type: Sequelize.STRING, allowNull: false },
  isAdmin: { type: Sequelize.BOOLEAN, defaultValue: false }  // ← Add this
});

const Bill = sequelize.define('Bill', {
  userId: { type: Sequelize.INTEGER },
  amount: { type: Sequelize.DECIMAL(10, 2) },
  dueDate: { type: Sequelize.DATE },
  status: { type: Sequelize.STRING }
});

const Ticket = sequelize.define('Ticket', {
  userId: { type: Sequelize.INTEGER },
  subject: { type: Sequelize.STRING },
  description: { type: Sequelize.TEXT },
  status: { type: Sequelize.STRING }
});

const Announcement = sequelize.define('Announcement', {
  title: { type: Sequelize.STRING },
  content: { type: Sequelize.TEXT }
});

sequelize.sync({ force: false });

module.exports = { sequelize, User, Bill, Ticket, Announcement };