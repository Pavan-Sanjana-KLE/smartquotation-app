import { Suspense } from "react";
import { SettingsPanel } from "@/components/settings/SettingsPanel";

export default function SettingsPage() {
  return (
    <Suspense fallback={<p style={{ padding: 32 }}>Loading settings…</p>}>
      <SettingsPanel />
    </Suspense>
  );
}
