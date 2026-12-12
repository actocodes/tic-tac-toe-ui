"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, ConfirmDialog, Icon } from "@actocodes/next-components";
import circle from "@iconify-icons/lucide/circle";
import flag from "@iconify-icons/lucide/flag";
import rotateCcw from "@iconify-icons/lucide/rotate-ccw";
import shieldAlert from "@iconify-icons/lucide/shield-alert";
import x from "@iconify-icons/lucide/x";
import type { Game } from "../schemas/game";
import type { Mark } from "../types/game";

function playerName(game: Game, mark: Mark) {
  if (game.mode === "same-device") return mark === game.playerMark ? "Player 1" : "Player 2";
  return game.players[mark].kind === "computer" ? "Computer" : game.players[mark].displayName;
}

function DisconnectNotice({ name, graceExpiresAt }: { name: string; graceExpiresAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <div role="status" className="rounded-lg border border-border-subtle bg-surface-elevated p-4"><p className="type-label">Opponent disconnected</p><p className="type-body-sm mt-1 text-text-secondary">Waiting for {name} to reconnect{graceExpiresAt ? ` · ${Math.max(0, Math.ceil((new Date(graceExpiresAt).getTime() - now) / 1000))} seconds remaining` : ""}. The match may end by forfeit.</p></div>;
}

export function Scoreboard({ game, pending, needsSync, onReset }: {
  game: Game | null;
  pending: boolean;
  needsSync: boolean;
  onReset: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const score = game?.matchup?.score;
  const total = score ? score.player1 + score.player2 + score.draws : 0;
  return (
    <Card className="flex flex-col gap-4 bg-surface-elevated p-6">
      <div><h2 className="type-h3">Session scoreboard</h2><p className="type-body-sm mt-1 text-text-secondary">Scores carry over across successive games in this session.</p></div>
      {game && score ? (
        <>
          <dl className="grid grid-cols-3 gap-2">
            {[
              { label: game.mode === "computer" ? `You (${game.playerMark})` : `Player 1 (${game.playerMark})`, value: score.player1 },
              { label: "Draws", value: score.draws },
              { label: game.mode === "computer" ? "Computer" : `Player 2 (${game.playerMark === "X" ? "O" : "X"})`, value: score.player2 },
            ].map((item) => <div key={item.label} className="rounded-md border border-border-subtle bg-surface-bg p-3 text-center"><dt className="type-caption text-text-secondary">{item.label}</dt><dd className="type-h2 mt-1">{item.value}</dd></div>)}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4"><p className="type-caption text-text-secondary">{total} {total === 1 ? "game" : "games"} played</p><Button variant="outline" disabled={pending || needsSync || total === 0} onClick={() => setConfirming(true)}>Reset score</Button></div>
          <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Reset session scores?" description="This clears both players' wins and draws from the current session." confirmLabel="Reset scores" cancelLabel="Keep scores" isLoading={pending} onConfirm={async () => { await onReset(); setConfirming(false); }} />
        </>
      ) : <p className="type-body-sm rounded-md border border-border-subtle bg-surface-bg p-4 text-text-secondary">No games played yet. Start a game to begin a session.</p>}
    </Card>
  );
}

export function GameBoard({ game, pending, needsSync, disconnected, rematchState, ratings, ratingError, onReconnect, onMove, onPlayAgain, onDeclineRematch, onResign, onReport, onBack }: {
  game: Game;
  pending: boolean;
  needsSync: boolean;
  disconnected: boolean;
  rematchState: { status: "pending" | "ready" | "not-requested" | "declined"; acceptedBy: Mark[] } | null;
  ratings: Record<Mark, number> | null;
  ratingError: boolean;
  onReconnect: () => Promise<void>;
  onMove: (position: number) => Promise<void>;
  onPlayAgain: () => Promise<boolean>;
  onDeclineRematch: () => Promise<void>;
  onResign: () => Promise<void>;
  onReport: () => void;
  onBack: () => void;
}) {
  const [confirmingResign, setConfirmingResign] = useState(false);
  const result = game.result;
  const online = ["private", "casual", "ranked"].includes(game.mode);
  const ownMark = game.viewer.mark ?? game.playerMark;
  const opponentMark = ownMark === "X" ? "O" : "X";
  const opponentPresence = game.presence?.[opponentMark];
  const incomingRematch = rematchState?.status === "pending" && !rematchState.acceptedBy.includes(ownMark);
  const heading = result
    ? result.kind === "draw" ? "It's a draw" : result.kind === "resign" ? "Match resigned" : result.kind === "forfeit" ? "Match ended by forfeit" : result.winner ? `${playerName(game, result.winner)} wins` : "Game completed"
    : game.turn ? game.mode !== "same-device" && game.turn === ownMark ? `Your turn (${game.turn})` : `${playerName(game, game.turn)}'s turn (${game.turn})` : "Game in progress";
  return (
    <>
    {disconnected && <div role="alert" className="rounded-lg border border-status-error bg-surface-elevated p-4"><p className="type-label">Connection interrupted</p><p className="type-body-sm mt-1 text-text-secondary">We couldn&apos;t sync your match. Check your connection and try again.</p><Button variant="outline" disabled={pending} onClick={() => void onReconnect()}>Reconnect</Button></div>}
    {online && opponentPresence?.state === "disconnected" && game.status === "active" && <DisconnectNotice name={game.players[opponentMark].displayName} graceExpiresAt={opponentPresence.graceExpiresAt} />}
    {game.mode === "ranked" && ratingError && <p role="status" className="type-caption text-text-secondary">Player ratings couldn&apos;t be loaded. Reopen this game to try again.</p>}
    <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr]">
      <Card className="flex flex-col gap-6 bg-surface-elevated p-6" aria-label="Tic-tac-toe board">
        <div className="grid grid-cols-2 gap-3">
          {(["X", "O"] as const).map((mark) => {
            const active = game.status === "active" && game.turn === mark;
            const name = game.mode === "computer"
              ? game.players[mark].kind === "computer" ? `Computer (${game.difficulty[0].toUpperCase()}${game.difficulty.slice(1)})` : `${playerName(game, mark)} (You)`
              : online ? `${playerName(game, mark)}${mark === ownMark ? " (You)" : ""}` : `${playerName(game, mark)} (${mark})`;
            return (
              <div key={mark} className={`flex min-w-0 items-center gap-2 rounded-lg bg-surface-bg p-2 sm:gap-3 sm:p-3 ${active ? "border-2 border-brand-primary" : "border border-border-subtle"}`}>
                <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-md ${mark === "X" ? "bg-brand-primary text-brand-foreground" : "border border-border-subtle bg-surface-elevated text-text-primary"}`}><Icon icon={mark === "X" ? x : circle} size={mark === "X" ? 20 : 16} /></span>
                <div className="flex min-w-0 flex-col">
                  <div className="flex flex-wrap items-center gap-2"><span className="type-label break-words">{name}</span>
                  {game.mode === "ranked" && ratings && <span className="type-caption text-text-secondary">Rating: {ratings[mark]}</span>}</div>
                  <span className={`type-caption ${active ? "text-brand-primary" : "text-text-muted"}`}>{game.status === "completed" ? "Finished" : active ? online || game.mode === "computer" ? mark === ownMark ? "Your turn" : "Their turn" : "Active turn" : "Waiting"}</span>
                  {online && mark === opponentMark && opponentPresence && <span className="type-caption text-text-muted">{opponentPresence.state === "connected" ? "Connected" : opponentPresence.state === "disconnected" ? "Disconnected" : "Waiting to join"}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-3"><h1 className="type-h2">{heading}</h1><p className="type-caption text-text-muted">{game.status === "active" ? "Select an open square" : "Match complete"}</p></div>
        <div className="mx-auto grid w-full max-w-[320px] grid-cols-3 gap-3" role="group" aria-label="Game board">
          {game.board.map((cell, index) => {
            const winning = result?.line?.includes(index);
            return (
              <button
                key={index}
                type="button"
                aria-label={`Row ${Math.floor(index / 3) + 1}, column ${index % 3 + 1}, ${cell ?? "empty"}${winning ? ", winning square" : ""}`}
                disabled={pending || needsSync || disconnected || !game.viewer.canMove || cell !== null}
                onClick={() => void onMove(index)}
                className={`grid aspect-square min-w-0 place-items-center rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed ${winning ? "border-brand-primary bg-brand-primary text-brand-foreground" : cell ? `border-border-subtle bg-surface-elevated ${cell === "X" ? "text-brand-primary" : "text-text-primary"}` : "border-border-subtle bg-surface-bg enabled:hover:border-brand-primary"}`}
              >{cell && <span aria-hidden="true"><Icon icon={cell === "X" ? x : circle} size={cell === "X" ? 40 : 36} /></span>}</button>
            );
          })}
        </div>
      </Card>
      <aside className="flex flex-col gap-6" aria-label="Match details and actions">
        {result ? (
          <Card className="flex flex-col gap-4 bg-surface-elevated p-6">
            <header className="flex items-start justify-between gap-3"><div><h2 className="type-h3">{heading}</h2><p className="type-body-sm mt-1 text-text-secondary">{result.kind === "draw" ? "Neither player completed three in a row." : result.kind === "resign" ? game.mode === "computer" ? "You resigned the match." : `${result.winner ? playerName(game, result.winner) : "Your opponent"} wins by resignation.` : result.kind === "win" ? "Three in a row." : "The game has ended."}</p></div>{online && game.mode === "ranked" && game.ratingChange && <Badge variant={game.ratingChange[ownMark] >= 0 ? "success" : "destructive"}>{game.ratingChange[ownMark] >= 0 ? "+" : ""}{game.ratingChange[ownMark]} rating</Badge>}</header>
            {online && <div className="flex items-center justify-between gap-3 rounded-md border border-border-subtle bg-surface-bg p-3"><div><p className="type-caption text-text-secondary">Rating update</p><p className="type-body-sm">{game.mode === "ranked" ? game.ratingChange ? `Rating change: ${game.ratingChange[ownMark] >= 0 ? "+" : ""}${game.ratingChange[ownMark]}` : "Rating update unavailable." : "Unrated match — rating unchanged"}</p></div><span className="type-caption text-text-muted">{game.mode === "ranked" ? "Ranked" : "Unrated"}</span></div>}
            {online && rematchState?.status === "pending" && <div role="status" className="rounded-md border border-border-subtle bg-surface-bg p-3"><p className="type-body-sm">{incomingRematch ? "Your opponent requested a rematch." : "Waiting for your opponent to accept the rematch."}</p>{incomingRematch && <div className="mt-3 flex gap-2"><Button disabled={pending || disconnected} onClick={() => void onPlayAgain()}>Accept rematch</Button><Button variant="outline" disabled={pending || disconnected} onClick={() => void onDeclineRematch()}>Decline</Button></div>}</div>}
            {online && rematchState?.status === "declined" && <p role="status" className="type-body-sm text-text-secondary">The rematch was declined.</p>}
            <footer className="flex flex-wrap items-center gap-3 pt-2">
              <Button className="flex-1" disabled={pending || needsSync || disconnected || !game.viewer.canRematch || (online && rematchState?.status === "pending")} onClick={() => void onPlayAgain()}><Icon icon={rotateCcw} size={16} />{online ? "Request rematch" : "Play again"}</Button>
              <Button variant="outline" onClick={onBack} disabled={pending}>Back to lobby</Button>
            </footer>
          </Card>
        ) : null}
        <Card className="flex flex-col gap-4 bg-surface-elevated p-6">
          <header><h2 className="type-h3">Match controls</h2><p className="type-body-sm mt-1 text-text-secondary">Take turns placing X and O. Three in a row wins.</p></header>
          <div className="flex flex-wrap gap-3">{game.mode !== "same-device" && game.status === "active" && game.viewer.canResign && <Button variant="outline" className="text-status-error" disabled={pending || needsSync || disconnected} onClick={() => setConfirmingResign(true)}><Icon icon={flag} size={16} />Resign</Button>}{online && <Button variant="outline" onClick={onReport}><Icon icon={shieldAlert} size={16} />Report player</Button>}</div>
        </Card>
      </aside>
      <ConfirmDialog open={confirmingResign} onOpenChange={setConfirmingResign} title="Resign this match?" description="Your opponent will win this game." confirmLabel="Resign match" cancelLabel="Keep playing" variant="destructive" isLoading={pending} onConfirm={async () => { await onResign(); setConfirmingResign(false); }} />
    </div>
    </>
  );
}
