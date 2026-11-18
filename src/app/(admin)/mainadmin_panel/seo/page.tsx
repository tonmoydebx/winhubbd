import type { SeoPage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage } from "@/lib/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, Checkbox, Field, Flash, PageHeader } from "@/components/admin/admin-ui";
import { upsertSeoPage } from "@/lib/admin/actions";

function SeoForm({ page }: { page?: SeoPage }) {
  const key = page?.id ?? "new";
  return (
    <form action={upsertSeoPage} className="space-y-3">
      {page ? <input type="hidden" name="id" value={page.id} /> : null}
      <input type="hidden" name="returnTo" value="/mainadmin_panel/seo" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Path" htmlFor={`path-${key}`} hint="e.g. /game-top-up">
          <Input id={`path-${key}`} name="path" required defaultValue={page?.path} />
        </Field>
        <Field label="Title" htmlFor={`title-${key}`}>
          <Input id={`title-${key}`} name="title" required maxLength={160} defaultValue={page?.title} />
        </Field>
        <Field label="Keywords" htmlFor={`kw-${key}`}>
          <Input id={`kw-${key}`} name="keywords" maxLength={320} defaultValue={page?.keywords ?? ""} />
        </Field>
        <Field label="OG image URL" htmlFor={`og-${key}`}>
          <Input id={`og-${key}`} name="ogImage" defaultValue={page?.ogImage ?? ""} />
        </Field>
        <Field label="Canonical URL" htmlFor={`canon-${key}`}>
          <Input id={`canon-${key}`} name="canonical" defaultValue={page?.canonical ?? ""} />
        </Field>
      </div>
      <Field label="Description" htmlFor={`desc-${key}`}>
        <Textarea
          id={`desc-${key}`}
          name="description"
          required
          maxLength={320}
          className="min-h-[80px]"
          defaultValue={page?.description}
        />
      </Field>
      <div className="flex items-center justify-between">
        <Checkbox name="noIndex" label="noindex (hide from search engines)" defaultChecked={page?.noIndex} />
        <Button type="submit" size="sm" variant={page ? "secondary" : "default"}>
          {page ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}

export default async function AdminSeoPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const { saved, error } = await searchParams;
  const pages = await prisma.seoPage.findMany({ orderBy: { path: "asc" } });

  return (
    <div className="max-w-4xl">
      <PageHeader title="SEO" description="Per-page meta titles, descriptions and indexing rules." />
      <Flash saved={saved} error={error} />

      <div className="space-y-6">
        <Card title="Add page SEO">
          <SeoForm />
        </Card>

        <div className="space-y-3">
          {pages.map((page) => (
            <details key={page.id} className="surface rounded-xl">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-mono text-sm font-medium">{page.path}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{page.title}</div>
                </div>
                {page.noIndex ? <Badge>noindex</Badge> : null}
              </summary>
              <div className="border-t border-[var(--border)] p-4">
                <SeoForm page={page} />
              </div>
            </details>
          ))}
          {pages.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No SEO entries yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
