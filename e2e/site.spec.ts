import { readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

/** These run the built site in a real browser with the public examples. No key, no upload and no private recording is involved. */

const PAGES = ["/", "/docs", "/evidence", "/privacy", "/local", "/new", "/nowhere"];
const reviewed = (page: Page) => page.getByText(/\d+ of \d+ reviewed/).first();
const open = async (page: Page, demo: string) => {
  await page.goto(`/s/${demo}`);
  await page.locator("[data-span]").first().waitFor();
};
const onPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 700;

test("no page scrolls sideways or logs an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    for (const width of onPhone(page) ? [320, 390] : [768, 1366, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
  expect(errors).toEqual([]);
});

test("a choice made on the home page is the example's own", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("group", { name: "One disagreement from a real interview" });
  await box.getByRole("button", { name: /Keep "fuel"/ }).click();
  await expect(box.getByText("40 more to check there")).toBeVisible();
  await open(page, "demo-phone");
  await expect(reviewed(page)).toHaveText(/^1 of 41 reviewed/);
  await page.goto("/");
  await box.getByRole("button", { name: "Undo" }).click();
  await expect(box.getByText("They disagree")).toBeVisible();
  await open(page, "demo-phone");
  await expect(reviewed(page)).toHaveText(/^0 of 41 reviewed/);
});

test("the invented sentence is only removed when a person says so", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Nothing was said" }).click();
  await expect(page.getByText("Removed by you")).toBeVisible();
  await open(page, "demo-pause");
  await expect(reviewed(page)).toHaveText(/^1 of 5 reviewed/);
});

test("with less motion nothing holds the scroll, and a link to a section stops below the header", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toBe("none");
  await page.goto("/#how");
  const top = await page.locator("#how").evaluate((e) => e.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(40);
  expect(top).toBeLessThan(140);
});

test("the menu on a phone opens, closes with Escape and gives the focus back", async ({ page }) => {
  test.skip(!onPhone(page), "a laptop shows the links");
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open the menu" });
  await menu.click();
  await expect(page.locator("#menu").getByRole("link", { name: "Evidence" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu")).toHaveCount(0);
  await expect(menu).toBeFocused();
});

test("keys settle flags, typing doesn't trigger them, and it is all there after a reload", async ({ page }) => {
  test.skip(onPhone(page), "a phone has no keys");
  await open(page, "demo-phone");
  await page.keyboard.press("2");
  await expect(reviewed(page)).toHaveText(/^1 of 41/);
  await page.keyboard.press("e");
  await page.keyboard.press("Control+a");
  await page.keyboard.type("1 2 x z e");
  await page.keyboard.press("Enter");
  await expect(reviewed(page)).toHaveText(/^2 of 41/);
  await page.keyboard.press("z");
  await expect(reviewed(page)).toHaveText(/^1 of 41/);
  await page.reload();
  await page.locator("[data-span]").first().waitFor();
  await expect(reviewed(page)).toHaveText(/^1 of 41/);
});

test("a link into the middle opens on its flag, clear of the header and the readings", async ({ page }) => {
  await open(page, "demo-phone?at=205");
  const word = page.locator('[data-span="s34"]').first();
  await expect(word).toBeInViewport({ ratio: 1 });
  const box = await word.boundingBox(), view = page.viewportSize();
  expect(box?.y ?? 0).toBeGreaterThan(130);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThan((view?.height ?? 0) - 60);
});

test("the readings open from the bottom of a phone, and a typed correction is kept", async ({ page }) => {
  test.skip(!onPhone(page), "a laptop shows them beside the text");
  await open(page, "demo-pause");
  await page.getByRole("button", { name: "Show the readings" }).tap();
  await page.getByRole("button", { name: /Type what you hear/ }).tap();
  await page.getByRole("textbox", { name: "What you hear" }).fill("each phase");
  await page.getByRole("button", { name: "Save" }).tap();
  await expect(reviewed(page)).toHaveText(/^1 of 5/);
});

test("sound that played is counted, and sound that didn't is not", async ({ page }) => {
  test.skip(onPhone(page), "the same code as on a laptop");
  await open(page, "demo-pause");
  const counted = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("earwitness:demo-pause") ?? "{}") as Record<string, { listenedSeconds: number }>).reduce((n, x) => n + x.listenedSeconds, 0));
  expect(await counted()).toBe(0);
  await page.keyboard.press("Space");
  await expect.poll(counted, { timeout: 30_000 }).toBeGreaterThan(1);
});

test("a flag at the very end of a recording plays on repeat too", async ({ page }) => {
  test.skip(onPhone(page), "the same code as on a laptop");
  // A slow screen notices the end of the loop late, so the end of the recording always comes first.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (draw) => window.setTimeout(() => draw(performance.now()), 400);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
  });
  await page.goto("/s/demo-pause?at=35");
  const panel = page.getByRole("complementary");
  await expect(panel.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(panel.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await page.waitForTimeout(9000);
  await expect(panel.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(panel.getByRole("button", { name: "Play", exact: true })).toBeVisible();
});

test("the steps on the home page never lie over the section after them", async ({ page }) => {
  test.skip(onPhone(page), "a phone shows them as a plain list");
  for (const [width, height] of [[1280, 585], [1024, 500], [1366, 768]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const gap = await page.locator("#how").evaluate((how) => {
      const next = how.nextElementSibling, last = [...how.querySelectorAll("li")].at(-1);
      next?.scrollIntoView({ behavior: "instant", block: "center" });
      return (next?.getBoundingClientRect().top ?? 0) - (last?.getBoundingClientRect().bottom ?? 0);
    });
    expect(gap, `${width} by ${height}`).toBeGreaterThan(8);
  }
});

test("a recording that was cut off says so", async ({ page }) => {
  const { session, peaks } = JSON.parse(await readFile("public/demo/pause/session.json", "utf8")) as { session: object; peaks: string };
  await page.route("**/api/sessions/0123456789abcdef0123456789abcdef", (route) => route.fulfill({
    json: { state: "ready", session: { ...session, source: "cloud", fileSeconds: 120 }, peaks, audioUrl: "/demo/pause/audio.m4a" },
  }));
  await page.goto("/s/0123456789abcdef0123456789abcdef");
  await expect(page.getByRole("note")).toContainText("This file says it is 2 min 00 s long, but only 35 s could be read.");
});

test("an hour with 648 flags opens, and 40:00 is found", async ({ page }) => {
  await open(page, "demo-long");
  await expect(reviewed(page)).toHaveText(/^0 of 648/);
  const find = page.getByRole("searchbox", { name: "Find a word or a time" }).or(page.getByRole("textbox", { name: "Find a word or a time" })).first();
  await find.fill("40:00");
  await find.press("Enter");
  const found = page.locator("[data-found]").first();
  await expect(found).toBeInViewport();
  expect(Math.abs(Number(await found.getAttribute("data-t")) - 2400)).toBeLessThan(15);
});

test("a search keeps its place when the typeface arrives late", async ({ page }) => {
  let arrive = () => {};
  const late = new Promise<void>((done) => { arrive = done; });
  await page.route("**/*.woff2", async (route) => {
    await late;
    await route.continue();
  });
  await page.goto("/s/demo-long", { waitUntil: "commit" });
  const find = page.getByRole("textbox", { name: "Find a word or a time" });
  await page.locator("[data-span]").first().waitFor();
  await find.fill("40:00");
  await find.press("Enter");
  const found = page.locator("[data-found]").first();
  await expect(found).toBeInViewport();
  arrive();
  await page.waitForTimeout(3000);
  await expect(found).toBeInViewport();
});

test("the three files download with what they should hold", async ({ page }) => {
  await open(page, "demo-pause");
  await page.getByRole("link", { name: "Export" }).first().click();
  const save = async (name: string) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: `Download ${name}` }).click()]);
    return readFile(await file.path());
  };
  const text = (await save("Plain text")).toString("utf8"), captions = (await save("Captions")).toString("utf8"), word = await save("Word");
  expect(text).toContain("5 spans are unsettled");
  expect(text).toContain("[unsettled: \"I'm going to call on the speaker.\" / no words]");
  expect(captions).not.toContain("Method note");
  const times = [...captions.matchAll(/(\d\d):(\d\d):(\d\d),(\d{3})/g)].map(([, h, m, s, ms]) => Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000);
  expect(times).toEqual([...times].sort((a, b) => a - b));
  expect(Math.max(...times)).toBeLessThanOrEqual(36);
  expect(word.subarray(0, 2).toString()).toBe("PK");
});

test("local mode refuses a file that isn't its own", async ({ page }) => {
  await page.goto("/local");
  const [json, audio] = await page.locator("input[type=file]").all();
  await json?.setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await audio?.setInputFiles("public/demo/pause/audio.m4a");
  await page.getByRole("button", { name: "Open the session" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("wasn't made by the Earwitness local command");
});

/** The pause example as the offline command would have written it, so local mode can be tested with a recording that is in the repo. */
async function localFile(): Promise<string> {
  const { session, peaks } = JSON.parse(await readFile("public/demo/pause/session.json", "utf8")) as { session: object; peaks: string };
  return JSON.stringify({ session: { ...session, source: "local" }, peaks });
}

test("local mode keeps what was decided through playing, exporting and saving a copy", async ({ page }) => {
  await page.goto("/local");
  const [json, audio] = await page.locator("input[type=file]").all();
  await json?.setInputFiles({ name: "clip.earwitness.json", mimeType: "application/json", buffer: Buffer.from(await localFile()) });
  await audio?.setInputFiles("public/demo/pause/audio.m4a");
  await page.getByRole("button", { name: "Open the session" }).click();
  await expect(reviewed(page)).toHaveText(/^0 of 5/);
  if (!onPhone(page)) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(2000);
  } else await page.locator("[data-span]").first().click();
  await page.getByRole("button", { name: /^Keep Nova-3/ }).click();
  await expect(reviewed(page)).toHaveText(/^1 of 5/);
  const [copy] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a copy" }).click()]);
  const saved = JSON.parse(await readFile(await copy.path(), "utf8")) as { session: { spans: Array<{ decision: object | null }> } };
  expect(saved.session.spans.filter((s) => s.decision !== null)).toHaveLength(1);
  await page.getByRole("button", { name: "Export" }).first().click();
  await expect(page.getByText("4 flags are still open.")).toBeVisible();
  await page.getByRole("button", { name: "Back to review" }).click();
  await expect(reviewed(page)).toHaveText(/^1 of 5/);
});

test("local mode asks for a file again if it changed after it was picked", async ({ page }, info) => {
  const file = info.outputPath("clip.earwitness.json");
  await writeFile(file, await localFile());
  await page.goto("/local");
  const [json, audio] = await page.locator("input[type=file]").all();
  await json?.setInputFiles(file);
  await audio?.setInputFiles("public/demo/pause/audio.m4a");
  await writeFile(file, `${await localFile()}   `);
  await page.getByRole("button", { name: "Open the session" }).click();
  await expect(page.getByText("That file changed after you chose it. Choose it again.")).toBeVisible();
  await json?.setInputFiles(file);
  await page.getByRole("button", { name: "Open the session" }).click();
  await expect(reviewed(page)).toBeVisible();
});

test("the export page says what is really going on", async ({ page }) => {
  const id = "0123456789abcdef0123456789abcdef";
  let answer: { status: number; json: object } = { status: 200, json: { state: "preparing" } };
  await page.route(`**/api/sessions/${id}`, (route) => route.fulfill(answer));
  await page.goto(`/s/${id}/export`);
  await expect(page.getByRole("heading", { name: "This isn't ready to export yet." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the session" })).toHaveAttribute("href", `/s/${id}`);
  answer = { status: 500, json: { error: "failed" } };
  await page.reload();
  await expect(page.getByRole("heading", { name: "This session didn't open." })).toBeVisible();
  answer = { status: 410, json: { error: "gone" } };
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("link", { name: "Transcribe a recording" })).toBeVisible();
});

test("nothing is sent before a file is chosen and permission is given", async ({ page }) => {
  await page.goto("/new");
  const sent: string[] = [];
  page.on("request", (r) => r.method() !== "GET" && sent.push(r.url()));
  await expect(page.getByRole("heading", { name: "Where it goes" })).toBeVisible();
  await page.locator("input[type=file]").setInputFiles("public/demo/pause/audio.m4a");
  const start = page.getByRole("button", { name: "Start", exact: true });
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox").check();
  await expect(start).toBeEnabled();
  expect(sent).toEqual([]);
});
