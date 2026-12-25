import { expect, type Locator, type Page, test } from "@playwright/test";

/** Step and Run open only after a prediction, so each run starts by making one. */
const predict = (scope: Page | Locator) => scope.getByRole("button", { name: "Finds it", exact: true }).press("Enter");

test("Error plot describes the tolerance and points from every history page", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  const article = page.getByRole("article");
  const step = article.getByRole("button", { name: "Step", exact: true });
  await expect(step).toBeHidden();
  await predict(article);
  for (let i = 0; i < 7; i++) {
    await step.press("Enter");
  }
  await article.getByRole("checkbox", { name: "Error plot" }).press("Space");
  const plotDescription = article.getByText(/dashed line marks the residual tolerance/);
  await expect(plotDescription).toContainText(/Step 1, Residual .*Step 7, Residual/);
  await expect(plotDescription).not.toContainText("Step 0");
});

test("keyboard edits apply without losing invalid-input context or screen state", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?ea");

  const article = page.getByRole("article");
  await expect(article.getByRole("heading", { level: 1 })).toHaveText("Bisection Screen, Root Finding");
  await expect(page.getByRole("navigation").getByRole("button")).toHaveCount(7);
  const names = ["Bisection", "Newton’s Method", "False Position", "Secant", "Fixed-Point Iteration", "Brent’s Method"];
  for (const [index, name] of names.entries()) {
    await expect(
      page
        .getByRole("navigation")
        .getByRole("button")
        .nth(index + 1),
    ).toHaveAccessibleName(`${name} Screen`);
  }

  const fn = article.getByRole("textbox", { name: "Function f(x)" });
  await fn.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("sin(");
  await page.keyboard.press("Enter");
  await expect(fn).toHaveAttribute("aria-invalid", "true");
  await expect(article.getByText(/Current function x\^3 - x - 2/)).toBeAttached();

  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("x - 1.5");
  await page.keyboard.press("Enter");
  await predict(article);
  await article.getByRole("button", { name: "Step", exact: true }).press("Enter");
  await expect(article.getByText(/Zero found.*Bisection midpoint.*1.5/)).toBeAttached();

  await page.getByRole("button", { name: "Newton’s Method Screen", exact: true }).press("Enter");
  await expect(article.getByRole("textbox", { name: "Derivative f′(x)" })).toHaveValue("3*x^2 - 1");
  await predict(article);
  await article.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect(article.getByRole("button", { name: "Pause", exact: true })).toBeAttached();
  await page.getByRole("button", { name: "Bisection Screen", exact: true }).press("Enter");
  await expect(article.getByText(/Zero found.*Bisection midpoint.*1.5/)).toBeAttached();
  await page.getByRole("button", { name: "Newton’s Method Screen", exact: true }).press("Enter");
  await expect(article.getByRole("button", { name: "Run", exact: true })).toBeAttached();
  await article.getByRole("button", { name: "Run", exact: true }).press("Enter");
  await expect(article.getByText(/Approximating a root.*Tangent intercept/)).toBeAttached();
  await expect(article.getByText(/Converged within tolerance.*Tangent intercept/)).toBeAttached();

  await page.getByRole("button", { name: "Reset All", exact: true }).press("Enter");
  await expect(article.getByText(/Current function.*Ready to iterate/)).toBeAttached();
  expect(errors).toEqual([]);
});

test("all methods can be selected in portrait", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?ea");
  for (const name of ["False Position", "Secant", "Fixed-Point Iteration", "Brent’s Method"]) {
    await page.getByRole("button", { name: `${name} Screen`, exact: true }).press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${name} Screen, Root Finding`);
    await predict(page);
    await page.getByRole("button", { name: "Step", exact: true }).press("Enter");
    await expect(page.getByRole("article").getByText(/Approximating a root/)).toBeAttached();
  }
});

test("keyboard focus can enter the custom function syntax panel", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  await page.goto("/?ea");
  await page.getByRole("button", { name: "Preferences", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Preferences" });
  await dialog.getByRole("tab", { name: "Overview", exact: true }).press("ArrowRight");
  const syntax = dialog.getByRole("heading", { name: "Custom function syntax" });
  await expect(syntax).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(dialog.getByText(/Supported functions are abs/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("automatic zoom follows the bracket and manual bounds stay put", async ({ page }) => {
  await page.goto("/?ea");
  const article = page.getByRole("article");
  const step = article.getByRole("button", { name: "Step", exact: true });
  const auto = article.getByRole("checkbox", { name: "Auto zoom" });
  const minX = article.getByRole("textbox", { name: "x minimum" });
  const maxX = article.getByRole("textbox", { name: "x maximum" });
  const minY = article.getByRole("textbox", { name: "y minimum" });
  const maxY = article.getByRole("textbox", { name: "y maximum" });
  await expect(auto).toBeChecked();
  const initialWidth = Number(await maxX.inputValue()) - Number(await minX.inputValue());
  const initialHeight = Number(await maxY.inputValue()) - Number(await minY.inputValue());

  await predict(article);
  for (let i = 0; i < 4; i++) {
    await step.press("Enter");
  }
  expect(Number(await maxX.inputValue()) - Number(await minX.inputValue())).toBeLessThan(initialWidth / 8);
  expect(Number(await maxY.inputValue()) - Number(await minY.inputValue())).toBeLessThan(initialHeight / 4);

  const previousMaxX = await maxX.inputValue();
  await minX.fill("2");
  await minX.press("Enter");
  await expect(auto).not.toBeChecked();
  await expect(minX).toHaveAttribute("aria-invalid", "true");
  await expect(maxX).toHaveValue(previousMaxX);

  await minX.fill("-2");
  await maxX.fill("3");
  await minY.fill("-1");
  await maxY.fill("4");
  await article.getByRole("button", { name: "Apply axes" }).press("Enter");
  await expect(minX).toHaveAttribute("aria-invalid", "false");
  await step.press("Enter");
  await expect(minX).toHaveValue("-2");
  await expect(maxX).toHaveValue("3");
  await expect(minY).toHaveValue("-1");
  await expect(maxY).toHaveValue("4");

  await auto.press("Space");
  await expect(auto).toBeChecked();
  expect(Number(await maxX.inputValue()) - Number(await minX.inputValue())).toBeLessThan(0.25);

  await minY.fill("8");
  await article.getByRole("button", { name: "Reset All" }).press("Enter");
  await expect(auto).toBeChecked();
  expect(Number(await maxX.inputValue()) - Number(await minX.inputValue())).toBe(initialWidth);
});

test("open methods frame their latest construction", async ({ page }) => {
  await page.goto("/?ea&initialScreen=2");
  const article = page.getByRole("article");
  const minX = article.getByRole("textbox", { name: "x minimum" });
  const maxX = article.getByRole("textbox", { name: "x maximum" });
  await expect(article.getByRole("checkbox", { name: "Auto zoom" })).toBeChecked();
  const initialWidth = Number(await maxX.inputValue()) - Number(await minX.inputValue());
  await predict(article);
  await article.getByRole("button", { name: "Step", exact: true }).press("Enter");
  const lower = Number(await minX.inputValue());
  const upper = Number(await maxX.inputValue());
  expect(upper - lower).toBeLessThan(initialWidth / 4);
  expect(lower).toBeLessThan(1.5);
  expect(upper).toBeGreaterThan(1.52);
});

test("each method explains its construction using the current iteration", async ({ page }) => {
  await page.goto("/?ea");
  const article = page.getByRole("article");
  const cases = [
    ["Bisection", /Construct\. m = \(1 \+ 2\) \/ 2 ≈ 1\.5.*Keep \[1\.5, 2\] because the signs are opposite/],
    ["Newton’s Method", /Slope f′\(xₙ\) ≈ 5\.75.*Follow the tangent to y = 0/],
    ["False Position", /Follow the endpoint chord to y = 0.*Keep \[/],
    ["Secant", /Use \(1, -2\) and \(2, 4\).*Follow the secant to y = 0/],
    ["Fixed-Point Iteration", /Start on y = x.*Go up or down to g\(xₙ\).*then across to y = x/],
    ["Brent’s Method", /Follow the secant to y = 0.*Keep \[/],
  ] as const;
  for (const [name, explanation] of cases) {
    await page
      .getByRole("navigation")
      .getByRole("button", { name: `${name} Screen`, exact: true })
      .press("Enter");
    await predict(article);
    await article.getByRole("button", { name: "Step", exact: true }).press("Enter");
    await expect(article.getByText(explanation)).toBeAttached();
  }
  await article.getByRole("button", { name: "Step", exact: true }).press("Enter");
  await expect(article.getByText(/The third sample is c.*Fit x as a quadratic in y/)).toBeAttached();
});

test("both graph handles are in the tab order and move the applied bracket horizontally", async ({ page }) => {
  await page.goto("/?ea");
  const firstHandle = page.getByRole("application", { name: "Left endpoint a", exact: true });
  const secondHandle = page.getByRole("application", { name: "Right endpoint b", exact: true });
  const firstField = page.getByRole("textbox", { name: "Left endpoint a", exact: true });
  const secondField = page.getByRole("textbox", { name: "Right endpoint b", exact: true });

  const initialFirst = Number(await firstField.inputValue());
  const initialSecond = Number(await secondField.inputValue());
  await firstHandle.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(firstHandle).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  const afterCoarseStep = Number(await firstField.inputValue());
  expect(afterCoarseStep).toBeLessThan(initialFirst);
  await page.keyboard.press("Shift+ArrowRight");
  const afterFineStep = Number(await firstField.inputValue());
  expect(afterFineStep).toBeGreaterThan(afterCoarseStep);
  expect(afterFineStep).toBeLessThan(initialFirst);
  await page.keyboard.press("ArrowUp");
  expect(Number(await firstField.inputValue())).toBe(afterFineStep);

  await page.keyboard.press("Tab");
  await expect(secondHandle).toBeFocused();
  await page.keyboard.press("ArrowRight");
  expect(Number(await secondField.inputValue())).toBeGreaterThan(initialSecond);
  await expect(secondHandle).toBeFocused();
});

/** Records everything sent to the live regions, which screen readers speak. */
async function recordAnnouncements(page: Page): Promise<() => Promise<string>> {
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    for (const region of document.querySelectorAll("[aria-live]")) {
      new MutationObserver(() => {
        if (region.textContent) {
          heard.push(region.textContent);
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
  return () => page.evaluate(() => (window as unknown as { heard: string[] }).heard.join(" | "));
}

test("the verdict, the end of a run and input errors are announced", async ({ page }) => {
  await page.goto("/?ea&initialScreen=2");
  const article = page.getByRole("article");
  const step = article.getByRole("button", { name: "Step", exact: true });
  await expect(article.getByRole("button", { name: "Finds it" })).toBeAttached();
  const heard = await recordAnnouncements(page);

  await article.getByRole("button", { name: "Finds it" }).focus();
  await page.keyboard.press("Enter");
  await expect(step).toBeFocused();
  await expect.poll(heard).toContain("Right. This run converges on a root.");
  await expect(article.getByText(/Current function.*Right\. This run converges/)).toBeAttached();

  while (await step.isEnabled()) {
    await step.press("Enter");
  }
  await expect.poll(heard).toMatch(/Step \d+: Tangent intercept[^|]*Converged within tolerance/);
  await expect(article.getByText(/Result\. Stop at x ≈ 1\.52137/)).toBeAttached();

  const start = article.getByRole("textbox", { name: "Starting guess x₀" });
  await start.fill("1,5");
  await start.press("Enter");
  await expect.poll(heard).toContain("Enter a number (1.5, not 1,5)");
});

test("a handle stays usable from the keyboard after many steps", async ({ page }) => {
  await page.goto("/?ea");
  const article = page.getByRole("article");
  const step = article.getByRole("button", { name: "Step", exact: true });
  const field = article.getByRole("textbox", { name: "Left endpoint a", exact: true });
  await predict(article);
  for (let i = 0; i < 15; i++) {
    await step.press("Enter");
  }
  const heard = await recordAnnouncements(page);
  await article.getByRole("application", { name: "Left endpoint a", exact: true }).focus();
  await page.keyboard.press("ArrowLeft");
  expect(Number(await field.inputValue())).toBeLessThan(0.99);
  await expect.poll(heard).toMatch(/a = 0\.9/);
  // The replayed run stays in view, without a new question.
  await expect(step).toBeAttached();
  await expect(article.getByRole("button", { name: "Finds it" })).toBeHidden();
  await expect(article.getByText(/Step 15, Estimate/)).toBeAttached();
});

test("a pointer drag moves the starting value", async ({ page }) => {
  // At this size (with the 40 px navigation bar) one layout unit is one pixel.
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?ea");
  const field = page.getByRole("textbox", { name: "Left endpoint a", exact: true });
  await expect(field).toHaveValue("1");
  const minX = Number(await page.getByRole("textbox", { name: "x minimum" }).inputValue());
  const maxX = Number(await page.getByRole("textbox", { name: "x maximum" }).inputValue());
  // The plot spans x = 78 to 630 px (margin and graph insets from RootFindingConstants). It starts
  // 107 px down, is 241 px tall, and the first view is centered on the x-axis.
  const x = 78 + ((1 - minX) / (maxX - minX)) * 552;
  const y = 107 + 241 / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(await field.inputValue())).toBeLessThan(0.95);
});

test("applying a different problem asks for a new prediction", async ({ page }) => {
  await page.goto("/?ea&initialScreen=2");
  const article = page.getByRole("article");
  const finds = article.getByRole("button", { name: "Finds it" });
  await predict(article);
  await article.getByRole("textbox", { name: "Function f(x)" }).fill("atan(x)");
  await article.getByRole("textbox", { name: "Derivative f′(x)" }).fill("1/(1+x^2)");
  await expect(finds).toBeHidden();
  await article.getByRole("button", { name: "Apply", exact: true }).press("Enter");
  await expect(finds).toBeEnabled();
  await finds.press("Enter");
  await expect(article.getByText(/Not quite\. This run stops without converging/).first()).toBeAttached();
});

for (const [locale, question, applyAxes, right] of [
  ["fr", "La trouve", "Appliquer les axes", "Correct."],
  ["es", "La encuentra", "Aplicar ejes", "Correcto."],
] as const) {
  test(`runs in ${locale} and in projector mode`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/?ea&locale=${locale}&colorProfile=projector`);
    const article = page.getByRole("article");
    await article.getByRole("button", { name: question, exact: true }).press("Enter");
    await expect(article.getByText(new RegExp(`${right} `)).first()).toBeAttached();
    await expect(article.getByRole("button", { name: applyAxes, exact: true })).toBeAttached();
    expect(errors).toEqual([]);
  });
}
