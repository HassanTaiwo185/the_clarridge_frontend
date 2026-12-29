import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import { submitApplication } from "../api/applications";
import { getPublicProgrammes } from "../api/public";
import { COUNTRIES, NIGERIAN_STATES, UNIVERSITIES, COURSES } from "../utils/applicationOptions";
import { isRealPdf, notRealPdfMessage } from "../utils/fileChecks";

const STEPS = ["Personal Info", "Documents", "Review"];
const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// One clear message from the server's response, naming every field with a problem
function applicationErrorMessage(err) {
  const response = err.response;
  if (!response) return "Unable to reach the server. Please check your connection and try again.";
  if (response.status === 429) {
    return "You've submitted several applications recently. Please try again in about an hour.";
  }
  if (response.status >= 500 || typeof response.data !== "object") {
    return "We couldn't receive your application just now. Please try again in a few minutes.";
  }
  return Object.entries(response.data)
    .map(([field, messages]) => `${field.replaceAll("_", " ")}: ${[].concat(messages).join(" ")}`)
    .join("\n");
}

function Apply() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    date_of_birth: "",
    university: "",
    level: "",
    cgpa: "",
    course_of_study: "",
    programme: "",
    track: "",
    country: "Nigeria",
    state: "",
    academic_status: "",
    cgpa_scale: "5.0",
  });
  const [openProgrammes, setOpenProgrammes] = useState([]);

  useEffect(() => {
    getPublicProgrammes()
      .then((res) => setOpenProgrammes(res.data.filter((p) => p.status === "open")))
      .catch(() => setError("Unable to load programmes. Please refresh the page."));
  }, []);
  const [passportPhoto, setPassportPhoto] = useState(null);
  const [cvTranscript, setCvTranscript] = useState(null);
  const [statementOfPurpose, setStatementOfPurpose] = useState(null);

  const handlePassportPhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `Passport photo is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Please choose a photo under ${MAX_FILE_SIZE_MB}MB.`
      );
      e.target.value = "";
      setPassportPhoto(null);
      return;
    }

    setError("");
    setPassportPhoto(file);
  };

  const handleCvTranscriptChange = async (e) => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `CV/Transcript is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Please upload a PDF under ${MAX_FILE_SIZE_MB}MB.`
      );
      input.value = "";
      setCvTranscript(null);
      return;
    }

    if (!(await isRealPdf(file))) {
      setError(notRealPdfMessage("CV / transcript", file.name));
      input.value = "";
      setCvTranscript(null);
      return;
    }

    setError("");
    setCvTranscript(file);
  };

  const handleStatementOfPurposeChange = async (e) => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `Statement of Purpose is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Please upload a PDF under ${MAX_FILE_SIZE_MB}MB.`
      );
      input.value = "";
      setStatementOfPurpose(null);
      return;
    }

    if (!(await isRealPdf(file))) {
      setError(notRealPdfMessage("statement of purpose", file.name));
      input.value = "";
      setStatementOfPurpose(null);
      return;
    }

    setError("");
    setStatementOfPurpose(file);
  };

  const validateStep = () => {
    if (currentStep === 0) {
      if (
        !form.full_name.trim() ||
        !form.email.trim() ||
        !form.phone_number.trim() ||
        !form.date_of_birth ||
        !form.university.trim() ||
        (form.academic_status === "undergraduate" && !form.level) ||
        !form.programme ||
        !form.track ||
        !form.country ||
        !form.state.trim() ||
        !form.academic_status ||
        !form.cgpa.trim() ||
        !form.course_of_study.trim()
      ) {
        setError("Please fill in all personal information fields.");
        return false;
      }
      const cgpa = Number(form.cgpa);
      if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > Number(form.cgpa_scale)) {
        setError(`Enter your CGPA as a number between 0 and ${form.cgpa_scale}.`);
        return false;
      }
    }
    if (currentStep === 1) {
      if (!passportPhoto || !cvTranscript || !statementOfPurpose) {
        setError("Please upload your passport photo, CV/transcript, and statement of purpose.");
        return false;
      }
    }
    setError("");
    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    setCurrentStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handleBack = () => {
    setError("");
    setCurrentStep((s) => Math.max(s - 1, 0));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const data = new FormData();
      data.append("full_name", form.full_name);
      data.append("email", form.email);
      data.append("phone_number", form.phone_number);
      data.append("date_of_birth", form.date_of_birth);
      data.append("university", form.university);
      data.append("level", form.academic_status === "undergraduate" ? form.level : "");
      for (const key of ["programme", "track", "country", "state", "academic_status", "cgpa_scale"]) {
        data.append(key, form[key]);
      }
      data.append("cgpa", form.cgpa);
      data.append("course_of_study", form.course_of_study);
      data.append("statement_of_purpose", statementOfPurpose);
      data.append("passport_photo", passportPhoto);
      data.append("cv_transcript", cvTranscript);

      const res = await submitApplication(data);

      navigate("/apply/confirmation", {
        state: {
          referenceNumber: `CA-${new Date().getFullYear()}-${String(res.data.id).padStart(4, "0")}`,
          fullName: form.full_name,
        },
      });
    } catch (err) {
      setError(applicationErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const setField = (name, value, extra = {}) => setForm((f) => ({ ...f, ...extra, [name]: value }));

  const select = (label, name, options, reset) => (
    <div className="col-md-6">
      <label htmlFor={name} className="fw-semibold small mb-1 d-block">{label}</label>
      <select id={name} className="form-select" value={form[name]} onChange={(e) => setField(name, e.target.value, reset)}>
        <option value="">Select...</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );

  const input = (label, name, props) => (
    <div className="col-md-6">
      <label htmlFor={name} className="fw-semibold small mb-1 d-block">{label}</label>
      <input id={name} type="text" className="form-control" value={form[name]} onChange={(e) => setField(name, e.target.value)} {...props} />
    </div>
  );

  return (
    <div>
      <PublicNavbar />

      <div style={{ backgroundColor: "var(--clarridge-navy)" }} className="text-white py-4">
        <div className="container">
          <div className="small text-uppercase fw-semibold mb-1" style={{ color: "var(--clarridge-gold)", letterSpacing: "1px" }}>
            Apply
          </div>
          <h1 className="fw-normal mb-0" style={{ fontSize: "1.5rem" }}>
            Application Flow — Step {currentStep + 1} of {STEPS.length}
          </h1>
        </div>
      </div>

      <div className="container py-5" style={{ maxWidth: "700px" }}>
        <div className="d-flex justify-content-between mb-5">
          {STEPS.map((label, idx) => (
            <div key={label} className="text-center flex-fill">
              <div
                className="mx-auto mb-2 d-flex align-items-center justify-content-center rounded-circle fw-bold"
                style={{
                  width: "36px",
                  height: "36px",
                  backgroundColor: idx <= currentStep ? "var(--clarridge-navy)" : "#e5e7eb",
                  color: idx <= currentStep ? "#fff" : "#6c757d",
                }}
              >
                {idx + 1}
              </div>
              <div className={`small ${idx === currentStep ? "text-navy fw-semibold" : "text-muted"}`}>
                {label}
              </div>
            </div>
          ))}
        </div>

        {error && <div className="alert alert-danger" style={{ whiteSpace: "pre-line" }}>{error}</div>}

        {currentStep === 0 && (
          <div>
            <h4 className="text-navy fw-normal mb-4">Personal Information</h4>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="fw-semibold small mb-1 d-block">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter your full name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="fw-semibold small mb-1 d-block">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="Enter your email address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="fw-semibold small mb-1 d-block">Phone Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter your phone number"
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="fw-semibold small mb-1 d-block">Date of Birth</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </div>
            </div>
            <div className="row g-3 mb-3">
              {select("Programme", "programme", openProgrammes.map((p) => [p.id, p.name]))}
              {select("Track", "track", [["finance", "Finance"], ["technology", "Technology"], ["law", "Law"]])}
              {select("Country", "country", COUNTRIES.map((c) => [c, c]), { state: "" })}
              {form.country === "Nigeria"
                ? select("State of Residence", "state", NIGERIAN_STATES.map((n) => [n, n]))
                : input("State / Region", "state")}
              {input("University", "university", { list: "universities", placeholder: "Start typing, then pick from the list" })}
              {input("Course of Study", "course_of_study", { list: "courses", placeholder: "e.g. Law" })}
              {select("Academic Status", "academic_status", [["undergraduate", "Undergraduate"], ["graduate", "Graduate"]])}
              {form.academic_status === "undergraduate" &&
                select("Level", "level", [100, 200, 300, 400, 500, 600].map((l) => [`${l} Level`, `${l} Level`]))}
              {select("CGPA Scale", "cgpa_scale", [["5.0", "Out of 5.0"], ["4.0", "Out of 4.0"]])}
              {input("CGPA", "cgpa", { inputMode: "decimal", placeholder: "e.g. 4.25" })}
            </div>
            <datalist id="universities">{UNIVERSITIES.map((u) => <option key={u} value={u} />)}</datalist>
            <datalist id="courses">{COURSES.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
        )}

        {currentStep === 1 && (
          <div>
            <h4 className="text-navy fw-normal mb-4">Documents</h4>

            <label className="fw-semibold small mb-1 d-block">Upload Passport Photograph</label>
            <div
              className="border rounded p-4 text-center mb-4"
              style={{ borderStyle: "dashed", backgroundColor: "#f8f9fb", cursor: "pointer" }}
              onClick={() => document.getElementById("passport-input").click()}
            >
              <div style={{ fontSize: "1.5rem" }}>↑</div>
              <p className="mb-1 fw-semibold">Click to upload or drag and drop</p>
              <p className="small text-muted mb-0">JPG, PNG up to {MAX_FILE_SIZE_MB}MB</p>
              {passportPhoto && (
                <p className="small text-success mt-2 mb-0">
                  {passportPhoto.name} selected ({(passportPhoto.size / 1024 / 1024).toFixed(1)}MB)
                </p>
              )}
              <input
                id="passport-input"
                type="file"
                accept="image/jpeg,image/png"
                className="d-none"
                onChange={handlePassportPhotoChange}
              />
            </div>

            <label className="fw-semibold small mb-1 d-block">Upload CV</label>
            <div
              className="border rounded p-3 d-flex justify-content-between align-items-center mb-4"
              style={{ backgroundColor: "#f8f9fb", cursor: "pointer" }}
              onClick={() => document.getElementById("cv-input").click()}
            >
              <span className="small">
                {cvTranscript
                  ? `${cvTranscript.name} (${(cvTranscript.size / 1024 / 1024).toFixed(1)}MB)`
                  : `Click to upload PDF (up to ${MAX_FILE_SIZE_MB}MB)`}
              </span>
              {cvTranscript && <span className="small text-success fw-semibold">Uploaded ✓</span>}
              <input
                id="cv-input"
                type="file"
                accept="application/pdf"
                className="d-none"
                onChange={handleCvTranscriptChange}
              />
            </div>

            <label className="fw-semibold small mb-1 d-block">Upload Statement Of purpose</label>
            <div
              className="border rounded p-3 d-flex justify-content-between align-items-center"
              style={{ backgroundColor: "#f8f9fb", cursor: "pointer" }}
              onClick={() => document.getElementById("sop-input").click()}
            >
              <span className="small">
                {statementOfPurpose
                  ? `${statementOfPurpose.name} (${(statementOfPurpose.size / 1024 / 1024).toFixed(1)}MB)`
                  : `Click to upload PDF (up to ${MAX_FILE_SIZE_MB}MB)`}
              </span>
              {statementOfPurpose && <span className="small text-success fw-semibold">Uploaded ✓</span>}
              <input
                id="sop-input"
                type="file"
                accept="application/pdf"
                className="d-none"
                onChange={handleStatementOfPurposeChange}
              />
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div>
            <h4 className="text-navy fw-normal mb-4">Review Your Application</h4>
            <dl className="small">
              <dt className="text-muted">Full Name</dt>
              <dd className="fw-semibold">{form.full_name}</dd>
              <dt className="text-muted">Email</dt>
              <dd>{form.email}</dd>
              <dt className="text-muted">Phone</dt>
              <dd>{form.phone_number}</dd>
              <dt className="text-muted">Date of Birth</dt>
              <dd>{form.date_of_birth}</dd>
              <dt className="text-muted">Programme and Track</dt>
              <dd className="text-capitalize">{openProgrammes.find((p) => String(p.id) === form.programme)?.name} · {form.track}</dd>
              <dt className="text-muted">Location</dt>
              <dd>{form.state}, {form.country}</dd>
              <dt className="text-muted">Academic Status</dt>
              <dd className="text-capitalize">{form.academic_status}</dd>
              <dt className="text-muted">University</dt>
              <dd>{form.university}</dd>
              <dt className="text-muted">Course of Study</dt>
              <dd>{form.course_of_study}</dd>
              <dt className="text-muted">Level</dt>
              <dd>{form.level}</dd>
              <dt className="text-muted">CGPA</dt>
              <dd>{form.cgpa} / {form.cgpa_scale}</dd>
              <dt className="text-muted">Statement of purpose</dt>
              <dd>{statementOfPurpose?.name}</dd>
              <dt className="text-muted">Passport Photo</dt>
              <dd>{passportPhoto?.name}</dd>
              <dt className="text-muted">CV</dt>
              <dd>{cvTranscript?.name}</dd>
            </dl>
          </div>
        )}

        <div className="d-flex gap-2 mt-5">
          {currentStep > 0 && (
            <button type="button" className="btn btn-outline-secondary px-4" onClick={handleBack} disabled={submitting}>
              Back
            </button>
          )}
          {currentStep < STEPS.length - 1 ? (
            <button
              type="button"
              className="btn fw-bold px-4"
              style={{ backgroundColor: "var(--clarridge-gold)", borderColor: "var(--clarridge-gold)", color: "#fff" }}
              onClick={handleNext}
            >
              Save &amp; Continue
            </button>
          ) : (
            <button
              type="button"
              className="btn fw-bold px-4"
              style={{ backgroundColor: "var(--clarridge-gold)", borderColor: "var(--clarridge-gold)", color: "#fff" }}
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Apply;