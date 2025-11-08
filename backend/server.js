const express = require('express');
const cors = require('cors');          // ← Only once, at the top
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Bill, Ticket, Announcement } = require('./models');
require('dotenv').config();
const nodemailer = require('nodemailer');


const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000' }));  // ← Use the one from top
app.use(express.json());

// Auth Middleware
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Email function
const sendEmail = async (to, subject, text) => {
  let transporter = nodemailer.createTransporter({
    service: 'gmail',  // Or 'hotmail', 'yahoo'
    auth: {
      user: 'your-tnb-portal@gmail.com',  // Your Gmail
      pass: 'your-app-password'  // Generate at myaccount.google.com/apppasswords
    }
  });

  let mailOptions = {
    from: 'tnb-portal@demo.com',
    to,
    subject,
    text
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Email sent to:', to);
  } catch (err) {
    console.error('Email error:', err);
  }
};

// Routes
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ username, email, password: hashed });
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, user: { id: user.id, username, email } });
  } catch (e) {
    res.status(400).json({ error: 'User exists' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ where: { email } });
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token, user: { id: user.id, username: user.username, email } });
});

app.get('/api/bills', auth, async (req, res) => {
  const bills = await Bill.findAll({ where: { userId: req.user.id } });
  res.json(bills);
});

app.post('/api/tickets', auth, async (req, res) => {
  const ticket = await Ticket.create({
    userId: req.user.id,
    ...req.body,
    status: 'open'
  });
  res.json(ticket);
});

app.get('/api/announcements', async (req, res) => {
  const ann = await Announcement.findAll();
  res.json(ann);
});

// Seed Route
app.get('/api/seed', async (req, res) => {
  try {
    await User.bulkCreate([
      { username: 'aziman', email: 'aziman@tnb.com', password: await bcrypt.hash('password', 10), isAdmin: false },
      { username: 'admin', email: 'admin@tnb.com', password: await bcrypt.hash('adminpass', 10), isAdmin: true }  // ← Admin
    ], { ignoreDuplicates: true });

    await Bill.create({ userId: 1, amount: 189.50, dueDate: '2025-12-01', status: 'pending' });
    await Announcement.create({ title: 'Scheduled Maintenance', content: 'Nov 15, 2025: 8AM–12PM' });

    res.json({ msg: 'Seeded!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin routes (protected)
app.get('/api/admin/users', auth, async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin only' });
  const users = await User.findAll();
  res.json(users);
});

app.get('/api/admin/bills', auth, async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin only' });
  const bills = await Bill.findAll();
  res.json(bills);
});

app.get('/api/admin/tickets', auth, async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin only' });
  const tickets = await Ticket.findAll();
  res.json(tickets);
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});