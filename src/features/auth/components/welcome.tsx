"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Icon, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@actocodes/next-components";
import circleCheck from "@iconify-icons/lucide/circle-check";
import clockAlert from "@iconify-icons/lucide/clock-alert";
import eye from "@iconify-icons/lucide/eye";
import eyeOff from "@iconify-icons/lucide/eye-off";
import mailCheck from "@iconify-icons/lucide/mail-check";
import { Brand } from "@/shared/components/brand";
import { ThemeSwitcher } from "@/shared/components/theme-switcher";
import { useAuth, useRecovery } from "../hooks/use-auth";

type Screen = "welcome" | "recovery" | "sent" | "reset" | "reset-done" | "expired";
type AccountMode = "sign-in" | "register";

function Shell({ children, recovery }: { children: ReactNode; recovery: boolean }) {
  return (
    <div className="min-h-screen">
      <aside className="fixed top-0 left-0 h-screen w-12 overflow-hidden border-r border-border-subtle bg-surface-elevated sm:w-32 lg:w-1/2">
        <img src="/welcome-board.jpg" alt="Wooden tic-tac-toe board on a bright desk" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 hidden items-center justify-between gap-4 border-t border-border-subtle bg-surface-overlay/90 p-6 lg:flex">
          <div>
            <p className="type-label">Classic 3×3 strategy</p>
            <p className="type-caption mt-1 text-text-secondary">Play quick rounds solo, pass-and-play, or track your match history.</p>
          </div>
          <span className="type-caption shrink-0 rounded-full border border-border-subtle bg-surface-bg px-3 py-1 text-brand-primary">{recovery ? "Account recovery" : "Ready to play"}</span>
        </div>
      </aside>
      <div className="ml-12 flex min-h-screen min-w-0 flex-col px-3 pt-32 pb-6 sm:ml-32 sm:px-10 sm:pt-24 lg:ml-[50%] lg:px-12 lg:pb-8">
        <header className="fixed top-0 right-0 left-12 z-30 flex h-32 flex-wrap items-center justify-between gap-4 bg-surface-bg px-3 py-2 sm:left-32 sm:h-24 sm:px-10 sm:py-4 lg:left-1/2 lg:px-12">
          <a href="/" className="flex items-center gap-2 text-text-primary no-underline">
            <Brand />
          </a>
          <ThemeSwitcher floatingError />
        </header>
        <main className="mx-auto my-auto flex w-full max-w-md flex-col gap-6 py-6">{children}</main>
      </div>
    </div>
  );
}

function Field({ label, id, type = "text", hint, ...props }: {
  label: string; id: string; type?: string; hint?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "type">) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="type-label">{label}</label>
      {type === "password" ? <PasswordInput id={id} {...props} /> : <Input id={id} type={type} className="min-h-11 bg-surface-bg" {...props} />}
      {hint && <p className="type-caption text-text-secondary">{hint}</p>}
    </div>
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="min-h-11 bg-surface-bg pr-12" />
      <button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-primary">
        <Icon icon={visible ? eyeOff : eye} size={18} />
      </button>
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return message ? <div role="alert" className="type-body-sm rounded-md border border-status-error bg-surface-bg p-3 text-status-error">{message}</div> : null;
}

export function Welcome({ flow = "welcome" }: { flow?: "welcome" | "recovery" | "reset" }) {
  const router = useRouter();
  const { session, checking, error, setError, authenticate } = useAuth();
  const recovery = useRecovery();
  const [screen, setScreen] = useState<Screen>(flow);
  const [mode, setMode] = useState<AccountMode>("sign-in");
  const [errorTarget, setErrorTarget] = useState<"account" | "guest">("account");
  const [resetToken, setResetToken] = useState("");
  const [pending, setPending] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [resetReady, setResetReady] = useState(flow !== "reset");
  const resetInitialized = useRef(false);

  useEffect(() => {
    if (flow !== "reset" || resetInitialized.current) return;
    resetInitialized.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (token) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setResetToken(token);
      setScreen("reset");
    } else {
      setScreen("expired");
    }
    setResetReady(true);
  }, [flow]);

  useEffect(() => {
    if (flow === "welcome" && session) router.replace("/lobby");
  }, [flow, router, session]);

  function navigate(next: "welcome" | "recovery") {
    setError("");
    if (next === flow) setScreen(next);
    else router.push(next === "welcome" ? "/" : "/account-recovery");
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>, kind: AccountMode | "guest") {
    event.preventDefault();
    setErrorTarget(kind === "guest" ? "guest" : "account");
    const form = new FormData(event.currentTarget);
    const displayName = String(form.get("displayName") ?? "").trim();
    if (kind !== "sign-in" && !displayName) {
      setError("Enter a display name to continue.");
      return;
    }
    setPending(true);
    try {
      await authenticate(kind, {
        displayName,
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });
    } finally {
      setPending(false);
    }
  }

  async function submitRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setError("");
    setPending(true);
    try {
      await recovery.request(email);
      setScreen("sent");
    } catch {
      setError("We couldn't send reset instructions. Wait a moment and try again.");
    } finally {
      setPending(false);
    }
  }

  async function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) {
      setError("Those passwords don't match. Enter the same password in both fields.");
      return;
    }
    setError("");
    setPending(true);
    try {
      await recovery.reset(resetToken, password);
      setResetToken("");
      setPassword("");
      setConfirmation("");
      setScreen("reset-done");
    } catch (caught) {
      if (recovery.errorStatus(caught) === 400) {
        setResetToken("");
        setScreen("expired");
      } else {
        setError("We couldn't update your password. Check your connection and try again.");
      }
    } finally {
      setPending(false);
    }
  }

  const backToSignIn = <Button variant="outline" className="w-full" onClick={() => navigate("welcome")}>Return to sign in</Button>;

  if (!resetReady) return <Shell recovery><p role="status" className="type-body">Opening password recovery...</p></Shell>;

  return (
    <Shell recovery={screen !== "welcome"}>
      {screen === "welcome" && (
        <>
          <div>
            <h1 className="type-display">Ready to play?</h1>
            <p className="type-body mt-2 text-text-secondary">Sign in to save your matches, create an account, or jump right in as a guest.</p>
          </div>
          {checking || session ? <p className="type-body text-text-secondary">Checking your session...</p> : (
            <>
              <Card className="flex flex-col gap-5 bg-surface-elevated p-6">
                <Tabs value={mode} onValueChange={(value) => { if (value === "sign-in" || value === "register") { setMode(value); setError(""); } }}>
                  <TabsList aria-label="Account options" className="grid w-full grid-cols-2">
                    <TabsTrigger value="sign-in">Sign in</TabsTrigger>
                    <TabsTrigger value="register">Create account</TabsTrigger>
                  </TabsList>
                <TabsContent value={mode} className="mt-5">
                <ErrorMessage message={error} />
                <form key={mode} className="mt-4 flex flex-col gap-4" onSubmit={(event) => void submitAuth(event, mode)}>
                  {mode === "register" && <Field label="Display name" id="register-name" name="displayName" placeholder="e.g. Jordan" maxLength={80} required hint="Shown to opponents on the scoreboard." autoComplete="nickname" />}
                  <Field label="Email" id="account-email" name="email" type="email" placeholder="you@example.com" maxLength={254} required autoComplete="email" />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="account-password" className="type-label">Password</label>
                      {mode === "sign-in" && <button type="button" className="type-caption text-brand-primary hover:underline" onClick={() => navigate("recovery")}>Forgot password?</button>}
                    </div>
                    <div className="mt-2"><PasswordInput id="account-password" name="password" placeholder={mode === "sign-in" ? "Enter your password" : "Create a password"} required minLength={mode === "register" ? 10 : 1} maxLength={256} autoComplete={mode === "register" ? "new-password" : "current-password"} /></div>
                    {mode === "register" && <p className="type-caption mt-2 text-text-secondary">Use 10–256 characters.</p>}
                  </div>
                  <Button type="submit" disabled={pending} className="min-h-11 w-full">{mode === "sign-in" ? "Sign in" : "Create account"}</Button>
                </form>
                </TabsContent>
                </Tabs>
              </Card>
              <Card className="flex flex-col gap-4 bg-surface-elevated p-6">
                <div><h2 className="type-h3">Continue as guest</h2><p className="type-body-sm mt-1 text-text-secondary">Jump into a quick match with just a display name. Guest sessions are temporary and stay separate from registered accounts.</p></div>
                <ErrorMessage message={errorTarget === "guest" ? error : ""} />
                <form className="flex flex-col gap-4" onSubmit={(event) => void submitAuth(event, "guest")}>
                  <Field label="Display name" id="guest-name" name="displayName" placeholder="e.g. Guest Player" maxLength={80} required />
                  <Button variant="outline" type="submit" disabled={pending} className="min-h-11 w-full">Continue as guest</Button>
                </form>
              </Card>
            </>
          )}
        </>
      )}
      {screen === "recovery" && (
        <>
          <div><h1 className="type-display">Reset your password</h1><p className="type-body mt-2 text-text-secondary">Enter your email address and we&apos;ll send reset instructions if an account exists for it.</p></div>
          <Card className="flex flex-col gap-6 bg-surface-elevated p-6">
            <ErrorMessage message={error} />
            <form className="flex flex-col gap-4" onSubmit={(event) => void submitRecovery(event)}>
              <Field label="Email" id="recovery-email" name="email" type="email" placeholder="you@example.com" maxLength={254} required autoComplete="email" />
              <Button type="submit" disabled={pending} className="min-h-11 w-full">Send reset instructions</Button>
            </form>
            <footer className="flex justify-center border-t border-border-subtle pt-4"><Button variant="ghost" onClick={() => navigate("welcome")}>Back to sign in</Button></footer>
          </Card>
        </>
      )}
      {screen === "sent" && (
        <Card className="flex flex-col gap-6 bg-surface-elevated p-6">
          <header className="flex flex-col items-start gap-4"><span className="grid size-12 place-items-center rounded-full border border-border-subtle bg-surface-bg text-brand-primary"><Icon icon={mailCheck} size={24} /></span><div><h1 className="type-h1">Check your email</h1><p className="type-body mt-2 text-text-secondary">If an account is registered with that email address, reset instructions may be sent.</p></div></header>
          <p className="type-body-sm rounded-md border border-border-subtle bg-surface-bg p-4 text-text-secondary">Messages can take a minute to arrive. Check your spam or junk folder if you don&apos;t see it soon.</p>
          <footer className="flex flex-col gap-3"><Button onClick={() => navigate("welcome")}>Return to sign in</Button><Button variant="outline" onClick={() => navigate("recovery")}>Try a different email</Button></footer>
        </Card>
      )}
      {screen === "reset" && (
        <>
          <div><h1 className="type-display">Create a new password</h1><p className="type-body mt-2 text-text-secondary">Choose a new password between 10 and 256 characters to secure your account.</p></div>
          <Card className="flex flex-col gap-6 bg-surface-elevated p-6">
            <ErrorMessage message={error} />
            <form className="flex flex-col gap-4" onSubmit={(event) => void submitReset(event)}>
              <Field label="New password" id="new-password" type="password" placeholder="Enter new password" minLength={10} maxLength={256} required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} hint="Use 10–256 characters." />
              <Field label="Confirm new password" id="confirm-password" type="password" placeholder="Re-enter new password" minLength={10} maxLength={256} required autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
              <Button type="submit" disabled={pending} className="min-h-11 w-full">Update password</Button>
            </form>
            {backToSignIn}
          </Card>
        </>
      )}
      {screen === "expired" && <Card className="flex flex-col gap-6 bg-surface-elevated p-6"><header className="flex flex-col items-start gap-4"><span className="grid size-12 place-items-center rounded-full border border-border-subtle bg-surface-bg text-status-warning"><Icon icon={clockAlert} size={24} /></span><div><h1 className="type-h1">This reset link has expired</h1><p className="type-body mt-2 text-text-secondary">Password reset links are valid for a limited time and can only be used once. Request a new link to continue.</p></div></header><footer className="flex flex-col gap-3"><Button onClick={() => navigate("recovery")}>Request a new link</Button>{backToSignIn}</footer></Card>}
      {screen === "reset-done" && <Card className="flex flex-col gap-6 bg-surface-elevated p-6"><header className="flex flex-col items-start gap-4"><span className="grid size-12 place-items-center rounded-full border border-border-subtle bg-surface-bg text-status-success"><Icon icon={circleCheck} size={24} /></span><div><h1 className="type-h1">Password updated</h1><p className="type-body mt-2 text-text-secondary">Your password has been changed. You can now sign in with your new password.</p></div></header>{backToSignIn}</Card>}
    </Shell>
  );
}
