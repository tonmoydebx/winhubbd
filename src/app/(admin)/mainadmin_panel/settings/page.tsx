import { assertStrictAdminPage } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, Field, Flash, PageHeader } from "@/components/admin/admin-ui";
import { updateSettings } from "@/lib/admin/actions";

type FieldDef = {
  key: string;
  label: string;
  multiline?: boolean;
  type?: string;
  hint?: string;
};

const GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Brand",
    fields: [
      { key: "brand_name", label: "Brand name" },
      { key: "brand_tagline", label: "Tagline" },
    ],
  },
  {
    title: "Support",
    fields: [
      { key: "support_email", label: "Support email", type: "email" },
      { key: "support_phone", label: "Support phone" },
      {
        key: "support_whatsapp",
        label: "WhatsApp number (payment proof alerts)",
        hint: "Private alert number only. Buyers get a short non-PII ping here; phones, TrxID, and order details stay in the admin panel. Use 01xxxxxxxxx or +8801xxxxxxxxx.",
      },
    ],
  },
  {
    title: "Manual payment details",
    fields: [
      { key: "manual_bkash_number", label: "bKash number" },
      { key: "manual_nagad_number", label: "Nagad number" },
      { key: "manual_bank_details", label: "Bank details", multiline: true },
    ],
  },
  {
    title: "Delivery",
    fields: [
      { key: "estimated_delivery", label: "Estimated delivery text", multiline: true },
      { key: "delivery_policy_summary", label: "Delivery policy summary", multiline: true },
    ],
  },
  {
    title: "Social links",
    fields: [
      { key: "facebook_url", label: "Facebook URL", type: "url" },
      { key: "instagram_url", label: "Instagram URL", type: "url" },
      { key: "youtube_url", label: "YouTube URL", type: "url" },
    ],
  },
];

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const { saved, error } = await searchParams;
  const settings = await getSettings();

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Settings"
        description="Change WhatsApp, bKash, Nagad, and store details. Save when done."
      />
      <Flash saved={saved} error={error} />

      <form action={updateSettings} className="space-y-6">
        <input type="hidden" name="returnTo" value="/mainadmin_panel/settings" />
        {GROUPS.map((group) => (
          <Card key={group.title} title={group.title}>
            <div className="space-y-4">
              {group.fields.map((field) => (
                <Field key={field.key} label={field.label} htmlFor={field.key} hint={field.hint}>
                  {field.multiline ? (
                    <Textarea
                      id={field.key}
                      name={field.key}
                      maxLength={2000}
                      defaultValue={settings[field.key] ?? ""}
                    />
                  ) : (
                    <Input
                      id={field.key}
                      name={field.key}
                      type={field.type ?? "text"}
                      maxLength={2000}
                      defaultValue={settings[field.key] ?? ""}
                    />
                  )}
                </Field>
              ))}
            </div>
          </Card>
        ))}
        <Button type="submit">Save settings</Button>
      </form>
    </div>
  );
}
