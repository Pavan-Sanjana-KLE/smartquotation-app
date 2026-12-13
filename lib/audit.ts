import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { getClientIp } from "@/lib/security/request";

export async function writeAudit(input: {
  request?: Request;
  userId?: string | null;
  username?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  detail?: string;
}) {
  const ip = input.request ? getClientIp(input.request) : undefined;

  logger.info(input.action, {
    userId: input.userId ?? undefined,
    username: input.username ?? undefined,
    entity: input.entity,
    entityId: input.entityId,
    detail: input.detail,
    ip,
  });

  after(async () => {
    try {
      await prisma.auditLog.create({
        data: {
          userId: input.userId ?? null,
          username: input.username ?? null,
          action: input.action,
          entity: input.entity ?? null,
          entityId: input.entityId ?? null,
          detail: input.detail ?? null,
          ip: ip ?? null,
        },
      });
    } catch (error) {
      logger.error("audit.write_failed", {
        action: input.action,
        message: error instanceof Error ? error.message : "unknown",
      });
    }
  });
}
