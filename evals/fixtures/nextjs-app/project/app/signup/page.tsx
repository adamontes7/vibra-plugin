"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type Errors = Partial<Record<"name" | "email" | "password", string>>;

function validate(name: string, email: string, password: string): Errors {
  const errors: Errors = {};
  if (!name.trim()) errors.name = "Tell us your name";
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "That email doesn't look right";
  if (password.length < 8) errors.password = "Use at least 8 characters";
  return errors;
}

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(name, email, password);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // shake the form so people notice
      document.getElementById("signup-form")?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
        { duration: 300 },
      );
      return;
    }

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 600)); // fake API call
    setSubmitting(false);
    toast.success(`Welcome to Taskly, ${name.split(" ")[0]}!`);
    router.push("/todos");
  }

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <form id="signup-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Name" value={name} onChange={setName} error={errors.name} />
        <Field label="Email" type="email" value={email} onChange={setEmail} error={errors.email} />
        <Field label="Password" type="password" value={password} onChange={setPassword} error={errors.password} />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Sign up"}
        </button>
      </form>
    </div>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; error?: string; type?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={`w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 ${props.error ? "border-red-500" : "border-zinc-300"}`}
      />
      {props.error && <span className="text-sm text-red-600">{props.error}</span>}
    </label>
  );
}
