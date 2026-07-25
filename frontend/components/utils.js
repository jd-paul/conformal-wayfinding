export const cls = (...c) => c.filter(Boolean).join(" ");

export function timeAgo(date) {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const sec = Math.max(1, Math.floor((now - d) / 1000));
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const ranges = [
    { limit: 60, unit: "seconds", div: 1 },
    { limit: 3600, unit: "minutes", div: 60 },
    { limit: 86400, unit: "hours", div: 3600 },
    { limit: 604800, unit: "days", div: 86400 },
    { limit: 2629800, unit: "weeks", div: 604800 },
    { limit: 31557600, unit: "months", div: 2629800 },
  ];
  let unit = "years";
  let value = -Math.floor(sec / 31557600);
  for (const { limit, unit: u, div } of ranges) {
    if (sec < limit) {
      unit = u;
      value = -Math.floor(sec / div);
      break;
    }
  }
  return rtf.format(value, /** @type {Intl.RelativeTimeFormatUnit} */ (unit));
}

export const makeId = (p) => `${p}${Math.random().toString(36).slice(2, 10)}`;
