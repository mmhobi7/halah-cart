import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'codes.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.exec(`
      CREATE TABLE IF NOT EXISTS codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        address TEXT NOT NULL,
        code TEXT NOT NULL,
        note TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      
      CREATE INDEX IF NOT EXISTS idx_codes_location ON codes(lat, lng);
    `);
  }
  return db;
}

export interface Code {
  id: number;
  lat: number;
  lng: number;
  address: string;
  code: string;
  note: string | null;
  created_at: string;
}

export interface CodeInput {
  lat: number;
  lng: number;
  address: string;
  code: string;
  note?: string;
}

export function getCodesNearLocation(
  lat: number,
  lng: number,
  radiusKm: number = 5
): Code[] {
  const db = getDb();
  
  // Approximate bounding box for quick filtering
  // 1 degree lat ≈ 111km, 1 degree lng varies by latitude
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  
  const minLat = lat - latDelta;
  const maxLat = lat + latDelta;
  const minLng = lng - lngDelta;
  const maxLng = lng + lngDelta;
  
  const stmt = db.prepare(`
    SELECT *, 
      (6371 * acos(
        cos(radians(?)) * cos(radians(lat)) * 
        cos(radians(lng) - radians(?)) + 
        sin(radians(?)) * sin(radians(lat))
      )) AS distance
    FROM codes
    WHERE lat BETWEEN ? AND ?
      AND lng BETWEEN ? AND ?
    AND distance <= ?
    ORDER BY distance
  `);
  
  return stmt.all(lat, lng, lat, minLat, maxLat, minLng, maxLng, radiusKm) as Code[];
}

export function createCode(input: CodeInput): Code {
  const db = getDb();
  
  const stmt = db.prepare(`
    INSERT INTO codes (lat, lng, address, code, note)
    VALUES (?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    input.lat,
    input.lng,
    input.address,
    input.code,
    input.note || null
  );
  
  const code = db.prepare('SELECT * FROM codes WHERE id = ?').get(result.lastInsertRowid) as Code;
  return code;
}
