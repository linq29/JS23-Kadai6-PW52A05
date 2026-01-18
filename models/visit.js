import fs from "fs";
import path from "path";

const __dirname = path.resolve();
const DB_PATH = path.join(__dirname, "data", "db.json");

function loadDB() {
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export function fetchVisits({ keyword, prefecture, goshuin, blessing } = {}) {
  const db = loadDB();
  let visits = db.visits;

  if (keyword) {
    const k = keyword.toLowerCase();
    visits = visits.filter(v =>
      (v.shrine || "").toLowerCase().includes(k) ||
      (v.memo || "").toLowerCase().includes(k)
    );
  }

  if (prefecture && prefecture !== "all") {
    visits = visits.filter(v => v.prefecture === prefecture);
  }

  if (goshuin && goshuin !== "all") {
    const want = goshuin === "yes";
    visits = visits.filter(v => Boolean(v.goshuin) === want);
  }

  if (blessing && blessing !== "all") {
    visits = visits.filter(v => Array.isArray(v.blessings) && v.blessings.includes(blessing));
  }

  return visits
    .slice()
    .sort((a, b) => (b.visitDate || "").localeCompare(a.visitDate || "") || (b.id - a.id));
}

export function findVisitById(id) {
  const db = loadDB();
  return db.visits.find(v => v.id === Number(id)) || null;
}

export function createVisit({ shrine, prefecture, blessings, visitDate, goshuin, goshuinTypes, memo }) {
  const db = loadDB();

  const newVisit = {
    id: db.nextId++,
    shrine: String(shrine || "").trim(),
    prefecture: String(prefecture || "").trim(),
    blessings: Array.isArray(blessings) ? blessings : [],
    visitDate: String(visitDate || "").trim(),
    goshuin: Boolean(goshuin),
    goshuinTypes: Array.isArray(goshuinTypes) ? goshuinTypes : [],
    memo: String(memo || "").trim(),
    createdAt: new Date().toISOString()
  };

  db.visits.push(newVisit);
  saveDB(db);
  return newVisit;
}

export function updateVisit(id, patch) {
  const db = loadDB();
  const idx = db.visits.findIndex(v => v.id === Number(id));
  if (idx === -1) return null;

  const prev = db.visits[idx];
  const next = {
    ...prev,
    shrine: String(patch.shrine || "").trim(),
    prefecture: String(patch.prefecture || "").trim(),
    blessings: Array.isArray(patch.blessings) ? patch.blessings : [],
    visitDate: String(patch.visitDate || "").trim(),
    goshuin: Boolean(patch.goshuin),
    goshuinTypes: Array.isArray(patch.goshuinTypes) ? patch.goshuinTypes : [],
    memo: String(patch.memo || "").trim(),
    updatedAt: new Date().toISOString()
  };

  db.visits[idx] = next;
  saveDB(db);
  return next;
}

export function deleteVisit(id) {
  const db = loadDB();
  const before = db.visits.length;
  db.visits = db.visits.filter(v => v.id !== Number(id));
  saveDB(db);
  return db.visits.length !== before;
}