const puppeteer = require("puppeteer");
const axios = require("axios");
const twilio = require("twilio");

require("dotenv").config();

//Twillio detail
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM;
const TWILIO_WHATSAPP_TO = process.env.TWILIO_WHATSAPP_TO;

const twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

const TWO_CAPTCHA_API_KEY = "ec104d7fcc16403ba2196d33101ea332"; // 🔁 Replace with your actual API key
const TURNSTILE_SITEKEY = "0x4AAAAAABhlz7Ei4byodYjs";

let browser: any;
let page: any;

const notifyViaWhatsApp = async (message: string) => {
  try {
    await twilioClient.messages.create({
      body: message,
      from: TWILIO_WHATSAPP_FROM,
      to: TWILIO_WHATSAPP_TO,
    });
    console.log("✅ WhatsApp alert sent.");
  } catch (err) {
    console.error("❌ WhatsApp send error:", err);
  }
};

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

    // Commented for minor time then come again on it:
    // 🧩 Solve Turnstile via 2Captcha
    // console.log("🧠 Sending Turnstile challenge to 2Captcha...");
    // const captchaReq = await axios.get(
    //   `http://2captcha.com/in.php?key=${TWO_CAPTCHA_API_KEY}&method=turnstile&sitekey=${TURNSTILE_SITEKEY}&pageurl=${page.url()}&json=1`
    // );

    // if (captchaReq.data.status !== 1) {
    //   throw new Error(
    //     "Failed to send captcha to 2Captcha: " + captchaReq.data.request
    //   );
    // }

    // const requestId = captchaReq.data.request;
    // let resultToken = "23hhtr78s3226sjh3wqw4";

    // for (let i = 0; i < 20; i++) {
    //   await new Promise((res) => setTimeout(res, 5000)); // Wait 5 sec
    //   const resCheck = await axios.get(
    //     `http://2captcha.com/res.php?key=${TWO_CAPTCHA_API_KEY}&action=get&id=${requestId}&json=1`
    //   );
    //   if (resCheck.data.status === 1) {
    //     resultToken = resCheck.data.request;
    //     break;
    //   }
    // }

    // if (!resultToken) {
    //   throw new Error("2Captcha did not return a valid solution.");
    // }

    // console.log("✅ 2Captcha solved! Token:", resultToken);

    // 🧪 You can now use `resultToken` to bypass the Turnstile widget (e.g., inject into the DOM or simulate form submission)
    // Inject the token into the hidden Turnstile input field and enable the button
    // await page.evaluate((token: string) => {
    //   // Select the dynamic Turnstile input field (specific id starting with 'cf-chl-widget-')
    //   const captchaInput: any = Array.from(
    //     document.querySelectorAll('input[type="hidden"]')
    //   ).find(
    //     (input: any) =>
    //       input.name === "cf-turnstile-response" &&
    //       input.id.startsWith("cf-chl-widget-")
    //   );

    //   if (captchaInput) {
    //     captchaInput.value = token;

    //     // Dispatch events to trigger Angular or other frontend validators
    //     captchaInput.dispatchEvent(new Event("input", { bubbles: true }));
    //     captchaInput.dispatchEvent(new Event("change", { bubbles: true }));
    //   } else {
    //     console.warn("❌ Could not find CAPTCHA input field");
    //   }

    //   // Try to visually/semantically mark it as solved if necessary
    //   const widgetContainer = document.querySelector(
    //     "[appcloudflarerecaptcha]"
    //   );
    //   if (widgetContainer) {
    //     widgetContainer.setAttribute("data-status", "solved");
    //     widgetContainer.classList.add("cf-turnstile-success");
    //   }

    //   // Remove error message if present
    //   const err = Array.from(document.querySelectorAll("div")).find((div) =>
    //     div.textContent?.includes("Mandatory field cannot be left blank")
    //   );
    //   if (err) err.remove();

    //   // Enable the Sign In button and click it
    //   const signInBtn = Array.from(document.querySelectorAll("button")).find(
    //     (btn) => btn.textContent?.trim() === "Sign In"
    //   );

    //   if (signInBtn) {
    //     signInBtn.removeAttribute("disabled");
    //     signInBtn.classList.remove("mat-mdc-button-disabled");
    //     setTimeout(() => signInBtn.click(), 100); // delay helps trigger events cleanly
    //   } else {
    //     throw new Error("❌ Could not find Sign In button.");
    //   }
    // }, resultToken);

    // Wait a bit after injecting the CAPTCHA token
    await new Promise((res) => setTimeout(res, 1000));

    // Select and click the correct Sign In button using evaluate
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll("button"));
      const signInBtn = buttons.find(
        (btn) => btn.textContent?.trim() === "Sign In"
      );

      if (signInBtn) {
        // Remove disabled attribute if it exists
        signInBtn.removeAttribute("disabled");
        signInBtn.classList.remove("mat-mdc-button-disabled");

        // Simulate click
        signInBtn.click();
      } else {
        throw new Error("❌ Could not find Sign In button.");
      }
    });

    // Optional: Wait for navigation after click
    await page
      .waitForNavigation({ waitUntil: "networkidle2", timeout: 10000 })
      .catch((err: any) => console.warn("⚠️ Navigation wait failed:", err));

    console.log("✅ Login form submitted after injecting captcha token.");

    // ✅ Wait for dashboard page to load
    try {
      console.log("⏳ Waiting for dashboard to load...");

      // Wait for any header or meaningful content to appear
      await page.waitForSelector("h1", { timeout: 30000 });

      // Confirm redirection to dashboard
      const currentURL = page.url();
      if (!currentURL.includes("/dashboard")) {
        console.warn(
          "⚠️ Dashboard URL not detected, waiting for redirection..."
        );
        await page.waitForFunction(
          () => window.location.href.includes("/dashboard"),
          { timeout: 20000 }
        );
      }

      console.log("🎯 Dashboard page detected.");

      // Wait for a brief moment to ensure content loads
      await new Promise((res) => setTimeout(res, 3000));

      // ✅ Try clicking "Start New Booking" like you did with Sign In
      const clicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll("button"));
        const target = buttons.find(
          (btn) => btn.textContent?.trim() === "Start New Booking"
        );
        if (target) {
          target.scrollIntoView();
          target.removeAttribute("disabled");
          target.classList.remove("mat-mdc-button-disabled");
          target.click();
          return true;
        }
        return false;
      });

      if (clicked) {
        console.log("✅ 'Start New Booking' button clicked.");
      } else {
        console.warn("❌ 'Start New Booking' button not found.");
      }
    } catch (e: any) {
      console.error(
        "❌ Failed to detect or click 'Start New Booking':",
        e.message || e
      );
    }

    //Application Detail Page
    try {
      console.log("⏳ Waiting for Application Detail page...");

      await page.waitForFunction(
        () => window.location.href.includes("/application-detail"),
        { timeout: 20000 }
      );

      console.log("📄 Application Detail page loaded.");

      // Wait a moment for dropdowns to initialize
      await new Promise((res) => setTimeout(res, 3000));

      // ✅ Fill in the dropdowns using their visible text
      await page.evaluate(() => {
        const selects = Array.from(
          document.querySelectorAll("select")
        ) as HTMLSelectElement[];

        const setValueByVisibleText = (
          select: HTMLSelectElement,
          visibleText: string
        ) => {
          const option = Array.from(select.options).find(
            (opt) => opt.textContent?.trim() === visibleText
          );
          if (option) {
            select.value = option.value;
            select.dispatchEvent(new Event("change", { bubbles: true }));
          }
        };

        // Safely access each dropdown
        if (selects.length >= 3) {
          setValueByVisibleText(
            selects[0],
            "Australian Biometric Collection Centre-Dubai"
          );
          setValueByVisibleText(selects[1], "Digital Assistance");
          setValueByVisibleText(
            selects[2],
            "Online visa form lodgement with biometric collection"
          );
        }
      });

      console.log("✅ Centre, Category, and Sub-category selected.");

      // Optional: Click Continue
      await new Promise((res) => setTimeout(res, 2000)); // Wait for slots to appear
      const clicked = await page.evaluate(() => {
        const continueBtn = Array.from(
          document.querySelectorAll("button")
        ).find((btn) => btn.textContent?.trim() === "Continue");
        if (continueBtn) {
          continueBtn.scrollIntoView();
          continueBtn.click();
          return true;
        }
        return false;
      });

      if (clicked) {
        console.log("✅ Continue button clicked.");
      } else {
        console.warn("⚠️ Continue button not found.");
      }
    } catch (e: any) {
      console.error(
        "❌ Failed to handle Application Detail page:",
        e.message || e
      );
    }

    // 📅 Check for available slots
    const slots = await page.$$eval(".availableSlot", (elements: Element[]) =>
      elements.map((el: Element) => el.textContent?.trim()).filter(Boolean)
    );

    if (slots.length > 0) {
      const message = `🎯 Available slots: ${slots.join(", ")}`;
      console.log("✅", message);
      notifyViaWhatsApp("🟢 Visa appointment slot for Australia is available. Please proceed to book your appointment.");
    } else {
      console.log("❌ No appointment slots found.");
      notifyViaWhatsApp("🔴 No visa appointment slots available for Australia at the moment. Please check again later.");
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
