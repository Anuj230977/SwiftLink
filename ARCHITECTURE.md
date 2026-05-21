# SwiftLink System Architecture Documentation

This document explains the technical implementation of **SwiftLink**, a professional-grade, high-performance URL Shortener and Real-time Analytics platform. It details the structural layout, key program functions, architectural patterns, and database choices.

---

## 1. Core Architecture Pattern: MVC

SwiftLink is built following a clean **Model-View-Controller (MVC)** architectural pattern to ensure strict separation of concerns, high maintainability, and clean code boundaries:

*   **Model (State & Persistent Storage):** Managed under `/server/db/database.ts`. It acts as the data authority, ensuring atomicity, safety, and persistence across server restarts.
*   **View (User Interface):** A beautiful, high-fidelity single-screen React interface built with **Tailwind CSS (Slate/Indigo theme)** and **Lucide Icons** (`src/App.tsx` and layout components).
*   **Controller (API Routers & Redirection Engine):** Logic files under `/server/controllers/` that process incoming HTTP requests, run URL string sanitization, parse agency headers for analytics tracking, and invoke fast HTTP redirections.

---

## 2. Directory & Code Structure

The repository is divided into structural client and server directories:

```text
├── data/
│   └── db.json                    # File-based database file (Created on server start)
├── server/
│   ├── db/
│   │   └── database.ts            # Persistent JSON database controller
│   ├── controllers/
│   │   ├── urlController.ts       # Shortening registration & deletion router
│   │   ├── analyticsController.ts # Aggregation queries for graphing timeline metrics
│   │   └── redirectController.ts  # Redirection handler & User-Agent parsing
│   └── utils/
│       └── keygen.ts              # Custom Base62 shortcode generation & validation
├── src/
│   ├── components/
│   │   └── StatsCard.tsx          # Reusable analytics cards
│   ├── App.tsx                    # Primary React application dashboard UI
│   ├── index.css                  # Tailwinds design parameters & typography
│   ├── main.tsx                   # Client entrypoint mount
│   └── types.ts                   # Unified client & server TypeScript definitions
├── server.ts                      # Express.js entry point, middleware & route definitions
├── package.json                   # Dependency declarations & build lifecycle scripts
└── tsconfig.json                  # TS compiler rules
```

---

## 3. Detailed Component & Function Breakdown

### A. Redirection Engine (`server/controllers/redirectController.ts`)
This is the core of the utility. It intercepts requests going to shortened URLs and processes visitor tracking:
*   `handleRedirect(req, res)`:
    1.  Receives the short alphanumeric code slug (e.g. `u8X1z`).
    2.  Looks up the code in the database.
    3.  If the shortcode doesn't exist, it redirects the browser gracefully to the homepage with a friendly notification query flag.
    4.  Extracts HTTP headers: `User-Agent` (visitor client details) and `Referer` (originating website).
    5.  Performs lightweight, fast regex scanning to categorize the visitor's **Browser** (Chrome, Safari, Firefox, Edge, or Opera), **Operating System** (macOS, iOS, Windows, Android, Linux), and **Device Category** (Desktop, Mobile, Tablet).
    6.  Anonymizes/logs client IP context for security and compliance.
    7.  Launches an asynchronous database transaction to append the tracking receipt so that the visitor faces **zero latency** during redirection.
    8.  Sends an immediate **HTTP 302 (Found) redirect** response transferring them to the destination address.

### B. Analytics Aggregator (`server/controllers/analyticsController.ts`)
Converts raw log records into summary visual grids:
*   `getAnalyticsByCode(req, res)`:
    *   Finds all click records associated with a shortcode.
    *   Uses analytical grouping to divide clicks by Device Type, Browser Name, Operating System, Ref Source, and Calendar Dates.
    *   Prepares a dynamic timeline payload allowing the frontend to generate smooth, automated coordinate charts.

### C. Alphanumeric Key Generator (`server/utils/keygen.ts`)
Guarantees shortcode integrity:
*   `generateUniqueUrlCode()`: Uses secure random index mapping across a base-62 alphabet (`a-z`, `A-Z`, `0-9`) to craft highly-dense short codes.
*   Collision handling handles growth seamlessly: If high density increases overlap warnings, it automatically scales candidate length sequentially for stability.
*   `isValidUrl()`: Uses a standard URL state constructor to verify HTTP/HTTPS protocols are correct.

---

## 4. Key Technologies: What was Used & Why

| Tech Stack | What we used | Why we chose it |
| :--- | :--- | :--- |
| **Backend Framework** | **Express.js (Node.js/TypeScript)** | High-throughput performance, low overhead constraints, and compatibility with Vite middlewares. |
| **Frontend Framework** | **React 19 + TypeScript** | Enables modular code with strong compile-time types and lightning-fast state synchronization. |
| **Styling Library** | **Tailwind CSS 4** | Allows designing beautiful, highly-responsive Brutalist typography aesthetics rapidly with no custom CSS boilerplate. |
| **Database Solution** | **File-backed Persistent JSON** | Portable, zero-config persistence perfect for local installs, containers, and instant test builds without managing heavy separate cloud database plans. |
| **Build Compiler** | **esbuild & Vite 6** | Compiles server TypeScript into bundled standard-compliant production CJS inside `/dist` automatically. |

---

## 5. Transitioning to a External Production Database
Because our storage layer is fully encapsulated inside `/server/db/database.ts`, transitioning to an enterprise-grade cloud database (like **MongoDB Atlas** or **PostgreSQL**) is incredibly simple. 

Instead of changing the controllers, you only need to update the file operations inside `database.ts` with your corresponding MongoDB client calls (using Mongoose or MongoClient):

```typescript
// Example swap structure for database.ts:
import mongoose from 'mongoose';

const ShortUrlSchema = new mongoose.Schema({
  code: { type: String, unique: true },
  originalUrl: String,
  title: String,
  createdAt: Date,
  clicksCount: Number
});

// The controllers look up database.ts exactly as they do now!
```
