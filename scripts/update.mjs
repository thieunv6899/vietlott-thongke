// Lấy kết quả từ vietlott.vn và lưu vào data/*.json.
// Lần đầu tải toàn bộ lịch sử (vài phút); các lần sau chỉ tải kỳ mới.
//   node scripts/update.mjs          cập nhật
//   node scripts/update.mjs --full   tải lại từ đầu
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { GAMES, parsePage, validate } from "./parse.mjs";

const BASE = process.env.VIETLOTT_BASE || "https://vietlott.vn";
const DELAY = Number(process.env.DELAY_MS ?? 1000); // nghỉ giữa các trang để không làm phiền máy chủ
const DATA = new URL("../data/", import.meta.url);
const FULL = process.argv.includes("--full");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getPage(slug, page) {
  const url = `${BASE}/vi/san-pham/${slug}/ket-qua.html${page > 1 ? `?page=${page}` : ""}`;
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "vietlott-thongke/1.0 (thong ke ca nhan)", "Accept-Language": "vi" },
        signal: AbortSignal.timeout(30000),
      });
      if (res.status === 403 || res.status === 429)
        throw Object.assign(new Error(`vietlott.vn từ chối truy cập (HTTP ${res.status})`), { stop: true });
      if (res.ok) {
        const out = parsePage(await res.text());
        if (out.draws.length) return out;
        throw Object.assign(new Error(`Không thấy kết quả trong ${url}. Có thể trang đã đổi giao diện.`), { stop: true });
      }
      problem = `HTTP ${res.status}`;
    } catch (e) {
      if (e.stop) throw e;
      problem = e.cause?.code || e.message;
    }
    if (attempt === 3) throw new Error(`Không tải được ${url}: ${problem}`);
    await sleep(DELAY * attempt * 3);
  }
}

async function update(name) {
  const game = GAMES[name];
  const file = new URL(`${name}.json`, DATA);
  let old = [];
  try {
    if (!FULL) old = JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  const byId = new Map(old.map((d) => [d.id, d]));
  const newest = old.at(-1)?.id ?? 0;

  let last = 1;
  for (let page = 1; page <= last; page++) {
    if (page > 1) await sleep(DELAY);
    const got = await getPage(game.slug, page);
    last = Math.max(last, got.lastPage);
    for (const d of got.draws) {
      const had = byId.get(d.id);
      if (had && JSON.stringify(had) !== JSON.stringify(d)) console.warn(`${name}: kỳ ${d.id} đã được trang chủ sửa lại`);
      byId.set(d.id, d);
    }
    if (page % 10 === 0) console.log(`${name}: trang ${page}/${last}`);
    if (newest && got.draws.some((d) => d.id <= newest)) break;
  }

  const draws = [...byId.values()].sort((a, b) => a.id - b.id);
  const errors = validate(draws, game);
  if (errors.length) throw new Error(`Dữ liệu có ${errors.length} lỗi, không lưu:\n  ` + errors.slice(0, 20).join("\n  "));
  // Mỗi kỳ một dòng để dễ xem thay đổi trên GitHub.
  await writeFile(file, "[\n" + draws.map((d) => JSON.stringify(d)).join(",\n") + "\n]\n");
  const l = draws.at(-1);
  console.log(`${name}: ${draws.length} kỳ (thêm ${draws.length - old.length}), từ kỳ ${draws[0].id}; mới nhất kỳ ${l.id} ngày ${l.date}: ${l.nums.join(" ")}${l.extra ? " | " + l.extra : ""}`);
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
