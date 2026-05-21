import fs from 'fs';
import path from 'path';
import { MongoClient, Collection } from 'mongodb';
import { ShortUrl, ClickAnalytic } from '../../src/types';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

interface DatabaseSchema {
  urls: ShortUrl[];
  clicks: ClickAnalytic[];
}

class Database {
  private schema: DatabaseSchema = { urls: [], clicks: [] };
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  
  // MongoDB Connection Properties
  private mongoClient: MongoClient | null = null;
  private isMongoConnected = false;
  private urlsCollection: Collection<ShortUrl> | null = null;
  private clicksCollection: Collection<ClickAnalytic> | null = null;
  private isFileFallback = false;

  public get connectionMode(): 'mongo' | 'local' {
    return this.isMongoConnected ? 'mongo' : 'local';
  }

  constructor() {
    // Initialization is deferred until first DB operation.
  }

  /**
   * Initializes the database, establishing connection either to MongoDB Atlas
   * or falling back to the local file-backed DB schema.
   */
  private async init() {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const mongoUri = process.env.MONGODB_URI;
      if (!mongoUri) {
        console.log('[Database] MONGODB_URI is not configured. Falling back to local JSON storage.');
        this.isFileFallback = true;
      }
      if (mongoUri) {
        try {
          console.log('[Database] Connecting to MongoDB Atlas...');
          this.mongoClient = new MongoClient(mongoUri);
          await this.mongoClient.connect();
          
          const dbName = process.env.MONGODB_DB_NAME || 'swiftlink';
          const mongoDb = this.mongoClient.db(dbName);
          
          this.urlsCollection = mongoDb.collection<ShortUrl>('urls');
          this.clicksCollection = mongoDb.collection<ClickAnalytic>('clicks');
          
          // Ensure index for performance
          await this.urlsCollection.createIndex({ code: 1 }, { unique: true });
          await this.clicksCollection.createIndex({ urlCode: 1 });
          
          this.isMongoConnected = true;
          this.initialized = true;
          console.log('[Database] Successfully connected to MongoDB Atlas! Layer is active.');
          return;
        } catch (err) {
          console.error('[Database] Failed to connect to MongoDB Atlas. Falling back to local JSON storage.', err);
          this.isFileFallback = true;
        }
      }

      // Local JS File-fallback
      try {
        if (!this.isFileFallback) {
          console.log('[Database] Using local JSON fallback because MongoDB was not available.');
          this.isFileFallback = true;
        }
        if (!fs.existsSync(DB_DIR)) {
          fs.mkdirSync(DB_DIR, { recursive: true });
        }

        if (fs.existsSync(DB_FILE)) {
          const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
          try {
            this.schema = JSON.parse(fileContent);
            if (!this.schema.urls) this.schema.urls = [];
            if (!this.schema.clicks) this.schema.clicks = [];
          } catch (parseError) {
            console.error('[Database] JSON corrupted. Rebuilding...', parseError);
            this.saveToDisk();
          }
        } else {
          console.log('[Database] File not found. Initializing new local database...');
          this.saveToDisk();
        }
        this.initialized = true;
      } catch (error) {
        console.error('[Database] Failed to initialize local database:', error);
      }
    })();

    return this.initPromise;
  }

  /**
   * Commits the schema to the local file system atomically.
   */
  private saveToDisk() {
    if (this.isMongoConnected) return; // Not needed for MongoDB
    try {
      const dbContent = JSON.stringify(this.schema, null, 2);
      const tempFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempFile, dbContent, 'utf-8');
      fs.renameSync(tempFile, DB_FILE);
    } catch (error) {
      console.error('[Database] Disk write error:', error);
    }
  }

  /**
   * Returns all stored URLs.
   */
  public async initialize(): Promise<void> {
    await this.init();
  }

  public async getUrls(): Promise<ShortUrl[]> {
    await this.init();
    if (this.isMongoConnected && this.urlsCollection) {
      try {
        const docs = await this.urlsCollection.find().toArray();
        return docs.map((doc) => {
          const { _id, ...shortUrl } = doc as any;
          return shortUrl;
        });
      } catch (err) {
        console.error('[Database] MongoDB getUrls query failed:', err);
      }
    }
    return [...this.schema.urls];
  }

  /**
   * Finds a URL by its short alphanumeric code.
   */
  public async getUrlByCode(code: string): Promise<ShortUrl | null> {
    await this.init();
    if (this.isMongoConnected && this.urlsCollection) {
      try {
        const doc = await this.urlsCollection.findOne({ code });
        if (doc) {
          const { _id, ...shortUrl } = doc as any;
          return shortUrl;
        }
        return null;
      } catch (err) {
        console.error('[Database] MongoDB getUrlByCode query failed:', err);
      }
    }
    const url = this.schema.urls.find((u) => u.code === code);
    return url ? { ...url } : null;
  }

  /**
   * Finds a URL by its full destination address.
   */
  public async getUrlByOriginal(originalUrl: string): Promise<ShortUrl | null> {
    await this.init();
    if (this.isMongoConnected && this.urlsCollection) {
      try {
        const doc = await this.urlsCollection.findOne({
          originalUrl: { $regex: new RegExp('^' + this.escapeRegex(originalUrl) + '$', 'i') }
        });
        if (doc) {
          const { _id, ...shortUrl } = doc as any;
          return shortUrl;
        }
        return null;
      } catch (err) {
        console.error('[Database] MongoDB getUrlByOriginal query failed:', err);
      }
    }
    const url = this.schema.urls.find(
      (u) => u.originalUrl.toLowerCase() === originalUrl.toLowerCase()
    );
    return url ? { ...url } : null;
  }

  /**
   * Registers a new short URL.
   */
  public async createUrl(url: ShortUrl): Promise<void> {
    await this.init();
    if (this.isMongoConnected && this.urlsCollection) {
      try {
        await this.urlsCollection.updateOne(
          { code: url.code },
          { $set: url },
          { upsert: true }
        );
        return;
      } catch (err) {
        console.error('[Database] MongoDB createUrl failed:', err);
      }
    }
    
    // Fallback: local
    const existing = this.schema.urls.findIndex((u) => u.code === url.code);
    if (existing !== -1) {
      this.schema.urls[existing] = url;
    } else {
      this.schema.urls.push(url);
    }
    this.saveToDisk();
  }

  /**
   * Appends an individual click analytics log and increments the cached clicks count of the short code.
   */
  public async addClick(click: ClickAnalytic): Promise<void> {
    await this.init();
    if (this.isMongoConnected && this.clicksCollection && this.urlsCollection) {
      try {
        await this.clicksCollection.insertOne(click);
        await this.urlsCollection.updateOne(
          { code: click.urlCode },
          { $inc: { clicksCount: 1 } }
        );
        return;
      } catch (err) {
        console.error('[Database] MongoDB addClick failed:', err);
      }
    }

    // Fallback: local
    this.schema.clicks.push(click);
    const urlIndex = this.schema.urls.findIndex((u) => u.code === click.urlCode);
    if (urlIndex !== -1) {
      this.schema.urls[urlIndex].clicksCount += 1;
    }
    this.saveToDisk();
  }

  /**
   * Retrieves all analytics clicks registered on a specific short code.
   */
  public async getClicksByCode(code: string): Promise<ClickAnalytic[]> {
    await this.init();
    if (this.isMongoConnected && this.clicksCollection) {
      try {
        const docs = await this.clicksCollection
          .find({ urlCode: code })
          .sort({ timestamp: -1 })
          .toArray();
        return docs.map((doc) => {
          const { _id, ...click } = doc as any;
          return click;
        });
      } catch (err) {
        console.error('[Database] MongoDB getClicksByCode query failed:', err);
      }
    }

    return this.schema.clicks
      .filter((c) => c.urlCode === code)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Deletes a short URL and all its corresponding analytics.
   */
  public async deleteUrl(code: string): Promise<boolean> {
    await this.init();
    if (this.isMongoConnected && this.urlsCollection && this.clicksCollection) {
      try {
        const res = await this.urlsCollection.deleteOne({ code });
        await this.clicksCollection.deleteMany({ urlCode: code });
        return (res.deletedCount ?? 0) > 0;
      } catch (err) {
        console.error('[Database] MongoDB deleteUrl failed:', err);
      }
    }

    // Fallback: local
    const initialUrlCount = this.schema.urls.length;
    this.schema.urls = this.schema.urls.filter((u) => u.code !== code);
    this.schema.clicks = this.schema.clicks.filter((c) => c.urlCode !== code);
    
    if (this.schema.urls.length < initialUrlCount) {
      this.saveToDisk();
      return true;
    }
    return false;
  }

  // Helper utility for safe regex escaping
  private escapeRegex(string: string): string {
    return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
  }
}

export const db = new Database();
