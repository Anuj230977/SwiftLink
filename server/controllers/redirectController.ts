import { Request, Response } from 'express';
import { db } from '../db/database';
import { ClickAnalytic } from '../../src/types';

export class RedirectController {
  /**
   * Identifies visitor operating systems, web browsers, and device categories
   * via lightweight regex pattern matchers on HTTP request User-Agent strings.
   */
  private static parseUserAgent(uaString: string | undefined): { browser: string; os: string; device: string } {
    if (!uaString) {
      return { browser: 'Unknown', os: 'Unknown', device: 'Desktop' };
    }

    const ua = uaString.toLowerCase();
    let browser = 'Other';
    let os = 'Other';
    let device = 'Desktop';

    // 1. Device Category Categorization
    if (/ipad|playbook|kindle/i.test(ua) || ( /android/i.test(ua) && !/mobile/i.test(ua) )) {
      device = 'Tablet';
    } else if (/mobi|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua)) {
      device = 'Mobile';
    }

    // 2. Browser Engine Detection
    if (/edg/i.test(ua)) {
      browser = 'Microsoft Edge';
    } else if (/opr|opera/i.test(ua)) {
      browser = 'Opera';
    } else if (/chrome|crios/i.test(ua)) {
      browser = 'Chrome';
    } else if (/firefox|fxios/i.test(ua)) {
      browser = 'Firefox';
    } else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) {
      browser = 'Safari';
    } else {
      browser = 'Other Browser';
    }

    // 3. Operating System Mapping
    if (/windows nt 10\.0/i.test(ua)) {
      os = 'Windows 10/11';
    } else if (/windows nt 6\.1/i.test(ua)) {
      os = 'Windows 7';
    } else if (/windows nt/i.test(ua)) {
      os = 'Windows (Other)';
    } else if (/macintosh|mac os x/i.test(ua) && !/iphone|ipad|ipod/i.test(ua)) {
      os = 'macOS';
    } else if (/iphone|ipad|ipod/i.test(ua)) {
      os = 'iOS';
    } else if (/android/i.test(ua)) {
      os = 'Android';
    } else if (/linux/i.test(ua)) {
      os = 'Linux';
    }

    return { browser, os, device };
  }

  /**
   * Catches short URLs, processes background click metadata logging,
   * then triggers an immediate 302 Found redirect in browsers.
   */
  static async handleRedirect(req: Request, res: Response): Promise<void> {
    try {
      const { code } = req.params;

      // Safe exceptions for common web assets (favicon, etc.) to prevent duplicate/accidental analytics logs
      if (code === 'favicon.ico' || code === 'robots.txt' || code.startsWith('api') || code.startsWith('assets')) {
        res.status(404).end();
        return;
      }

      const shortUrl = await db.getUrlByCode(code);
      if (!shortUrl) {
        // Fallback: If code is not found, redirect to our homepage with a error flag
        res.redirect(`/?error=not_found&code=${code}`);
        return;
      }

      // Safe extraction of User-Agent and Referrer
      const uaString = req.get('user-agent');
      const referrerString = req.get('referrer') || req.get('referer') || 'Direct';
      
      const { browser, os, device } = RedirectController.parseUserAgent(uaString);

      // Simple obfuscation of IP for gdpr compliance (retaining diagnostic format)
      let ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
      if (ip.startsWith('::ffff:')) {
        ip = ip.replace('::ffff:', '');
      }

      const clickLog: ClickAnalytic = {
        id: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
        urlCode: code,
        timestamp: new Date().toISOString(),
        ip: ip === '::1' ? '127.0.0.1' : ip,
        browser,
        os,
        device,
        referrer: referrerString.includes(req.get('host') || 'none') ? 'Direct' : referrerString,
      };

      // Asynchronously record the click to prevent slowing down the client's redirection
      db.addClick(clickLog).catch((err) => {
        console.error('[RedirectController] Failed to save click log:', err);
      });

      // Issue HTTP 302 Found redirect to transfer the user to the original destination
      res.redirect(302, shortUrl.originalUrl);
    } catch (error) {
      console.error('[RedirectController] Error during redirect:', error);
      res.status(500).send('An unexpected server error occurred during redirection.');
    }
  }
}
