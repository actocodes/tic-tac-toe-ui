"use client";

import type { ReactNode } from "react";
import { Badge, Button, Card, Icon } from "@actocodes/next-components";
import bot from "@iconify-icons/lucide/bot";
import gamepad from "@iconify-icons/lucide/gamepad-2";
import lock from "@iconify-icons/lucide/lock-keyhole";
import trophy from "@iconify-icons/lucide/trophy";
import users from "@iconify-icons/lucide/users";
import { GameBoard, Scoreboard } from "@/features/game";
import type { Difficulty, Game, GameOptions, Mark } from "@/features/game";
import { History, Invitations, Leaderboard, Matchmaking, PrivateGame, Settings } from "@/features/hub";
import { useLobby } from "./lobby";

const difficultyDescriptions: Record<Difficulty, string> = {
  easy: "Easy makes relaxed, random moves.",
  medium: "Medium balances smart blocks with occasional openings.",
  hard: "Hard plays tactically with occasional openings.",
  extreme: "Extreme plays optimally.",
};

function ModeCard({ title, description, badge, icon, action }: {
  title: string; description: string; badge: string; icon: typeof bot; action: ReactNode;
}) {
  return (
    <Card className="flex h-full flex-col gap-4 bg-surface-elevated p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-md border border-border-subtle bg-surface-bg text-brand-primary"><Icon icon={icon} size={20} /></span>
        <Badge variant="outline">{badge}</Badge>
      </div>
      <div className="flex-1"><h3 className="type-h3">{title}</h3><p className="type-body-sm mt-2 text-text-secondary">{description}</p></div>
      {action}
    </Card>
  );
}

function Choice({ name, value, checked, onChange, children }: {
  name: string; value: string; checked: boolean; onChange: () => void; children: ReactNode;
}) {
  return (
    <label className="relative block cursor-pointer">
      <input className="peer sr-only" type="radio" name={name} value={value} checked={checked} onChange={onChange} />
      <span className="flex min-h-16 h-full flex-col justify-center rounded-lg border border-border-subtle bg-surface-bg p-4 text-left peer-checked:border-brand-primary peer-checked:ring-1 peer-checked:ring-brand-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-primary">{children}</span>
    </label>
  );
}

function GameSetup({ options, setOptions, game, pending, restoring, needsSync, onStart, onReset }: {
  options: GameOptions;
  setOptions: (options: GameOptions) => void;
  game: Game | null;
  pending: boolean;
  restoring: boolean;
  needsSync: boolean;
  onStart: () => void;
  onReset: () => Promise<void>;
}) {
  const difficulties: { value: Difficulty; label: string; note: string }[] = [
    { value: "easy", label: "Easy", note: "Relaxed" },
    { value: "medium", label: "Medium", note: "Balanced" },
    { value: "hard", label: "Hard", note: "Tactical" },
    { value: "extreme", label: "Extreme", note: "Optimal" },
  ];
  return (
    <>
      <div><h1 className="type-display">Game setup</h1><p className="type-body mt-2 text-text-secondary">Pick your mode and choose X or O.</p></div>
      <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr]">
        <Card className="flex flex-col gap-6 bg-surface-elevated p-6">
          <fieldset>
            <legend className="type-label mb-3">Game mode</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([{ value: "local", label: "Same device", note: "Pass and play beside a friend" }, { value: "computer", label: "Computer", note: "Play solo against the bot" }] as const).map((item) => (
                <Choice key={item.value} name="mode" value={item.value} checked={options.mode === item.value} onChange={() => setOptions({ ...options, mode: item.value })}>
                  <span className="type-label">{item.label}</span><span className="type-caption mt-1 text-text-secondary">{item.note}</span>
                </Choice>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="type-label mb-1">Choose your mark</legend>
            <p className="type-caption mb-3 text-text-secondary">X always moves first</p>
            <div className="grid grid-cols-2 gap-3">
              {(["X", "O"] as Mark[]).map((mark) => (
                <Choice key={mark} name="mark" value={mark} checked={options.mark === mark} onChange={() => setOptions({ ...options, mark })}>
                  <span className="type-h2 text-brand-primary">{mark}</span><span className="type-label mt-2">Play as {mark}</span><span className="type-caption mt-1 text-text-secondary">Goes {mark === "X" ? "first" : "second"}</span>
                </Choice>
              ))}
            </div>
          </fieldset>
          {options.mode === "computer" && (
            <fieldset>
              <legend className="type-label mb-3">Computer difficulty</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {difficulties.map((item) => (
                  <Choice key={item.value} name="difficulty" value={item.value} checked={options.difficulty === item.value} onChange={() => setOptions({ ...options, difficulty: item.value })}>
                    <span className="type-label">{item.label}</span><span className="type-caption mt-1 text-text-secondary">{item.note}</span>
                  </Choice>
                ))}
              </div>
              <p className="type-body-sm mt-3 text-text-secondary">{difficultyDescriptions[options.difficulty]}</p>
            </fieldset>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-5">
            <p className="type-body-sm text-text-secondary">{options.mode === "computer" ? `Computer (${options.difficulty})` : "Same device"} · You play {options.mark}</p>
            <Button disabled={pending || restoring || needsSync} onClick={onStart}>{game?.status === "active" ? "Resume game" : "Start game"}</Button>
          </footer>
        </Card>
        <Scoreboard game={game} pending={pending} needsSync={needsSync} onReset={onReset} />
      </div>
    </>
  );
}

export function LobbyScreen() {
  const { identity, localGame, profilePending, navigate, openSetup, setQueueMode } = useLobby();
  const game = localGame.game;
  return <>
    <div><h1 className="type-display">Welcome back, {identity.displayName}</h1><p className="type-body mt-2 text-text-secondary">Choose an online queue or a local game below.</p></div>
    {game && <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-subtle bg-surface-elevated p-4"><p className="type-body-sm">{game.status === "active" ? "You have a game in progress." : "Your last game is ready to review."}</p><Button variant="outline" disabled={localGame.pending} onClick={() => navigate("board")}>{game.status === "active" ? "Resume game" : "View game"}</Button></div>}
    <section className="flex flex-col gap-4" aria-labelledby="online-title">
      <h2 id="online-title" className="type-h2">Play online</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <ModeCard title="Casual matchmaking" description="Get matched with an available player online without affecting your rating." badge="Unrated" icon={users} action={<Button variant="outline" onClick={() => { setQueueMode("casual"); navigate("matchmaking"); }}>Find casual match</Button>} />
        <ModeCard title="Ranked matchmaking" description="Play rated matches for leaderboard points. Availability depends on queue status and account eligibility." badge="Registered account" icon={trophy} action={<><Button disabled={identity.isGuest} onClick={() => { setQueueMode("ranked"); navigate("matchmaking"); }}>Find ranked match</Button>{identity.isGuest && <p className="type-caption text-text-secondary">Ranked matchmaking requires a registered account.</p>}</>} />
      </div>
    </section>
    <section className="flex flex-col gap-4" aria-labelledby="local-title">
      <h2 id="local-title" className="type-h2">Play solo or with friends</h2>
      {profilePending && <p className="type-caption text-text-secondary">Loading game preferences...</p>}
      <div className="grid gap-4 md:grid-cols-3">
        <ModeCard title="Same device" description="Pass and play with a friend right beside you on one screen." badge="Local" icon={gamepad} action={<Button variant="outline" disabled={profilePending} onClick={() => openSetup("local")}>Play on this device</Button>} />
        <ModeCard title="Computer" description="Practice against the built-in bot with no timer pressure." badge="Solo" icon={bot} action={<Button variant="outline" disabled={profilePending} onClick={() => openSetup("computer")}>Play vs. computer</Button>} />
        <ModeCard title="Private game" description="Create a room code or enter an invite code to play with someone you know." badge="Invite" icon={lock} action={<Button variant="outline" onClick={() => navigate("private")}>Open private room</Button>} />
      </div>
    </section>
  </>;
}

export function SetupScreen() {
  const { localGame, matchingGame, options, setOptions, startGame } = useLobby();
  return <GameSetup options={options} setOptions={setOptions} game={matchingGame} pending={localGame.pending} restoring={localGame.restoring} needsSync={localGame.needsSync} onStart={() => void startGame()} onReset={localGame.resetScore} />;
}

export function BoardScreen() {
  const { localGame, play, navigate, setReportOpen } = useLobby();
  const game = localGame.game;
  if (localGame.restoring) return <p role="status" className="type-body">Restoring your game...</p>;
  if (!game) return <Card className="flex flex-col items-start gap-4 bg-surface-elevated p-6"><h1 className="type-h2">{localGame.error ? "Game unavailable" : "No game to display"}</h1><p className="type-body-sm text-text-secondary">{localGame.error ? "Reload the page to try restoring your game again." : "Start or join a game from the lobby."}</p><Button onClick={() => navigate("lobby")}>Back to lobby</Button></Card>;
  return <GameBoard game={game} pending={localGame.pending} needsSync={localGame.needsSync} disconnected={localGame.disconnected} rematchState={localGame.rematchState} ratings={localGame.ratings} ratingError={localGame.ratingError} onReconnect={localGame.reconnect} onMove={play} onPlayAgain={localGame.playAgain} onDeclineRematch={localGame.declineRematch} onResign={localGame.resign} onReport={() => setReportOpen(true)} onBack={() => navigate("lobby")} />;
}

export function MatchmakingScreen() {
  const { hubProps, queueMode, count } = useLobby();
  return <Matchmaking {...hubProps} initialMode={queueMode} onlineCount={count} />;
}

export function PrivateGameScreen() {
  const { hubProps, privateRoom, setPrivateRoom } = useLobby();
  return <PrivateGame {...hubProps} waiting={privateRoom} setWaiting={setPrivateRoom} />;
}

export function InvitationsScreen() {
  const { hubProps } = useLobby();
  return <Invitations {...hubProps} />;
}

export function HistoryScreen() {
  const { hubProps } = useLobby();
  return <History {...hubProps} />;
}

export function LeaderboardScreen() {
  const { hubProps } = useLobby();
  return <Leaderboard {...hubProps} />;
}

export function SettingsScreen() {
  const { hubProps, setDisplayName, signOut } = useLobby();
  return <Settings {...hubProps} onNameChange={setDisplayName} onSignOut={signOut} />;
}
