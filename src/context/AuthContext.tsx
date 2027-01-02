"use client";

// Signing in: with Discord (our server does Discord's login and hands Firebase a one-time token) or
// with Google. `signIn()` — and `signInWithGoogle()`, which every older page still calls — opens the
// choice; when Discord login is not switched on yet it goes straight to Google.
// Also links Discord / Steam to the signed-in account (those return to the page they started on).
// Nothing of it is loaded before it is needed (WP-11): not Firebase (features/accounts/session.ts), not
// the dialogs, and not the question whether Discord is on, which only a sign-in asks (`prepareSignIn`).

import dynamic from "next/dynamic";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from "react";
import type { User } from "firebase/auth";
import { firebaseAuth, idToken, loadSignInDialog, watchVisitor } from "@/features/accounts";
import { useToast } from "@/hooks/use-toast";
import { setErrorContext } from "@/platform/errors/context";

const SignInDialog = dynamic(loadSignInDialog, { ssr: false });
const AccountMergeDialog = dynamic(() => import("@/components/auth/AccountMergeDialog").then(m => m.AccountMergeDialog), { ssr: false });

interface AuthContextType {
  user: User | null;
  loading: boolean;
  /** Opens the sign-in choice (Discord / Google) */
  signIn: () => void;
  /** Same as signIn (kept for the pages that call it) */
  signInWithGoogle: () => Promise<void>;
  signInWithDiscord: () => Promise<void>;
  /** Straight to Google (no choice dialog): for pages that show both buttons themselves */
  signInGoogleDirect: () => Promise<void>;
  /** Discord login is set up (null = not asked yet, or still asking) */
  discordLogin: boolean | null;
  /** Called by whatever shows the ways to sign in, when it shows them: asks about Discord, and gets Firebase ready for the click */
  prepareSignIn: () => void;
  /** Links Discord / Steam to the signed-in account; the browser comes back to this page */
  linkDiscord: () => Promise<void>;
  connectSteam: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const NONCE_KEY = "discord-login-nonce";

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  /** Null until the choice is opened for the first time */
  const [choosing, setChoosing] = useState<boolean | null>(null);
  const [discordOn, setDiscordOn] = useState<boolean | null>(null);
  /** Back from linking a Discord that has its own account: the merge to confirm */
  const [mergeTicket, setMergeTicket] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => watchVisitor(u => { setUser(u); setLoading(false); setErrorContext({ userId: u?.uid ?? null }); }), []);

  const asked = useRef<Promise<boolean> | null>(null);
  const discordIsOn = useCallback(() => asked.current ??= fetch("/api/login/providers").then(r => r.json()).then(p => !!p.discord).catch(() => false)
    .then(on => { setDiscordOn(on); return on; }), []);
  const prepareSignIn = useCallback(() => { void discordIsOn(); firebaseAuth().catch(() => {}); }, [discordIsOn]);

  // Back from Discord / Steam: finish the sign-in, or say what happened
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    const clean = () => {
      const u = new URL(window.location.href);
      ["konto", "powod", "steam", "bilet"].forEach(k => u.searchParams.delete(k));
      u.hash = "";
      window.history.replaceState(null, "", u.pathname + u.search);
    };
    const token = hash.get("discord-login");
    if (token) {
      const expected = sessionStorage.getItem(NONCE_KEY);
      sessionStorage.removeItem(NONCE_KEY);
      clean();
      // Only a sign-in this browser started (stops someone signing you into their account)
      if (!expected || expected !== hash.get("n")) { toast({ title: "Logowanie przerwane", description: "Spróbuj zalogować się jeszcze raz.", variant: "destructive" }); return; }
      firebaseAuth().then(auth => auth.withToken(token))
        .then(() => toast({ title: "Zalogowano przez Discord" }))
        .catch(() => toast({ title: "Nie udało się zalogować", description: "Spróbuj jeszcze raz.", variant: "destructive" }));
      return;
    }
    const k = query.get("konto");
    if (k || query.get("steam")) {
      if (k === "discord") toast({ title: "Discord połączony" });
      else if (k === "polacz" && query.get("bilet")) setMergeTicket(query.get("bilet"));
      else if (k === "steam") toast({ title: "Steam połączony" });
      else if (k === "blad") toast({ title: "Nie udało się", description: query.get("powod") ?? "Spróbuj jeszcze raz.", variant: "destructive" });
      if (query.get("steam") === "zajety") toast({ title: "To konto Steam jest już połączone z innym kontem", variant: "destructive" });
      clean();
    }
  }, [toast]);

  const google = useCallback(async () => {
    setChoosing(open => open && false);
    try {
      const result = await (await firebaseAuth()).withGoogle();
      if (result?.user) toast({ title: "Zalogowano" });
    } catch (error: any) {
      if (error.code !== "auth/popup-closed-by-user") toast({ title: "Nie udało się zalogować", description: "Spróbuj jeszcze raz.", variant: "destructive" });
    }
  }, [toast]);

  /** Starts a Discord / Steam round trip that comes back to this page */
  const goTo = useCallback(async (path: string, body: object, withToken: boolean) => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (withToken) headers.Authorization = `Bearer ${await idToken()}`;
    const r = await fetch(path, { method: "POST", headers, body: JSON.stringify({ origin: window.location.origin, next: window.location.pathname + window.location.search, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) { toast({ title: "Nie udało się", description: j.error ?? "Spróbuj jeszcze raz.", variant: "destructive" }); return; }
    window.location.href = j.url;
  }, [toast]);

  const signInWithDiscord = useCallback(async () => {
    const nonce = crypto.randomUUID();
    sessionStorage.setItem(NONCE_KEY, nonce);
    await goTo("/api/login/discord", { mode: "login", nonce }, false);
  }, [goTo]);
  const linkDiscord = useCallback(() => goTo("/api/login/discord", { mode: "link", nonce: crypto.randomUUID() }, true), [goTo]);
  const connectSteam = useCallback(() => goTo("/api/connect/steam", {}, true), [goTo]);

  const signIn = useCallback(async () => {
    prepareSignIn();
    if (await discordIsOn()) setChoosing(true); else void google();
  }, [prepareSignIn, discordIsOn, google]);

  const signOut = async () => {
    try {
      await (await firebaseAuth()).leave();
      toast({ title: "Wylogowano" });
    } catch {
      toast({ title: "Nie udało się wylogować", variant: "destructive" });
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signInWithGoogle: async () => signIn(), signInWithDiscord, signInGoogleDirect: google, discordLogin: discordOn, prepareSignIn, linkDiscord, connectSteam, signOut }}>
      {children}
      {mergeTicket && user && <AccountMergeDialog id={mergeTicket} onClose={() => setMergeTicket(null)} />}
      {choosing !== null && <SignInDialog open={choosing} onOpenChange={setChoosing} discord={signInWithDiscord} google={google} />}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
