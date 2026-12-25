// Đọc file dữ liệu nguồn và kiểm tra.
// Mỗi kỳ có dạng: { id: 1441, date: "2026-12-24", nums: [4,7,14,19,21,45], extra: 18 }

export const GAMES = {
  power655: { max: 55, extra: true },
  mega645: { max: 45, extra: false },
};

// Mỗi dòng nguồn: {"date":"2026-12-24","id":"01441","result":[4,7,14,19,21,45,18],...}
export function parseJsonl(text, game) {
  return text.split("\n").filter((l) => l.trim()).map((l) => {
    const r = JSON.parse(l);
    return {
      id: Number(r.id),
      date: r.date,
      nums: r.result.slice(0, 6).map(Number).sort((a, b) => a - b),
      extra: game.extra ? Number(r.result[6]) : null,
    };
  });
}

// Trả về danh sách lỗi; rỗng nghĩa là dữ liệu ổn.
export function validate(draws, game) {
  const errors = [];
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= game.max;
  if (!draws.length || draws[0].id !== 1) errors.push("Không bắt đầu từ kỳ 1");
  draws.forEach((d, i) => {
    const all = game.extra ? [...d.nums, d.extra] : d.nums;
    if (d.nums.length !== 6) errors.push(`Kỳ ${d.id}: có ${d.nums.length} số thay vì 6`);
    if (!all.every(ok)) errors.push(`Kỳ ${d.id}: số ngoài phạm vi 1-${game.max}`);
    if (new Set(all).size !== all.length) errors.push(`Kỳ ${d.id}: có số bị trùng`);
    const t = new Date(d.date + "T00:00:00Z");
    if (isNaN(t) || t.toISOString().slice(0, 10) !== d.date) errors.push(`Kỳ ${d.id}: ngày sai ${d.date}`);
    const prev = draws[i - 1];
    if (prev && d.id !== prev.id + 1) errors.push(`Thiếu kỳ giữa ${prev.id} và ${d.id}`);
    if (prev && d.date <= prev.date) errors.push(`Kỳ ${d.id}: ngày không sau kỳ ${prev.id}`);
  });
  return errors;
}
