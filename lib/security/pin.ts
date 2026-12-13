import { hashPassword, verifyPassword } from "@/lib/security/password";

export async function hashPin(pin: string): Promise<string> {
  return hashPassword(pin);
}

export async function verifyPin(pin: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  if (stored.startsWith("$2")) {
    return verifyPassword(pin, stored);
  }
  return stored === pin;
}
