import { expect, test, type Page } from "@playwright/test";

const token = "a".repeat(43);
const identity = { id: "11111111-1111-4111-8111-111111111111", displayName: "Jordan", isGuest: false };
const gameId = "22222222-2222-4222-8222-222222222222";
const cors = { "Access-Control-Allow-Origin": "*" };
const game = {
  gameId, mode: "casual", status: "active", playerMark: "X", difficulty: "medium",
  board: Array(9).fill(null), turn: "X", version: 0, result: null,
  players: { X: { id: identity.id, displayName: "Jordan", kind: "user" }, O: { id: "33333333-3333-4333-8333-333333333333", displayName: "Alex", kind: "user" } },
  viewer: { mark: "X", canMove: true, canResign: true, canRematch: false },
  presence: { X: { state: "connected", graceExpiresAt: null }, O: { state: "connected", graceExpiresAt: null } },
  createdAt: "2026-01-01T00:00:00.000Z", completedAt: null,
};

async function setup(page: Page) {
  await page.addInitScript((value) => sessionStorage.setItem("tic-tac-toe-session", value), token);
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: cors }));
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: false, hapticsEnabled: false, allowFriendInvites: true }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 2 }, headers: cors }));
}

test("handles a match found while cancelling matchmaking and enters the online board", async ({ page }) => {
  await setup(page);
  await page.route("**/api/multiplayer/matchmaking", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { status: "idle" }, headers: cors });
    if (route.request().method() === "POST") {
      expect(route.request().postDataJSON()).toEqual({ mode: "casual" });
      return route.fulfill({ json: { status: "queued", mode: "casual" }, headers: cors });
    }
    return route.fulfill({ json: { status: "matched", game }, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*/presence", (route) => route.fulfill({ json: game, headers: cors }));
  await page.route("**/api/multiplayer/games/*", (route) => route.fulfill({ json: game, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Find casual match" }).click();
  await expect(page.getByRole("radio", { name: /Casual matchmaking/ })).toBeChecked();
  await page.getByRole("button", { name: "Find match", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Searching for an opponent..." })).toBeVisible();
  await page.getByRole("button", { name: "Cancel search" }).click();
  await expect(page.getByRole("heading", { name: "Match found" })).toBeVisible();
  await page.getByRole("button", { name: "Enter match" }).click();
  await expect(page.getByRole("heading", { name: "Your turn (X)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Report player" })).toBeVisible();
});

test("creates and cancels a private room and handles direct invitations", async ({ page }) => {
  await setup(page);
  const waiting = { ...game, mode: "private", status: "waiting", turn: null, invite: { status: "active", expiresAt: "2030-01-01T00:00:00.000Z" } };
  await page.route("**/api/multiplayer/games", (route) => route.fulfill({ json: { game: waiting, inviteCode: "safe-room-code" }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/invite", (route) => route.fulfill({ json: { gameId, status: "cancelled", expiresAt: waiting.invite.expiresAt }, headers: cors }));
  await page.route("**/api/multiplayer/games/*", (route) => route.fulfill({ json: waiting, headers: cors }));
  await page.route("**/api/multiplayer/invites", (route) => route.fulfill({ json: { invites: [{ gameId, senderDisplayName: "Alex", createdAt: "2026-01-01T00:00:00Z", expiresAt: "2030-01-01T00:00:00Z" }] }, headers: cors }));
  await page.route("**/api/multiplayer/rematch-invites", (route) => route.fulfill({ json: { invites: [] }, headers: cors }));
  await page.route("**/api/multiplayer/invites/*/accept", (route) => route.fulfill({ json: { game: { ...game, mode: "private" } }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/presence", (route) => route.fulfill({ json: { ...game, mode: "private" }, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Open private room" }).click();
  await page.getByRole("tab", { name: "Create room code" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Invite a player" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Invite a player" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Player @handle or ID")).toBeVisible();
  await page.getByRole("tab", { name: "Create room code" }).click();
  await page.getByRole("button", { name: "Create room", exact: true }).click();
  await expect(page.getByText("safe-room-code")).toBeVisible();
  await page.getByRole("button", { name: "Back to lobby" }).first().click();
  await page.getByRole("button", { name: "Open private room" }).click();
  await expect(page.getByText("safe-room-code")).toBeVisible();
  await page.getByRole("button", { name: "Cancel invite" }).click();
  await expect(page.getByText("Invitation cancelled.")).toBeVisible();
  await page.getByRole("link", { name: "Invitations", exact: true }).click();
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your turn (X)" })).toBeVisible();
});

test("loads history, leaderboard, and saves profile and theme preferences", async ({ page }) => {
  await setup(page);
  const finished = { ...game, status: "completed", turn: null, result: { kind: "win", winner: "X" }, completedAt: "2026-01-01T01:00:00Z" };
  await page.route("**/api/multiplayer/players/me/history?*", (route) => route.fulfill({ json: { games: [finished] }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/stats", (route) => route.fulfill({ json: { rating: 1200, wins: 1, draws: 0, losses: 0, winStreak: 1 }, headers: cors }));
  await page.route("**/api/multiplayer/leaderboard?*", (route) => route.fulfill({ json: { players: [{ rank: 1, playerId: identity.id, displayName: "Jordan", rating: 1200, gamesPlayed: 1 }] }, headers: cors }));
  await page.route("**/identity/profile", (route) => {
    const profile = { clubHandle: null, preferredMark: "auto", soundEnabled: true, hapticsEnabled: false, allowFriendInvites: true };
    if (route.request().method() === "PATCH") return route.fulfill({ json: { ...profile, ...route.request().postDataJSON() }, headers: cors });
    return route.fulfill({ json: profile, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("link", { name: "History", exact: true }).click();
  await expect(page.getByText("Jordan vs. Alex")).toBeVisible();
  await page.getByRole("link", { name: "Leaderboard", exact: true }).click();
  await expect(page.getByText("Jordan (You)").last()).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByRole("radio", { name: "X", exact: true }).focus();
  await page.getByRole("radio", { name: "X", exact: true }).press("Space");
  await page.getByRole("switch", { name: "Sound effects" }).focus();
  await page.getByRole("switch", { name: "Sound effects" }).press("Space");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Auto", exact: true })).toBeChecked();
  await expect(page.getByRole("switch", { name: "Sound effects" })).toBeChecked();
  await page.getByLabel("Club handle (optional)").fill("jordan");
  await page.getByRole("radio", { name: "O", exact: true }).focus();
  await page.getByRole("radio", { name: "O", exact: true }).press("Space");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await page.getByRole("radio", { name: "Dark" }).first().check();
  await expect(page.getByRole("radio", { name: "Dark" }).last()).toBeChecked();
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Lobby", exact: true }).click();
  await page.getByRole("button", { name: "Play vs. computer" }).click();
  await expect(page.getByRole("radio", { name: /Play as O/ })).toBeChecked();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("reports an opponent from the board and handles a ranked rematch", async ({ page }) => {
  await setup(page);
  let current: Record<string, unknown> = { ...game, mode: "ranked" };
  await page.route("**/api/multiplayer/matchmaking", (route) => route.fulfill({ json: route.request().method() === "GET" ? { status: "idle" } : { status: "matched", game: current }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/stats", (route) => route.fulfill({ json: { rating: 1200, wins: 1, draws: 0, losses: 0, winStreak: 1 }, headers: cors }));
  await page.route("**/api/multiplayer/players/*/rating", (route) => route.fulfill({ json: { rating: 1200 }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/presence", (route) => route.fulfill({ json: current, headers: cors }));
  await page.route("**/api/multiplayer/games/*/moves", (route) => {
    current = { ...current, status: "completed", turn: null, version: 1, result: { kind: "win", winner: "X" }, ratingChange: { X: 15, O: -15 }, viewer: { ...game.viewer, canMove: false, canResign: false, canRematch: true } };
    return route.fulfill({ json: current, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*/rematch", (route) => {
    if (route.request().method() === "POST") {
      current = { ...game, gameId: "44444444-4444-4444-8444-444444444444", mode: "ranked" };
      return route.fulfill({ json: { status: "ready", acceptedBy: ["X", "O"], game: current }, headers: cors });
    }
    return route.fulfill({ json: { status: "pending", acceptedBy: ["O"] }, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*/reports", (route) => {
    expect(route.request().postDataJSON()).toEqual({ category: "display-name", targetMark: "O", details: "name: Inappropriate player name" });
    return route.fulfill({ json: { reportId: "report-2", category: "display-name", createdAt: "2026-01-01T00:00:00Z" }, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*", (route) => route.fulfill({ json: current, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Find ranked match" }).click();
  await expect(page.getByText("Your rating: 1200")).toBeVisible();
  await page.getByRole("button", { name: "Find match", exact: true }).click();
  await page.getByRole("button", { name: "Enter match" }).click();
  await expect(page.getByText("Rating: 1200")).toHaveCount(2);
  await page.getByRole("button", { name: "Report player" }).click();
  await page.getByLabel("Reason").selectOption("name");
  await page.getByLabel(/Details/).fill("Inappropriate player name");
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText("Receipt ID: report-2")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Row 1, column 1, empty" }).click();
  await expect(page.getByText("Rating change: +15")).toBeVisible();
  await expect(page.getByText("Your opponent requested a rematch.")).toBeVisible();
  await page.getByRole("button", { name: "Accept rematch" }).click();
  await expect(page.getByRole("heading", { name: "Your turn (X)" })).toBeVisible();
});

test("allows ranked matchmaking while the rating is unavailable and retries it", async ({ page }) => {
  await setup(page);
  let attempts = 0;
  await page.route("**/api/multiplayer/matchmaking", (route) => route.fulfill({ json: { status: "idle" }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/stats", (route) => {
    attempts += 1;
    return attempts === 1
      ? route.fulfill({ status: 400, headers: cors })
      : route.fulfill({ json: { rating: 1350, wins: 1, draws: 0, losses: 0, winStreak: 1 }, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Find ranked match" }).click();
  await expect(page.getByText("Your rating couldn't be loaded.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Find match", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Retry rating" }).click();
  await expect(page.getByText("Your rating: 1350")).toBeVisible();
});

test("reconnects after an online sync fails", async ({ page }) => {
  await setup(page);
  let attempts = 0;
  await page.route("**/api/multiplayer/matchmaking", (route) => route.fulfill({ json: route.request().method() === "GET" ? { status: "idle" } : { status: "matched", game }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/presence", (route) => {
    attempts += 1;
    return attempts === 1 ? route.fulfill({ status: 400, headers: cors }) : route.fulfill({ json: game, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Find casual match" }).click();
  await page.getByRole("button", { name: "Find match", exact: true }).click();
  await page.getByRole("button", { name: "Enter match" }).click();
  await expect(page.getByText("Connection interrupted")).toBeVisible();
  await expect(page.getByRole("button", { name: "Row 1, column 1, empty" })).toBeDisabled();
  await page.getByRole("button", { name: "Reconnect" }).click();
  await expect(page.getByText("Connection interrupted")).toBeHidden();
  await expect(page.getByRole("button", { name: "Row 1, column 1, empty" })).toBeEnabled();
});

test("shows an opponent disconnect and the backend's forfeit result", async ({ page }) => {
  await setup(page);
  let current: Record<string, unknown> = {
    ...game,
    presence: { X: game.presence.X, O: { state: "disconnected", graceExpiresAt: new Date(Date.now() + 60_000).toISOString() } },
  };
  await page.route("**/api/multiplayer/matchmaking", (route) => route.fulfill({ json: route.request().method() === "GET" ? { status: "idle" } : { status: "matched", game: current }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/presence", (route) => route.fulfill({ json: current, headers: cors }));
  await page.route("**/api/multiplayer/games/*/rematch", (route) => route.fulfill({ json: { status: "not-requested", acceptedBy: [] }, headers: cors }));
  await page.route("**/api/multiplayer/games/*", (route) => route.fulfill({ json: current, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Find casual match" }).click();
  await page.getByRole("button", { name: "Find match", exact: true }).click();
  await page.getByRole("button", { name: "Enter match" }).click();
  await expect(page.getByText("Opponent disconnected")).toBeVisible();
  await expect(page.getByText(/seconds remaining/)).toBeVisible();
  current = { ...current, status: "completed", turn: null, version: 1, result: { kind: "forfeit", winner: "X" }, viewer: { ...game.viewer, canMove: false, canResign: false, canRematch: true } };
  await expect(page.getByRole("heading", { name: "Match ended by forfeit" }).first()).toBeVisible({ timeout: 8_000 });
});

test("plays saved sound and haptic feedback after a confirmed move", async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "vibrate", { value: () => { document.documentElement.dataset.vibrated = "yes"; return true; } });
    Object.defineProperty(window, "AudioContext", { value: class {
      destination = {};
      currentTime = 0;
      createGain() { return { gain: { value: 0 }, connect: () => {} }; }
      createOscillator() {
        return { frequency: { value: 0 }, onended: null, connect: (target: unknown) => target, start: () => { document.documentElement.dataset.sound = "yes"; }, stop: () => {} };
      }
      close() { return Promise.resolve(); }
    } });
  });
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: true, hapticsEnabled: true, allowFriendInvites: true }, headers: cors }));
  await page.route("**/api/multiplayer/matchmaking", (route) => route.fulfill({ json: route.request().method() === "GET" ? { status: "idle" } : { status: "matched", game }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/presence", (route) => route.fulfill({ json: game, headers: cors }));
  await page.route("**/api/multiplayer/games/*/moves", (route) => route.fulfill({ json: { ...game, board: ["X", ...Array(8).fill(null)], turn: "O", version: 1, viewer: { ...game.viewer, canMove: false } }, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Find casual match" }).click();
  await page.getByRole("button", { name: "Find match", exact: true }).click();
  await page.getByRole("button", { name: "Enter match" }).click();
  await page.getByRole("button", { name: "Row 1, column 1, empty" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-vibrated", "yes");
  await expect(page.locator("html")).toHaveAttribute("data-sound", "yes");
});

test("submits a report from the floating modal using a real match context", async ({ page }) => {
  await setup(page);
  await page.route("**/api/multiplayer/players/me/history?*", (route) => route.fulfill({ json: { games: [game] }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/reports", (route) => {
    expect(route.request().postDataJSON()).toEqual({ category: "opponent-behavior", targetMark: "O", details: "Repeatedly stalled the game" });
    return route.fulfill({ json: { reportId: "report-1", category: "opponent-behavior", createdAt: "2026-01-01T00:00:00Z" }, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Report an issue" }).click();
  await page.getByLabel("Online match").selectOption(gameId);
  await page.getByLabel(/Details/).fill("Repeatedly stalled the game");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("Receipt ID: report-1")).toBeVisible();
});
