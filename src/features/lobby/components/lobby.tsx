"use client";

import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, Icon } from "@actocodes/next-components";
import arrowLeft from "@iconify-icons/lucide/arrow-left";
import gamepad from "@iconify-icons/lucide/gamepad-2";
import history from "@iconify-icons/lucide/history";
import logOut from "@iconify-icons/lucide/log-out";
import mail from "@iconify-icons/lucide/mail";
import menu from "@iconify-icons/lucide/menu";
import settings from "@iconify-icons/lucide/settings";
import trophy from "@iconify-icons/lucide/trophy";
import user from "@iconify-icons/lucide/user-round";
import users from "@iconify-icons/lucide/users";
import x from "@iconify-icons/lucide/x";
import { Brand } from "@/shared/components/brand";
import { ThemeSwitcher } from "@/shared/components/theme-switcher";
import { useAuth } from "@/features/auth";
import { useLocalGame } from "@/features/game";
import type { Game, GameOptions, LocalMode } from "@/features/game";
import { FloatingReport, PlayerReport, useHub } from "@/features/hub";
import { usePresence } from "../hooks/use-presence";

type Props = {
  identity: { id: string; displayName: string; isGuest: boolean };
  token: string;
  onSignOut: () => Promise<boolean>;
  authError: string;
  children: ReactNode;
};

const paths = {
  lobby: "/lobby",
  setup: "/play/local",
  board: "/play/board",
  matchmaking: "/play/online",
  private: "/play/online/private",
  invitations: "/invitations",
  history: "/stats",
  leaderboard: "/leaderboard",
  settings: "/profile",
} as const;
type Screen = keyof typeof paths;

type HubProps = {
  token: string;
  identity: Props["identity"];
  onGame: (game: Game) => void;
  onLobby: () => void;
};
type LobbyContextValue = {
  identity: Props["identity"];
  hubProps: HubProps;
  count: number | null;
  localGame: ReturnType<typeof useLocalGame>;
  matchingGame: Game | null;
  options: GameOptions;
  setOptions: (options: GameOptions) => void;
  privateRoom: { game: Game; code?: string } | null;
  setPrivateRoom: (room: { game: Game; code?: string } | null) => void;
  queueMode: "casual" | "ranked";
  setQueueMode: (mode: "casual" | "ranked") => void;
  profilePending: boolean;
  setDisplayName: (name: string) => void;
  navigate: (screen: Screen) => void;
  openSetup: (mode: LocalMode) => void;
  startGame: () => Promise<void>;
  play: (position: number) => Promise<void>;
  signOut: () => Promise<void>;
  setReportOpen: (open: boolean) => void;
};
const LobbyContext = createContext<LobbyContextValue | null>(null);

export function useLobby() {
  const context = useContext(LobbyContext);
  if (!context) throw new Error("Lobby screens require the authenticated layout");
  return context;
}

export function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const { session, checking, error, endSession } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!checking && !session && !error) router.replace("/");
  }, [checking, session, error, router]);

  if (checking) return <p role="status" className="type-body p-6">Checking your session...</p>;
  if (!session) return error
    ? <div role="alert" className="type-body p-6">{error} <Button variant="outline" onClick={() => window.location.reload()}>Reload page</Button></div>
    : <p role="status" className="type-body p-6">Opening sign in...</p>;
  return <LobbyLayout identity={session.identity} token={session.token} onSignOut={endSession} authError={error}>{children}</LobbyLayout>;
}

function LobbyLayout({ identity, token, onSignOut, authError, children }: Props) {
  const router = useRouter();
  const pathname = usePathname().replace(/\/+$/, "");
  const screen = (Object.keys(paths) as Screen[]).find((key) => paths[key] === pathname);
  function setScreen(next: Screen) { router.push(paths[next]); }
  const [displayName, setDisplayName] = useState(identity.displayName);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [privateRoom, setPrivateRoom] = useState<{ game: Game; code?: string } | null>(null);
  const [queueMode, setQueueMode] = useState<"casual" | "ranked">("casual");
  const [options, setOptions] = useState<GameOptions>({ mode: "computer", mark: "X", difficulty: "medium" });
  const [signingOut, setSigningOut] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const { count, error, retryPresence, leavePresence, resumePresence } = usePresence(token);
  const hub = useHub(token);
  const profile = useQuery({ queryKey: ["profile", identity.id], queryFn: hub.profile });
  const localGame = useLocalGame(token, identity.id, screen === "board");
  const initializedPreference = useRef(false);
  const optionsChanged = useRef(false);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const sidebarCloseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!sidebarOpen) return;
    sidebarCloseRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        sidebarToggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    function handleChange(event: MediaQueryListEvent) {
      if (event.matches) setSidebarOpen(false);
    }
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);
  useEffect(() => {
    if (!profile.data || initializedPreference.current) return;
    initializedPreference.current = true;
    if (!optionsChanged.current && (profile.data.preferredMark === "X" || profile.data.preferredMark === "O")) {
      setOptions((current) => ({ ...current, mark: profile.data.preferredMark === "O" ? "O" : "X" }));
    }
  }, [profile.data]);
  const game = localGame.game;
  const matchingGame = game && (game.mode === "same-device" || game.mode === "computer") && (game.mode === "same-device" ? "local" : "computer") === options.mode
    && game.playerMark === options.mark
    && (options.mode === "local" || game.difficulty === options.difficulty) ? game : null;

  function openSetup(mode: LocalMode) {
    setOptions((current) => ({ ...current, mode, mark: profile.data?.preferredMark === "X" || profile.data?.preferredMark === "O" ? profile.data.preferredMark : current.mark }));
    setScreen("setup");
  }

  async function play(position: number) {
    if (!await localGame.play(position) || !profile.data) return;
    setFeedbackError("");
    if (profile.data.hapticsEnabled && typeof navigator.vibrate === "function") {
      try { navigator.vibrate(30); }
      catch { setFeedbackError("Haptic feedback couldn't be played. Check your device settings."); }
    }
    if (profile.data.soundEnabled && typeof AudioContext !== "undefined") {
      try {
        const context = new AudioContext();
        if (context.state === "suspended") await context.resume();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 440;
        gain.gain.value = 0.05;
        oscillator.connect(gain).connect(context.destination);
        oscillator.onended = () => { void context.close().catch(() => setFeedbackError("Sound couldn't be played. Check your browser audio settings.")); };
        oscillator.start();
        oscillator.stop(context.currentTime + 0.08);
      } catch {
        setFeedbackError("Sound couldn't be played. Check your browser audio settings.");
      }
    }
  }

  function backToSetup() {
    if (game) {
      setOptions({ mode: game.mode === "same-device" ? "local" : "computer", mark: game.playerMark, difficulty: game.difficulty });
    }
    setScreen("setup");
  }

  async function startGame() {
    if (matchingGame?.status === "active") {
      setScreen("board");
    } else if (matchingGame ? await localGame.playAgain() : await localGame.start(options)) {
      setScreen("board");
    }
  }

  async function signOut() {
    setSigningOut(true);
    await leavePresence();
    const success = await onSignOut();
    if (!success) {
      resumePresence();
      setSigningOut(false);
    } else router.replace("/");
  }

  const currentIdentity = { ...identity, displayName };
  const hubProps = { token, identity: currentIdentity, onGame: (next: Game) => { if (next.gameId === privateRoom?.game.gameId) setPrivateRoom(null); localGame.openGame(next); setScreen("board"); }, onLobby: () => setScreen("lobby") };
  const onlineBoard = game && !["same-device", "computer"].includes(game.mode);
  const gameModeLabel = game && (game.mode === "same-device" ? "Same device" : game.mode === "computer" ? `Computer · ${game.difficulty[0].toUpperCase()}${game.difficulty.slice(1)}` : `Online · ${game.mode[0].toUpperCase()}${game.mode.slice(1)}`);
  const presenceLabel = count === null ? "Player count unavailable" : `${count} ${count === 1 ? "player" : "players"} active recently`;
  const context: LobbyContextValue = { identity: currentIdentity, hubProps, count, localGame, matchingGame, options, setOptions: (next) => { optionsChanged.current = true; setOptions(next); }, privateRoom, setPrivateRoom, queueMode, setQueueMode, profilePending: profile.isPending, setDisplayName, navigate: setScreen, openSetup, startGame, play, signOut, setReportOpen };
  function guardNavigation(event: MouseEvent<HTMLAnchorElement>) {
    if (localGame.pending) event.preventDefault();
    else if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) setSidebarOpen(false);
  }
  function closeSidebar() {
    setSidebarOpen(false);
    sidebarToggleRef.current?.focus();
  }

  return (
    <LobbyContext.Provider value={context}><div className={`flex min-h-screen flex-col lg:flex-row ${screen === "board" ? "game-board-screen" : ""}`}>
      {sidebarOpen && <button type="button" aria-label="Dismiss navigation" onClick={closeSidebar} className="fixed inset-0 z-40 bg-black/50 lg:hidden" />}
      <aside id="primary-sidebar" className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col justify-between gap-6 overflow-y-auto border-r border-border-subtle bg-surface-elevated p-5 transition-[transform,visibility] duration-300 motion-reduce:transition-none lg:visible lg:translate-x-0 lg:p-6 ${sidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-3">
            <Brand />
            <Button ref={sidebarCloseRef} variant="ghost" size="icon" aria-label="Close navigation" onClick={closeSidebar} className="lg:hidden"><Icon icon={x} size={20} /></Button>
          </div>
          <nav aria-label="Primary" className="flex flex-wrap gap-1 lg:flex-col">
            <Link href={paths.lobby} aria-current={screen === "lobby" ? "page" : undefined} aria-disabled={localGame.pending || undefined} tabIndex={localGame.pending ? -1 : undefined} onClick={guardNavigation} className={`type-label flex min-h-11 items-center gap-3 rounded-md px-3 ${screen && ["lobby", "setup", "board", "matchmaking", "private"].includes(screen) ? "bg-brand-primary text-brand-foreground" : "text-text-secondary"}`}><Icon icon={gamepad} size={18} />Lobby</Link>
            {([{ label: "Invitations", icon: mail, screen: "invitations" }, { label: "History", icon: history, screen: "history" }, { label: "Leaderboard", icon: trophy, screen: "leaderboard" }, { label: "Settings", icon: settings, screen: "settings" }] as const).map((item) => (
              <Link href={paths[item.screen]} key={item.label} aria-current={screen === item.screen ? "page" : undefined} aria-disabled={localGame.pending || undefined} tabIndex={localGame.pending ? -1 : undefined} onClick={guardNavigation} className={`type-label flex min-h-11 items-center gap-3 rounded-md px-3 ${screen === item.screen ? "bg-brand-primary text-brand-foreground" : "text-text-secondary"}`}><Icon icon={item.icon} size={18} />{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 lg:flex-col lg:items-stretch">
          <div className="flex items-center gap-3 rounded-lg border border-border-subtle bg-surface-bg p-2"><span className="grid size-9 place-items-center rounded-full bg-brand-primary text-brand-foreground"><Icon icon={user} size={17} /></span><div><p className="type-label break-all">{displayName}</p><p className="type-caption text-text-secondary">{identity.isGuest ? "Guest account" : "Registered account"}</p></div></div>
          <Button variant="ghost" disabled={signingOut || localGame.pending} onClick={() => void signOut()} className="justify-start"><Icon icon={logOut} size={16} />Sign out</Button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border-subtle bg-surface-bg px-2 py-4 sm:gap-4 sm:px-5 md:px-8">
          <Button ref={sidebarToggleRef} variant="ghost" size="icon" aria-label="Open navigation" aria-controls="primary-sidebar" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)} className="shrink-0 lg:hidden"><Icon icon={menu} size={20} /></Button>
          {screen && ["setup", "board", "matchmaking", "private"].includes(screen) ? <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3"><Button variant="ghost" disabled={localGame.pending} onClick={() => screen === "board" && game && !onlineBoard ? backToSetup() : setScreen("lobby")} className="shrink-0 px-2 sm:px-4"><Icon icon={arrowLeft} size={16} /><span className="sr-only sm:not-sr-only">Back to {screen === "board" && game && !onlineBoard ? "setup" : "lobby"}</span></Button>{screen === "board" && gameModeLabel && <Badge variant="outline" className="min-w-0" title={gameModeLabel}><span className="truncate">{gameModeLabel}</span></Badge>}</div> : (
            <div className="min-w-0 flex-1"><div role="status" title={presenceLabel} className="type-caption inline-flex max-w-full items-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-2 py-2 text-text-secondary sm:px-3"><Icon icon={users} size={16} /><span aria-hidden="true" className="truncate sm:hidden">{count === null ? "—" : count}</span><span className="sr-only truncate sm:not-sr-only">{presenceLabel}</span></div></div>
          )}
          <ThemeSwitcher floatingError />
        </header>
        <main className={`mx-auto flex w-full flex-1 flex-col gap-8 px-5 py-8 md:px-8 ${screen === "settings" ? "max-w-3xl" : screen && ["matchmaking", "invitations", "leaderboard"].includes(screen) ? "max-w-4xl" : "max-w-5xl"}`}>
          {authError && <div role="alert" className="type-body-sm rounded-md border border-status-error p-4 text-status-error">{authError}</div>}
          {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-status-error p-4"><p className="type-body-sm text-status-error">We couldn&apos;t update the active player count. Check your connection and try again.</p><Button variant="outline" onClick={retryPresence}>Try again</Button></div>}
          {localGame.error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-status-error p-4"><p className="type-body-sm text-status-error">{localGame.error}</p>{localGame.needsSync && <Button variant="outline" disabled={localGame.pending} onClick={() => void localGame.sync()}>Sync board</Button>}</div>}
          {(screen === "setup" || screen === "board") && profile.isError && <div role="alert" className="type-body-sm rounded-md border border-status-error p-4 text-status-error">We couldn&apos;t load your game preferences. Check your connection and try again. <Button variant="outline" onClick={() => void profile.refetch()}>Retry preferences</Button></div>}
          {feedbackError && <p role="alert" className="type-body-sm text-status-error">{feedbackError}</p>}
          {screen === "board" && localGame.pending && <div role="status" className="type-label rounded-lg border border-border-subtle bg-surface-elevated p-4">Updating game...</div>}
          {children}
        </main>
      </div>
      <FloatingReport token={token} identityId={identity.id} game={game} />
      {game && onlineBoard && <PlayerReport token={token} identityId={identity.id} game={game} open={reportOpen} onOpenChange={setReportOpen} />}
    </div></LobbyContext.Provider>
  );
}

