// Builds the application report in the browser from GET /applications/.
export const UNKNOWN = "Unknown";

const ALIASES = { unilag: "University of Lagos", oau: "Obafemi Awolowo University", ui: "University of Ibadan",
  unilorin: "University of Ilorin", uniben: "University of Benin", unn: "University of Nigeria, Nsukka",
  uniport: "University of Port Harcourt", lasu: "Lagos State University", abu: "Ahmadu Bello University",
  uniosun: "Osun State University" };

function clean(text, aliases = {}) {
  const value = (text || "").trim().replace(/\s+/g, " ").replace(/^[. ]+|[. ]+$/g, "");
  if (!value) return UNKNOWN;
  return aliases[value.toLowerCase()] || value.toLowerCase()
    .replace(/(^|[\s\-(])\w/g, (c) => c.toUpperCase())
    .replace(/ (Of|And|The)\b/g, (w) => w.toLowerCase());
}

function parseCgpa(text, scale) {
  const [first, second] = String(text || "").replace(/,/g, ".").match(/\d+(\.\d+)?/g) || [];
  if (first === undefined) return [null, ""];
  const used = scale || (Number(second) === 4 ? "4.0" : "5.0");
  return Number(first) <= Number(used) ? [Number(first), used] : [null, ""];
}

function degreeClass(cgpa, scale) {
  if (cgpa === null) return UNKNOWN;
  if (scale !== "5.0") return `Other (${scale} scale)`;
  if (cgpa >= 4.5) return "First Class";
  if (cgpa >= 3.5) return "Second Class Upper";
  if (cgpa >= 2.4) return "Second Class Lower";
  return cgpa >= 1.5 ? "Third Class" : "Other";
}

const capital = (v) => (v ? v[0].toUpperCase() + v.slice(1) : UNKNOWN);

export function toRow(a, programmeNames) {
  const [cgpa, scale] = parseCgpa(a.cgpa, a.cgpa_scale);
  const level = (a.level || "").match(/[1-7]00/);
  return {
    id: a.id, full_name: a.full_name, email: a.email, phone: a.phone_number,
    date_applied: (a.date_applied || "").slice(0, 10), status: a.status,
    programme: programmeNames[a.programme] || UNKNOWN, track: capital(a.track),
    country: a.country || UNKNOWN, state: a.state || UNKNOWN, zone: a.geopolitical_zone || UNKNOWN,
    university: clean(a.university, ALIASES), course: clean(a.course_of_study),
    academic_status: capital(a.academic_status),
    level: level ? `${level[0]} Level` : clean(a.level),
    cgpa: cgpa ?? "", cgpa_scale: scale, degree_class: degreeClass(cgpa, scale),
  };
}

export const unique = (rows, key) => [...new Set(rows.map((r) => r[key]))].sort();

function distribution(rows, key) {
  const counts = new Map();
  rows.forEach((r) => counts.set(r[key], (counts.get(r[key]) || 0) + 1));
  return [...counts].map(([name, count]) => ({ name, count, percent: Math.round((1000 * count) / rows.length) / 10 }))
    .sort((a, b) => b.count - a.count);
}

function cgpaSummary(rows) {
  const v = rows.filter((r) => r.cgpa_scale === "5.0").map((r) => r.cgpa).sort((a, b) => a - b);
  if (!v.length) return { count: 0 };
  const mid = Math.floor(v.length / 2);
  const round = (n) => Math.round(n * 100) / 100;
  return { count: v.length, average: round(v.reduce((s, n) => s + n, 0) / v.length),
    median: round(v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2), lowest: v[0], highest: v[v.length - 1] };
}

const cgpaBy = (rows, key) => unique(rows, key)
  .map((name) => ({ name, ...cgpaSummary(rows.filter((r) => r[key] === name)) }))
  .filter((g) => g.count);

// One name per university/course: ignore capitals, punctuation, spaces and "&" vs "and"
export function mergeSpellings(rows) {
  for (const key of ["university", "course"]) {
    const seen = new Map();
    for (const r of rows) {
      const id = r[key].toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");
      if (!seen.has(id)) seen.set(id, r[key]);
      r[key] = seen.get(id);
    }
  }
  return rows;
}

export function buildReport(rows) {
  const keys = ["programme", "track", "country", "state", "zone", "university", "course", "academic_status", "degree_class"];
  const count = (s) => rows.filter((r) => r.academic_status === s).length;
  const months = rows.map((r) => ({ month: r.date_applied.slice(0, 7) }));
  return {
    total: rows.length,
    ...Object.fromEntries(keys.map((k) => [k, distribution(rows, k)])),
    level: distribution(rows.filter((r) => r.academic_status !== "Graduate"), "level"),
    undergraduate_to_graduate: count("Graduate") ? Math.round((count("Undergraduate") / count("Graduate")) * 100) / 100 : null,
    cgpa: cgpaSummary(rows),
    cgpa_by_university: cgpaBy(rows, "university"),
    cgpa_by_course: cgpaBy(rows, "course"),
    trend: distribution(months, "month").map(({ name, count: c }) => ({ name, count: c }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}
