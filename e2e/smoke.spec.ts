import { expect, test } from "@playwright/test";
import { getHttpClient } from "../src/shared/lib/http-client";

test("reuses the HTTP client until the backend URL changes", () => {
  const first = getHttpClient("https://first.example/api");
  expect(getHttpClient("https://first.example/api")).toBe(first);

  const second = getHttpClient("https://second.example/api/");
  expect(second).not.toBe(first);
  expect(second.defaults.baseURL).toBe("https://second.example/api/");
});

test("serves the generated static home page", async ({ page }) => {
  await page.route("**/todos/1", (route) =>
    route.fulfill({
      json: { userId: 1, id: 1, title: "Example task", completed: false },
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  const request = page.waitForRequest("**/todos/1");
  await page.goto("/");
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://jsonplaceholder.typicode.com";
  expect((await request).url()).toBe(`${apiBase.replace(/\/+$/, "")}/todos/1`);
  await expect(page.getByRole("heading", { name: "tic-tac-toe-ui" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Make the first impression feel finished." })).toBeVisible();
  await expect(page.getByText("Generated with actocodes-template")).toBeVisible();
  await expect(page.getByText("Example task")).toBeVisible();
  await page.getByRole("button", { name: "Show item ID" }).click();
  await expect(page.getByText("Item ID: 1")).toBeVisible();
  await page.getByRole("button", { name: "Hide item ID" }).click();
  await expect(page.getByText("Item ID: 1")).toBeHidden();
});

test("theme control follows system settings or forces a mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/todos/1", (route) =>
    route.fulfill({
      json: { userId: 1, id: 1, title: "Example task", completed: false },
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await page.goto("/");

  const themeControl = page.getByRole("radiogroup", { name: "Color theme" });
  const systemTheme = themeControl.getByRole("radio", { name: "System" });
  const lightTheme = themeControl.getByRole("radio", { name: "Light" });
  const darkTheme = themeControl.getByRole("radio", { name: "Dark" });
  const root = page.locator("html");
  const body = page.locator("body");
  await expect(systemTheme).toBeChecked();
  await expect(body).toHaveCSS("background-color", "rgb(0, 0, 0)");

  await lightTheme.check();
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(body).toHaveCSS("background-color", "rgb(255, 255, 255)");

  await lightTheme.focus();
  await page.keyboard.press("ArrowRight");
  await expect(darkTheme).toBeChecked();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(body).toHaveCSS("background-color", "rgb(0, 0, 0)");

  await systemTheme.check();
  await expect(systemTheme).toBeChecked();
  await expect(root).not.toHaveAttribute("data-theme", /.+/);
  await expect(body).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(body).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("retries transient API errors and shows the response", async ({ page }) => {
  let attempts = 0;
  await page.route("**/todos/1", (route) => {
    attempts += 1;
    return route.fulfill({
      status: attempts === 1 ? 503 : 200,
      json: { userId: 1, id: 1, title: "Recovered task", completed: true },
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });

  await page.goto("/");
  await expect(page.getByText("Recovered task")).toBeVisible();
  await expect(page.getByText("Status: complete")).toBeVisible();
  expect(attempts).toBe(2);
});

test("reports invalid API data and recovers on reload", async ({ page }) => {
  let attempts = 0;
  await page.route("**/todos/1", (route) => {
    attempts += 1;
    return route.fulfill({
      json: attempts === 1
        ? { title: "Invalid task" }
        : { userId: 1, id: 1, title: "Valid task", completed: false },
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });

  await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: "Could not load example data" })).toBeVisible();
  await page.getByRole("button", { name: "Reload example data" }).click();
  await expect(page.getByText("Valid task")).toBeVisible();
  expect(attempts).toBe(2);
});
