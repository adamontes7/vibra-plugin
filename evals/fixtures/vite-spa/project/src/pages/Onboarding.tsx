import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Copy, Loader2, Mail, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const STEPS = ["Profile", "Team", "Plan", "Setup"] as const;

const PLANS = [
  { id: "free", name: "Free", price: "$0", blurb: "Up to 3 people" },
  { id: "team", name: "Team", price: "$12", blurb: "Unlimited people, shared boards" },
  { id: "business", name: "Business", price: "$29", blurb: "SSO, audit log, priority support" },
] as const;

type PlanId = (typeof PLANS)[number]["id"];

const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invited, setInvited] = useState<string[]>([]);
  const [plan, setPlan] = useState<PlanId>("team");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const inviteLink = `https://crewboard.app/join/${company.toLowerCase().replace(/\s+/g, "-") || "your-team"}`;

  // Step 4: fake workspace provisioning
  useEffect(() => {
    if (step !== 3) return;
    const t = setTimeout(() => setDone(true), 4000);
    return () => clearTimeout(t);
  }, [step]);

  const next = () => {
    if (step === 0 && (!name.trim() || !company.trim())) {
      setError("Please fill in your name and company to continue.");
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    setError(null);
    setStep((s) => Math.max(s - 1, 0));
  };

  const sendInvite = () => {
    if (!/^\S+@\S+\.\S+$/.test(inviteEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setInvited((list) => [...list, inviteEmail]);
    setInviteEmail("");
    toast.success(`Invite sent to ${inviteEmail}`);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(inviteLink);
    toast("Invite link copied to clipboard");
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      <ol className="mb-8 flex items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium",
                i < step ? "bg-primary text-white" : i === step ? "border-2 border-primary text-primary" : "bg-muted text-muted-foreground",
              )}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className="text-sm">{label}</span>
          </li>
        ))}
      </ol>

      <Card>
        <CardHeader>
          <CardTitle>{STEPS[step]}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {step === 0 && (
            <>
              <Input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
            </>
          )}

          {step === 1 && (
            <>
              <div className="flex gap-2">
                <Input placeholder="teammate@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                <Button onClick={sendInvite}>
                  <Mail className="h-4 w-4" /> Invite
                </Button>
              </div>
              {invited.length > 0 && <p className="text-sm text-muted-foreground">Invited: {invited.join(", ")}</p>}
              <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
                <span className="flex-1 truncate font-mono">{inviteLink}</span>
                <Button variant="ghost" size="sm" onClick={copyLink}>
                  <Copy className="h-4 w-4" /> Copy
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {PLANS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPlan(p.id)}
                  className={cn("rounded-lg border p-4 text-left transition", plan === p.id ? "border-primary ring-2 ring-primary" : "border-slate-200 hover:border-slate-300")}
                >
                  <div className="font-medium">{p.name}</div>
                  <div className="text-2xl font-bold">{p.price}</div>
                  <div className="text-xs text-muted-foreground">{p.blurb}</div>
                </button>
              ))}
            </div>
          )}

          {step === 3 && !done && (
            <div className="flex flex-col items-center gap-3 py-8 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              Setting up your workspace...
            </div>
          )}

          {step === 3 && done && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <PartyPopper className="h-10 w-10 text-primary" />
              <p className="text-lg font-medium">You're all set, {name.split(" ")[0]}!</p>
              <Button onClick={() => navigate("/priorities")}>Go to your priorities</Button>
            </div>
          )}

          {step < 3 && (
            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={back} disabled={step === 0}>
                Back
              </Button>
              <Button onClick={next}>{step === 2 ? "Create workspace" : "Next"}</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Onboarding;
