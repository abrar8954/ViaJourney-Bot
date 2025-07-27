const puppeteer = require("puppeteer");

let browser: any;
let page: any;

(async () => {
  try {
    browser = await puppeteer.launch({
      headless: false,
      // Consider removing userDataDir during initial proxy debugging to rule out profile issues
      // userDataDir: '/home/abrar/.config/google-chrome/Default',
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
        "--window-size=1280,800",
        // Ensure this is the correct proxy format. For HTTP, it's usually fine.
        // '--proxy-server=http://pr.oxylabs.io:7777'
      ],
      defaultViewport: null,
    });

    page = await browser.newPage();

    // 🛑 Log 4xx/5xx responses
    page.on("response", async (response: any) => {
      if (response.status() >= 400) {
        console.warn(`⚠️ ${response.status()} from ${response.url()}`);
      }
    });

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );

    console.log("🌐 Navigating to VFS Global...");
    // Wait for navigation to complete
    await page.goto("https://visa.vfsglobal.com/are/en/aus/book-appointment", {
      waitUntil: "networkidle2",
      timeout: 90000,
    });

    // Optional: Screenshot before waiting for the cookie banner
    await page.screenshot({ path: "before-wait.png" });

    // ✅ Accept cookies if shown
    try {
      const cookieButton = "#onetrust-accept-btn-handler";
      await page.waitForSelector(cookieButton, { timeout: 5000 });
      await page.click(cookieButton);
      console.log("🍪 Cookies accepted.");
    } catch {
      console.log("ℹ️ No cookie banner detected.");
    }

    // Optional: Screenshot after waiting for the cookie banner
    await page.screenshot({ path: "after-wait.png" });
    console.log("✅ Navigation successful.");

    // The rest of your script for interacting with the page
    // ✅ Accept cookies if shown
    try {
      const cookieButton = "#onetrust-accept-btn-handler";
      await page.waitForSelector(cookieButton, { timeout: 5000 });
      await page.click(cookieButton);
      console.log("🍪 Cookies accepted.");
    } catch {
      console.log("ℹ️ No cookie banner detected.");
    }

    // Wait for the email input by its placeholder
    await page.waitForSelector('input[placeholder="jane.doe@email.com"]');
    await page.type(
      'input[placeholder="jane.doe@email.com"]',
      "abrarsardar8955@gmail.com",
      { delay: 100 }
    );

    // Wait for password input and type password
    await page.waitForSelector('input[type="password"]');
    await page.type('input[type="password"]', "abrarS12$", { delay: 100 });

    console.log("✅ Filled email and password.");

    // Code for get these(action, cData, chlPageData) values:
    // Retry logic for iframe
    let turnstileFrame = null;
    for (let i = 0; i < 10; i++) {
      const frames = page.frames();
      turnstileFrame = frames.find((f: any) =>
        f.url().includes("challenges.cloudflare.com")
      );
      if (turnstileFrame) break;
      await new Promise((res) => setTimeout(res, 2000)); // wait 2s before retry
    }

    if (!turnstileFrame) {
      console.log("❌ Turnstile iframe not found.");
      await browser.close();
      return;
    }

    console.log("✅ Found Turnstile iframe:", turnstileFrame.url());

    // Extract Turnstile challenge variables from the iframe
    const extracted = await turnstileFrame.evaluate(() => {
      const _opt = (window as any)._cf_chl_opt || {};
      const action =
        _opt.cZone && _opt.cRay
          ? `https://${_opt.cZone}/cdn-cgi/challenge-platform/h/g/flow/${_opt.cRay}`
          : null;
      const cData =
        Object.values(_opt).find(
          (val) =>
            typeof val === "string" &&
            /^[a-zA-Z0-9._-]{30,}$/.test(val) &&
            val.length > 50
        ) || null;

      const chlPageData: any = {};
      const keys = [
        "cRay",
        "cType",
        "cH",
        "cZone",
        "chlApiRcV",
        "v",
        "md",
        "release",
      ];
      keys.forEach((key) => {
        if (_opt[key]) chlPageData[key] = _opt[key];
      });

      return {
        action,
        cData,
        chlPageData,
      };
    });

    console.log("\n🎯 Extracted Turnstile Challenge Data:");
    console.log("→ action:", extracted.action || "❌ Not found");
    console.log("→ cData:", extracted.cData || "❌ Not found");
    console.log(
      "→ chlPageData:",
      Object.keys(extracted.chlPageData).length > 0
        ? extracted.chlPageData
        : "❌ Not found"
    );

    // 📅 Check for available slots
    const slots = await page.$$eval(".availableSlot", (elements: Element[]) =>
      elements.map((el: Element) => el.textContent?.trim()).filter(Boolean)
    );

    if (slots.length > 0) {
      const message = `🎯 Available slots: ${slots.join(", ")}`;
      console.log("✅", message);
    } else {
      console.log("❌ No appointment slots found.");
    }
  } catch (err: any) {
    console.error("❌ Script failed:", err.message || err);
    // Only attempt screenshot if 'page' object is valid and not closed
    if (page && !page.isClosed()) {
      const screenshotPath = "error_screenshot.png";
      try {
        await page.screenshot({ path: screenshotPath });
        console.log(`📸 Screenshot saved: ${screenshotPath}`);
      } catch (screenshotError) {
        console.error("❌ Failed to take screenshot:", screenshotError);
      }
    }
  }

  await page.screenshot({ path: "/home/abrar/Desktop/visa-page.png" });
  // await browser.close();
})();
