import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { requestPasswordReset, resetPassword } from "../api/auth";
import { parseApiError } from "../utils/apiErrors";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotPassword() {
  const navigate = useNavigate();

  // Step 1: ask for the email. Step 2: enter the code and a new password.
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({ otp: "", new_password: "", confirm_password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sendCode = async ({ isResend = false } = {}) => {
    setServerError("");
    setNotice("");

    const trimmed = email.trim();
    if (!trimmed) {
      setErrors({ email: "Email is required." });
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setErrors({ email: "Enter a valid email address." });
      return;
    }
    setErrors({});

    document.activeElement?.blur();
    setSubmitting(true);
    try {
      await requestPasswordReset({ email: trimmed });
      setStep("reset");
      setForm({ otp: "", new_password: "", confirm_password: "" });
      setNotice(
        isResend
          ? "A new code has been sent if that email is registered."
          : "If that email is registered, we've sent a 6-digit code to it."
      );
    } catch (err) {
      const { fieldErrors, message } = parseApiError(err, ["email"]);
      setErrors(fieldErrors);
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const validateReset = () => {
    const next = {};
    if (!/^\d{6}$/.test(form.otp)) next.otp = "Enter the 6-digit code.";
    if (!form.new_password) next.new_password = "New password is required.";
    else if (form.new_password.length < 8) next.new_password = "Password must be at least 8 characters.";
    if (!form.confirm_password) next.confirm_password = "Please confirm your password.";
    else if (form.new_password !== form.confirm_password) next.confirm_password = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitReset = async (e) => {
    e.preventDefault();
    setServerError("");
    setNotice("");
    if (submitting || !validateReset()) return;

    document.activeElement?.blur();
    setSubmitting(true);
    try {
      await resetPassword({ email: email.trim(), ...form });
      navigate("/login", {
        replace: true,
        state: { message: "Your password has been reset. You can now log in." },
      });
    } catch (err) {
      const { fieldErrors, message } = parseApiError(err, ["otp", "new_password", "confirm_password"]);
      setErrors(fieldErrors);
      if (message) setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-white py-5 px-3">
      <div className="w-100" style={{ maxWidth: "400px" }}>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm mb-4 d-inline-flex align-items-center gap-1"
          onClick={() => (step === "reset" ? setStep("email") : navigate("/login"))}
          style={{ minHeight: "38px", paddingLeft: "1rem", paddingRight: "1rem" }}
          disabled={submitting}
        >
          ← Back
        </button>

        <div className="text-center mb-4">
          <h2 className="text-navy fw-bold">
            {step === "email" ? "Forgot your password?" : "Reset your password"}
          </h2>
          <p className="text-muted">
            {step === "email" ? (
              "Enter your email and we'll send you a code to reset it."
            ) : (
              <>
                Enter the code sent to <strong>{email.trim()}</strong> and choose a new password.
              </>
            )}
          </p>
        </div>

        {notice && <div className="alert alert-success py-2 small">{notice}</div>}
        {serverError && <div className="alert alert-danger py-2 small">{serverError}</div>}

        {step === "email" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!submitting) sendCode();
            }}
            noValidate
          >
            <div className="form-floating mb-4">
              <input
                type="email"
                name="email"
                id="email"
                className={`form-control ${errors.email ? "is-invalid" : ""}`}
                placeholder="Email Address"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors({});
                }}
                disabled={submitting}
                autoComplete="email"
                autoFocus
              />
              <label htmlFor="email">Email Address</label>
              {errors.email && <div className="invalid-feedback">{errors.email}</div>}
            </div>

            <button type="submit" className="btn btn-navy w-100 py-2" disabled={submitting}>
              {submitting ? "Sending code..." : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={submitReset} noValidate>
            <div className="form-floating mb-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                name="otp"
                id="otp"
                className={`form-control text-center ${errors.otp ? "is-invalid" : ""}`}
                placeholder="Enter code"
                value={form.otp}
                onChange={(e) => updateField("otp", e.target.value.replace(/\D/g, "").slice(0, 6))}
                style={{ letterSpacing: "0.5em", fontSize: "1.25rem" }}
                disabled={submitting}
                autoComplete="one-time-code"
                autoFocus
              />
              <label htmlFor="otp">6-Digit Code</label>
              {errors.otp && <div className="invalid-feedback">{errors.otp}</div>}
            </div>

            <div className="form-floating mb-3">
              <input
                type="password"
                name="new_password"
                id="new_password"
                className={`form-control ${errors.new_password ? "is-invalid" : ""}`}
                placeholder="New Password"
                value={form.new_password}
                onChange={(e) => updateField("new_password", e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
              />
              <label htmlFor="new_password">New Password</label>
              {errors.new_password && <div className="invalid-feedback">{errors.new_password}</div>}
            </div>

            <div className="form-floating mb-4">
              <input
                type="password"
                name="confirm_password"
                id="confirm_password"
                className={`form-control ${errors.confirm_password ? "is-invalid" : ""}`}
                placeholder="Confirm New Password"
                value={form.confirm_password}
                onChange={(e) => updateField("confirm_password", e.target.value)}
                disabled={submitting}
                autoComplete="new-password"
              />
              <label htmlFor="confirm_password">Confirm New Password</label>
              {errors.confirm_password && (
                <div className="invalid-feedback">{errors.confirm_password}</div>
              )}
            </div>

            <button type="submit" className="btn btn-navy w-100 py-2" disabled={submitting}>
              {submitting ? "Resetting..." : "Reset Password"}
            </button>

            <p className="text-center text-muted mt-4 small">
              Code expires in 3 minutes. Didn't get it? Check your spam folder or{" "}
              <span
                role="button"
                className="text-navy fw-semibold"
                onClick={() => !submitting && sendCode({ isResend: true })}
              >
                send a new code
              </span>
              .
            </p>
          </form>
        )}

        <p className="text-center text-muted mt-4 small">
          Remembered it?{" "}
          <span
            role="button"
            className="text-navy fw-semibold"
            onClick={() => !submitting && navigate("/login")}
          >
            Log in
          </span>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
