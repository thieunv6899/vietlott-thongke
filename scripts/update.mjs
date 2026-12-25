// Cập nhật data/*.json từ kho dữ liệu mở github.com/vietvudanh/vietlott-data (giấy phép MIT).
// Các kỳ kho đó thiếu hoặc sai được bù bằng scripts/bo-sung.json, lấy từ trang vietlott.vn.
//   node scripts/update.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { GAMES, parseJsonl, validate } from "./parse.mjs";

const SOURCE = process.env.SOURCE || "https://raw.githubusercontent.com/vietvudanh/vietlott-data/main/data";
const DATA = new URL("../data/", import.meta.url);
const extraDraws = JSON.parse(await readFile(new URL("bo-sung.json", import.meta.url), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (res.ok) return await res.text();
      problem = `HTTP ${res.status}`;
    } catch (e) {
      problem = e.cause?.code || e.message;
    }
    if (attempt === 3) throw new Error(`Không tải được ${url}: ${problem}`);
    await sleep(attempt * 4000);
  }
}

async function update(name) {
  const game = GAMES[name];
  const file = new URL(`${name}.json`, DATA);
  const old = JSON.parse(await readFile(file, "utf8").catch((e) => { if (e.code === "ENOENT") return "[]"; throw e; }));

  const byId = new Map(old.map((d) => [d.id, d]));
  for (const d of parseJsonl(await download(`${SOURCE}/${name.replace("mega", "power")}.jsonl`), game)) byId.set(d.id, d);
  for (const d of extraDraws[name]) byId.set(d.id, d);

  const draws = [...byId.values()].sort((a, b) => a.id - b.id);
  const errors = validate(draws, game);
  if (errors.length) throw new Error(`Dữ liệu có ${errors.length} lỗi, không lưu:\n  ` + errors.slice(0, 20).join("\n  "));
  // Mỗi kỳ một dòng để dễ xem thay đổi trên GitHub.
  await writeFile(file, "[\n" + draws.map((d) => JSON.stringify(d)).join(",\n") + "\n]\n");
  const l = draws.at(-1);
  console.log(`${name}: ${draws.length} kỳ (thêm ${draws.length - old.length}); mới nhất kỳ ${l.id} ngày ${l.date}: ${l.nums.join(" ")}${l.extra ? " | " + l.extra : ""}`);
}

await mkdir(DATA, { recursive: true });
for (const name of Object.keys(GAMES)) {
  try {
    await update(name);
  } catch (e) {
    console.error(`LỖI ${name}: ${e.message}`);
    process.exitCode = 1; // vẫn chạy tiếp loại vé còn lại
  }
}
