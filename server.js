const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const { pool, initDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key_change_this';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Auth Middleware
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ success: false, error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    const [users] = await pool.query('SELECT id, name, email FROM admin_users WHERE id = ?', [decoded.userId]);
    
    if (users.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }
    
    req.user = users[0];
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

// ============ AUTH ROUTES ============

// POST - Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const [users] = await pool.query('SELECT * FROM admin_users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const user = users[0];
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// GET - Get current user profile
app.get('/api/auth/profile', authMiddleware, async (req, res) => {
  res.json({ success: true, user: req.user });
});

// PUT - Update profile
app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email, currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Get current user data
    const [users] = await pool.query('SELECT * FROM admin_users WHERE id = ?', [userId]);
    const user = users[0];

    // If changing password, verify current password
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, error: 'Current password is required' });
      }
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ success: false, error: 'Current password is incorrect' });
      }
    }

    // Check if email already exists (if changing)
    if (email && email !== user.email) {
      const [existing] = await pool.query('SELECT id FROM admin_users WHERE email = ? AND id != ?', [email, userId]);
      if (existing.length > 0) {
        return res.status(400).json({ success: false, error: 'Email already in use' });
      }
    }

    // Update user
    if (newPassword) {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE admin_users SET name = ?, email = ?, password = ? WHERE id = ?',
        [name || user.name, email || user.email, hashedPassword, userId]
      );
    } else {
      await pool.query(
        'UPDATE admin_users SET name = ?, email = ? WHERE id = ?',
        [name || user.name, email || user.email, userId]
      );
    }

    // Return updated user
    const [updated] = await pool.query('SELECT id, name, email FROM admin_users WHERE id = ?', [userId]);
    res.json({ success: true, message: 'Profile updated successfully', user: updated[0] });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// ============ MESSAGE ROUTES (PUBLIC) ============

// POST - Submit new message (PUBLIC - no auth required)
app.post('/api/messages', async (req, res) => {
  try {
    const { name, email, company, message } = req.body;

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Name, email, and message are required' 
      });
    }

    const [result] = await pool.query(
      'INSERT INTO messages (name, email, company, message) VALUES (?, ?, ?, ?)',
      [name, email, company || '', message]
    );

    res.status(201).json({ 
      success: true, 
      message: 'Message submitted successfully',
      id: result.insertId 
    });
  } catch (error) {
    console.error('Error creating message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// ============ PROTECTED ROUTES (AUTH REQUIRED) ============

// GET - Get all messages
app.get('/api/messages', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM messages ORDER BY created_at DESC'
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// GET - Get single message
app.get('/api/messages/:id', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM messages WHERE id = ?',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// PATCH - Mark message as read/unread
app.patch('/api/messages/:id/read', authMiddleware, async (req, res) => {
  try {
    const { is_read } = req.body;
    
    const [result] = await pool.query(
      'UPDATE messages SET is_read = ? WHERE id = ?',
      [is_read, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    res.json({ success: true, message: 'Message status updated' });
  } catch (error) {
    console.error('Error updating message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// DELETE - Delete message
app.delete('/api/messages/:id', authMiddleware, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM messages WHERE id = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    res.json({ success: true, message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// GET - Statistics
app.get('/api/stats', authMiddleware, async (req, res) => {
  try {
    const [total] = await pool.query('SELECT COUNT(*) as count FROM messages');
    const [unread] = await pool.query('SELECT COUNT(*) as count FROM messages WHERE is_read = FALSE');
    const [today] = await pool.query(
      'SELECT COUNT(*) as count FROM messages WHERE DATE(created_at) = CURDATE()'
    );

    res.json({
      success: true,
      data: {
        total: total[0].count,
        unread: unread[0].count,
        today: today[0].count
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Serve admin page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
async function startServer() {
  await initDatabase();
  
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Admin Panel: http://localhost:${PORT}`);
    console.log(`📨 API Endpoint: POST http://localhost:${PORT}/api/messages`);
  });
}

startServer();
