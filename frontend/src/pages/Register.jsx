import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { describeError, fieldErrors } from "../api/client";
import AuthShell from "../components/AuthShell.jsx";
import { Field } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ username: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    if (values.password !== values.confirm) {
      setErrors({ confirm: "Passwords do not match." });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await register({ username: values.username.trim(), email: values.email.trim(), password: values.password });
      navigate("/", { replace: true });
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(describeError(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute, then you can book your first event."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-ink underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Username" error={errors.username}>
          <input className="field" autoComplete="username" required autoFocus value={values.username} onChange={set("username")} aria-invalid={errors.username ? true : undefined} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className="field" type="email" autoComplete="email" required value={values.email} onChange={set("email")} aria-invalid={errors.email ? true : undefined} />
        </Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters, not too common.">
          <input className="field" type="password" autoComplete="new-password" required minLength={8} value={values.password} onChange={set("password")} aria-invalid={errors.password ? true : undefined} />
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          <input className="field" type="password" autoComplete="new-password" required value={values.confirm} onChange={set("confirm")} aria-invalid={errors.confirm ? true : undefined} />
        </Field>
        {formError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {formError}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
