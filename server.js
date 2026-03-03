// Import required libraries
require('dotenv').config();
const db = require('./database');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const aiRoutes = require('./ai/aiRoutes');
const announcementRoutes = require('./routes/announcements');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Mount routes
app.use('/api', aiRoutes);
app.use('/api', announcementRoutes);

// Test endpoint
app.get('/test', (req, res) => {
  res.json({ 
    message: "MedHub Backend is running!",
    timestamp: new Date().toISOString()
  });
});

// Test database endpoint
app.get('/test-db', (req, res) => {
  try {
    const tables = db.prepare(`
      SELECT name FROM sqlite_master WHERE type='table'
    `).all();
    
    res.json({ 
      message: "Database connected successfully",
      tables: tables.map(t => t.name)
    });
  } catch (error) {
    res.status(500).json({ 
      error: "Database connection failed",
      details: error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  
  // ===== ROUTER DIAGNOSTICS =====
  console.log('\nROUTER DIAGNOSTICS');
  console.log('====================');

  // Check if route files are loaded
  console.log('\nRoute Files Status:');
  console.log(`   aiRoutes loaded: ${aiRoutes ? 'YES' : 'NO'}`);
  console.log(`   announcementRoutes loaded: ${announcementRoutes ? 'YES' : 'NO'}`);

  // Check mounted routers
  console.log('\nMounted Routers:');
  let routerCount = 0;
  if (app._router && app._router.stack) {
    app._router.stack.forEach(function(r){
        if (r.name === 'router' && r.handle && r.handle.stack) {
            routerCount++;
            console.log(`   Router ${routerCount}: ${r.regexp}`);
        }
    });
  }

  if (routerCount === 0) {
      console.log('   No routers mounted!');
  }

  // List all registered routes
  console.log('\nRegistered Endpoints:');
  console.log('====================');
  let routeCount = 0;

  if (app._router && app._router.stack) {
    app._router.stack.forEach(function(r){
        if (r.route && r.route.path) {
            routeCount++;
            const methods = Object.keys(r.route.methods).join(', ').toUpperCase();
            console.log(`   ${methods} ${r.route.path}`);
        }
    });
  }

  if (routeCount === 0) {
      console.log('   No routes found!');
  } else {
      console.log(`\nTotal routes: ${routeCount}`);
  }
  // ===== END DIAGNOSTICS =====

  console.log(`\nAvailable endpoints:`);
  console.log(`   GET  /test`);
  console.log(`   GET  /test-db`);
  console.log(`   GET  /api/test-ai`);
  console.log(`   POST /api/extract-tasks`);
  console.log(`   POST /api/announcements`);
  console.log(`   GET  /api/announcements`);
  console.log(`   GET  /api/tasks`);
});