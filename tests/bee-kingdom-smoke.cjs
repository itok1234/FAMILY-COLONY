const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const BASE = process.env.FC_TEST_BASE || "http://127.0.0.1:4173";
const INDEX = BASE + "/app/src/main/assets/index.html";
const errors = [];
const appSource = fs.readFileSync("app/src/main/assets/index.html", "utf8");
const homeSource = fs.readFileSync("app/src/main/assets/bee-kingdom-home.html", "utf8");

// Keep role separation, server-side Developer PIN verification and existing data defaults.
assert.ok(appSource.includes('const staffWallet=["Kepsuk","Deputi","Admin"].includes(session.role);'));
assert.ok(!appSource.includes('["Kepsuk","Deputi","Admin","Developer"].includes(session?.role)'));
assert.ok(appSource.includes("developer_pin_login"));
assert.ok(appSource.includes("function startGuestSession"));
assert.ok(appSource.includes("world3DEnabled:true"));
assert.ok(homeSource.includes("'Dunia':'kingdom3d'"));
assert.ok(homeSource.includes("bee-kingdom-3d.html"));
assert.ok(homeSource.includes('id="beeDevGate"') || homeSource.includes('id="beeDevGate'));
assert.ok(!homeSource.includes("bee-kingdom-playcanvas.js"));
assert.ok(!homeSource.includes("godot"));
assert.ok(!appSource.includes("localStorage.clear(") && !appSource.includes("localStorage.clear()"));

async function openApp(browser, seedStore = null) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (seedStore) {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
      key: "fc_bee_kingdom_premium_v1", value: seedStore
    });
  }
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(INDEX, { waitUntil: "domcontentloaded" });
  await page.locator("#fcWelcomeGate:not(.hidden)").waitFor();
  assert.match(await page.locator("#fcWelcomeTitle").innerText(), /Selamat Datang/i);
  await page.locator("#fcWelcomeGate .fc-welcome-guest").click();
  await page.locator("#fcWelcomeGate").waitFor({ state: "hidden" });
  assert.ok(await page.locator("body").evaluate(el => el.classList.contains("bee-home-shell")));
  const frame = page.frameLocator("iframe.bee-home-frame");
  await page.waitForFunction(() => document.querySelector("iframe.bee-home-frame")?.contentWindow?.__FC_HOME_READY === true, null, { timeout: 15000 });
  return { page, frame };
}

async function openFeature(browser, label) {
  const { page, frame } = await openApp(browser);
  await frame.locator('button[data-open="' + label + '"]').first().click();
  await page.locator("#workspace:not(.hidden)").waitFor();
  assert.equal(await page.locator("#topUser").innerText(), "Tamu Koloni · Tamu");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    // The four approved screens are the new entry flow; guest entry opens the illustrated colony home.
    {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(INDEX, { waitUntil: "domcontentloaded" });
      await page.locator("#fcWelcomeGate:not(.hidden)").waitFor();
      await page.locator("#fcWelcomeGate .fc-welcome-member").click();
      await page.locator("#memberLoginGate:not(.hidden)").waitFor();
      assert.equal(await page.locator("#memberName").isVisible(), true);
      assert.equal(await page.locator("#memberPassword").isVisible(), true);
      assert.equal(await page.locator(".fc-dev-entry").isVisible(), true);
      await page.locator("#memberLoginGate .fc-login-guest").click();
      await page.locator("#memberLoginGate").waitFor({ state: "hidden" });
      await page.close();
    }
    const { page, frame } = await openApp(browser);
    assert.match(await frame.locator(".brand").innerText(), /FAMILY COLONY/);
    // The home now uses the actual Babylon.js scene instead of the retired flat SVG castle.
    const home3D = frame.locator("iframe.fc-home-3d-frame");
    assert.equal(await home3D.count(), 1, "Babylon 3D world must be embedded on colony home");
    assert.match(await home3D.getAttribute("src"), /bee-kingdom-3d\.html\?embed=1/);
    // Welcome gate also carries the same 3D kingdom backdrop beneath the 2D controls.
    assert.equal(await page.locator("#fcWelcomeGate iframe.fc-welcome-3d-frame").count(), 1,
      "Babylon 3D world must be present on welcome screen");
    assert.equal(await frame.locator(".bottomnav button").count(), 6);
    assert.equal(await frame.locator('button[data-open="Dunia"]').isVisible(), true);
    assert.equal(await frame.locator('button[data-open="Karakter"]').isVisible(), true);
    assert.equal(await frame.locator('button[data-open="Mini Game Center"]').first().isVisible(), true);
    assert.equal(await frame.locator('button[data-open="Sosial"]').first().isVisible(), true);
    assert.equal(await page.locator("#developerGate").isVisible(), false);

    // Member login and Developer access remain separate; Developer is still protected by the 6-digit server PIN flow.
    await frame.locator('button[data-open="Login Anggota"]').click();
    await page.locator("#memberLoginGate:not(.hidden)").waitFor();
    await page.locator("#memberLoginGate .fc-login-guest").click();
    await frame.locator("#beeDevGate").evaluate(el => { for (let i = 0; i < 5; i++) el.click(); });
    await page.locator("#developerGate:not(.hidden)").waitFor({ timeout: 10000 });
    assert.equal(await page.locator("#developerPinInput").getAttribute("maxlength"), "6");
    await page.evaluate(() => {
      const original = window.fetch.bind(window);
      window.fetch = async (url, options) => {
        if (String(url).includes("/functions/v1/fc-member-auth") &&
            JSON.parse(options?.body || "{}").action === "developer_pin_login") {
          return { ok: true, json: async () => ({
            ok: true, access_token: "smoke-access", refresh_token: "smoke-refresh",
            anon_key: "smoke-anon", expires_in: 3600,
            member: { name: "Edrick", role: "Developer", member_id: "dev-smoke", username: "edrick" }
          }) };
        }
        return original(url, options);
      };
    });
    await page.locator("#developerPinInput").fill("123456");
    await page.locator('#developerGate button[onclick="developerLogin()"]').click();
    await page.locator("#pageContent").getByText(/Developer Control Center/i).waitFor();
    assert.match(await page.locator("#pageContent").innerText(), /Developer Control Center/i);
    await page.close();

    // Verify the main 3D kingdom is entered through the Dunia tile, not falsely embedded as a 2D screenshot.
    {
      const { page, frame } = await openApp(browser);
      await frame.locator('button[data-open="Dunia"]').click();
      await frame.locator("#renderCanvas").waitFor({ state: "visible", timeout: 30000 });
      assert.match(page.frames().map(f => f.url()).join(" "), /bee-kingdom-3d\.html/);
      await page.close();
    }

    // Main home tiles must route into their real modules.
    await openFeature(browser, "Karakter");
    await openFeature(browser, "Mini Game Center");
    await openFeature(browser, "Sosial");
    await openFeature(browser, "Chat Room");
    await openFeature(browser, "Music Hall");
    await openFeature(browser, "Profil");
    await openFeature(browser, "Pengaturan");

    // Existing guest modules remain accessible without gaining privileged roles.
    {
      const { page, frame } = await openApp(browser);
      await frame.locator('button[data-open="Chat Room"]').first().click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      const guestModules = [
        ["kingdom", "Selamat Datang di Koloni"],
        ["games", "GUESS WHO?"],
        ["music", "Music Hall"],
        ["groupChat", "Group Chat"],
        ["roomChat", "Room Chat"],
        ["information", "Member Information"],
        ["settings", "Pengaturan"],
        ["notifications", "Notification Center"]
      ];
      for (const [route, label] of guestModules) {
        await page.evaluate(route => navigate(route), route);
        const body = await page.locator("#pageContent").innerText();
        assert.ok(body.trim().length > 20, "Empty guest module: " + label);
        assert.ok(body.toLowerCase().includes(label.toLowerCase()), "Wrong module after opening " + label);
        assert.equal(await page.locator("#topUser").innerText(), "Tamu Koloni · Tamu");
      }
      const before = await page.locator("#pageContent").innerText();
      await page.evaluate(() => navigate("management"));
      assert.equal(await page.locator("#pageContent").innerText(), before, "Guest must not enter management");
      await page.evaluate(() => navigate("developer"));
      assert.equal(await page.locator("#pageContent").innerText(), before, "Guest must not enter Developer tools");
      await page.close();
    }

    // Verify local chat/game interactions still work in an isolated guest session.
    {
      const { page, frame } = await openApp(browser);
      await frame.locator('button[data-open="Chat Room"]').first().click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      await page.evaluate(() => navigate("groupChat"));
      const message = "FC automated chat interaction check";
      await page.locator("#chatInput-group-main").fill(message);
      await page.evaluate(() => chatSend("group", "main"));
      await page.locator("#pageContent").getByText(message, { exact: false }).waitFor();
      await page.evaluate(() => navigate("games"));
      await page.getByRole("button", { name: /Mulai Bermain/i }).click();
      await page.locator(".game-option").first().waitFor();
      await page.locator(".game-option").first().click();
      await page.locator("#gwFeedback button").waitFor();
      await page.getByRole("button", { name: /Keluar dari permainan/i }).click();
      await page.close();
    }

    // Local member records and unrelated app data must survive guest entry and reload.
    {
      const preservedMember = { name: "Existing Member Fixture", role: "Member", status: "approved", coins: 321, honey: 45, username: "existing.fixture" };
      const { page } = await openApp(browser, { members: [preservedMember], dataPreservationSentinel: "keep-existing-records" });
      const afterEntry = await page.evaluate(() => JSON.parse(localStorage.getItem("fc_bee_kingdom_premium_v1") || "{}"));
      assert.equal(afterEntry.dataPreservationSentinel, "keep-existing-records");
      assert.deepEqual(afterEntry.members, [preservedMember]);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator("#fcWelcomeGate .fc-welcome-guest").click();
      const afterReload = await page.evaluate(() => JSON.parse(localStorage.getItem("fc_bee_kingdom_premium_v1") || "{}"));
      assert.equal(afterReload.dataPreservationSentinel, "keep-existing-records");
      assert.deepEqual(afterReload.members, [preservedMember]);
      await page.close();
    }

    if (errors.length) throw new Error("Browser runtime errors: " + errors.join(" | "));
    console.log("PASS: Royal Gate welcome/member/developer flow, colony home, 3D entry, guest modules, chat/game interactions and local data preservation.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
