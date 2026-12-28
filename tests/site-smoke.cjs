const pw = require("playwright"),
  chromium = pw[process.env.TEST_BROWSER || "chromium"],
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.LOCAL_CHROME || undefined,
    args: process.env.TEST_BROWSER === "webkit" ? [] : ["--no-sandbox"],
  });
  try {
    {
      const assert = require("node:assert/strict");
      const p = await b.newPage({ viewport: { width: 320, height: 740 } });
      const pageErrors = [];
      p.on("pageerror", (e) => pageErrors.push(e.message));
      p.setDefaultTimeout(10000);
      const download = async (selector) => {
        const [d] = await Promise.all([p.waitForEvent("download"), p.click(selector)]);
        assert(await d.path());
        assert(!fs.readFileSync(await d.path(), "utf8").includes("Private unfinished draft"));
      };
      await p.goto(new URL("queue.html", process.env.IT_URL || "http://127.0.0.1:8765/").href);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.fill("#note", "Unsubmitted draft");
      await p.locator("#tickets button").first().click();
      assert.equal(await p.inputValue("#note"), "");
      await p.getByRole("button", { name: /INC1001/ }).click();
      assert.equal(await p.inputValue("#note"), "Unsubmitted draft");
      await p.click("#bulk");
      await p.click("#bulk");
      assert.match(await p.innerText("#notice"), /^0 new/);
      const act = async (id) => {
        await p.fill("#note", "Practice check");
        await p.click("#" + id);
      };
      await act("take");
      await act("resolve");
      assert.match(await p.innerText("#notice"), /recovery first/);
      await p.click("#verify");
      await act("resolve");
      await act("close");
      assert.match(await p.innerText("#notice"), /Confirm/);
      await p.check("#confirm");
      await act("close");
      assert.match(await p.innerText("#number"), /Closed/);
      await act("reopen");
      await p.click("details summary");
      await p.fill("#subject", "Access issue");
      await p.click("#create");
      assert.match(await p.innerText("#summary"), /7 tickets/);
      await p.fill("#note", "Private unfinished draft");
      await download("#export");
      assert.deepEqual(pageErrors, []);
      await p.close();
    }
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    for (const width of [320, 390, 1280]) {
      await p.setViewportSize({ width, height: 800 });
      await p.goto(process.env.IT_URL || "http://127.0.0.1:8765/");
      await p.waitForFunction(
        () => document.querySelector("#lesson-title")?.textContent.length > 0,
      );
      for (const [i, correct] of [0, 1, 2].entries()) {
        assert.equal(await p.locator("#progress").textContent(), "Lesson " + (i + 1) + " of 3");
        await p
          .locator('input[name="choice"]')
          .nth((correct + 1) % 3)
          .check();
        await p.locator("#check").click();
        assert.match(await p.locator("#feedback").textContent(), /Not quite/);
        assert.equal(await p.locator("#next").isVisible(), false);
        await p.locator('input[name="choice"]').nth(correct).check();
        await p.locator("#check").click();
        assert.match(await p.locator("#feedback").textContent(), /Correct/);
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (i < 2) await p.locator("#next").click();
      }
      assert(await p.locator("#complete").isVisible());
      await p.screenshot({ path: "endpoint-lesson-" + width + ".png", fullPage: true });
      await p.locator("#restart").click();
      assert.equal(await p.locator("#progress").textContent(), "Lesson 1 of 3");
    }
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.goto(new URL("workspace.html", process.env.IT_URL || "http://127.0.0.1:8765/").href);
    await p.waitForFunction(() => document.querySelector("#total").textContent === "11");
    {
      const pending = p.waitForEvent("download");
      await p.click("#brief-download");
      const brief = await pending;
      const content = require("node:fs").readFileSync(await brief.path(), "utf8");
      assert.ok(content.startsWith("Technician handoff"));
      assert.ok(content.includes("CHECKS\n11"));
    }
    assert.equal(await p.locator("#review").textContent(), "5");
    await p.locator('input[value="printer"]').check();
    assert.match(await p.locator("#priorities").textContent(), /Spooler/);
    assert.match(await p.locator("#triage").textContent(), /queue/);
    await p.locator("#filter").selectOption("Review");
    assert.equal(await p.locator("#findings tr").count(), 5);
    await p.locator("#scenario").selectOption("after");
    assert.equal(await p.locator("#review").textContent(), "0");
    assert.match(await p.locator("#comparison").textContent(), /5 changed/);
    await p.locator("#scenario").selectOption("missing");
    assert.equal(await p.locator("#unknown").textContent(), "11");
    const before = await p.evaluate(() => Endpoint.sample("before")),
      after = await p.evaluate(() => Endpoint.sample("after"));
    const file = (r) => ({
      name: "snapshot.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(r)),
    });
    await p.locator("#current").setInputFiles(file(after));
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("Imported current"),
    );
    await p.locator("#baseline").setInputFiles(file(before));
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("Imported baseline"),
    );
    await p.locator("#confirm").check();
    assert.match(await p.locator("#comparison").textContent(), /5 changed/);
    await p.locator("#filter").selectOption("changed");
    assert.equal(await p.locator("#findings tr").count(), 5);
    await p.locator("#ticket").fill("CASE-42");
    await p.locator("#notes").fill("Verify symptom after follow-up.");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.locator("#json").click()]);
    const report = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
    assert.equal(report.ticket, "CASE-42");
    assert.equal(report.findings.length, 11);
    assert.equal(report.baseline_id, before.snapshot_id);
    const [csv] = await Promise.all([p.waitForEvent("download"), p.locator("#csv").click()]);
    assert.match(fs.readFileSync(await csv.path(), "utf8"), /Storage/);
    await p.locator("#baseline").setInputFiles(file({ ...before, device: "LAB-99" }));
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("Imported baseline"),
    );
    await p.locator("#confirm").check();
    assert.match(await p.locator("#status").textContent(), /must match/);
    p.on("dialog", (d) => d.accept());
    await p
      .locator("#current")
      .setInputFiles(file({ ...after, metrics: { ...after.metrics, cpu_percent: 101 } }));
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("Import rejected"),
    );
    assert.equal(await p.locator("#total").textContent(), "—");
    assert.equal(await p.locator("#json").isDisabled(), true);
    await p.locator("#scenario").selectOption("before");
    await p.screenshot({ path: "endpoint-desktop.png", fullPage: true });
    await p.goto(new URL("guide.html", p.url()).href);
    await p.locator("#capacity").fill("15");
    assert.match(await p.locator("#capacityResult").textContent(), /OK/);
    await p.locator("#capacity").fill("14.999");
    assert.match(await p.locator("#capacityResult").textContent(), /Review/);
    await p.goto(new URL("workspace.html", process.env.IT_URL || "http://127.0.0.1:8765/").href);
    await p.waitForFunction(() => document.querySelector("#total").textContent === "11");
    await p.setViewportSize({ width: 320, height: 720 });
    await p.screenshot({ path: "endpoint-mobile.png", fullPage: true });
    const layout = await p.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
      overflow: [...document.querySelectorAll("body *")]
        .filter((e) => !e.closest(".scroll") && e.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 12)
        .map((e) => [e.tagName, e.id, e.className, Math.round(e.getBoundingClientRect().right)]),
    }));
    assert(layout.scroll <= layout.width, JSON.stringify(layout));
    await p.reload();
    await p.waitForFunction(() => document.querySelector("#total").textContent === "11");
    await p.locator('[data-job="slow"]').press("Enter");
    assert.equal(await p.inputValue("#ticket"), "PC-027");
    // The practice case scrolls the triage panel into view on narrow screens.
    await p.locator("#draft-note").press("Enter");
    assert.match(await p.inputValue("#notes"), /Storage: Review → OK/);
    assert.match(await p.locator("#comparison").textContent(), /3 changed/);
    await p.fill("#notes", "");
    await p.fill("#ticket", "");
    await p.click('[data-job="printer"]');
    assert.equal(await p.inputValue("#ticket"), "PRINT-014");
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await p.setViewportSize({ width, height: 800 });
      const layout = await p.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        width: innerWidth,
        steps: document.querySelector(".ticket-steps").getBoundingClientRect().width,
        label: document.querySelector("#findings td")?.dataset.label,
      }));
      assert(layout.scroll <= layout.width, JSON.stringify(layout));
      assert(layout.steps > 0);
      assert.equal(layout.label, "Check");
    }
    await p.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await p
        .locator("#findings tr")
        .first()
        .evaluate((n) => getComputedStyle(n).display),
      "grid",
    );
    await p.screenshot({ path: "endpoint-phone-390.png", fullPage: true });
    assert.deepEqual(errors, []);
    console.log(
      "PASS: snapshot import, scope checks, baseline comparison, filters, exports, threshold, mobile layout",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
