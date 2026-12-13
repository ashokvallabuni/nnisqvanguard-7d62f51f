import { Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  KeyRound,
  Copy,
  Check,
  CheckCircle2,
  Mail,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { generateSecurePassword } from "@/shared/utils/password-generator";
import { completePasswordSetup } from "@/lib/auth.functions";

const passwordSchema = z.string().min(8, "Password must be at least 8 characters long");

export function CreatePasswordView({ defaultEmail = "" }: { defaultEmail?: string }) {
  const navigate = useNavigate();
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [requestEmail, setRequestEmail] = useState(defaultEmail);
  const [linkSent, setLinkSent] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;

    const initRecoverySession = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const rawHash = window.location.hash.startsWith("#")
          ? window.location.hash.substring(1)
          : window.location.hash;
        const hashParams = new URLSearchParams(rawHash);

        const errDesc =
          searchParams.get("error_description") ?? hashParams.get("error_description");
        if (errDesc) {
          if (active) {
            setLinkError(errDesc);
            setCheckingSession(false);
          }
          return;
        }

        const code = searchParams.get("code");
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && data.session?.user?.email && active) {
            setSessionEmail(data.session.user.email);
            if (window.history?.replaceState) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
            setCheckingSession(false);
            return;
          }
        }

        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token") ?? "";
        if (accessToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error && data.session?.user?.email && active) {
            setSessionEmail(data.session.user.email);
            if (window.history?.replaceState) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
            setCheckingSession(false);
            return;
          }
        }

        const { data } = await supabase.auth.getSession();
        if (data.session?.user?.email && active) {
          setSessionEmail(data.session.user.email);
        }
      } catch (err: any) {
        if (active) setLinkError(err?.message || "Unable to verify setup link.");
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    void initRecoverySession();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (
        (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "USER_UPDATED") &&
        session?.user?.email
      ) {
        setSessionEmail(session.user.email);
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleGeneratePassword = () => {
    const generated = generateSecurePassword(16);
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setCopied(false);
    toast.success("Strong password generated. Copy or save it before continuing.");
  };

  const handleCopyPassword = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success("Password copied to clipboard.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Please select and copy the password manually.");
    }
  };

  const handleRequestSetupLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = requestEmail.trim().toLowerCase();
    if (!target) {
      toast.error("Please enter your email address.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/create-password`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setLinkSent(true);
      toast.success("Password setup link sent! Check your email inbox.");
    } finally {
      setBusy(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    const pwdCheck = passwordSchema.safeParse(password);
    if (!pwdCheck.success) {
      toast.error(pwdCheck.error.errors[0].message);
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password,
        data: {
          password_setup_completed_at: new Date().toISOString(),
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      // Persist password_status + profile + enrollments in backend tables
      try {
        await completePasswordSetup();
      } catch (syncErr) {
        console.warn("[CreatePasswordView] Non-fatal metadata sync warning:", syncErr);
      }

      setCompleted(true);
      toast.success("Password saved! Your account is ready to log in.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoginWithNewPassword = async () => {
    // Sign out cleanly or navigate directly into login with confirmed credentials
    await supabase.auth.signOut().catch(() => null);
    void navigate({
      to: "/login",
      search: { next: "/academy" },
    });
  };

  if (checkingSession) {
    return (
      <main className="pt-24 pb-16 min-h-screen flex items-center justify-center px-4 bg-[#F8FAFC]">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[8px] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-8 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#1E3A5F] mx-auto" />
          <h1 className="text-lg font-bold text-[#0F172A]">Verifying Password Setup Session…</h1>
          <p className="text-xs text-[#475569]">Please wait while we validate your security token.</p>
        </div>
      </main>
    );
  }

  if (completed) {
    return (
      <main className="pt-24 pb-16 min-h-screen flex items-center justify-center px-4 bg-[#F8FAFC]">
        <div className="w-full max-w-md bg-white border border-[#BBF7D0] rounded-[8px] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-8 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A]">Password Created Successfully</h1>
            <p className="text-sm text-[#475569] mt-2">
              Password saved securely for <strong className="text-[#0F172A]">{sessionEmail}</strong>.
              Your course access is active.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <Button
              type="button"
              onClick={() => void navigate({ to: "/academy" })}
              className="w-full bg-[#1E3A5F] hover:bg-[#152C4A] text-white"
            >
              Open Academy (All Courses)
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleLoginWithNewPassword}
              className="w-full"
            >
              Test Sign In at Login Page
            </Button>
          </div>
        </div>
      </main>
    );
  }

  if (!sessionEmail) {
    return (
      <main className="pt-24 pb-16 min-h-screen flex items-center justify-center px-4 bg-[#F8FAFC]">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[8px] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-8">
          <div className="text-center mb-6">
            <img
              src="/assets/nisq-logo.webp"
              alt="NISQ Vanguard"
              width={64}
              height={64}
              className="w-14 h-14 mx-auto rounded-[8px] object-contain mb-4"
            />
            <h1 className="text-2xl font-bold text-[#0F172A]">Create or Reset Password</h1>
            <p className="text-sm text-[#475569] mt-2">
              {linkSent
                ? `We sent a secure password setup link to ${requestEmail}.`
                : "Enter your registered email address to receive a one-time setup link where you can generate and save your password."}
            </p>
          </div>

          {linkError && (
            <div className="mb-4 p-3 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {linkError}
            </div>
          )}

          {linkSent ? (
            <div className="space-y-4 text-center">
              <div className="p-4 rounded-[6px] bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#15803D] flex items-center justify-center gap-2">
                <Mail className="w-4 h-4 shrink-0" />
                <span>Open the link in your email to generate your password and log in.</span>
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link to="/login">Return to Login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleRequestSetupLink} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#0F172A]">Email Address</label>
                <input
                  type="email"
                  value={requestEmail}
                  onChange={(e) => setRequestEmail(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#1E3A5F]"
                  placeholder="name@example.com"
                  disabled={busy}
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-[#1E3A5F] hover:bg-[#152C4A] text-white"
                disabled={busy}
              >
                {busy ? "Sending Setup Link..." : "Send Password Setup Link"}
              </Button>
              <p className="text-center text-xs text-[#475569]">
                Already have a password?{" "}
                <Link to="/login" className="text-[#1E3A5F] font-semibold hover:underline">
                  Log in
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="pt-24 pb-16 min-h-screen flex items-center justify-center px-4 bg-[#F8FAFC]">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[8px] shadow-[0_1px_3px_rgba(15,23,42,0.06)] p-8">
        <div className="text-center mb-6">
          <img
            src="/assets/nisq-logo.webp"
            alt="NISQ Vanguard"
            width={64}
            height={64}
            className="w-14 h-14 mx-auto rounded-[8px] object-contain mb-4"
          />
          <h1 className="text-2xl font-bold text-[#0F172A]">Generate &amp; Set Password</h1>
          <p className="text-sm text-[#475569] mt-1.5">
            Setting password for <strong className="text-[#1E3A5F]">{sessionEmail}</strong>
          </p>
        </div>

        <form onSubmit={handleSavePassword} className="space-y-4">
          <div className="p-3 rounded-[6px] bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#1E3A5F] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Use a strong password
            </span>
            <button
              type="button"
              onClick={handleGeneratePassword}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#1E3A5F] hover:bg-[#152C4A] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Generate Password
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#0F172A]">New Password</label>
              {password && (
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A5F] hover:underline cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-[#15803D]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy Password
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] px-3 py-2 text-sm text-[#0F172A] font-mono focus:outline-none focus:border-[#1E3A5F] transition-colors pr-10"
                placeholder="Min 8 characters"
                disabled={busy}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {password && (
              <div className="flex gap-1 mt-2">
                <div
                  className={`h-1 flex-1 rounded-full ${
                    password.length >= 8 ? "bg-[#15803D]" : "bg-[#B91C1C]"
                  }`}
                />
                <div
                  className={`h-1 flex-1 rounded-full ${
                    password.length >= 10 ? "bg-[#15803D]" : "bg-[#E2E8F0]"
                  }`}
                />
                <div
                  className={`h-1 flex-1 rounded-full ${
                    password.length >= 12 && /[A-Z]/.test(password) && /[0-9]/.test(password)
                      ? "bg-[#15803D]"
                      : "bg-[#E2E8F0]"
                  }`}
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0F172A]">Confirm Password</label>
            <input
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] px-3 py-2 text-sm text-[#0F172A] font-mono focus:outline-none focus:border-[#1E3A5F] transition-colors"
              placeholder="Re-enter password"
              disabled={busy}
              required
            />
          </div>

          <Button
            type="submit"
            className="w-full mt-2 bg-[#1E3A5F] hover:bg-[#152C4A] text-white"
            disabled={busy}
          >
            {busy ? "Saving Password..." : "Save Password & Activate Access"}
          </Button>
        </form>
      </div>
    </main>
  );
}
