"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import * as api from "../services/game-service";
import type { Game } from "../schemas/game";
import type { GameOptions } from "../types/game";

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

export function useLocalGame(token: string, identityId: string, boardOpen: boolean) {
  const [game, setGame] = useState<Game | null>(null);
  const [pending, setPending] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState("");
  const [needsSync, setNeedsSync] = useState(false);
  const [disconnected, setDisconnected] = useState(false);
  const [rematchState, setRematchState] = useState<{ status: "pending" | "ready" | "not-requested" | "declined"; acceptedBy: ("X" | "O")[] } | null>(null);
  const [ratings, setRatings] = useState<{ gameId: string; status: string; values: { X: number; O: number } } | null>(null);
  const [ratingError, setRatingError] = useState(false);
  const busy = useRef(false);
  const storageKey = `tic-tac-toe-game:${identityId}`;

  function remember(next: Game) {
    setGame((current) => current?.gameId === next.gameId && current.version > next.version ? current : next);
    try {
      sessionStorage.setItem(storageKey, next.gameId);
      return true;
    } catch {
      setError("Your game is ready, but it can't be restored after a reload. Check your browser storage settings.");
      return false;
    }
  }

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const saved = sessionStorage.getItem(storageKey);
        if (saved) {
          const id = z.uuid().parse(saved);
          const restored = await api.getGame(apiBase, token, id);
          if (active) setGame(restored);
        }
      } catch {
        if (active) setError("We couldn't restore your game. Check your connection and reload the page.");
      } finally {
        if (active) setRestoring(false);
      }
    }
    void restore();
    return () => { active = false; };
  }, [storageKey, token]);

  const onlineGameId = boardOpen && game && ["private", "casual", "ranked"].includes(game.mode) ? game.gameId : null;
  const onlineStatus = game?.status;
  useEffect(() => {
    if (!onlineGameId) return;
    const gameId = onlineGameId;
    let active = true;
    let running = false;
    let ticks = 0;
    async function refresh() {
      if (running) return;
      running = true;
      try {
        const latest = onlineStatus === "active" && ticks++ % 6 === 0
          ? await api.touchGame(apiBase, token, gameId)
          : await api.getGame(apiBase, token, gameId);
        if (!active) return;
        setGame((current) => current?.gameId === latest.gameId && current.version <= latest.version ? latest : current);
        setDisconnected(false);
        if (latest.status === "completed" && latest.viewer.canRematch) {
          const state = await api.getRematch(apiBase, token, gameId);
          if (!active) return;
          setRematchState({ status: state.status, acceptedBy: state.acceptedBy });
          if (state.status === "ready" && state.game) {
            setGame(state.game);
            try { sessionStorage.setItem(storageKey, state.game.gameId); }
            catch { setError("Your game is ready, but it can't be restored after a reload. Check your browser storage settings."); }
          }
        }
      } catch {
        if (active) setDisconnected(true);
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 4_000);
    return () => { active = false; clearInterval(timer); };
  }, [onlineGameId, onlineStatus, storageKey, token]);

  const ratedGameId = boardOpen && game?.mode === "ranked" ? game.gameId : null;
  const xId = game?.players.X.id;
  const oId = game?.players.O.id;
  useEffect(() => {
    if (!ratedGameId || !xId || !oId) return;
    let active = true;
    Promise.all([api.getRating(apiBase, token, xId), api.getRating(apiBase, token, oId)]).then(([X, O]) => {
      if (active) { setRatings({ gameId: ratedGameId, status: onlineStatus ?? "", values: { X, O } }); setRatingError(false); }
    }).catch(() => { if (active) { setRatings(null); setRatingError(true); } });
    return () => { active = false; };
  }, [ratedGameId, xId, oId, onlineStatus, token]);

  async function run<T>(work: () => Promise<T>): Promise<T | undefined> {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      return await work();
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function start(options: GameOptions): Promise<boolean> {
    return (await run(async () => {
      try {
        const matchup = await api.createMatchup(apiBase, token, options);
        const next = await api.createGame(apiBase, token, matchup.matchupId, options);
        remember(next);
        setNeedsSync(false);
        setDisconnected(false);
        return true;
      } catch {
        setError("We couldn't start the game. Check your connection and try again.");
        return false;
      }
    })) ?? false;
  }

  async function sync() {
    if (!game) return;
    await run(async () => {
      try {
        const latest = await api.getGame(apiBase, token, game.gameId);
        remember(latest);
        setNeedsSync(false);
      } catch {
        setNeedsSync(true);
        setError("We couldn't refresh the board. Check your connection and try again.");
      }
    });
  }

  async function reconnect() {
    if (!game) return;
    await run(async () => {
      try {
        const latest = game.status === "active"
          ? await api.touchGame(apiBase, token, game.gameId)
          : await api.getGame(apiBase, token, game.gameId);
        if (latest.status === "completed" && latest.viewer.canRematch) {
          const state = await api.getRematch(apiBase, token, game.gameId);
          setRematchState({ status: state.status, acceptedBy: state.acceptedBy });
          if (state.status === "ready" && state.game) {
            remember(state.game);
            setDisconnected(false);
            setNeedsSync(false);
            return;
          }
        }
        remember(latest);
        setDisconnected(false);
        setNeedsSync(false);
      } catch {
        setDisconnected(true);
        setError("We couldn't reconnect to the match. Check your connection and try again.");
      }
    });
  }

  async function play(position: number): Promise<boolean> {
    if (!game || needsSync || !game.viewer.canMove || game.board[position] !== null) return false;
    return (await run(async () => {
      try {
        const next = await api.move(apiBase, token, game.gameId, game.version, position, crypto.randomUUID());
        remember(next);
        return true;
      } catch {
        try {
          const latest = await api.getGame(apiBase, token, game.gameId);
          remember(latest);
          setError("We couldn't confirm that move. The board has been refreshed; check it before continuing.");
        } catch {
          setNeedsSync(true);
          setError("We couldn't confirm that move or refresh the board. Check your connection and sync the board.");
        }
        return false;
      }
    })) ?? false;
  }

  async function resign() {
    if (!game || game.mode === "same-device" || needsSync || !game.viewer.canResign) return;
    await run(async () => {
      try {
        const next = await api.resign(apiBase, token, game.gameId, game.version, crypto.randomUUID());
        remember(next);
      } catch {
        try {
          const latest = await api.getGame(apiBase, token, game.gameId);
          remember(latest);
          setError("We couldn't confirm your resignation. The board has been refreshed; check it before continuing.");
        } catch {
          setNeedsSync(true);
          setError("We couldn't confirm your resignation or refresh the board. Check your connection and sync the board.");
        }
      }
    });
  }

  async function playAgain(): Promise<boolean> {
    if (!game) return false;
    return (await run(async () => {
      try {
        const next = await api.rematch(apiBase, token, game.gameId);
        if (next.status === "ready" && next.game) {
          remember(next.game);
          setRematchState(null);
          setNeedsSync(false);
          return true;
        }
        if (next.status === "pending") {
          setRematchState({ status: next.status, acceptedBy: next.acceptedBy ?? [] });
          return false;
        }
        throw new Error("Unexpected rematch response");
      } catch {
        setError("We couldn't start another game. Check your connection and try again.");
        return false;
      }
    })) ?? false;
  }

  async function resetScore() {
    if (!game?.matchup) return;
    const matchup = game.matchup;
    await run(async () => {
      try {
        const updated = await api.resetScore(apiBase, token, matchup.matchupId, matchup.version);
        setGame({ ...game, matchup: { matchupId: updated.matchupId, score: updated.score, version: updated.version } });
      } catch {
        try {
          const latest = await api.getGame(apiBase, token, game.gameId);
          remember(latest);
          setError("We couldn't confirm the score reset. The latest score is shown; check it before trying again.");
        } catch {
          setNeedsSync(true);
          setError("We couldn't confirm the score reset. Check your connection and sync the board.");
        }
      }
    });
  }

  async function declineRematch() {
    if (!game) return;
    await run(async () => {
      try {
        await api.declineRematch(apiBase, token, game.gameId);
        setRematchState({ status: "declined", acceptedBy: [] });
      } catch {
        setError("We couldn't decline the rematch. Check your connection and try again.");
      }
    });
  }

  function openGame(next: Game) {
    remember(next);
    setNeedsSync(false);
    setDisconnected(false);
    setRematchState(null);
  }

  const currentRatings = ratings?.gameId === ratedGameId && ratings.status === onlineStatus ? ratings.values : null;
  return { game, pending, restoring, error, needsSync, disconnected, rematchState, ratings: currentRatings, ratingError, start, sync, reconnect, play, resign, playAgain, declineRematch, resetScore, openGame };
}
