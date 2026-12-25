// Đọc bảng kết quả trong HTML của vietlott.vn và kiểm tra dữ liệu.
// Mỗi kỳ có dạng: { id: 1441, date: "2026-12-24", nums: [4,7,14,19,21,45], extra: 18 }

export const GAMES = {
  power655: { slug: "power-6-55", max: 55, extra: true },
  mega645: { slug: "mega-6-45", max: 45, extra: false },
};

export function parsePage(html) {
  const draws = [];
  for (const [row] of html.matchAll(/<tr\b[\s\S]*?<\/tr>/g)) {
    const id = row.match(/#(\d{5})\b/);
    const date = row.match(/(\d{2})\.(\d{2})\.(\d{4})/);
    if (!id || !date) continue;
    const nums = [];
    let extra = null;
    for (const [, cls, n] of row.matchAll(/<span class="(mg-ball(?: [^"]*)?)"[^>]*>\s*(\d{1,2})\s*<\/span>/g)) {
      if (cls.includes("mg-ball--sp")) extra = Number(n);
      else nums.push(Number(n));
    }
    nums.sort((a, b) => a - b);
    draws.push({ id: Number(id[1]), date: `${date[3]}-${date[2]}-${date[1]}`, nums, extra });
  }
  const pages = [...html.matchAll(/ket-qua\.html\?page=(\d+)/g)].map((m) => Number(m[1]));
  return { draws, lastPage: Math.max(1, ...pages) };
}

// Trả về danh sách lỗi; rỗng nghĩa là dữ liệu ổn.
export function validate(draws, game) {
  const errors = [];
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= game.max;
  draws.forEach((d, i) => {
    const all = game.extra ? [...d.nums, d.extra] : d.nums;
    if (d.nums.length !== 6) errors.push(`Kỳ ${d.id}: có ${d.nums.length} số thay vì 6`);
    if (!all.every(ok)) errors.push(`Kỳ ${d.id}: số ngoài phạm vi 1-${game.max}`);
    if (new Set(all).size !== all.length) errors.push(`Kỳ ${d.id}: có số bị trùng`);
    const t = new Date(d.date + "T00:00:00Z");
    if (isNaN(t) || t.toISOString().slice(0, 10) !== d.date) errors.push(`Kỳ ${d.id}: ngày sai ${d.date}`);
    const prev = draws[i - 1];
    if (prev && d.id !== prev.id + 1) errors.push(`Thiếu hoặc lặp kỳ giữa ${prev.id} và ${d.id}`);
    if (prev && d.date <= prev.date) errors.push(`Kỳ ${d.id}: ngày không sau kỳ ${prev.id}`);
  });
  return errors;
}
