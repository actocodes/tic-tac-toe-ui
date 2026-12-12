import { expect, test } from "@playwright/test";

const token = "a".repeat(43);
const identity = { id: "11111111-1111-4111-8111-111111111111", displayName: "Jordan", isGuest: false };
const cors = { "Access-Control-Allow-Origin": "*" };

test("opens and reloads each authenticated route directly", async ({ page }) => {
  await page.addInitScript((value) => sessionStorage.setItem("tic-tac-toe-session", value), token);
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: cors }));
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: false, hapticsEnabled: false, allowFriendInvites: true }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.route("**/api/multiplayer/matchmaking", (route) => route.fulfill({ json: { status: "idle" }, headers: cors }));
  await page.route("**/api/multiplayer/invites", (route) => route.fulfill({ json: { invites: [] }, headers: cors }));
  await page.route("**/api/multiplayer/rematch-invites", (route) => route.fulfill({ json: { invites: [] }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/history?*", (route) => route.fulfill({ json: { games: [] }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/stats", (route) => route.fulfill({ json: { rating: 1200, wins: 0, draws: 0, losses: 0, winStreak: 0 }, headers: cors }));
  await page.route("**/api/multiplayer/leaderboard?*", (route) => route.fulfill({ json: { players: [] }, headers: cors }));

  for (const [path, heading] of [
    ["/lobby", "Welcome back, Jordan"],
    ["/play/local", "Game setup"],
    ["/play/board", "No game to display"],
    ["/play/online", "Online matchmaking"],
    ["/play/online/private", "Private game"],
    ["/invitations", "Invitations"],
    ["/stats", "History & statistics"],
    ["/leaderboard", "Ranked leaderboard"],
    ["/profile", "Profile & settings"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /Report/ }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(path);
  }
});

test("supports browser history without losing local setup choices", async ({ page }) => {
  await page.addInitScript((value) => sessionStorage.setItem("tic-tac-toe-session", value), token);
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: cors }));
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: false, hapticsEnabled: false, allowFriendInvites: true }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.goto("/lobby");
  await page.getByRole("button", { name: "Play on this device" }).click();
  await expect(page).toHaveURL(/\/play\/local$/);
  await page.getByText("Play as O").click();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Welcome back, Jordan" })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("radio", { name: /Play as O/ })).toBeChecked();
});

test("redirects unauthenticated visitors from protected pages to sign in", async ({ page }) => {
  await page.goto("/stats");
  await expect(page.getByRole("heading", { name: "Ready to play?" })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("shows a recovery error rather than an empty board when game restoration fails", async ({ page }) => {
  await page.addInitScript(({ session, player }) => {
    sessionStorage.setItem("tic-tac-toe-session", session);
    sessionStorage.setItem(`tic-tac-toe-game:${player}`, "22222222-2222-4222-8222-222222222222");
  }, { session: token, player: identity.id });
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: cors }));
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: false, hapticsEnabled: false, allowFriendInvites: true }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.route("**/api/multiplayer/games/*", (route) => route.fulfill({ status: 400, headers: cors }));
  await page.goto("/play/board");
  await expect(page.getByRole("alert").filter({ hasText: "couldn't restore your game" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Game unavailable" })).toBeVisible();
});

test("keeps a failed session restoration visible on protected pages", async ({ page }) => {
  await page.addInitScript((value) => sessionStorage.setItem("tic-tac-toe-session", value), token);
  await page.route("**/identity/me", (route) => route.fulfill({ status: 500, headers: cors }));
  await page.goto("/profile");
  await expect(page.getByRole("alert").filter({ hasText: "couldn't restore your session" })).toBeVisible();
  await expect(page).toHaveURL(/\/profile$/);
});
