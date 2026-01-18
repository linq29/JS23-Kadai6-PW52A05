import fs from "fs";
import path from "path";

const __dirname = path.resolve();
const filePath = path.join(__dirname, "data", "proverbs.json");

export function getRandomProverb() {
  const raw = fs.readFileSync(filePath, "utf-8");
  const data = JSON.parse(raw);

  const arr = Array.isArray(data.proverbs) ? data.proverbs : [];
  if (arr.length === 0) {
    return {
      proverbID: "0",
      proverb: "ことわざデータは未登録です。",
      hiragana: "ことわざデータは未登録です。",
      proverbDesc: "data/proverbs.json を確認してください。",
    };
  }

  const i = Math.floor(Math.random() * arr.length);
  return arr[i];
}