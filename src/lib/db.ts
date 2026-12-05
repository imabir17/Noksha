import Database from "better-sqlite3";
import fs from "fs";
import os from "os";
import path from "path";
import { DropStatus, NokshaProduct, PillarId, ProductStatus } from "@/data/nokshaData";
import { hashPassword, SessionUser, StaffRole } from "./auth";
import {
  downloadDbFromSupabaseSync,
  fetchRemoteDbFromSupabase,
  getSupabaseConfig,
  uploadDbBufferToSupabase,
} from "./supabase";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

function resolveDataDir(): string {
  if (IS_SERVERLESS) {
    return path.join(os.tmpdir(), "noksha-data");
  }
  return path.join(process.cwd(), "data");
}

function openSqliteDb(): Database.Database {
  const primaryDir = resolveDataDir();
  try {
    if (!fs.existsSync(primaryDir)) {
      fs.mkdirSync(primaryDir, { recursive: true });
    }
    const dbFile = path.join(primaryDir, "noksha.db");
    if (!fs.existsSync(dbFile)) {
      downloadDbFromSupabaseSync(dbFile);
    }
    global.__nokshaDbPath = dbFile;
    return new Database(dbFile);
  } catch {
    const fallbackDir = path.join(os.tmpdir(), "noksha-data");
    if (!fs.existsSync(fallbackDir)) {
      fs.mkdirSync(fallbackDir, { recursive: true });
    }
    const fallbackFile = path.join(fallbackDir, "noksha.db");
    if (!fs.existsSync(fallbackFile)) {
      downloadDbFromSupabaseSync(fallbackFile);
    }
    global.__nokshaDbPath = fallbackFile;
    return new Database(fallbackFile);
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __nokshaDb: Database.Database | undefined;
  // eslint-disable-next-line no-var
  var __nokshaDbVer: number | undefined;
  // eslint-disable-next-line no-var
  var __nokshaDbPath: string | undefined;
  // eslint-disable-next-line no-var
  var __nokshaDbEtag: string | undefined;
  // eslint-disable-next-line no-var
  var __nokshaDbCheckedAt: number | undefined;
}

const DB_SCHEMA_VERSION = 12;

export function getDb(): Database.Database {
  if (global.__nokshaDb) {
    if (global.__nokshaDbVer !== DB_SCHEMA_VERSION) {
      initSchema(global.__nokshaDb);
      seedIfNeeded(global.__nokshaDb);
      global.__nokshaDbVer = DB_SCHEMA_VERSION;
    }
    return global.__nokshaDb;
  }
  const db = openSqliteDb();
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  seedIfNeeded(db);
  global.__nokshaDb = db;
  global.__nokshaDbVer = DB_SCHEMA_VERSION;
  return db;
}

/**
 * On serverless hosts (Vercel), pulls the latest `noksha.db` from Supabase Storage
 * whenever another container has uploaded a newer ETag.
 * - `forceBeforeWrite = true`: always verifies ETag before mutating so concurrent warm
 *   containers never overwrite each other's orders or catalog updates.
 * - `forceBeforeWrite = false`: checks at most once every 1.5s per container for fast reads.
 */
export async function ensureFreshDb(forceBeforeWrite = false): Promise<Database.Database> {
  if (!IS_SERVERLESS || !getSupabaseConfig().enabled) {
    return getDb();
  }

  const now = Date.now();
  if (
    !forceBeforeWrite &&
    global.__nokshaDb &&
    global.__nokshaDbCheckedAt &&
    now - global.__nokshaDbCheckedAt < 1500
  ) {
    return getDb();
  }

  const remote = await fetchRemoteDbFromSupabase(global.__nokshaDbEtag);
  global.__nokshaDbCheckedAt = Date.now();

  if (remote.status === "not_modified") {
    if (remote.etag) global.__nokshaDbEtag = remote.etag;
    return getDb();
  }

  if (remote.status === "updated") {
    try {
      if (global.__nokshaDb) {
        try {
          global.__nokshaDb.close();
        } catch {
          // ignore close error
        }
        global.__nokshaDb = undefined;
      }
      const targetDir = resolveDataDir();
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      const dbFile = global.__nokshaDbPath || path.join(targetDir, "noksha.db");
      for (const suffix of ["-wal", "-shm"]) {
        try {
          if (fs.existsSync(dbFile + suffix)) fs.unlinkSync(dbFile + suffix);
        } catch {
          // ignore
        }
      }
      fs.writeFileSync(dbFile, remote.buffer);
      global.__nokshaDbEtag = remote.etag;
    } catch (err) {
      console.error("Failed to refresh local SQLite snapshot from Supabase:", err);
    }
  }

  return getDb();
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS staff_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'support',
      active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES staff_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL,
      name TEXT NOT NULL,
      bengali_name TEXT NOT NULL,
      category TEXT NOT NULL,
      price_bdt INTEGER NOT NULL,
      original_price_bdt INTEGER,
      cost_bdt INTEGER NOT NULL DEFAULT 0,
      stock_qty INTEGER NOT NULL DEFAULT 5,
      low_stock_threshold INTEGER NOT NULL DEFAULT 2,
      status TEXT NOT NULL DEFAULT 'ready',
      status_label TEXT NOT NULL DEFAULT 'Available',
      region TEXT NOT NULL DEFAULT 'Bangladesh',
      artisan_hours INTEGER NOT NULL DEFAULT 40,
      artisan_hours_label TEXT NOT NULL DEFAULT '40 Hours Handcrafted',
      materials TEXT NOT NULL DEFAULT '',
      dimensions TEXT NOT NULL DEFAULT '',
      story TEXT NOT NULL DEFAULT '',
      care TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      accent_color TEXT NOT NULL DEFAULT '#B08A4F',
      colors_json TEXT NOT NULL DEFAULT '[]',
      views_count INTEGER NOT NULL DEFAULT 0,
      add_to_bag_count INTEGER NOT NULL DEFAULT 0,
      orders_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      code TEXT PRIMARY KEY,
      discount_type TEXT NOT NULL DEFAULT 'percent',
      discount_value REAL NOT NULL,
      min_order_bdt INTEGER NOT NULL DEFAULT 0,
      max_uses INTEGER NOT NULL DEFAULT 0,
      used_count INTEGER NOT NULL DEFAULT 0,
      label TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL,
      address TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      trx_id TEXT NOT NULL DEFAULT '',
      gift_note TEXT NOT NULL DEFAULT '',
      promo_code TEXT NOT NULL DEFAULT '',
      subtotal_bdt INTEGER NOT NULL,
      discount_bdt INTEGER NOT NULL DEFAULT 0,
      delivery_bdt INTEGER NOT NULL DEFAULT 0,
      total_bdt INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      courier_name TEXT NOT NULL DEFAULT '',
      tracking_code TEXT NOT NULL DEFAULT '',
      internal_notes TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL,
      timeline_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_notes (
      phone TEXT PRIMARY KEY,
      tags TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      vip INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      product_id TEXT NOT NULL DEFAULT '',
      product_name TEXT NOT NULL DEFAULT '',
      courtesy_code TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS abandoned_checkouts (
      session_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL DEFAULT '',
      customer_name TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL DEFAULT 'Dhaka',
      address TEXT NOT NULL DEFAULT '',
      last_step TEXT NOT NULL DEFAULT 'bag_opened',
      items_json TEXT NOT NULL DEFAULT '[]',
      subtotal_bdt INTEGER NOT NULL DEFAULT 0,
      recovered INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      path TEXT NOT NULL DEFAULT '/',
      product_id TEXT NOT NULL DEFAULT '',
      step TEXT NOT NULL DEFAULT '',
      referrer TEXT NOT NULL DEFAULT 'Direct',
      device TEXT NOT NULL DEFAULT 'desktop',
      duration_ms INTEGER NOT NULL DEFAULT 0,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      user_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      drop_number TEXT NOT NULL DEFAULT 'Drop 01',
      drop_status TEXT NOT NULL DEFAULT 'live',
      release_date TEXT NOT NULL DEFAULT 'Live Now',
      short_name TEXT NOT NULL,
      title TEXT NOT NULL,
      bengali_title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      story TEXT NOT NULL,
      craft_metric TEXT NOT NULL DEFAULT 'Designed in Bangladesh',
      price_range TEXT NOT NULL DEFAULT '৳ 4,500+',
      hero_image TEXT NOT NULL,
      banner_image TEXT NOT NULL,
      accent_hex TEXT NOT NULL DEFAULT '#B08A4F',
      exclusivity TEXT NOT NULL DEFAULT 'one_of_one',
      sort_order INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      short_name TEXT NOT NULL,
      name TEXT NOT NULL,
      bengali_name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      hero_image TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
  `);

  // Safe column migrations for existing noksha.db
  const ensureCol = (table: string, col: string, def: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  };
  ensureCol("collections", "drop_number", "TEXT NOT NULL DEFAULT 'Drop 01'");
  ensureCol("collections", "drop_status", "TEXT NOT NULL DEFAULT 'live'");
  ensureCol("collections", "release_date", "TEXT NOT NULL DEFAULT 'Live Now'");
  ensureCol("categories", "description", "TEXT NOT NULL DEFAULT ''");
  ensureCol("categories", "hero_image", "TEXT NOT NULL DEFAULT ''");
  ensureCol("products", "collection_id", "TEXT NOT NULL DEFAULT ''");
  ensureCol("products", "acquired_by", "TEXT NOT NULL DEFAULT ''");
  ensureCol("orders", "cancellation_requested", "INTEGER NOT NULL DEFAULT 0");
  ensureCol("orders", "cancellation_reason", "TEXT NOT NULL DEFAULT ''");
}

function seedIfNeeded(db: Database.Database) {
  const now = new Date().toISOString();

  // 1. Ensure primary Owner account exists (supports env bootstrap, no demo staff accounts)
  const userCount = (db.prepare("SELECT COUNT(*) as c FROM staff_users").get() as { c: number }).c;
  if (userCount === 0) {
    const initialName = (process.env.ADMIN_INITIAL_NAME || "Sheikh Abir").trim();
    const initialEmail = (process.env.ADMIN_INITIAL_EMAIL || "sheikhabirrahaman@gmail.com").trim().toLowerCase();
    const initialPassword = process.env.ADMIN_INITIAL_PASSWORD || "NokshaOwner2026!";
    db.prepare(`
      INSERT INTO staff_users (name, email, password_hash, role, active, created_at)
      VALUES (?, ?, ?, 'owner', 1, ?)
    `).run(initialName, initialEmail, hashPassword(initialPassword), now);
  } else {
    // Migrate default owner@noksha.bd email to sheikhabirrahaman@gmail.com if not already claimed
    const hasNewOwnerEmail = db
      .prepare("SELECT id FROM staff_users WHERE lower(email) = 'sheikhabirrahaman@gmail.com'")
      .get();
    if (!hasNewOwnerEmail) {
      db.prepare(
        "UPDATE staff_users SET email = 'sheikhabirrahaman@gmail.com', name = CASE WHEN name = 'Sheikh Abir (Owner)' THEN 'Sheikh Abir' ELSE name END WHERE lower(email) = 'owner@noksha.bd'"
      ).run();
    }
  }

  // 2. Seed site content defaults (brand copy & delivery rates only)
  const contentCount = (db.prepare("SELECT COUNT(*) as c FROM site_content").get() as { c: number }).c;
  if (contentCount === 0) {
    const defaults: Record<string, string> = {
      announcement_enabled: "false",
      announcement_text: "Complimentary delivery on orders over ৳ 8,000 · Gift-ready packaging",
      hero_eyebrow: "Home Decor & Lifestyle",
      hero_title_line1: "Thoughtful objects for",
      hero_title_line2: "your everyday lifestyle.",
      hero_bengali: "নকশা",
      manifesto_eyebrow: "নকশা — Home Decor & Everyday Lifestyle",
      manifesto_body:
        "Noksha is a home decor and lifestyle house shaped for your everyday living — bringing warm ambient light, storied textiles, and timeless objects into modern spaces, proudly rooted in Bangladeshi heritage and craft.",
      footer_tagline_bengali: "নকশা",
      footer_copyright: "© 2026 Noksha · Home Decor & Everyday Lifestyle",
      whatsapp_number: "8801973673217",
      merchant_number: "01700-665742",
      support_email: "hello@itsnoksha.com",
      free_delivery_threshold: "8000",
      delivery_dhaka: "120",
      delivery_outside: "200",
      demo_cleared: "true",
      demo_catalog_removed: "true",
      admin_fresh_slate_v1: "true",
    };
    const insertContent = db.prepare("INSERT INTO site_content (key, value, updated_at) VALUES (?, ?, ?)");
    for (const [k, v] of Object.entries(defaults)) {
      insertContent.run(k, v, now);
    }
  } else {
    db.prepare(
      "UPDATE site_content SET value = '8801973673217', updated_at = ? WHERE key = 'whatsapp_number' AND value = '8801700665742'"
    ).run(now);

    const brandMigrations: [string, string, string][] = [
      ["hero_eyebrow", "The Inaugural Collection", "Home Decor & Lifestyle"],
      ["hero_title_line1", "Heirlooms for the", "Thoughtful objects for"],
      ["hero_title_line2", "Bengali home.", "your everyday lifestyle."],
      ["hero_bengali", "আলো, সুতো ও কাঠের কাব্য", "নকশা"],
      ["manifesto_eyebrow", "নকশা — meaning “design, pattern”", "নকশা — Home Decor & Everyday Lifestyle"],
      [
        "manifesto_body",
        "We began with three objects every Bengali home has always held dear — a lamp for the evening, a kantha for rest, and a carved box for what we cannot bear to lose. Each is made slowly, by hand, by Bangladeshi Artisans.",
        "Noksha is a home decor and lifestyle house shaped for your everyday living — bringing warm ambient light, storied textiles, and timeless objects into modern spaces, proudly rooted in Bangladeshi heritage and craft.",
      ],
      ["footer_tagline_bengali", "নকশা — বাংলার হাতের কাজ", "নকশা"],
      ["footer_copyright", "© 2026 Noksha · Handcrafted in Bangladesh", "© 2026 Noksha · Home Decor & Everyday Lifestyle"],
      [
        "announcement_text",
        "Complimentary kora muslin wrapping on orders over ৳ 8,000",
        "Complimentary delivery on orders over ৳ 8,000 · Gift-ready packaging",
      ],
      [
        "announcement_text",
        "Complimentary delivery on orders over ৳ 8,000 · Gift-ready studio packaging",
        "Complimentary delivery on orders over ৳ 8,000 · Gift-ready packaging",
      ],
      ["tenet_3_title", "Wrapped to keep", "Packed to keep or gift"],
      ["tenet_3_title", "Wrapped to keep or gift", "Packed to keep or gift"],
      [
        "tenet_3_body",
        "Each piece leaves our Dhaka studio wrapped in unbleached kora muslin with dried marigold.",
        "Every order is carefully packed and arrives gift-ready — thoughtful from our hands to your home.",
      ],
      [
        "tenet_3_body",
        "Every order leaves our Dhaka studio wrapped in unbleached kora muslin with dried marigold.",
        "Every order is carefully packed and arrives gift-ready — thoughtful from our hands to your home.",
      ],
      [
        "tenet_3_body",
        "Every order leaves our Dhaka studio wrapped in unbleached kora muslin with dried marigold — thoughtful from our hands to your home.",
        "Every order is carefully packed and arrives gift-ready — thoughtful from our hands to your home.",
      ],
      [
        "tenet_3_body",
        "Every order leaves our Dhaka studio carefully packed and gift-ready — thoughtful from our hands to your home.",
        "Every order is carefully packed and arrives gift-ready — thoughtful from our hands to your home.",
      ],
      ["footer_atelier_title", "Online Atelier", "Online Store"],
      ["footer_atelier_title", "Noksha Studio", "Online Store"],
      [
        "footer_atelier_lines",
        "Dhaka, Bangladesh\nDispatched nationwide\nSat – Thu, 11 AM – 7 PM",
        "100% Online · Bangladesh\nNationwide home delivery\nOrder online anytime",
      ],
      ["support_email", "atelier@noksha.bd", "hello@itsnoksha.com"],
    ];
    const updateIfLegacy = db.prepare(
      "UPDATE site_content SET value = ?, updated_at = ? WHERE key = ? AND value = ?"
    );
    for (const [key, oldVal, newVal] of brandMigrations) {
      updateIfLegacy.run(newVal, now, key, oldVal);
    }
  }

  // 3. One-time fresh-slate purge of all legacy demo/test records across catalog & admin tables
  const freshSlateRow = db
    .prepare("SELECT value FROM site_content WHERE key = 'admin_fresh_slate_v1'")
    .get() as { value: string } | undefined;

  if (freshSlateRow?.value !== "true") {
    const purgeAllDemoTx = db.transaction(() => {
      db.prepare(
        `DELETE FROM products WHERE id IN (
          'alo-jamdani-pendant', 'alo-terracotta-jali', 'alo-veranda-chandelier',
          'kantha-alta-padma', 'kantha-mayur-emerald', 'kantha-tussar-bridal',
          'box-teak-brass', 'box-rosewood-alpona', 'box-kadam-sindoor',
          'kantha-kora-everyday'
        )`
      ).run();
      db.prepare(
        `DELETE FROM categories WHERE id IN ('light-shades', 'nakshi-kantha', 'jewelry-boxes')`
      ).run();
      db.prepare(
        `DELETE FROM collections WHERE id IN ('drop-01', 'drop-02', 'drop-03')`
      ).run();
      db.prepare("DELETE FROM orders").run();
      db.prepare("DELETE FROM customer_notes").run();
      db.prepare("DELETE FROM leads").run();
      db.prepare("DELETE FROM abandoned_checkouts").run();
      db.prepare("DELETE FROM analytics_events").run();
      db.prepare("DELETE FROM audit_logs").run();
      db.prepare(
        "DELETE FROM promo_codes WHERE code IN ('SHUVO10', 'FOUNDER15', 'DHAKA500')"
      ).run();
      db.prepare(
        "DELETE FROM sessions WHERE user_id IN (SELECT id FROM staff_users WHERE email IN ('manager@noksha.bd', 'support@noksha.bd'))"
      ).run();
      db.prepare(
        "DELETE FROM staff_users WHERE email IN ('manager@noksha.bd', 'support@noksha.bd')"
      ).run();
      db.prepare(
        "UPDATE staff_users SET name = 'Sheikh Abir' WHERE email = 'owner@noksha.bd' AND name = 'Sheikh Abir (Owner)'"
      ).run();
      const upsertFlag = db.prepare(
        `INSERT INTO site_content (key, value, updated_at) VALUES (?, 'true', ?)
         ON CONFLICT(key) DO UPDATE SET value = 'true', updated_at = excluded.updated_at`
      );
      upsertFlag.run("demo_cleared", now);
      upsertFlag.run("demo_catalog_removed", now);
      upsertFlag.run("admin_fresh_slate_v1", now);
    });
    purgeAllDemoTx();
  }
}

/* ───────────────────────── Query & Mutation Helpers ───────────────────────── */

export interface DbProduct extends NokshaProduct {
  sku: string;
  costBDT: number;
  stockQty: number;
  lowStockThreshold: number;
  gallery: string[];
  viewsCount: number;
  addToBagCount: number;
  ordersCount: number;
  updatedAt: string;
}

interface RawProductRow {
  id: string;
  sku: string;
  name: string;
  bengali_name: string;
  category: PillarId;
  price_bdt: number;
  original_price_bdt: number | null;
  cost_bdt: number;
  stock_qty: number;
  low_stock_threshold: number;
  status: ProductStatus;
  status_label: string;
  region: string;
  artisan_hours: number;
  artisan_hours_label: string;
  materials: string;
  dimensions: string;
  story: string;
  care: string;
  image: string;
  gallery_json: string;
  accent_color: string;
  colors_json: string;
  views_count: number;
  add_to_bag_count: number;
  orders_count: number;
  collection_id?: string;
  acquired_by?: string;
  col_title?: string | null;
  col_drop_number?: string | null;
  col_drop_status?: string | null;
  updated_at: string;
}

function mapProductRow(r: RawProductRow): DbProduct {
  let colors = [{ name: "Signature", hex: "#B08A4F" }];
  let gallery = [r.image];
  try {
    const parsedColors = JSON.parse(r.colors_json);
    if (Array.isArray(parsedColors) && parsedColors.length > 0) colors = parsedColors;
  } catch {
    // fallback
  }
  try {
    const parsedGallery = JSON.parse(r.gallery_json);
    if (Array.isArray(parsedGallery) && parsedGallery.length > 0) gallery = parsedGallery;
  } catch {
    // fallback
  }
  const collectionId = r.collection_id || "";
  return {
    id: r.id,
    sku: r.sku,
    name: r.name,
    bengaliName: r.bengali_name,
    category: r.category,
    priceBDT: r.price_bdt,
    originalPriceBDT: r.original_price_bdt ?? undefined,
    costBDT: r.cost_bdt,
    stockQty: r.stock_qty,
    lowStockThreshold: r.low_stock_threshold,
    status: r.status,
    statusLabel: r.status_label,
    region: r.region,
    artisanHours: r.artisan_hours,
    artisanHoursLabel: r.artisan_hours_label,
    materials: r.materials,
    dimensions: r.dimensions,
    story: r.story,
    care: r.care,
    image: r.image,
    gallery,
    accentColor: r.accent_color,
    colors,
    viewsCount: r.views_count,
    addToBagCount: r.add_to_bag_count,
    ordersCount: r.orders_count,
    collectionId,
    collectionName: r.col_title || "",
    dropNumber: r.col_drop_number || "",
    dropStatus: (r.col_drop_status as DropStatus) || undefined,
    acquiredBy: r.acquired_by || "",
    updatedAt: r.updated_at,
  };
}

export function getAllProducts(includeHidden = false): DbProduct[] {
  const db = getDb();
  const sql = `
    SELECT p.*,
           c.title as col_title,
           c.drop_number as col_drop_number,
           c.drop_status as col_drop_status
    FROM products p
    LEFT JOIN collections c ON p.collection_id != '' AND p.collection_id = c.id
    ${includeHidden ? "" : "WHERE p.status != 'hidden'"}
    ORDER BY CASE WHEN p.collection_id != '' THEN 0 ELSE 1 END, p.category ASC, p.price_bdt ASC
  `;
  const rows = db.prepare(sql).all() as RawProductRow[];
  return rows.map(mapProductRow);
}

export function getProductById(id: string): DbProduct | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*,
              c.title as col_title,
              c.drop_number as col_drop_number,
              c.drop_status as col_drop_status
       FROM products p
       LEFT JOIN collections c ON p.collection_id != '' AND p.collection_id = c.id
       WHERE p.id = ?`
    )
    .get(id) as RawProductRow | undefined;
  return row ? mapProductRow(row) : null;
}

export function getSiteContentMap(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM site_content").all() as { key: string; value: string }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export interface DbPromoCode {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderBDT: number;
  maxUses: number;
  usedCount: number;
  label: string;
  active: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export function getAllPromoCodes(onlyActive = false): DbPromoCode[] {
  const db = getDb();
  const rows = db
    .prepare(onlyActive ? "SELECT * FROM promo_codes WHERE active = 1 ORDER BY created_at DESC" : "SELECT * FROM promo_codes ORDER BY created_at DESC")
    .all() as {
    code: string;
    discount_type: "percent" | "fixed";
    discount_value: number;
    min_order_bdt: number;
    max_uses: number;
    used_count: number;
    label: string;
    active: number;
    expires_at: string | null;
    created_at: string;
  }[];
  return rows.map((r) => ({
    code: r.code,
    discountType: r.discount_type,
    discountValue: r.discount_value,
    minOrderBDT: r.min_order_bdt,
    maxUses: r.max_uses,
    usedCount: r.used_count,
    label: r.label,
    active: Boolean(r.active),
    expiresAt: r.expires_at,
    createdAt: r.created_at,
  }));
}

export function getSessionUser(token: string | null): SessionUser | null {
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, s.expires_at
       FROM sessions s
       JOIN staff_users u ON u.id = s.user_id
       WHERE s.token = ? AND u.active = 1`
    )
    .get(token) as { id: number; name: string; email: string; role: StaffRole; expires_at: string } | undefined;
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export async function syncDbToSupabase(): Promise<boolean> {
  if (!getSupabaseConfig().enabled) return false;
  try {
    const db = getDb();
    try {
      db.pragma("wal_checkpoint(TRUNCATE)");
    } catch {
      // ignore
    }
    const serialized = db.serialize();
    const res = await uploadDbBufferToSupabase(Buffer.from(serialized));
    if (res.ok) {
      global.__nokshaDbCheckedAt = Date.now();
      if (res.etag) {
        global.__nokshaDbEtag = res.etag;
      }
    }
    return res.ok;
  } catch (err) {
    console.error("syncDbToSupabase failed:", err);
    return false;
  }
}

export function clearDemoData(includeCatalog = false) {
  const db = getDb();
  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM orders").run();
    db.prepare("DELETE FROM customer_notes").run();
    db.prepare("DELETE FROM leads").run();
    db.prepare("DELETE FROM abandoned_checkouts").run();
    db.prepare("DELETE FROM analytics_events").run();
    db.prepare(
      "UPDATE products SET views_count = 0, add_to_bag_count = 0, orders_count = 0, acquired_by = '', updated_at = ?"
    ).run(now);
    db.prepare(
      "UPDATE products SET status = 'ready', status_label = 'One of One', stock_qty = 1 WHERE collection_id != '' AND status = 'sold'"
    ).run();
    if (includeCatalog) {
      db.prepare("DELETE FROM products").run();
      db.prepare("DELETE FROM collections").run();
      db.prepare("DELETE FROM categories").run();
    }
    db.prepare(
      `INSERT INTO site_content (key, value, updated_at) VALUES ('demo_cleared', 'true', ?)
       ON CONFLICT(key) DO UPDATE SET value = 'true', updated_at = excluded.updated_at`
    ).run(now);
  });
  tx();
}

export async function logAudit(
  user: { email: string; role: string },
  action: string,
  entityType: string,
  entityId: string,
  details: string
): Promise<void> {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (user_email, user_role, action, entity_type, entity_id, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(user.email, user.role, action, entityType, entityId, details, new Date().toISOString());
  await syncDbToSupabase();
}

export interface DbCategory {
  id: string;
  shortName: string;
  name: string;
  bengaliName: string;
  subtitle: string;
  description: string;
  heroImage: string;
  sortOrder: number;
  active: boolean;
  updatedAt: string;
}

export function getAllCategories(includeInactive = false): DbCategory[] {
  const db = getDb();
  const rows = db
    .prepare(
      includeInactive
        ? "SELECT * FROM categories ORDER BY sort_order ASC, name ASC"
        : "SELECT * FROM categories WHERE active = 1 ORDER BY sort_order ASC, name ASC"
    )
    .all() as {
    id: string;
    short_name: string;
    name: string;
    bengali_name: string;
    subtitle: string;
    description?: string;
    hero_image?: string;
    sort_order: number;
    active: number;
    updated_at: string;
  }[];
  return rows.map((r) => ({
    id: r.id,
    shortName: r.short_name,
    name: r.name,
    bengaliName: r.bengali_name,
    subtitle: r.subtitle,
    description: r.description || "",
    heroImage: r.hero_image || "",
    sortOrder: r.sort_order,
    active: Boolean(r.active),
    updatedAt: r.updated_at,
  }));
}

export interface DbCollection {
  id: string;
  dropNumber: string;
  dropStatus: DropStatus;
  releaseDate: string;
  shortName: string;
  title: string;
  bengaliTitle: string;
  subtitle: string;
  description: string;
  story: string;
  craftMetric: string;
  priceRange: string;
  heroImage: string;
  bannerImage: string;
  accentHex: string;
  exclusivity: "multi" | "one_of_one";
  sortOrder: number;
  active: boolean;
  updatedAt: string;
}

interface RawCollectionRow {
  id: string;
  drop_number?: string;
  drop_status?: string;
  release_date?: string;
  short_name: string;
  title: string;
  bengali_title: string;
  subtitle: string;
  description: string;
  story: string;
  craft_metric: string;
  price_range: string;
  hero_image: string;
  banner_image: string;
  accent_hex: string;
  exclusivity: "multi" | "one_of_one";
  sort_order: number;
  active: number;
  updated_at: string;
}

function mapCollectionRow(r: RawCollectionRow): DbCollection {
  return {
    id: r.id,
    dropNumber: r.drop_number || "Drop 01",
    dropStatus: (r.drop_status as DropStatus) || "live",
    releaseDate: r.release_date || "Live Now",
    shortName: r.short_name,
    title: r.title,
    bengaliTitle: r.bengali_title,
    subtitle: r.subtitle,
    description: r.description,
    story: r.story,
    craftMetric: r.craft_metric,
    priceRange: r.price_range,
    heroImage: r.hero_image,
    bannerImage: r.banner_image || r.hero_image,
    accentHex: r.accent_hex,
    exclusivity: "one_of_one",
    sortOrder: r.sort_order,
    active: Boolean(r.active),
    updatedAt: r.updated_at,
  };
}

export function getAllCollections(includeInactive = false): DbCollection[] {
  const db = getDb();
  const rows = db
    .prepare(
      includeInactive
        ? "SELECT * FROM collections ORDER BY sort_order ASC, title ASC"
        : "SELECT * FROM collections WHERE active = 1 ORDER BY sort_order ASC, title ASC"
    )
    .all() as RawCollectionRow[];
  return rows.map(mapCollectionRow);
}

export function getCollectionById(id: string): DbCollection | null {
  const db = getDb();
  let row = db.prepare("SELECT * FROM collections WHERE id = ?").get(id) as RawCollectionRow | undefined;
  if (!row) {
    const legacyMap: Record<string, string> = {
      "nakshi-kantha": "drop-01",
      "light-shades": "drop-02",
      "jewelry-boxes": "drop-03",
    };
    if (legacyMap[id]) {
      row = db.prepare("SELECT * FROM collections WHERE id = ?").get(legacyMap[id]) as RawCollectionRow | undefined;
    }
  }
  return row ? mapCollectionRow(row) : null;
}

function normalizeBdDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length >= 13) return digits.slice(2);
  if (digits.startsWith("88") && digits.length >= 12) return digits.slice(2);
  return digits;
}

/**
 * Automatically converts matching waitlist leads when a customer completes a purchase
 * using the same phone number they used to join the waitlist.
 */
export function convertMatchingWaitlistLeads(
  db: Database.Database,
  customerPhone: string,
  customerName: string,
  orderId: string,
  productIds: string[]
) {
  const targetDigits = normalizeBdDigits(customerPhone || "");
  if (targetDigits.length < 8 || productIds.length === 0) return;

  const waitlistLeads = db
    .prepare("SELECT id, phone, product_id FROM leads WHERE type = 'waitlist' AND status != 'converted'")
    .all() as { id: number; phone: string; product_id: string }[];

  for (const lead of waitlistLeads) {
    if (!lead.product_id || !productIds.includes(lead.product_id)) continue;
    const leadDigits = normalizeBdDigits(lead.phone || "");
    if (!leadDigits) continue;
    if (leadDigits === targetDigits || leadDigits.endsWith(targetDigits) || targetDigits.endsWith(leadDigits)) {
      db.prepare("UPDATE leads SET status = 'converted', notes = ? WHERE id = ?").run(
        `Purchased automatically with waitlist phone (Order ${orderId}${customerName ? ` · ${customerName}` : ""})`,
        lead.id
      );
    }
  }
}

