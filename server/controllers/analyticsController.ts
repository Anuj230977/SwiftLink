import { Request, Response } from 'express';
import { db } from '../db/database';
import { AnalyticsSummary, ClickAnalytic } from '../../src/types';

export class AnalyticsController {
  /**
   * Retrieves visit history for a specific short code and compiles 
   * aggregated metrics (browsers, devices, referrers, operating systems, timeline).
   */
  static async getAnalyticsByCode(req: Request, res: Response): Promise<void> {
    try {
      const { code } = req.params;

      const shortUrl = await db.getUrlByCode(code);
      if (!shortUrl) {
        res.status(404).json({ error: `Shortened URL was not found for the requested code: ${code}` });
        return;
      }

      const clicks = await db.getClicksByCode(code);

      // Initialize metric accumulator structures
      const browserStats: Record<string, number> = {};
      const osStats: Record<string, number> = {};
      const deviceStats: Record<string, number> = {};
      const referrerStats: Record<string, number> = {};
      const clicksByDate: Record<string, number> = {};

      let lastClickedAt: string | undefined = undefined;

      // Scan through all matched visit logs
      if (clicks.length > 0) {
        // Since clicks are already ordered newest to oldest in db.getClicksByCode, the first is the latest click
        lastClickedAt = clicks[0].timestamp;

        clicks.forEach((click) => {
          // 1. Browser stats
          const browserKey = click.browser || 'Other Browser';
          browserStats[browserKey] = (browserStats[browserKey] || 0) + 1;

          // 2. OS stats
          const osKey = click.os || 'Other OS';
          osStats[osKey] = (osStats[osKey] || 0) + 1;

          // 3. Device stats
          const deviceKey = click.device || 'Desktop';
          deviceStats[deviceKey] = (deviceStats[deviceKey] || 0) + 1;

          // 4. Referrer stats
          let referrerKey = 'Direct / Email';
          if (click.referrer && click.referrer !== 'Direct') {
            try {
              if (click.referrer.startsWith('http://') || click.referrer.startsWith('https://')) {
                const hostname = new URL(click.referrer).hostname;
                // Parse out common subdomains
                referrerKey = hostname.replace('www.', '').replace('l.instagram.com', 'instagram.com').replace('lm.facebook.com', 'facebook.com').replace('t.co', 'twitter.com');
              } else {
                referrerKey = click.referrer;
              }
            } catch {
              referrerKey = click.referrer;
            }
          }
          referrerStats[referrerKey] = (referrerStats[referrerKey] || 0) + 1;

          // 5. Timeline grouping by date (YYYY-MM-DD local timezone context)
          try {
            const dateStr = click.timestamp.split('T')[0]; // "YYYY-MM-DD"
            clicksByDate[dateStr] = (clicksByDate[dateStr] || 0) + 1;
          } catch {
            // fallback
          }
        });
      }

      // Prepare response data containing original URL stats and aggregated dashboard values
      const responsePayload = {
        code: shortUrl.code,
        originalUrl: shortUrl.originalUrl,
        title: shortUrl.title,
        createdAt: shortUrl.createdAt,
        clicksCount: clicks.length, // Ensure actual counts match recorded log count
        lastClickedAt,
        browserStats,
        osStats,
        deviceStats,
        referrerStats,
        clicksByDate,
        recentClicks: clicks.slice(0, 50), // Show up to last 50 individual visit receipts
      };

      res.status(200).json(responsePayload);
    } catch (error) {
      console.error('[AnalyticsController] Error gathering analytics:', error);
      res.status(500).json({ error: 'Failed to aggregate analytics due to a server failure.' });
    }
  }

  /**
   * Quick endpoint providing simple global system statistics for general metrics layout.
   */
  static async getSystemStats(req: Request, res: Response): Promise<void> {
    try {
      const urls = await db.getUrls();
      const totalUrls = urls.length;
      const totalClicks = urls.reduce((accumulator, item) => accumulator + item.clicksCount, 0);

      res.status(200).json({
        totalUrls,
        totalClicks,
      });
    } catch (error) {
      console.error('[AnalyticsController] Error compiling global stats:', error);
      res.status(500).json({ error: 'Could not fetch system stats.' });
    }
  }
}
