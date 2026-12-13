import "dotenv/config";
import { PrismaClient, type UserRole } from "../generated-client";
import { hashPassword } from "../lib/security/password";
import { seedProducts } from "./seed-products";

const prisma = new PrismaClient();

async function upsertUser(input: {
  username: string;
  email: string;
  name: string;
  role: UserRole;
  password: string;
  mustChangePassword: boolean;
  resetPassword: boolean;
}) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: input.username }, { email: input.email }],
    },
  });
  const passwordHash = await hashPassword(input.password);

  if (!existing) {
    await prisma.user.create({
      data: {
        username: input.username,
        email: input.email,
        name: input.name,
        role: input.role,
        passwordHash,
        mustChangePassword: input.mustChangePassword,
        isActive: true,
      },
    });
    return;
  }

  await prisma.user.update({
    where: { id: existing.id },
    data: {
      username: existing.username || input.username,
      name: existing.name || input.name,
      role: input.role,
      isActive: true,
      ...(input.resetPassword
        ? {
            passwordHash,
            mustChangePassword: input.mustChangePassword,
            failedLoginCount: 0,
            lockedUntil: null,
          }
        : {}),
    },
  });
}

async function main() {
  const resetPassword = process.env.SEED_RESET_PASSWORD === "true";
  const ownerPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!Smart2026";
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "Demo!Smart2026";
  const employeePassword = process.env.SEED_EMPLOYEE_PASSWORD ?? "Staff!Smart2026";
  const seedDemo = process.env.SEED_DEMO_USER === "true" || process.env.NODE_ENV !== "production";

  await upsertUser({
    username: "admin",
    email: process.env.SEED_OWNER_EMAIL ?? "admin@smartquotation.local",
    name: "Business Owner",
    role: "ADMIN",
    password: ownerPassword,
    mustChangePassword: true,
    resetPassword,
  });

  if (process.env.SEED_EMPLOYEE1_EMAIL) {
    await upsertUser({
      username: process.env.SEED_EMPLOYEE1_USERNAME ?? "staff1",
      email: process.env.SEED_EMPLOYEE1_EMAIL,
      name: process.env.SEED_EMPLOYEE1_NAME ?? "Staff 1",
      role: "USER",
      password: employeePassword,
      mustChangePassword: true,
      resetPassword,
    });
  }

  if (process.env.SEED_EMPLOYEE2_EMAIL) {
    await upsertUser({
      username: process.env.SEED_EMPLOYEE2_USERNAME ?? "staff2",
      email: process.env.SEED_EMPLOYEE2_EMAIL,
      name: process.env.SEED_EMPLOYEE2_NAME ?? "Staff 2",
      role: "USER",
      password: employeePassword,
      mustChangePassword: true,
      resetPassword,
    });
  }

  if (seedDemo) {
    await upsertUser({
      username: "demo",
      email: "demo@smartquotation.local",
      name: "Interview Demo",
      role: "USER",
      password: demoPassword,
      mustChangePassword: false,
      resetPassword,
    });
  }

  if ((await prisma.companySettings.count()) === 0) {
    await prisma.companySettings.create({
      data: {
        companyName: "M R Swimming Pools",
        address: "Your business address\nCity, State — PIN",
        gstin: "",
        phones: "+91 …",
        email: "quotes@example.com",
        defaultGstRate: 18,
        terms:
          "Rates are valid for 30 days from the date of quotation.\nExecution timeline subject to site readiness and weather.",
        paymentTerms:
          "40% advance with order.\n40% on completion of civil & equipment.\n20% on commissioning & handover.",
      },
    });
  }

  await seedProducts();

  const { seedKleanTech } = require("./seed-klean-tech");
  await seedKleanTech();

  const { seedMrQuotations } = require("./seed-mr-quotations");
  await seedMrQuotations();

  if (process.env.NODE_ENV !== "production") {
    console.log("Seed complete.");
    console.log("Owner username: admin");
    if (seedDemo) console.log("Interview demo username: demo");
    console.log("Passwords come from SEED_* env vars or the documented defaults.");
    console.log("Owner and staff must change temporary passwords after first login.");
  } else {
    console.log("Seed complete.");
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
