import { expect, test } from "@playwright/test";
import { getHttpClient } from "../src/shared/lib/http-client";

const token = "a".repeat(43);
const identity = { id: "player-1", displayName: "Jordan", isGuest: false };

test.beforeEach(async ({ page }) => {
  await page.route("**/api/multiplayer/players/me/presence", (route) =>
    route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*" } }));
  await page.route("**/api/multiplayer/players/online", (route) =>
    route.fulfill({ json: { count: 1 }, headers: { "Access-Control-Allow-Origin": "*" } }));
});

test("reuses the HTTP client until the backend URL changes", () => {
  const first = getHttpClient("https://first.example/api");
  expect(getHttpClient("https://first.example/api")).toBe(first);
  expect(getHttpClient("https://second.example/api/").defaults.baseURL).toBe("https://second.example/api/");
});

test("loads Playpen Sans across the root layout", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ready to play?" })).toHaveCSS("font-family", /Playpen Sans/);
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts).some((font) => font.family === "Playpen Sans" && font.status === "loaded");
  })).toBe(true);
});

test("keeps the welcome image and header fixed while scrolling", async ({ page }) => {
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 600 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Ready to play?" })).toBeVisible();
    const aside = page.locator("aside");
    const before = await aside.boundingBox();
    expect(before).not.toBeNull();
    expect(before!.x).toBe(0);
    expect(before!.y).toBe(0);
    expect(before!.height).toBe(600);
    const header = page.locator("header").first();
    const headerBefore = await header.boundingBox();
    const mainBefore = await page.locator("main").boundingBox();
    expect(headerBefore).not.toBeNull();
    expect(mainBefore).not.toBeNull();
    expect(headerBefore!.x).toBe(before!.width);
    expect(headerBefore!.y).toBe(0);
    expect(headerBefore!.x + headerBefore!.width).toBe(width);
    expect(mainBefore!.y).toBeGreaterThanOrEqual(headerBefore!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const after = await aside.boundingBox();
    expect(after).toEqual(before);
    expect(await header.boundingBox()).toEqual(headerBefore);
  }
});

test("registers, restores and signs out an account", async ({ page }) => {
  await page.route("**/identity/register", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ displayName: "Jordan", email: "jordan@example.com", password: "long-password" });
    await route.fulfill({ json: { identity, token }, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.route("**/identity/me", async (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    await route.fulfill({ json: identity, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.route("**/identity/sign-out", async (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    await route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.goto("/");
  const welcomeLogo = page.getByRole("link", { name: "Tic-tac-toe" }).locator("img");
  await expect(welcomeLogo).toHaveAttribute("src", "/brand/tic-tac-toe.svg");
  await expect.poll(() => welcomeLogo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/brand/tic-tac-toe.svg");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/brand/apple-touch-icon.png");
  expect((await page.request.get("/brand/apple-touch-icon.png")).status()).toBe(200);
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Display name").first().fill("Jordan");
  await page.getByLabel("Email").fill("jordan@example.com");
  await page.getByLabel("Password", { exact: true }).fill("long-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Jordan" })).toBeVisible();
  await expect(page).toHaveURL(/\/lobby$/);
  const lobbyLogo = page.locator('aside img[src="/brand/tic-tac-toe.svg"]');
  await expect.poll(() => lobbyLogo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome back, Jordan" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Ready to play?" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("tic-tac-toe-session"))).toBeNull();
});

test("reports invalid credentials and supports guest sign-in", async ({ page }) => {
  await page.route("**/identity/sign-in", (route) => route.fulfill({ status: 401, headers: { "Access-Control-Allow-Origin": "*" } }));
  await page.route("**/identity/me", (route) => route.fulfill({ json: { ...identity, displayName: "Guest player", isGuest: true }, headers: { "Access-Control-Allow-Origin": "*" } }));
  await page.route("**/identity/guest", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ displayName: "Guest player" });
    await route.fulfill({ json: { identity: { ...identity, displayName: "Guest player", isGuest: true }, token }, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.goto("/");
  await page.getByLabel("Email").fill("jordan@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Email or password didn't match" })).toBeVisible();
  await page.getByLabel("Display name").fill("Guest player");
  await page.getByRole("button", { name: "Continue as guest" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Guest player" })).toBeVisible();
  await expect(page.getByText("Guest account")).toBeVisible();
});

test("signs in and rejects malformed session responses", async ({ page }) => {
  let attempts = 0;
  await page.route("**/identity/me", (route) => route.fulfill({ json: identity, headers: { "Access-Control-Allow-Origin": "*" } }));
  await page.route("**/identity/sign-in", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ email: "jordan@example.com", password: "long-password" });
    attempts += 1;
    await route.fulfill({
      json: attempts === 1 ? { identity, token: "invalid" } : { identity, token },
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.goto("/");
  await page.getByLabel("Email").fill("jordan@example.com");
  await page.getByLabel("Password", { exact: true }).fill("long-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "couldn't start your session" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("tic-tac-toe-session"))).toBeNull();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Jordan" })).toBeVisible();
});

test("keeps the welcome form usable on a small screen and switches themes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ready to play?" })).toBeVisible();
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("link", { name: "Tic-tac-toe" }).locator("img")).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.getByRole("radio", { name: "Light" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("requests recovery and resets a password without keeping the token in the URL", async ({ page }) => {
  await page.route("**/identity/recovery", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ email: "jordan@example.com" });
    await route.fulfill({ status: 202, json: { message: "If the account exists, recovery instructions may be sent." }, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.route("**/identity/reset-password", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ token, password: "new-password" });
    await route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/account-recovery$/);
  await page.getByLabel("Email").fill("jordan@example.com");
  await page.getByRole("button", { name: "Send reset instructions" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(`/account-recovery/change-password#token=${token}`);
  await expect(page.getByRole("heading", { name: "Create a new password" })).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await page.getByLabel("New password", { exact: true }).fill("new-password");
  await page.getByLabel("Confirm new password").fill("wrong-password");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "passwords don't match" })).toBeVisible();
  await page.getByLabel("Confirm new password").fill("new-password");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
});

test("handles expired recovery links", async ({ page }) => {
  await page.route("**/identity/reset-password", (route) => route.fulfill({ status: 400, headers: { "Access-Control-Allow-Origin": "*" } }));
  await page.goto(`/play#token=${token}`);
  await expect(page).toHaveURL(/\/account-recovery\/change-password/);
  await page.getByLabel("New password", { exact: true }).fill("new-password");
  await page.getByLabel("Confirm new password").fill("new-password");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("heading", { name: "This reset link has expired" })).toBeVisible();
  await page.getByRole("button", { name: "Request a new link" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page).toHaveURL(/\/account-recovery$/);
});

test("shows an expired state when a password reset link has no token", async ({ page }) => {
  await page.goto("/account-recovery/change-password");
  await expect(page.getByRole("heading", { name: "This reset link has expired" })).toBeVisible();
});
