function toYmd(date = new Date()) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calcAge(birthday) {
  if (!birthday) return '未填写';
  const birth = new Date(birthday);
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '日期异常';
  if (years === 0) return `${Math.max(months, 0)}个月`;
  return `${years}岁${Math.max(months, 0)}个月`;
}

module.exports = { toYmd, calcAge };
