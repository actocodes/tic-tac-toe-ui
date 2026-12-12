import { expect, test, type Page } from "@playwright/test";

const token = "a".repeat(43);
const identity = { id: "player-1", displayName: "Jordan", isGuest: false };
const matchupId = "11111111-1111-4111-8111-111111111111";
const firstGameId = "22222222-2222-4222-8222-222222222222";
const nextGameId = "33333333-3333-4333-8333-333333333333";
const cors = { "Access-Control-Allow-Origin": "*" };
type Mark = "X" | "O";

function snapshot(mode: "same-device" | "computer", playerMark: Mark, difficulty = "medium") {
  return {
    gameId: firstGameId, mode, playerMark, difficulty, status: "active",
    board: Array<Mark | null>(9).fill(null), turn: "X" as Mark | null, version: 0,
    result: null as null | { kind: "win"; winner: Mark; line: number[] } | { kind: "draw" } | { kind: "resign"; winner: Mark },
    players: { X: { displayName: "Jordan", kind: "user" }, O: { displayName: mode === "computer" ? "Computer" : "Player 2", kind: mode === "computer" ? "computer" : "device" } },
    matchup: { matchupId, score: { player1: 0, player2: 0, draws: 0 }, version: 0 },
    viewer: { canMove: true, canResign: true, canRematch: false },
  };
}

async function setup(page: Page) {
  await page.addInitScript((value) => sessionStorage.setItem("tic-tac-toe-session", value), token);
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: cors }));
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: false, hapticsEnabled: false, allowFriendInvites: true }, headers: cors }));
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
}

test("plays a same-device game, rematches, restores, and resets the score", async ({ page }) => {
  await setup(page);
  let game = snapshot("same-device", "O");
  await page.route("**/api/multiplayer/matchups", (route) => {
    expect(route.request().postDataJSON()).toEqual({ mode: "same-device", playerMark: "O" });
    return route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "O", difficulty: "medium" }, headers: cors });
  });
  await page.route("**/api/multiplayer/games", (route) => {
    expect(route.request().postDataJSON()).toEqual({ mode: "same-device", matchupId });
    return route.fulfill({ json: { gameId: game.gameId, game }, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*/moves", (route) => {
    const body = route.request().postDataJSON();
    expect(body.expectedVersion).toBe(game.version);
    expect(body.moveId).toMatch(/^[a-f0-9-]{36}$/);
    const mark: Mark = game.version % 2 === 0 ? "X" : "O";
    game.board[body.position] = mark;
    game.version += 1;
    game.turn = mark === "X" ? "O" : "X";
    if (game.version === 5) {
      game.status = "completed";
      game.turn = null;
      game.result = { kind: "win", winner: "X", line: [0, 1, 2] };
      game.matchup = { matchupId, score: { player1: 0, player2: 1, draws: 0 }, version: 1 };
      game.viewer = { canMove: false, canResign: false, canRematch: true };
    }
    return route.fulfill({ json: game, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*/rematch", (route) => {
    game = { ...snapshot("same-device", "O"), gameId: nextGameId, matchup: game.matchup };
    return route.fulfill({ json: { status: "ready", gameId: nextGameId, game }, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*", (route) => route.fulfill({ json: game, headers: cors }));
  await page.route("**/api/multiplayer/matchups/*/reset", (route) => {
    expect(route.request().postDataJSON()).toEqual({ expectedVersion: 1 });
    game.matchup = { matchupId, score: { player1: 0, player2: 0, draws: 0 }, version: 2 };
    return route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "O", difficulty: "medium" }, headers: cors });
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Play on this device" }).click();
  await page.getByText("Play as O").click();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByRole("heading", { name: "Player 2's turn (X)" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Game board" })).toHaveCSS("font-family", /Playpen Sans/);
  await expect(page.getByText("Same device", { exact: true }).last()).toBeVisible();
  await expect(page.getByText("Player 2 (X)", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Resign" })).toHaveCount(0);
  expect((await page.getByRole("group", { name: "Game board" }).boundingBox())?.width).toBeLessThanOrEqual(320);
  const sidebar = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
  const board = await page.getByRole("group", { name: "Game board" }).boundingBox();
  expect(board!.x).toBeGreaterThan(sidebar!.x + sidebar!.width);
  for (const [row, column] of [[1, 1], [2, 1], [1, 2], [2, 2], [1, 3]]) {
    await page.getByRole("button", { name: `Row ${row}, column ${column}, empty` }).click();
  }
  await expect(page.getByRole("heading", { name: "Player 2 wins" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Row 1, column 1, X, winning square" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Match controls" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Back to lobby" })).toBeVisible();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByRole("heading", { name: "Player 2's turn (X)" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Player 2's turn (X)" })).toBeVisible();
  await page.getByRole("button", { name: "Back to setup" }).click();
  await expect(page.getByText("1 game played")).toBeVisible();
  await page.getByRole("button", { name: "Reset score" }).click();
  await page.getByRole("button", { name: "Reset scores" }).click();
  await expect(page.getByText("0 games played", { exact: true })).toBeVisible();
});

test("starts as O against the computer and displays the authoritative reply", async ({ page }) => {
  await setup(page);
  const game = snapshot("computer", "O", "hard");
  game.players = { X: { displayName: "Computer", kind: "computer" }, O: { displayName: "Jordan", kind: "user" } };
  game.board[0] = "X";
  game.turn = "O";
  game.version = 1;
  await page.route("**/api/multiplayer/matchups", (route) => {
    expect(route.request().postDataJSON()).toEqual({ mode: "computer", playerMark: "O", difficulty: "hard" });
    return route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "O", difficulty: "hard" }, headers: cors });
  });
  await page.route("**/api/multiplayer/games", (route) => route.fulfill({ json: { gameId: game.gameId, game }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/moves", (route) => {
    const body = route.request().postDataJSON();
    expect(body.expectedVersion).toBe(1);
    expect(body.position).toBe(4);
    game.board[4] = "O";
    game.board[8] = "X";
    game.version = 3;
    return route.fulfill({ json: game, headers: cors });
  });
  await page.route("**/api/multiplayer/games/*/resign", (route) => {
    const body = route.request().postDataJSON();
    expect(body.expectedVersion).toBe(3);
    expect(body.actionId).toMatch(/^[a-f0-9-]{36}$/);
    game.status = "completed";
    game.turn = null;
    game.result = { kind: "resign", winner: "X" };
    game.viewer = { canMove: false, canResign: false, canRematch: true };
    return route.fulfill({ json: game, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Play vs. computer" }).click();
  await page.getByText("Play as O").click();
  await page.getByText("Hard", { exact: true }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByRole("heading", { name: "Your turn (O)" })).toBeVisible();
  await expect(page.getByText("Computer · Hard", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 812 });
  const header = page.locator("header").first();
  const controls = header.locator("button:visible, [title='Computer · Hard'], [role=radiogroup] label");
  const boxes = await controls.evaluateAll((elements) => elements.map((element) => {
    const { left, right, top, height } = element.getBoundingClientRect();
    return { left, right, center: top + height / 2 };
  }));
  expect(boxes).toHaveLength(6);
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(320);
    expect(Math.abs(box.center - boxes[0].center)).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByText("Jordan (You)", { exact: true })).toBeVisible();
  await expect(page.getByText("Computer (Hard)", { exact: true })).toBeVisible();
  await expect(page.getByText("Your turn", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Row 1, column 1, X" })).toBeDisabled();
  await page.getByRole("button", { name: "Row 2, column 2, empty" }).click();
  await expect(page.getByRole("button", { name: "Row 3, column 3, X" })).toBeVisible();
  await page.getByRole("button", { name: "Resign", exact: true }).click();
  await page.getByRole("button", { name: "Keep playing" }).click();
  await expect(page.getByRole("heading", { name: "Your turn (O)" })).toBeVisible();
  await page.getByRole("button", { name: "Resign", exact: true }).click();
  await page.getByRole("button", { name: "Resign match" }).click();
  await expect(page.getByRole("heading", { name: "Match resigned" }).first()).toBeVisible();
  await expect(page.getByText("You resigned the match.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Resign", exact: true })).toHaveCount(0);
});

test("blocks moves until an uncertain response can be synchronized", async ({ page }) => {
  await setup(page);
  const game = snapshot("same-device", "X");
  let reads = 0;
  await page.route("**/api/multiplayer/matchups", (route) => route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "X", difficulty: "medium" }, headers: cors }));
  await page.route("**/api/multiplayer/games", (route) => route.fulfill({ json: { gameId: game.gameId, game }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/moves", (route) => route.fulfill({ status: 409, headers: cors }));
  await page.route("**/api/multiplayer/games/*", (route) => {
    reads += 1;
    if (reads === 1) return route.fulfill({ status: 400, headers: cors });
    game.board[0] = "X";
    game.turn = "O";
    game.version = 1;
    return route.fulfill({ json: game, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Play on this device" }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await page.getByRole("button", { name: "Row 1, column 1, empty" }).click();
  await expect(page.getByRole("button", { name: "Row 1, column 2, empty" })).toBeDisabled();
  await page.getByRole("button", { name: "Sync board" }).click();
  await expect(page.getByRole("button", { name: "Row 1, column 1, X" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Row 1, column 2, empty" })).toBeEnabled();
});

test("syncs the board after an uncertain resignation", async ({ page }) => {
  await setup(page);
  const game = snapshot("computer", "X");
  let reads = 0;
  await page.route("**/api/multiplayer/matchups", (route) => route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "X", difficulty: "medium" }, headers: cors }));
  await page.route("**/api/multiplayer/games", (route) => route.fulfill({ json: { gameId: game.gameId, game }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/resign", (route) => route.fulfill({ status: 409, headers: cors }));
  await page.route("**/api/multiplayer/games/*", (route) => {
    reads += 1;
    if (reads === 1) return route.fulfill({ status: 400, headers: cors });
    game.status = "completed";
    game.turn = null;
    game.result = { kind: "resign", winner: "O" };
    game.viewer = { canMove: false, canResign: false, canRematch: true };
    return route.fulfill({ json: game, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Play vs. computer" }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await page.getByRole("button", { name: "Resign", exact: true }).click();
  await page.getByRole("button", { name: "Resign match" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "couldn't confirm your resignation" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Row 1, column 1, empty" })).toBeDisabled();
  await page.getByRole("button", { name: "Sync board" }).click();
  await expect(page.getByRole("heading", { name: "Match resigned" }).first()).toBeVisible();
});

test("shows a draw on mobile and allows another game", async ({ page }) => {
  await setup(page);
  await page.setViewportSize({ width: 375, height: 812 });
  const game = snapshot("same-device", "X");
  await page.route("**/api/multiplayer/matchups", (route) => route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "X", difficulty: "medium" }, headers: cors }));
  await page.route("**/api/multiplayer/games", (route) => route.fulfill({ json: { gameId: game.gameId, game }, headers: cors }));
  await page.route("**/api/multiplayer/games/*/moves", (route) => {
    const body = route.request().postDataJSON();
    game.board[body.position] = game.turn;
    game.version += 1;
    game.turn = game.turn === "X" ? "O" : "X";
    if (game.version === 9) {
      game.status = "completed";
      game.turn = null;
      game.result = { kind: "draw" };
      game.matchup = { matchupId, score: { player1: 0, player2: 0, draws: 1 }, version: 1 };
      game.viewer = { canMove: false, canResign: false, canRematch: true };
    }
    return route.fulfill({ json: game, headers: cors });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Play on this device" }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  for (const [row, column] of [[1, 1], [1, 2], [1, 3], [2, 2], [2, 1], [2, 3], [3, 2], [3, 1], [3, 3]]) {
    await page.getByRole("button", { name: `Row ${row}, column ${column}, empty` }).click();
  }
  await expect(page.getByRole("heading", { name: "It's a draw" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Play again" })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("reports a failed game creation and allows retry", async ({ page }) => {
  await setup(page);
  const game = snapshot("same-device", "X");
  let requests = 0;
  await page.route("**/api/multiplayer/matchups", (route) => {
    requests += 1;
    return requests === 1
      ? route.fulfill({ status: 400, headers: cors })
      : route.fulfill({ json: { ...game.matchup, mode: game.mode, playerMark: "X", difficulty: "medium" }, headers: cors });
  });
  await page.route("**/api/multiplayer/games", (route) => route.fulfill({ json: { gameId: game.gameId, game }, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Play on this device" }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "couldn't start the game" })).toBeVisible();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByRole("heading", { name: "Player 1's turn (X)" })).toBeVisible();
});
