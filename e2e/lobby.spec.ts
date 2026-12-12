import { expect, test } from "@playwright/test";

const token = "a".repeat(43);
const identity = { id: "player-1", displayName: "Jordan", isGuest: false };
const cors = { "Access-Control-Allow-Origin": "*" };

test.beforeEach(async ({ page }) => {
  await page.addInitScript((value) => sessionStorage.setItem("tic-tac-toe-session", value), token);
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: cors }));
  await page.route("**/identity/profile", (route) => route.fulfill({ json: { clubHandle: null, preferredMark: "auto", soundEnabled: false, hapticsEnabled: false, allowFriendInvites: true }, headers: cors }));
});

test("keeps the header spanning the available width", async ({ page }) => {
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Profile & settings" })).toBeVisible();

  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const header = await page.locator("header").boundingBox();
    expect(header).not.toBeNull();
    expect(header!.x).toBe(width < 1024 ? 0 : 256);
    expect(header!.x + header!.width).toBe(width);
  }
});

test("keeps header controls in one visible row across screen sizes", async ({ page }) => {
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  for (const [path, heading] of [["/profile", "Profile & settings"], ["/play/local", "Game setup"]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    for (const width of [320, 375, 640, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      const header = page.locator("header").first();
      const controls = header.locator("button:visible, [role=status], [role=radiogroup] label");
      const boxes = await controls.evaluateAll((elements) => elements.map((element) => {
        const { left, right, top, height } = element.getBoundingClientRect();
        return { left, right, center: top + height / 2 };
      }));
      expect(boxes.length).toBeGreaterThanOrEqual(4);
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(Math.abs(box.center - boxes[0].center)).toBeLessThanOrEqual(1);
      }
    }
  }
});

test("opens and dismisses the sidebar on mobile and tablet", async ({ page }) => {
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  for (const width of [375, 768]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/profile");
    const toggle = page.getByRole("button", { name: "Open navigation" });
    const navigation = page.getByRole("navigation", { name: "Primary" });
    await expect(navigation).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(navigation).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await page.getByRole("button", { name: "Close navigation" }).click();
    await expect(navigation).toBeHidden();
    await toggle.click();
    await page.getByRole("button", { name: "Dismiss navigation" }).click({ position: { x: width - 10, y: 100 } });
    await expect(navigation).toBeHidden();
    await toggle.click();
    await navigation.getByRole("link", { name: "Lobby" }).click();
    await expect(page.getByRole("heading", { name: "Welcome back, Jordan" })).toBeVisible();
    await expect(navigation).toBeHidden();
  }
});

test("shows lobby presence and lets players configure local modes", async ({ page }) => {
  let heartbeats = 0;
  await page.route("**/api/multiplayer/players/me/presence", (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    if (route.request().method() === "POST") heartbeats += 1;
    return route.fulfill({ status: 204, headers: cors });
  });
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 12 }, headers: cors }));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome back, Jordan" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("12 players active recently");
  expect(heartbeats).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: /Find casual match/ })).toBeEnabled();
  await page.getByRole("button", { name: "Play vs. computer" }).click();
  await expect(page.getByRole("heading", { name: "Game setup" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Computer Play solo/ })).toBeChecked();
  await page.getByText("Play as O").click();
  await page.getByText("Extreme", { exact: true }).click();
  await expect(page.getByText("Computer (extreme) · You play O")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start game" })).toBeEnabled();
  await page.getByText("Pass and play beside a friend").click();
  await expect(page.getByRole("group", { name: "Computer difficulty" })).toBeHidden();
  await expect(page.getByText("Same device · You play O")).toBeVisible();
  await page.getByRole("button", { name: "Back to lobby" }).click();
  await page.getByRole("button", { name: "Play vs. computer" }).click();
  await expect(page.getByRole("radio", { name: /Extreme/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /Play as O/ })).toBeChecked();
});

test("reports invalid presence data and retries without inventing a count", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => {
    requests += 1;
    return route.fulfill({ json: requests === 1 ? { count: -1 } : { count: 0 }, headers: cors });
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Player count unavailable");
  await expect(page.getByRole("alert").filter({ hasText: "couldn't update the active player count" })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("status")).toContainText("0 players active recently");
  await expect(page.getByRole("alert").filter({ hasText: "couldn't update the active player count" })).toBeHidden();
});

test("refreshes lobby presence every 25 seconds", async ({ page }) => {
  let heartbeats = 0;
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:00Z"));
  await page.route("**/api/multiplayer/players/me/presence", (route) => {
    if (route.request().method() === "POST") heartbeats += 1;
    return route.fulfill({ status: 204, headers: cors });
  });
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("1 player active recently");
  expect(heartbeats).toBe(1);
  await page.clock.fastForward(24_999);
  expect(heartbeats).toBe(1);
  await page.clock.fastForward(1);
  await expect.poll(() => heartbeats).toBe(2);
});

test("clears presence before signing out and resumes after a failed sign-out", async ({ page }) => {
  const operations: string[] = [];
  let signOuts = 0;
  await page.route("**/api/multiplayer/players/me/presence", (route) => {
    operations.push(route.request().method());
    return route.fulfill({ status: 204, headers: cors });
  });
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.route("**/identity/sign-out", (route) => {
    operations.push("SIGNOUT");
    signOuts += 1;
    return route.fulfill({ status: signOuts === 1 ? 400 : 204, headers: cors });
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("1 player active recently");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "couldn't sign you out" })).toBeVisible();
  await expect.poll(() => operations.filter((op) => op === "POST").length).toBeGreaterThan(1);
  expect(operations.indexOf("DELETE")).toBeLessThan(operations.indexOf("SIGNOUT"));
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Ready to play?" })).toBeVisible();
});

test("keeps lobby and setup usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route("**/api/multiplayer/players/me/presence", (route) => route.fulfill({ status: 204, headers: cors }));
  await page.route("**/api/multiplayer/players/online", (route) => route.fulfill({ json: { count: 1 }, headers: cors }));
  await page.goto("/");
  await page.getByRole("button", { name: "Play on this device" }).click();
  await expect(page.getByRole("radio", { name: /Same device Pass/ })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});
