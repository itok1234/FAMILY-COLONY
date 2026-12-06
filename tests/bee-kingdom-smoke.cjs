const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const BASE = process.env.FC_TEST_BASE || "http://127.0.0.1:4173";
const INDEX = BASE + "/app/src/main/assets/index.html";
const errors = [];

// Developer is a technical role, not an operational wallet manager.
const appSource = require("node:fs").readFileSync("app/src/main/assets/index.html", "utf8");
assert.ok(appSource.includes('const staffWallet=["Kepsuk","Deputi","Admin"].includes(session.role);'));
assert.equal((appSource.match(/if\(!\["Kepsuk","Deputi","Admin"\]\.includes\(session\?\.role\)\)return toast\("Akses pengurus ditolak\."\);/g) || []).length, 2);
assert.ok(!appSource.includes('["Kepsuk","Deputi","Admin","Developer"].includes(session?.role)'));
assert.ok(appSource.includes('["world","✧","Beranda Bee Kingdom","Beranda utama 2.5D — jelajahi kerajaan Bee Kingdom."]'));
assert.ok(appSource.includes("world3DEnabled:false"), "Legacy 3D World must remain disabled during migration");
const homeSource = require("node:fs").readFileSync("app/src/main/assets/bee-kingdom-home.html", "utf8");
assert.ok(homeSource.includes('id="beeKingdom3D"'), "New PlayCanvas canvas must be present on Bee Kingdom home");
assert.ok(homeSource.includes('src="bee-kingdom-playcanvas.js"'), "PlayCanvas runtime must be loaded locally, not from a CDN");
const engineSource = require("node:fs").readFileSync("app/src/main/assets/bee-kingdom-playcanvas.js", "utf8");
assert.ok(engineSource.includes('getContext("webgl2"'), "WebGL 2 must be the primary rendering path");
assert.ok(engineSource.includes('window.__FC_PLAYCANVAS__'), "PlayCanvas runtime must expose a testable ready marker");
const activitySource = require("node:fs").readFileSync("app/src/main/java/com/cdl/familycolonyv5d/MainActivity.java", "utf8");
assert.ok(activitySource.includes("View.LAYER_TYPE_HARDWARE"), "Native WebView must use hardware composition for WebGL");
assert.ok(!activitySource.includes("View.LAYER_TYPE_SOFTWARE"), "Software WebView composition disables the intended WebGL path");
assert.ok(!homeSource.includes("godot"), "Active Bee Kingdom home must not depend on Godot");
assert.ok(appSource.includes('saved.world3DEnabled=false'), "Stored legacy 3D World preferences must be overridden safely");
assert.ok(appSource.includes('next.world3DEnabled=false;'), "Legacy 3D World must not be re-enabled by settings");

async function openApp(browser, seedStore = null) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (seedStore) {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
      key: "fc_bee_kingdom_premium_v1", value: seedStore
    });
  }
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(INDEX, { waitUntil: "domcontentloaded" });
  assert.ok(await page.locator("body").evaluate(el => el.classList.contains("bee-home-shell")), "Cold launch must activate full-screen Bee Kingdom shell");
  const frame = page.frameLocator("iframe.bee-home-frame");
  await frame.locator(".world-art").waitFor({ state: "visible" });
  return { page, frame };
}

async function checkBuilding(browser, label, expectedText) {
  const { page, frame } = await openApp(browser);
  await frame.locator(`button[data-open="${label}"]`).click();
  await page.locator("#workspace:not(.hidden)").waitFor();
  await page.locator("#pageContent").getByText(new RegExp(expectedText, "i")).first().waitFor();
  assert.equal(await page.locator("#topUser").innerText(), "Tamu Koloni · Tamu");
  const navText = await page.locator("#sideNav").innerText();
  assert.doesNotMatch(navText, /Pengurus Colony|Developer Control Center/);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    // Beranda acuan must be the visible initial screen, not a legacy login/dashboard.
    const { page, frame } = await openApp(browser);
    assert.match(await frame.locator(".brand").innerText(), /FAMILY COLONY/);
    assert.equal(await frame.locator(".world-art").count(), 1);
    assert.equal(await frame.locator("#beeKingdom3D").count(), 1, "PlayCanvas rendering surface must exist alongside the accessible 2.5D fallback");
    await frame.locator(".world[data-render-mode]").waitFor({ timeout: 10000 });
    const renderMode = await frame.locator(".world").getAttribute("data-render-mode");
    assert.ok(["playcanvas-webgl2", "2.5d"].includes(renderMode), "Runtime must select PlayCanvas WebGL2 or the 2.5D fallback");
    if (renderMode === "playcanvas-webgl2") {
      const webglVersion = await frame.locator("body").evaluate(() => window.__FC_PLAYCANVAS__?.webgl);
      assert.equal(webglVersion, 2, "Successful PlayCanvas startup must use WebGL 2");
    }
    assert.notEqual(await frame.locator(".world").evaluate(el => getComputedStyle(el, "::after").content), "none");
    assert.equal(await frame.locator(".building-tag").count(), 4);
    assert.equal(await frame.locator(".bottomnav button").count(), 6);
    assert.equal(await page.locator("#landing iframe").isVisible(), true);
    assert.equal(await page.locator("#developerGate").isVisible(), false);
    assert.equal(await page.locator("#memberLoginOpen").isVisible(), false, "Duplicate floating login button must not cover the Bee Kingdom branding");
    assert.equal(await frame.locator('button[data-open="Login Anggota"]').isVisible(), true, "Member login entry must be integrated into the Bee Kingdom header");
    await frame.locator('button[data-open="Login Anggota"]').click();
    await page.locator("#memberLoginGate:not(.hidden)").waitFor();
    assert.equal(await page.locator("#memberName").isVisible(), true);
    assert.equal(await page.locator("#memberPassword").isVisible(), true);
    await page.locator("#memberLoginGate button").filter({ hasText: "KEMBALI KE BERANDA / TAMU" }).click();
    await page.locator("#memberLoginGate").waitFor({ state: "hidden" });

    // Five taps on the bee crest must reveal only the protected Developer PIN gate.
    for (let i = 0; i < 5; i++) await frame.locator("#beeDevGate").click({ delay: 80 });
    await page.locator("#developerGate:not(.hidden)").waitFor();
    assert.equal(await page.locator("#developerPinInput").getAttribute("maxlength"), "6");
    await page.close();

    // All four illustrated buildings must navigate to their existing functional modules.
    await checkBuilding(browser, "Community Chat House", "Group Chat");
    await checkBuilding(browser, "Colony Hall", "Selamat Datang di Koloni");
    await checkBuilding(browser, "Arcade Mini Game", "GUESS WHO?");
    await checkBuilding(browser, "Music House", "Music Hall");

    // Main entry action must open the kingdom module without member login.
    {
      const { page, frame } = await openApp(browser);
      await frame.locator("#enterColony").click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      await page.locator("#pageContent").getByText("Selamat Datang di Koloni", { exact: true }).first().waitFor();
      assert.equal(await page.locator("#topUser").innerText(), "Tamu Koloni · Tamu");
      await page.close();
    }

    // Every module exposed to a guest must render a real, non-empty screen.
    // This is a navigation/runtime smoke check, not a claim that cloud sync is complete.
    {
      const { page, frame } = await openApp(browser);
      await frame.locator("#enterColony").click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      const guestModules = [
        ["kingdom", "Selamat Datang di Koloni"],
        ["games", "GUESS WHO?"],
        ["music", "Music Hall"],
        ["groupChat", "Group Chat"],
        ["roomChat", "Room Chat"],
        ["information", "Member Information"],
        ["settings", "Pengaturan"],
        ["notifications", "Notification Center"],
      ];
      for (const [route, label] of guestModules) {
        await page.locator(`#sideNav button[onclick="navigate('${route}')"]`).click();
        const text = await page.locator("#pageContent").innerText();
        assert.ok(text.trim().length > 20, `Empty screen for guest module: ${label}`);
        assert.ok(text.toLowerCase().includes(label.toLowerCase()), `Wrong module content after opening ${label}`);
        if (route === "settings") assert.doesNotMatch(text, /Bee Kingdom 3D|Aktifkan Bee Kingdom 3D/);
        assert.equal(await page.locator("#topUser").innerText(), "Tamu Koloni · Tamu");
      }
      // The guest route allow-list is exact; privileged routes must stay blocked even if called directly.
      const visibleRoutes = await page.locator("#sideNav button").evaluateAll(buttons =>
        buttons.map(button => (button.getAttribute("onclick") || "").match(/navigate\('([^']+)'\)/)?.[1]).filter(Boolean)
      );
      assert.deepEqual(visibleRoutes, ["world", "profile", "kingdom", "store", "games", "music", "groupChat", "roomChat", "specialMission", "information", "settings", "notifications"]);
      const beforeDeniedRoute = await page.locator("#pageContent").innerText();
      await page.evaluate(() => navigate("management"));
      assert.equal(await page.locator("#pageContent").innerText(), beforeDeniedRoute, "Guest must not enter management by calling navigate directly");
      await page.evaluate(() => navigate("developer"));
      assert.equal(await page.locator("#pageContent").innerText(), beforeDeniedRoute, "Guest must not enter Developer tools by calling navigate directly");
      assert.ok(appSource.includes('fetch(window.FC_SUPABASE_URL+"/functions/v1/fc-member-auth"'), "Member/Developer authentication must use the server Edge Function");
      assert.ok(appSource.includes('JSON.stringify({action:"developer_pin_login",pin})'), "Developer PIN must be verified server-side");
      await page.close();
    }

    // Exercise two real guest interactions, not just opening their pages.
    {
      const { page, frame } = await openApp(browser);
      await frame.locator("#enterColony").click();
      await page.locator("#workspace:not(.hidden)").waitFor();

      await page.locator(`#sideNav button[onclick="navigate('groupChat')"]`).click();
      const message = "FC automated chat interaction check";
      await page.locator("#chatInput-group-main").fill(message);
      await page.locator(`button[onclick="chatSend('group','main')"]`).click();
      await page.locator("#pageContent").getByText(message, { exact: false }).waitFor();
      const storedChat = await page.evaluate(() => JSON.parse(localStorage.getItem("fc_bee_kingdom_premium_v1") || "{}"));
      assert.ok(storedChat.chat?.group?.messages?.some(item => item.text === message), "Group chat message must persist locally");

      await page.locator(`#sideNav button[onclick="navigate('games')"]`).click();
      await page.getByRole("button", { name: /Mulai Bermain/i }).click();
      await page.locator(".game-option").first().waitFor();
      await page.locator(".game-option").first().click();
      await page.locator("#gwFeedback").getByRole("button").waitFor();
      assert.match(await page.locator("#gwFeedback").innerText(), /Tepat|Belum tepat/);
      await page.getByRole("button", { name: /Keluar dari permainan/i }).click();
      assert.ok((await page.locator("#pageContent").innerText()).includes("Mini Games"));

      await page.close();
    }

    // Existing device data must survive app entry, navigation, and reload.
    // This uses an isolated browser fixture; it never touches production member data.
    {
      const preservedMember = {
        name: "Existing Member Fixture", role: "Member", status: "approved",
        coins: 321, honey: 45, username: "existing.fixture"
      };
      const { page, frame } = await openApp(browser, {
        members: [preservedMember],
        dataPreservationSentinel: "keep-existing-records"
      });
      await frame.locator("#enterColony").click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      await page.locator("#sideNav .navbtn").filter({ hasText: "Pengaturan" }).click();
      const afterNavigation = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("fc_bee_kingdom_premium_v1") || "{}")
      );
      assert.equal(afterNavigation.dataPreservationSentinel, "keep-existing-records");
      assert.deepEqual(afterNavigation.members, [preservedMember]);

      await page.reload({ waitUntil: "domcontentloaded" });
      await page.frameLocator("iframe.bee-home-frame").locator(".world-art").waitFor({ state: "visible" });
      const afterReload = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("fc_bee_kingdom_premium_v1") || "{}")
      );
      assert.equal(afterReload.dataPreservationSentinel, "keep-existing-records");
      assert.deepEqual(afterReload.members, [preservedMember]);
      await page.close();
    }

    if (errors.length) throw new Error("Browser runtime errors: " + errors.join(" | "));
    console.log("PASS: Bee Kingdom initial screen, four building routes, guest access, and hidden Developer PIN gate.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
