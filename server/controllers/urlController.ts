import { Request, Response } from 'express';
import { db } from '../db/database';
import { generateUniqueUrlCode, isValidUrl } from '../utils/keygen';
import { ShortUrl } from '../../src/types';

export class UrlController {
  /**
   * Post a long URL and receive a shortened URL object.
   */
  static async shorten(req: Request, res: Response): Promise<void> {
    try {
      let { originalUrl, customCode, title } = req.body;

      if (!originalUrl || typeof originalUrl !== 'string') {
        res.status(400).json({ error: 'Original URL parameter is required.' });
        return;
      }

      originalUrl = originalUrl.trim();

      // Automatically prepend https:// if it looks like a standard domain without protocol
      if (!/^https?:\/\//i.test(originalUrl)) {
        originalUrl = `https://${originalUrl}`;
      }

      // Validate URL syntax
      if (!isValidUrl(originalUrl)) {
        res.status(400).json({ error: 'The provided URL is invalid. Ensure it includes a correct domain name.' });
        return;
      }

      let code = '';
      if (customCode && typeof customCode === 'string') {
        customCode = customCode.trim().replace(/[^a-zA-Z0-9-_]/g, ''); // sanitize alias
        if (customCode.length < 3 || customCode.length > 20) {
          res.status(400).json({ error: 'Custom alias must be between 3 and 20 alphanumeric characters.' });
          return;
        }

        const existingWithCode = await db.getUrlByCode(customCode);
        if (existingWithCode) {
          res.status(409).json({ error: 'This custom domain alias is already taken. Please request another.' });
          return;
        }
        code = customCode;
      } else {
        // Look up if URL already exists in database to return existing shortened asset
        const existingUrl = await db.getUrlByOriginal(originalUrl);
        if (existingUrl) {
          res.status(200).json(existingUrl);
          return;
        }
        code = await generateUniqueUrlCode();
      }

      // Generate a title based on the domain name or title input
      let linkTitle = title ? title.trim() : '';
      if (!linkTitle) {
        try {
          const urlObj = new URL(originalUrl);
          linkTitle = urlObj.hostname.replace('www.', '');
          // Capitalize first letter
          linkTitle = linkTitle.charAt(0).toUpperCase() + linkTitle.slice(1);
        } catch {
          linkTitle = 'Shortened Link';
        }
      }

      const shortUrl: ShortUrl = {
        code,
        originalUrl,
        title: linkTitle,
        createdAt: new Date().toISOString(),
        clicksCount: 0,
      };

      await db.createUrl(shortUrl);
      res.status(211).json(shortUrl); // Use 201 or custom success
    } catch (error) {
      console.error('[UrlController] Error in shorten:', error);
      res.status(500).json({ error: 'An unexpected server error occurred during shortening.' });
    }
  }

  /**
   * Retrieves a full catalog of shortened codes for the homepage list view.
   */
  static async list(req: Request, res: Response): Promise<void> {
    try {
      const urls = await db.getUrls();
      // Sort: newest first
      urls.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.status(200).json(urls);
    } catch (error) {
      console.error('[UrlController] Error in listing:', error);
      res.status(500).json({ error: 'An unexpected error occurred while retrieving keys.' });
    }
  }

  /**
   * Deletes a link and all its corresponding analytics records.
   */
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const { code } = req.params;
      const success = await db.deleteUrl(code);

      if (success) {
        res.status(200).json({ message: `Successfully deleted URL with code: ${code}` });
      } else {
        res.status(404).json({ error: 'Short URL key not found.' });
      }
    } catch (error) {
      console.error('[UrlController] Error in delete:', error);
      res.status(500).json({ error: 'An unexpected error occurred while running delete transaction.' });
    }
  }
}
