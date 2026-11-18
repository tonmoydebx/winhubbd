import { cache } from "react";
import { prisma } from "@/lib/prisma";

const defaults: Record<string, string> = {
  brand_name: "WinHub BD",
  brand_tagline: "Coins · Training · Tournaments in Bangladesh.",
  support_email: "support@winhubbd.com",
  support_phone: "+8801700000000",
  support_whatsapp: "+8801700000000",
  manual_bkash_number: "01700000000",
  manual_nagad_number: "01700000000",
  manual_bank_details:
    "Bank: Example Bank\nAccount Name: WinHub BD\nAccount No: 0000000000",
  delivery_policy_summary: "",
  estimated_delivery:
    "Usually within 15–60 minutes after payment verification (business hours).",
  facebook_url: "",
  instagram_url: "",
  youtube_url: "",
  pay_enable_manual_bkash: "true",
  pay_enable_manual_nagad: "true",
  pay_enable_manual_bank: "true",
  pay_enable_sslcommerz: "false",
  pay_enable_bkash_api: "false",
};

/** Request-scoped settings map (deduped within one render). */
export const getSettings = cache(async () => {
  const rows = await prisma.siteSetting.findMany();
  const map = { ...defaults };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
});

export async function getSetting(key: string) {
  const settings = await getSettings();
  return settings[key] ?? defaults[key] ?? "";
}

export async function setSettings(entries: Record<string, string>) {
  await Promise.all(
    Object.entries(entries).map(([key, value]) =>
      prisma.siteSetting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      }),
    ),
  );
}
