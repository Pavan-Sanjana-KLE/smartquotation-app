import "dotenv/config";
import fs from "fs";
import path from "path";
import { sealData } from "iron-session";
import puppeteer from "puppeteer";
import { PrismaClient } from "../generated-client";
import { getLocalChromeExecutablePath } from "../lib/chrome-path";
import { getSessionSecret, SESSION_MAX_AGE_SECONDS } from "../lib/security/config";

const BASE_URL = process.env.SCREENSHOT_BASE_URL || "http://localhost:3005";
const OUT_DIR = path.join(process.cwd(), "tmp-klean-next-verify");

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const prisma = new PrismaClient();
  const user = await prisma.user.findFirst({
    where: { isActive: true, role: "ADMIN" },
    select: { id: true, username: true, email: true, role: true, googleId: true },
  });
  await prisma.$disconnect();
  if (!user) throw new Error("No active owner account found.");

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

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: getLocalChromeExecutablePath(),
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960, deviceScaleFactor: 1 });
  await page.setCookie({
    name: "smartquotation_session",
    value: cookieValue,
    url: BASE_URL,
    httpOnly: true,
    path: "/",
  });

  await page.goto(`${BASE_URL}/quotations/klean-tech/new`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.evaluate(() => localStorage.removeItem("klean_tech_draft"));
  await page.reload({ waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForFunction(() => document.body.innerText.includes("KLEAN TECH SYSTEMS"), { timeout: 60000 });

  await page.$$eval(".step-indicator", (els) => {
    const productsStep = els.find((el) => (el.textContent || "").includes("Products"));
    (productsStep as HTMLElement | undefined)?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("MACHINES") && !document.body.innerText.includes("Loading products"), {
    timeout: 60000,
  });
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const bulkButtonPresent = await page.evaluate(() => document.body.innerText.includes("Add Selected Products"));
  await page.screenshot({ path: path.join(OUT_DIR, "products-toolbar.png"), fullPage: false });

  const checkRow = async (name: string) => {
    const found = await page.$$eval(
      "tbody tr",
      (rows, productName) => {
        const row = rows.find((item) => (item.textContent || "").includes(productName));
        const checkbox = row?.querySelector("input[type='checkbox']") as HTMLInputElement | undefined;
        if (checkbox && !checkbox.checked) checkbox.click();
        return Boolean(checkbox);
      },
      name,
    );
    if (!found) throw new Error(`Could not find product row: ${name}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  };

  await checkRow("CLEANFIX SCRUBBY");
  await page.$$eval("button", (els) => {
    const spare = els.find((el) => (el.textContent || "").trim() === "SPARE PARTS");
    (spare as HTMLElement | undefined)?.click();
  });
  await new Promise((resolve) => setTimeout(resolve, 800));
  await checkRow("12 INCH DIA HEAVY DUTY BRUSH");
  await checkRow("160 A SOCKET");

  const selectedBeforeNext = await page.evaluate(() => document.body.innerText.includes("No items selected yet."));
  await page.screenshot({ path: path.join(OUT_DIR, "checked-before-next.png"), fullPage: false });

  await page.$$eval("button", (els) => {
    const next = els.find((el) => (el.textContent || "").includes("Next Step"));
    (next as HTMLElement | undefined)?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Step 3: Terms"), { timeout: 15000 });

  await page.$$eval(".step-indicator", (els) => {
    const details = els.find((el) => (el.textContent || "").includes("Product Details"));
    (details as HTMLElement | undefined)?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Step 4: Product Details"), { timeout: 15000 });
  const detailsText = await page.evaluate(() => document.body.innerText);
  await page.screenshot({ path: path.join(OUT_DIR, "product-details.png"), fullPage: false });

  await page.$$eval(".step-indicator", (els) => {
    const preview = els.find((el) => (el.textContent || "").includes("Preview"));
    (preview as HTMLElement | undefined)?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Step 5: Preview"), { timeout: 15000 });
  const previewText = await page.evaluate(() => document.body.innerText);
  await page.screenshot({ path: path.join(OUT_DIR, "preview.png"), fullPage: false });

  await browser.close();

  const expected = ["CLEANFIX SCRUBBY", "12 INCH DIA HEAVY DUTY BRUSH", "160 A SOCKET"];
  console.log(
    JSON.stringify(
      {
        bulkButtonPresent,
        selectedEmptyBeforeNext: selectedBeforeNext,
        detailsHasItems: expected.map((name) => ({ name, present: detailsText.includes(name) })),
        previewHasItems: expected.map((name) => ({ name, present: previewText.includes(name) })),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
