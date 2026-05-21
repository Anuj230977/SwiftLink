/**
 * Types & Interfaces for SwiftLink URL Shortener & Analytics Platform
 */

export interface ShortUrl {
  code: string;         // The unique alphanumeric short code
  originalUrl: string;  // The target destination URL
  title: string;        // Human-friendly title or description of the link
  createdAt: string;    // ISO timestamp of creation
  clicksCount: number;  // Cached total number of visits
}

export interface ClickAnalytic {
  id: string;          // Unique click transaction ID
  urlCode: string;     // Reference to ShortUrl.code
  timestamp: string;   // ISO timestamp of the visit
  ip: string;          // Client IP (obfuscated/anonymous for privacy)
  browser: string;     // Browser Name (e.g., Chrome, Safari, Firefox, Edge)
  os: string;          // Operating System Name (e.g., macOS, Windows, Linux, Android, iOS)
  device: string;      // Device Type (Desktop, Mobile, Tablet)
  referrer: string;    // Source webpage referrer (e.g. twitter.com, Direct, google.com)
}

export interface UrlWithStats extends ShortUrl {
  lastClickedAt?: string;
  clicks: ClickAnalytic[];
}

export interface AnalyticsSummary {
  clicksCount: number;
  lastClickedAt?: string;
  browserStats: Record<string, number>;
  osStats: Record<string, number>;
  deviceStats: Record<string, number>;
  referrerStats: Record<string, number>;
  clicksByDate: Record<string, number>; // "YYYY-MM-DD" -> count
  recentClicks: ClickAnalytic[];
}
