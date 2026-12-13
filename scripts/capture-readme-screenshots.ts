import "dotenv/config";
import fs from "fs";
import path from "path";
import { sealData } from "iron-session";
import puppeteer, { type Page } from "puppeteer";
import { PrismaClient } from "../generated-client";
import { getLocalChromeExecutablePath } from "../lib/chrome-path";
import { getSessionSecret, SESSION_MAX_AGE_SECONDS } from "../lib/security/config";

const BASE_URL = process.env.SCREENSHOT_BASE_URL || "http://localhost:3005";
const OUT_DIR = path.join(process.cwd(), "docs", "screenshots");

async function waitForAppReady(page: Page, timeout = 45000) {
  await page.waitForFunction(
    () => {
      const text = document.body?.innerText || "";
      const skeletons = document.querySelectorAll(".skeleton").length;
      return skeletons === 0 && !text.includes("Loading...") && !text.includes("Loading Google sign-in");
    },
    { timeout },
  );
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const prisma = new PrismaClient();
  const user = await prisma.user.findFirst({
    where: { isActive: true, role: "ADMIN" },
    select: { id: true, username: true, email: true, role: true, googleId: true },
  });
  if (!user) {
    throw new Error("No active owner account found for screenshots.");
  }

  const sampleQuote = await prisma.quotation.findFirst({
    where: { deletedAt: null, quoteNumber: "MRSP-2026-SKIMMER-30X20" },
    select: { id: true },
  });
  const quotation =
    sampleQuote ||
    (await prisma.quotation.findFirst({
      where: { deletedAt: null, isDraft: false },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    }));
  const invoice = await prisma.invoice.findFirst({
    where: { isDraft: false },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  await prisma.$disconnect();

  const cookieValue = await sealData(
    {
      userId: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      mustChangePassword: false,
      hasPassword: false,
      googleLinked: Boolean(user.googleId),
      isLoggedIn: true,
    },
    { password: getSessionSecret(), ttl: SESSION_MAX_AGE_SECONDS },
  );

  const executablePath = getLocalChromeExecutablePath();
  const browser = await puppeteer.launch({
    headless: true,
    executablePath,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960, deviceScaleFactor: 1 });

  const capture = async (name: string, url: string, extra?: () => Promise<void>) => {
    await page.goto(url, { waitUntil: "networkidle2", timeout: 120000 });
    if (extra) await extra();
    else await waitForAppReady(page).catch(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const file = path.join(OUT_DIR, `${name}.png`);
    await page.screenshot({ path: file, fullPage: false });
    console.log("saved", name);
  };

  await capture("01-login", `${BASE_URL}/login`, async () => {
    await page.waitForSelector("iframe, div[role='button']", { timeout: 25000 }).catch(() => undefined);
    await waitForAppReady(page, 25000).catch(() => undefined);
  });

  await page.setCookie({
    name: "smartquotation_session",
    value: cookieValue,
    url: BASE_URL,
    httpOnly: true,
    path: "/",
  });

  await capture("02-dashboard", `${BASE_URL}/quotation-types`, async () => {
    await page.waitForSelector(".activity-row", { timeout: 45000 }).catch(() => undefined);
    await waitForAppReady(page);
  });
  await capture("03-mr-quotation", `${BASE_URL}/quotations/mr-swimming-pools/new`, async () => {
    await waitForAppReady(page);
    await page.waitForFunction(
      () => document.body.innerText.includes("Your MR quotation history") && !document.body.innerText.includes("Loading"),
      { timeout: 45000 },
    ).catch(() => undefined);
  });
  await capture("04-klean-tech", `${BASE_URL}/quotations/klean-tech/new`, async () => {
    await page.waitForFunction(
      () => document.body.innerText.includes("KLEAN TECH SYSTEMS") && document.body.innerText.includes("Quotation Details"),
      { timeout: 60000 },
    );
  });
  await capture("05-invoices", `${BASE_URL}/dashboard/invoices`, async () => {
    await waitForAppReady(page);
    await page.waitForFunction(
      () => document.body.innerText.includes("Invoice Records") && document.querySelectorAll(".skeleton").length === 0,
      { timeout: 45000 },
    ).catch(() => undefined);
  });
  await capture("06-history", `${BASE_URL}/history`, async () => {
    await waitForAppReady(page);
  });

  if (quotation) {
    await capture("07-quotation-preview", `${BASE_URL}/api/quotations/${quotation.id}/preview`, async () => {
      await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 30000 }).catch(() => undefined);
    });
  }
  if (invoice) {
    await capture("08-invoice-preview", `${BASE_URL}/dashboard/invoices/preview/${invoice.id}`, async () => {
      await waitForAppReady(page, 45000);
    });
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
