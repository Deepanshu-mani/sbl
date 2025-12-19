import { chromium, Browser, Page, Response } from "playwright";

const MAX_RETRIES = 3;
const RETRY_DELAY = 2000;
const MAX_CONTENT_LENGTH = 100000; // Increased to capture more content
const MIN_CONTENT_LENGTH = 100; // Minimum acceptable content length

// Enhanced browser arguments
const BROWSER_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
  "--disable-accelerated-2d-canvas",
  "--no-first-run",
  "--no-zygote",
  "--disable-gpu",
  "--disable-blink-features=AutomationControlled",
  "--disable-infobars",
  "--window-size=1400,900",
  "--lang=en-US,en;q=0.9",
];

// More user agents
const USER_AGENTS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36 Edg/119.0.0.0",
];

// Comprehensive content selectors for various website types
const CONTENT_SELECTORS = [
  // Notion-specific
  ".notion-page-content",
  "[data-block-id]",
  ".notion-app-inner",
  // Common semantic HTML
  "article",
  "main",
  '[role="main"]',
  // Common content containers
  "#main-content",
  ".main-content",
  "#content",
  ".content",
  ".post-content",
  ".article-content",
  ".entry-content",
  // Documentation sites
  ".markdown-body",
  ".doc-content",
  ".documentation",
  // Blog/News sites
  ".post",
  ".article",
  ".blog-post",
  // Generic containers
  "#app",
  "#root",
  ".container",
  // Last resort
  "body",
];

function isNotionUrl(url: string): boolean {
  return url.includes("notion.site") || url.includes("notion.so");
}

async function setupPage(
  browser: Browser,
  url: string,
): Promise<{ page: Page; response: Response | null }> {
  const userAgent = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
  const isNotion = isNotionUrl(url);

  const context = await browser.newContext({
    userAgent,
    viewport: {
      width: 1366 + Math.floor(Math.random() * 100),
      height: 768 + Math.floor(Math.random() * 100),
    },
    locale: "en-US",
    timezoneId: "America/New_York",
    javaScriptEnabled: true,
    ignoreHTTPSErrors: true,
  });

  // Block unnecessary resources (but allow stylesheets for Notion)
  await context.route("**/*", (route) => {
    const resourceType = route.request().resourceType();
    const requestUrl = route.request().url();

    // Block trackers and ads
    if (
      requestUrl.includes("google-analytics") ||
      requestUrl.includes("googletagmanager") ||
      requestUrl.includes("facebook.net") ||
      requestUrl.includes("doubleclick.net") ||
      requestUrl.includes("adservice.google")
    ) {
      return route.abort();
    }

    // For Notion, allow stylesheets as they're critical for content visibility
    if (isNotion && resourceType === "stylesheet") {
      return route.continue();
    }

    // Block non-essential resources
    if (
      ["image", "font", "media", "stylesheet", "other"].includes(resourceType)
    ) {
      return route.abort();
    }

    return route.continue();
  });

  const page = await context.newPage();

  // Set headers
  await page.setExtraHTTPHeaders({
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
    "Upgrade-Insecure-Requests": "1",
  });

  // Add random delay
  await new Promise((resolve) =>
    setTimeout(resolve, 1000 + Math.random() * 2000),
  );

  // Navigate to the page
  const response = await page.goto(url, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
    referer: "https://www.google.com/",
  });

  return { page, response };
}

function cleanText(text: string): string {
  if (!text) return "";
  return text
    .replace(/\s+/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[^\S\r\n]+/g, " ")
    .replace(/\n\s*\n/g, "\n\n")
    .trim();
}

async function waitForDynamicContent(page: Page, url: string): Promise<void> {
  const isNotion = isNotionUrl(url);

  console.log("[Scraper] Waiting for dynamic content to load...");

  // Strategy 1: Wait for specific selectors based on site type
  if (isNotion) {
    try {
      console.log(
        "[Scraper] Detected Notion page, using Notion-specific wait strategy...",
      );
      await page.waitForSelector(
        ".notion-page-content, [data-block-id], .notion-app-inner",
        { timeout: 20000 },
      );
      await page.waitForTimeout(4000); // Extra time for Notion's lazy loading
    } catch (e) {
      console.log(
        "[Scraper] Notion selectors not found, trying generic wait...",
      );
    }
  }

  // Strategy 2: Wait for network to be mostly idle
  try {
    await page.waitForLoadState("networkidle", { timeout: 15000 });
  } catch (e) {
    console.log("[Scraper] Network idle timeout, continuing...");
  }

  // Strategy 3: Wait for common content indicators
  try {
    await page.waitForSelector(
      'article, main, [role="main"], .content, #content',
      { timeout: 10000 },
    );
  } catch (e) {
    console.log("[Scraper] Content selectors not found, continuing...");
  }

  // Strategy 4: Additional wait for JavaScript-heavy sites
  await page.waitForTimeout(2000);
}

async function scrollPageForLazyContent(page: Page): Promise<void> {
  console.log("[Scraper] Scrolling page to trigger lazy-loaded content...");

  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      let totalHeight = 0;
      const distance = 200; // Scroll distance per step
      const maxScroll = 5000; // Maximum scroll distance

      const timer = setInterval(() => {
        const scrollHeight = document.body.scrollHeight;
        window.scrollBy(0, distance);
        totalHeight += distance;

        // Stop if we've scrolled enough or reached the bottom
        if (totalHeight >= scrollHeight || totalHeight >= maxScroll) {
          clearInterval(timer);
          // Scroll back to top for better content extraction
          window.scrollTo(0, 0);
          setTimeout(() => resolve(), 500);
        }
      }, 150); // Slower scroll for better lazy loading
    });
  });
}

async function extractMainContent(page: Page, url: string): Promise<string> {
  // Try multiple extraction strategies
  const strategies = [
    // Strategy 1: Try specific selectors with content cleaning
    async () => {
      for (const selector of CONTENT_SELECTORS) {
        const elements = await page.$$(selector);
        if (elements.length > 0) {
          try {
            const content = await page.evaluate((el) => {
              // Clone the element to avoid modifying the page
              const clone = el.cloneNode(true) as HTMLElement;

              // Remove unwanted elements
              const elementsToRemove = clone.querySelectorAll(
                'script, style, noscript, iframe, svg, nav, footer, header, aside, form, button, input, select, textarea, .nav, .navigation, .footer, .header, .sidebar, .ad, .ads, .advertisement, .social, .share, .comments, [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"]',
              );
              elementsToRemove.forEach((e) => e.remove());

              // Get text content
              const text = clone.textContent || "";

              // Clean the text
              return text
                .replace(/\s+/g, " ")
                .replace(/[\u200B-\u200D\uFEFF]/g, "")
                .replace(/[^\S\r\n]+/g, " ")
                .replace(/\n\s*\n\s*\n/g, "\n\n")
                .trim();
            }, elements[0]);

            if (content && content.trim().length > MIN_CONTENT_LENGTH) {
              console.log(
                `[Scraper] ✓ Extracted ${content.length} chars using selector: ${selector}`,
              );
              return content;
            }
          } catch (e) {
            console.log(`[Scraper] Failed with selector ${selector}`);
            continue;
          }
        }
      }
      return null;
    },

    // Strategy 2: Extract all paragraphs and headings
    async () => {
      console.log("[Scraper] Trying paragraph extraction strategy...");
      const content = await page.evaluate(() => {
        const elements = document.querySelectorAll(
          "p, h1, h2, h3, h4, h5, h6, li, td, th, blockquote, pre",
        );
        const texts: string[] = [];

        elements.forEach((el) => {
          const text = el.textContent?.trim();
          if (text && text.length > 10) {
            texts.push(text);
          }
        });

        return texts.join("\n\n");
      });

      if (content && content.length > MIN_CONTENT_LENGTH) {
        console.log(
          `[Scraper] ✓ Extracted ${content.length} chars using paragraph strategy`,
        );
        return content;
      }
      return null;
    },

    // Strategy 3: Get all visible text from body
    async () => {
      console.log("[Scraper] Trying body text extraction...");
      const content = await page.evaluate(() => document.body.innerText);
      if (content && content.length > MIN_CONTENT_LENGTH) {
        console.log(`[Scraper] ✓ Extracted ${content.length} chars from body`);
        return content;
      }
      return null;
    },

    // Strategy 4: Last resort - get all text content
    async () => {
      console.log("[Scraper] Using last resort text extraction...");
      const content = await page.evaluate(
        () => document.body.textContent || "",
      );
      return content.trim();
    },
  ];

  // Try each strategy until one succeeds
  for (const strategy of strategies) {
    const content = await strategy();
    if (content && content.length > MIN_CONTENT_LENGTH) {
      return content;
    }
  }

  throw new Error("All extraction strategies failed to get sufficient content");
}

export async function scrapeWebsite(
  url: string,
  retryCount = 0,
): Promise<string> {
  let browser: Browser | null = null;

  try {
    console.log(
      `[Scraper] Starting browser for URL: ${url} (attempt ${retryCount + 1}/${MAX_RETRIES})`,
    );

    browser = await chromium.launch({
      headless: true,
      args: BROWSER_ARGS,
      timeout: 60000,
    });

    const { page, response } = await setupPage(browser, url);

    if (!response || !response.ok()) {
      throw new Error(
        `Failed to load page: ${response?.status()} ${response?.statusText()}`,
      );
    }

    console.log(`[Scraper] Page loaded with status: ${response.status()}`);

    // Wait for dynamic content to load
    await waitForDynamicContent(page, url);

    // Scroll page to trigger lazy-loaded content
    await scrollPageForLazyContent(page);

    console.log("[Scraper] Extracting main content...");
    let content = await extractMainContent(page, url);

    const cleanedText = cleanText(content).slice(0, MAX_CONTENT_LENGTH);

    if (cleanedText.length < MIN_CONTENT_LENGTH) {
      throw new Error(
        `Insufficient content extracted: only ${cleanedText.length} characters (minimum: ${MIN_CONTENT_LENGTH})`,
      );
    }

    console.log(
      `[Scraper] Successfully extracted ${cleanedText.length} characters`,
    );

    await browser.close();
    return cleanedText;
  } catch (error) {
    console.error(`[Scraper] Error in attempt ${retryCount + 1}:`, error);

    if (browser) {
      try {
        await browser.close();
      } catch (e) {
        console.error("[Scraper] Error closing browser:", e);
      }
    }

    if (retryCount < MAX_RETRIES - 1) {
      const delay = RETRY_DELAY * (retryCount + 1);
      console.log(`[Scraper] Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return scrapeWebsite(url, retryCount + 1);
    }

    throw new Error(
      `Failed to scrape ${url} after ${MAX_RETRIES} attempts: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}
