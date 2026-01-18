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

// 一览（支持筛选/搜索）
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

  // 日期新的在前（字符串 YYYY-MM-DD 可直接比较）
  visits = visits.slice().sort((a, b) => (b.visitDate || "").localeCompare(a.visitDate || ""));

  return visits;
}

export function findVisitById(id) {
  const db = loadDB();
  return db.visits.find(v => v.id === Number(id)) || null;
}

export function createVisit({ shrine, prefecture, blessings, visitDate, goshuin, memo }) {
  const db = loadDB();

  const newVisit = {
    id: db.nextId++,
    shrine: String(shrine || "").trim(),
    prefecture: String(prefecture || "").trim(),
    blessings: Array.isArray(blessings) ? blessings : [],
    visitDate: String(visitDate || "").trim(),
    goshuin: Boolean(goshuin),
    memo: String(memo || "").trim(),
    createdAt: new Date().toISOString()
  };

  db.visits.push(newVisit);
  saveDB(db);
  return newVisit;
}

export function deleteVisit(id) {
  const db = loadDB();
  const before = db.visits.length;
  db.visits = db.visits.filter(v => v.id !== Number(id));
  saveDB(db);
  return db.visits.length !== before;
}
