// dotenv インポート(ESM)
import dotenv from "dotenv";
// path モジュールのインポート
import path from "path";
// express インポート(ESM)
import express from "express";

// 環境変数の取得（デフォルト値も設定）
dotenv.config();
const HOST = process.env.HOST || "localhost";
const PORT = process.env.PORT || 3000;
const BASE_URL = `http://${HOST}:${PORT}/`;

// 現在のディレクトリパスを取得
const __dirname = path.resolve();

// サーバーステータスの表示
console.log({ HOST, PORT, BASE_URL, __dirname });

// Expressアプリケーションの初期化
const app = express();

// ミドルウェア設定
app.use((req, res, next) => {
  console.log(`ミドルウェア: ${req.method} ${req.url}`);
  next();
});

// JSON / form ボディパーサー
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静的ファイルの公開: /public
app.use(express.static(__dirname + "/public"));

// ------------------------
// ページルーティング
// ------------------------

// GET /  => /public/home.html を返す
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/home.html");
});

// GET /home  => /public/home.html を返す（← これが無いと cannot get /home）
app.get("/home", (req, res) => {
  res.sendFile(__dirname + "/public/home.html");
});

// テスト用
app.get("/test", (req, res) => {
  res.send("Hello, Express!");
});

// ------------------------
// API（仮）ルーティング
// ※ まずは動作確認用。次に visits CRUD を追加していく
// ------------------------

// GET /api/ping
app.get("/api/ping", (req, res) => {
  res.json({ ok: true, message: "pong" });
});

// Express 起動
app.listen(PORT, HOST, () => {
  console.log(`Server running: ${BASE_URL}`);
});
