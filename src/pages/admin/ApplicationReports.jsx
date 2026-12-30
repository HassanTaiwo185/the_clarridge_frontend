import { useEffect, useState } from "react";
import api from "../../api/axios";
import { getApplications } from "../../api/applications";
import { getPublicProgrammes } from "../../api/public";
import { COUNTRIES } from "../../utils/countries";
import { buildReport, toRow, mergeSpellings, unique } from "../../utils/applicationReport";

const SECTIONS = [["programme", "Programmes"], ["track", "Tracks"], ["university", "Universities (ranked)"],
  ["course", "Courses (ranked)"], ["country", "Countries"], ["state", "States"], ["zone", "Geopolitical zones"],
  ["academic_status", "Academic status"], ["level", "Undergraduate level"], ["degree_class", "Degree classification"],
  ["trend", "Applications by month"]];

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="col-12 col-lg-6">
      <div className="bg-white border rounded p-3 h-100" style={{ maxHeight: 360, overflowY: "auto" }}>
        <h6 className="text-navy fw-bold">{title}</h6>
        {rows.map((r) => (
          <div key={r.name} className="small mb-2">
            <div className="d-flex justify-content-between">
              <span>{r.name}</span>
              <span>{r.count}{r.percent !== undefined && ` (${r.percent}%)`}</span>
            </div>
            <div style={{ height: 6, width: `${(100 * r.count) / max}%`, background: "var(--clarridge-gold)" }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function CgpaTable({ title, rows }) {
  return (
    <div className="col-12 col-lg-6">
      <div className="bg-white border rounded p-3 table-responsive" style={{ maxHeight: 360 }}>
        <h6 className="text-navy fw-bold">{title}</h6>
        <table className="table table-sm small">
          <thead><tr><th>Name</th><th>Count</th><th>Average</th><th>Median</th><th>Low–High</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}><td>{r.name}</td><td>{r.count}</td><td>{r.average}</td><td>{r.median}</td><td>{r.lowest}–{r.highest}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ApplicationReports() {
  const [filters, setFilters] = useState({});
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [programmes, setProgrammes] = useState([]);
  const [target, setTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    Promise.all([getApplications(), getPublicProgrammes().catch(() => ({ data: [] }))])
      .then(([apps, programmes]) => {
        const names = Object.fromEntries(programmes.data.map((p) => [p.id, p.name]));
        setProgrammes(programmes.data);
        setRows(mergeSpellings(apps.data.map((a) => toRow(a, names))));
      })
      .catch(() => setError("Unable to load applications. Please try again."));
  }, [version]);

  const year = (r) => r.date_applied.slice(0, 4);
  const value = (r, key) => (key === "year" ? year(r) : r[key]);
  // Dropdown filters accept typed text too, so match partially and ignore capitals
  const matches = (r, [key, wanted]) => {
    if (!wanted) return true;
    if (key === "programme") return r.programme === wanted;
    return value(r, key).toLowerCase().includes(wanted.trim().toLowerCase());
  };
  const shown = (rows || []).filter((r) => Object.entries(filters).every((f) => matches(r, f)));

  const download = async (type) => {
    const XLSX = await import("xlsx"); // large: load only when exporting
    // Stop applicant text being run as a formula when a CSV is opened in Excel
    const safe = (v) => (type === "csv" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
    const sheet = XLSX.utils.json_to_sheet(
      shown.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safe(v)]))));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Applications");
    XLSX.writeFile(book, `applications.${type}`, { bookType: type });
  };

  const unlinked = shown.filter((r) => r.programme === "Unknown");

  const assign = async () => {
    const name = programmes.find((p) => String(p.id) === target)?.name;
    if (!window.confirm(`Link ${unlinked.length} application(s) to ${name}?`)) return;
    setSaving(true);
    try {
      for (const r of unlinked) await api.patch(`/applications/${r.id}/`, { programme: Number(target) });
    } catch {
      window.alert("Some applications couldn't be linked. Please try again.");
    } finally {
      setSaving(false);
      setVersion((v) => v + 1);
    }
  };

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!rows) return <p className="text-muted">Loading report...</p>;

  const data = buildReport(shown);
  // Universities and courses come only from the chosen programme's applications, each listed once
  const inProgramme = rows.filter((r) => !filters.programme || r.programme === filters.programme);
  const listed = (key) => unique(inProgramme, key).filter((v) => v !== "Unknown");
  const thisYear = new Date().getFullYear();
  const options = {
    year: Array.from({ length: thisYear - 2026 + 5 }, (_, i) => String(2026 + i)),
    country: COUNTRIES,
    university: listed("university"),
    course: listed("course"),
  };
  const years = [...new Set(rows.map(year))].sort();

  const cards = [["Total applications", data.total], ["Average CGPA (5.0)", data.cgpa.average],
    ["Median CGPA", data.cgpa.median], ["Highest / Lowest", data.cgpa.count ? `${data.cgpa.highest} / ${data.cgpa.lowest}` : null],
    ["Undergrad : Graduate", data.undergraduate_to_graduate]];

  return (
    <div>
      <h3 className="text-navy mb-3">Application Reports</h3>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <select aria-label="programme" className="form-select form-select-sm w-auto" value={filters.programme || ""}
          onChange={(e) => setFilters({ ...filters, programme: e.target.value, university: "", course: "" })}>
          <option value="">All: programme</option>
          {unique(rows, "programme").map((o) => <option key={o}>{o}</option>)}
        </select>
        {["year", "country", "university", "course"].map((key) => (
          <span key={key}>
            <input aria-label={key} list={`options-${key}`} className="form-control form-control-sm"
              placeholder={`All: ${key} (pick or type)`} value={filters[key] || ""}
              onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />
            <datalist id={`options-${key}`}>{options[key].map((o) => <option key={o} value={o} />)}</datalist>
          </span>
        ))}
        <button type="button" className="btn btn-sm btn-navy" onClick={() => download("xlsx")}>Export Excel</button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => download("csv")}>Export CSV</button>
      </div>
      {unlinked.length > 0 && (
        <div className="alert alert-warning d-flex flex-wrap align-items-center gap-2 small">
          <span>{unlinked.length} application(s) shown have no programme. Filter by year first if they belong to different programmes.</span>
          <select aria-label="Programme to link" className="form-select form-select-sm w-auto" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Choose programme</option>
            {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="btn btn-sm btn-navy" disabled={!target || saving} onClick={assign}>
            {saving ? "Linking..." : "Link them"}
          </button>
        </div>
      )}
      <div className="bg-white border rounded p-3 mb-3 table-responsive">
        <h6 className="text-navy fw-bold">Year-on-year by programme</h6>
        <table className="table table-sm small mb-0">
          <thead><tr><th>Programme</th>{years.map((y) => <th key={y}>{y}</th>)}</tr></thead>
          <tbody>
            {unique(shown, "programme").map((name) => (
              <tr key={name}>
                <td>{name}</td>
                {years.map((y) => <td key={y}>{shown.filter((r) => r.programme === name && year(r) === y).length}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row g-3 mb-3">
        {cards.map(([label, value]) => (
          <div className="col-6 col-md" key={label}>
            <div className="bg-white border rounded p-3 h-100">
              <div className="small text-muted">{label}</div>
              <div className="fs-4 fw-bold text-navy">{value ?? "—"}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="row g-3">
        {SECTIONS.map(([key, title]) => <Bars key={key} title={title} rows={data[key]} />)}
        <CgpaTable title="CGPA by university" rows={data.cgpa_by_university} />
        <CgpaTable title="CGPA by course" rows={data.cgpa_by_course} />
      </div>
    </div>
  );
}
