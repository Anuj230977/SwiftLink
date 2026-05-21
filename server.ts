import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db/database';
import { UrlController } from './server/controllers/urlController';
import { AnalyticsController } from './server/controllers/analyticsController';
import { RedirectController } from './server/controllers/redirectController';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();

  // Basic request parsing utilities
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Initialize database connection before routes mount.
  await db.initialize();
  if (db.connectionMode === 'mongo') {
    console.log('[Database] Startup complete: running in MongoDB mode.');
  } else {
    console.log('[Database] Startup complete: running in local JSON fallback mode. Set MONGODB_URI in .env to use MongoDB.');
  }

  // CORS-like header handling for local/iframe environments
  app.use((req, res, next) => {
    res.setHeader('X-Frame-Options', 'ALLOWALL'); // Enable compatibility with AI Studio preview frames
    next();
  });

  // ==========================================
  // 1. API ROUTES (Must preceed other routes)
  // ==========================================
  
  // Health diagnostics
  app.get('/api/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  // Core URL shortening endpoint
  app.post('/api/shorten', UrlController.shorten);

  // Retrieve full URL list for active workspace
  app.get('/api/urls', UrlController.list);

  // Delete a shortened link
  app.delete('/api/urls/:code', UrlController.delete);

  // Retrieve advanced stats/graphs for dashboard
  app.get('/api/analytics/:code', AnalyticsController.getAnalyticsByCode);

  // Global counts for UI decoration
  app.get('/api/stats', AnalyticsController.getSystemStats);

  // ==========================================
  // 2. REDIRECT ENGINE (Strictly alphanumeric keys, 3-20 chars)
  // ==========================================
  app.get('/:code([a-zA-Z0-9_]{3,20})', async (req: Request, res: Response, next: NextFunction) => {
    // If it's a known short code, handleRedirect will redirect.
    // If not found, it gracefully calls next() to pass to Vite static assets or the React SPA router!
    const { code } = req.params;
    try {
      const { db } = await import('./server/db/database');
      const urlRecord = await db.getUrlByCode(code);
      if (urlRecord) {
        return RedirectController.handleRedirect(req, res);
      }
      next(); // Pass control to the SPA view loader
    } catch (err) {
      console.error('[Router] Redirect check failed:', err);
      next();
    }
  });

  // ==========================================
  // 3. FRONTEND SERVING & SPA FALLBACK
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    console.log('[SwiftLink Backend] Booting in DEVELOPMENT mode. Mounting Vite...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('[SwiftLink Backend] Booting in PRODUCTION mode. Serving pre-compiled static files...');
    const distPath = path.join(process.cwd(), 'dist');
    
    // Serve static frontend compiled assets (vias /assets/...)
    app.use(express.static(distPath));
    
    // Fallback everything else to React router index.html (allowing client-side URL routing)
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind server container to port 3000
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`🚀 SwiftLink is running at: http://localhost:${PORT}`);
    console.log(`🔧 Mode: ${process.env.NODE_ENV || 'development'}`);
    console.log(`====================================================`);
  });
}

startServer().catch((error) => {
  console.error('[Critical Error] Failsafe shutdown during server start sequence:', error);
});
