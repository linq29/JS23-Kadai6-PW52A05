import dotenv from "dotenv";
import path from "path";
import express from "express";

import {
  fetchVisits,
  findVisitById,
  createVisit,
  updateVisit,
  deleteVisit,
} from "./models/visit.js";

import { getRandomProverb } from "./models/proverbs.js";

// 環境変数の読み込み
dotenv.config();

// 環境変数の取得（デフォルト値あり）
const HOST = process.env.HOST || "localhost";
const PORT = process.env.PORT || 3000;
const BASE_URL = `http://${HOST}:${PORT}/`;

// カレントディレクトリ（プロジェクトルート）を取得
const __dirname = path.resolve();

// 起動情報
console.log({ HOST, PORT, BASE_URL, __dirname });

// Expressアプリの初期化
const app = express();


// JSON / フォーム（urlencoded）を受け取れるようにする
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静的ファイルの公開（/public）
app.use(express.static(__dirname + "/public"));

// ------------------------
// ページルーティング
// ------------------------

// トップ（歓迎ページ）
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

// 編集ページ（記録の追加・編集）
app.get("/edit", (req, res) => {
  res.sendFile(__dirname + "/public/edit.html");
});

// ------------------------
// API: 神社記録（CRUD）
// ------------------------

// 一覧取得（検索/絞り込みはクエリで対応）
app.get("/api/visit/list", (req, res) => {
  const { keyword, prefecture, goshuin, blessing } = req.query;
  const visits = fetchVisits({ keyword, prefecture, goshuin, blessing });
  res.json({ visits });
});

// 1件取得
app.get("/api/visit/show/:id", (req, res) => {
  const visit = findVisitById(req.params.id);
  if (!visit) return res.status(404).json({ error: "not_found" });
  res.json(visit);
});

// 新規作成
app.post("/api/visit/create", (req, res) => {
  const { shrine, prefecture, visitDate } = req.body;

  // blessings（複数/単数どちらでも受け取れるように整形）
  const blessingsRaw = req.body.blessings;
  const blessings = Array.isArray(blessingsRaw)
    ? blessingsRaw
    : (blessingsRaw ? [blessingsRaw] : []);

  // 御朱印
  const goshuin = req.body.goshuin === "yes";

  // 御朱印の形式（ありの場合のみ）
  const goshuinTypesRaw = req.body.goshuinTypes;
  const goshuinTypes = goshuin
    ? (Array.isArray(goshuinTypesRaw)
        ? goshuinTypesRaw
        : (goshuinTypesRaw ? [goshuinTypesRaw] : []))
    : [];

  // メモ（140字まで）
  const memo = String(req.body.memo || "");

  // バリデーション
  if (!shrine || !prefecture || !visitDate) {
    return res.status(400).json({ error: "missing_required" });
  }
  if (memo.length > 140) {
    return res.status(400).json({ error: "memo_too_long", limit: 140 });
  }

  const created = createVisit({
    shrine,
    prefecture,
    blessings,
    visitDate,
    goshuin,
    goshuinTypes,
    memo,
  });

  res.json({ created });
});

// 更新
app.post("/api/visit/update/:id", (req, res) => {
  const id = Number(req.params.id);
  const { shrine, prefecture, visitDate } = req.body;

  const blessingsRaw = req.body.blessings;
  const blessings = Array.isArray(blessingsRaw)
    ? blessingsRaw
    : (blessingsRaw ? [blessingsRaw] : []);

  const goshuin = req.body.goshuin === "yes";

  const goshuinTypesRaw = req.body.goshuinTypes;
  const goshuinTypes = goshuin
    ? (Array.isArray(goshuinTypesRaw)
        ? goshuinTypesRaw
        : (goshuinTypesRaw ? [goshuinTypesRaw] : []))
    : [];

  const memo = String(req.body.memo || "");

  if (!shrine || !prefecture || !visitDate) {
    return res.status(400).json({ error: "missing_required" });
  }
  if (memo.length > 140) {
    return res.status(400).json({ error: "memo_too_long", limit: 140 });
  }

  const updated = updateVisit(id, {
    shrine,
    prefecture,
    blessings,
    visitDate,
    goshuin,
    goshuinTypes,
    memo,
  });

  if (!updated) return res.status(404).json({ error: "not_found" });
  res.json({ updated });
});

// 削除
app.post("/api/visit/delete/:id", (req, res) => {
  const ok = deleteVisit(req.params.id);
  res.json({ ok });
});

// ------------------------
// API: ことわざ（ランダム）
// ------------------------
app.get("/api/proverb/random", (req, res) => {
  const proverb = getRandomProverb();
  res.json({ proverb });
});

// ------------------------
// サーバー起動
// ------------------------
app.listen(PORT, HOST, () => {
  console.log(`Server running: ${BASE_URL}`);
});