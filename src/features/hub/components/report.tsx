"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Icon } from "@actocodes/next-components";
import shieldAlert from "@iconify-icons/lucide/shield-alert";
import type { Game } from "@/features/game";
import { useHub, type ReportCategory } from "../hooks/use-hub";

type Props = { token: string; identityId: string; game: Game | null };
const online = (game: Game) => ["private", "casual", "ranked"].includes(game.mode) && game.status !== "waiting" && !!game.viewer.mark;

export function FloatingReport({ token, identityId, game }: Props) {
  const [open, setOpen] = useState(false);
  return <><Button className="fixed right-6 bottom-6 z-40 rounded-full bg-surface-elevated shadow-lg" variant="outline" aria-label="Report an issue" onClick={() => setOpen(true)}><Icon icon={shieldAlert} size={16} className="text-brand-primary" />Report</Button><ReportDialog token={token} identityId={identityId} game={game} open={open} onOpenChange={setOpen} /></>;
}

export function PlayerReport({ token, identityId, game, open, onOpenChange }: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <ReportDialog token={token} identityId={identityId} game={game} open={open} onOpenChange={onOpenChange} player />;
}

function ReportDialog({ token, identityId, game, open, onOpenChange, player = false }: Props & { open: boolean; onOpenChange: (open: boolean) => void; player?: boolean }) {
  const api = useHub(token);
  const query = useQuery({ queryKey: ["report-games", identityId], queryFn: api.history, enabled: open && !player });
  const [gameId, setGameId] = useState("");
  const [category, setCategory] = useState<ReportCategory>("opponent-behavior");
  const [reason, setReason] = useState("unsporting");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [pending, setPending] = useState(false);
  const available = (query.data ?? []).filter(online);
  const current = game && online(game) ? game : null;
  const games = current && !available.some((item) => item.gameId === current.gameId) ? [current, ...available] : available;
  const selected = player ? current : games.find((item) => item.gameId === gameId);
  const viewerMark = selected?.viewer.mark;
  const opponentMark = viewerMark === "X" ? "O" : viewerMark === "O" ? "X" : undefined;

  function changeOpen(next: boolean) {
    if (pending) return;
    if (!next) { setGameId(""); setDetails(""); setError(""); setReceipt(""); setCategory("opponent-behavior"); setReason("unsporting"); }
    onOpenChange(next);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected || (category !== "suspicious-match" && !opponentMark)) { setError("Select an eligible online match and try again."); return; }
    if (details.trim().length < 10 || /[\u0000-\u001f\u007f]/.test(details.trim())) { setError("Enter 10–500 characters without line breaks or control characters."); return; }
    setPending(true); setError("");
    try {
      const actualCategory = player && reason === "name" ? "display-name" : category;
      const result = await api.report(selected.gameId, actualCategory, actualCategory === "suspicious-match" ? undefined : opponentMark, player ? `${reason}: ${details.trim()}`.slice(0, 500) : details.trim());
      setReceipt(result.reportId);
    } catch { setError("We couldn't send your report. Check your connection and try again."); }
    finally { setPending(false); }
  }
  return <Dialog open={open} onOpenChange={changeOpen}><DialogContent><DialogTitle>{player ? "Report player" : "Report an issue"}</DialogTitle><DialogDescription>Reports are submitted for review. Moderation outcomes and progress tracking aren&apos;t provided.</DialogDescription>{receipt ? <div className="flex flex-col gap-4"><h2 className="type-h3">Report submitted</h2><p className="type-body-sm">Receipt ID: {receipt}</p><Button onClick={() => changeOpen(false)}>Done</Button></div> : <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
    {error && <p role="alert" className="type-body-sm text-status-error">{error}</p>}
    {!player && <><label htmlFor="report-game" className="type-label">Online match</label>{query.isPending ? <p role="status" className="type-body-sm">Loading matches...</p> : query.isError ? <div role="alert" className="type-body-sm text-status-error">We couldn&apos;t load your matches. <Button type="button" variant="outline" onClick={() => void query.refetch()}>Try again</Button></div> : <select id="report-game" required value={gameId} onChange={(event) => setGameId(event.target.value)} className="min-h-11 rounded-md border border-border-subtle bg-surface-bg p-3"><option value="">Select a match...</option>{games.map((item) => <option key={item.gameId} value={item.gameId}>{item.players.X.displayName} vs. {item.players.O.displayName}{item.createdAt ? ` · ${new Date(item.createdAt).toLocaleDateString()}` : ""}</option>)}</select>}{!query.isPending && !query.isError && !games.length && <p className="type-body-sm text-text-secondary">Reports require an online match you participated in.</p>}</>}
    {player ? <><label htmlFor="report-reason" className="type-label">Reason</label><select id="report-reason" value={reason} onChange={(event) => setReason(event.target.value)} className="min-h-11 rounded-md border border-border-subtle bg-surface-bg p-3"><option value="unsporting">Unsporting conduct</option><option value="stalling">Intentional stalling</option><option value="name">Inappropriate display name</option></select></> : <fieldset className="flex flex-col gap-3"><legend className="type-label mb-2">Category</legend>{([{ value: "opponent-behavior", label: "Opponent behavior" }, { value: "display-name", label: "Display name" }, { value: "suspicious-match", label: "Suspicious match" }] as const).map((item) => <label key={item.value} className="type-body-sm flex gap-2"><input type="radio" name="report-category" checked={category === item.value} onChange={() => setCategory(item.value)} />{item.label}</label>)}</fieldset>}
    {selected && opponentMark && category !== "suspicious-match" && <p className="type-body-sm">Opponent: {selected.players[opponentMark].displayName}</p>}
    <label htmlFor="report-details" className="type-label">Details ({details.length} / 500)</label><textarea id="report-details" required minLength={10} maxLength={player ? 488 : 500} rows={3} value={details} onChange={(event) => setDetails(event.target.value)} className="rounded-md border border-border-subtle bg-surface-bg p-3" placeholder="Describe what happened (10–500 characters)." />
    <div className="flex flex-wrap justify-end gap-3"><Button type="button" variant="outline" disabled={pending} onClick={() => changeOpen(false)}>Cancel</Button><Button type="submit" disabled={pending || !selected}>{player ? "Submit report" : "Send report"}</Button></div>
  </form>}</DialogContent></Dialog>;
}
