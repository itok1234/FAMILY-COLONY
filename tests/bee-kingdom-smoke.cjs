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
assert.ok(appSource.includes("world3DEnabled:true"), "Babylon 3D must be enabled by default");
const homeSource = require("node:fs").readFileSync("app/src/main/assets/bee-kingdom-home.html", "utf8");
assert.ok(homeSource.includes('data-render-mode="3d"'), "Android home must mount the Babylon 3D renderer");
assert.ok(homeSource.includes('id="enterColony" data-open="Member Area"'), "Masuk Koloni must become a separate member-area action");
assert.ok(!homeSource.includes('id="openBeeKingdom3D"'), "Only one 3D entry action should remain");
assert.ok(homeSource.includes("'Masuk Koloni':'profile'"), "Masuk Koloni must open member profile, not duplicate the 3D world");
assert.ok(appSource.includes('currentPage=session.role==="Developer"?"developer":"world"'), "Developer login must open the control center; Admin login opens the game home");
assert.ok(appSource.includes('fc13RosterPanel()'), "Developer home must expose the existing member roster migration panel");
assert.ok(appSource.includes('backdrop-filter:none!important'), "Login and app chrome must not blur or censor the top area");
assert.ok(appSource.includes('grid-template-columns:minmax(0,1fr)'), "Mobile pages must use portrait single-column layout");
assert.ok(!homeSource.includes("bee-kingdom-playcanvas.js"), "WebGL runtime must not block stable Android home");
const activitySource = require("node:fs").readFileSync("app/src/main/java/com/cdl/familycolonyv5d/MainActivity.java", "utf8");
assert.ok(!homeSource.includes("godot"), "Active Bee Kingdom home must not depend on Godot");
assert.ok(appSource.includes('saved.world3DEnabled=true'), "Missing legacy preference must default to Babylon 3D");
assert.ok(appSource.includes('next.world3DEnabled=next.world3DEnabled!==false;'), "Babylon 3D setting must be persisted without a forced-off override");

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
  await frame.locator("iframe.world-3d-frame").waitFor({ state: "visible" });
  await frame.frameLocator("iframe.world-3d-frame").locator("#renderCanvas").waitFor({ state: "visible" });
  await page.waitForFunction(() => document.querySelector("iframe.bee-home-frame")?.contentWindow?.__FC_HOME_READY === true, null, { timeout: 15000 });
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
    assert.equal(await frame.locator(".world-art").count(), 0, "Legacy SVG artwork must not ship in active home");
    assert.equal(await frame.locator(".world").getAttribute("data-render-mode"), "3d");
    assert.equal(await frame.locator("iframe.world-3d-frame").isVisible(), true);
    assert.equal(await frame.frameLocator("iframe.world-3d-frame").locator("#renderCanvas").isVisible(), true, "Home must display the live Babylon WebGL canvas");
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
    await frame.locator("#beeDevGate").evaluate(el => {
      for (let i = 0; i < 5; i++) el.click();
    });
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
    await page.locator("#developerGate button[onclick=\"developerLogin()\"]").click();
    await page.locator("#pageContent").getByText(/Developer Control Center/i).waitFor();
    assert.match(await page.locator("#pageContent").innerText(), /Developer Control Center/i);
    await page.locator("#pageContent").getByText(/Royal Bee Kingdom Member Migration/i).waitFor();
    await page.close();

    // All four illustrated buildings must navigate to their existing functional modules.
    await checkBuilding(browser, "Community Chat House", "Group Chat");
    {
      const { page, frame } = await openApp(browser);
      await frame.locator('button[data-open="Colony Hall"]').click();
      await frame.locator("#title").waitFor({ state: "visible" });
      assert.equal(await frame.locator("#title").innerText(), "🐝 BEE KINGDOM 3D", "Colony Hall must open the active Babylon world, not the legacy info page");
      await frame.locator("#backHome").click();
      await page.locator("#pageContent iframe.bee-home-frame").waitFor({ state: "visible" });
      assert.match(await page.locator("#pageContent iframe.bee-home-frame").getAttribute("src"), /bee-kingdom-home\.html/);
      await page.close();
    }
    await checkBuilding(browser, "Arcade Mini Game", "GUESS WHO?");
    await checkBuilding(browser, "Music House", "Music Hall");

    // Masuk Koloni is repurposed for member profile; the home Babylon world is already visible.
    {
      const { page, frame } = await openApp(browser);
      assert.equal(await frame.locator("#openBeeKingdom3D").count(), 0, "Do not duplicate the 3D entry action");
      await frame.locator("#enterColony").click();
      await page.locator("#pageContent").getByText(/Member Profile/i).waitFor();
      assert.match(await page.locator("#pageContent").innerText(), /Member Profile/i);
      await page.close();
    }

    // Every module exposed to a guest must render a real, non-empty screen.
    // This is a navigation/runtime smoke check, not a claim that cloud sync is complete.
    {
      const { page, frame } = await openApp(browser);
      // Enter through the same guest-navigation message used by the real home iframe.
      await frame.locator('[data-open="Komunitas"]').click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      await page.locator(`#sideNav button[onclick="navigate(\'kingdom\')"]`).click();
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
      // Start the guest session through the real home action before interacting with modules.
      await frame.locator('[data-open="Komunitas"]').click();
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
      // Use a guest-enabled home route for the preservation navigation check.
      await frame.locator('[data-open="Komunitas"]').click();
      await page.locator("#workspace:not(.hidden)").waitFor();
      await page.locator("#sideNav .navbtn").filter({ hasText: "Pengaturan" }).click();
      const afterNavigation = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("fc_bee_kingdom_premium_v1") || "{}")
      );
      assert.equal(afterNavigation.dataPreservationSentinel, "keep-existing-records");
      assert.deepEqual(afterNavigation.members, [preservedMember]);

      await page.reload({ waitUntil: "domcontentloaded" });
      await page.frameLocator("iframe.bee-home-frame").locator("iframe.world-3d-frame").waitFor({ state: "visible" });
      await page.frameLocator("iframe.bee-home-frame").frameLocator("iframe.world-3d-frame").locator("#renderCanvas").waitFor({ state: "visible" });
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
