import type { Announcement, Faq } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dateInputValue } from "@/lib/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, Checkbox, Field, Flash, PageHeader } from "@/components/admin/admin-ui";
import { upsertAnnouncement, upsertFaq } from "@/lib/admin/actions";

function AnnouncementForm({ item }: { item?: Announcement }) {
  const key = item?.id ?? "new";
  return (
    <form action={upsertAnnouncement} className="space-y-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <input type="hidden" name="returnTo" value="/mainadmin_panel/content" />
      <Field label="Message" htmlFor={`msg-${key}`}>
        <Input id={`msg-${key}`} name="message" required maxLength={240} defaultValue={item?.message} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Link (optional)" htmlFor={`link-${key}`}>
          <Input id={`link-${key}`} name="linkUrl" placeholder="/offers" defaultValue={item?.linkUrl ?? ""} />
        </Field>
        <Field label="Starts" htmlFor={`start-${key}`}>
          <Input id={`start-${key}`} name="startsAt" type="date" defaultValue={dateInputValue(item?.startsAt)} />
        </Field>
        <Field label="Ends" htmlFor={`end-${key}`}>
          <Input id={`end-${key}`} name="endsAt" type="date" defaultValue={dateInputValue(item?.endsAt)} />
        </Field>
      </div>
      <div className="flex items-center justify-between">
        <Checkbox name="isActive" label="Active" defaultChecked={item ? item.isActive : true} />
        <Button type="submit" size="sm" variant={item ? "secondary" : "default"}>
          {item ? "Save" : "Create announcement"}
        </Button>
      </div>
    </form>
  );
}

function FaqForm({ item }: { item?: Faq }) {
  const key = item?.id ?? "new";
  return (
    <form action={upsertFaq} className="space-y-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <input type="hidden" name="returnTo" value="/mainadmin_panel/content" />
      <Field label="Question" htmlFor={`q-${key}`}>
        <Input id={`q-${key}`} name="question" required maxLength={240} defaultValue={item?.question} />
      </Field>
      <Field label="Answer" htmlFor={`a-${key}`}>
        <Textarea
          id={`a-${key}`}
          name="answer"
          required
          maxLength={4000}
          className="min-h-[90px]"
          defaultValue={item?.answer}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category" htmlFor={`cat-${key}`}>
          <Input id={`cat-${key}`} name="category" maxLength={60} defaultValue={item?.category ?? ""} />
        </Field>
        <Field label="Sort order" htmlFor={`sort-${key}`}>
          <Input id={`sort-${key}`} name="sortOrder" type="number" defaultValue={item?.sortOrder ?? 0} />
        </Field>
      </div>
      <div className="flex items-center justify-between">
        <Checkbox name="isActive" label="Active" defaultChecked={item ? item.isActive : true} />
        <Button type="submit" size="sm" variant={item ? "secondary" : "default"}>
          {item ? "Save" : "Create FAQ"}
        </Button>
      </div>
    </form>
  );
}

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;

  const [announcements, faqs] = await Promise.all([
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
  ]);

  return (
    <div className="max-w-4xl space-y-10">
      <div>
        <PageHeader title="Content" description="Storefront announcements and frequently asked questions." />
        <Flash saved={saved} error={error} />
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Announcements</h2>
        <Card title="New announcement">
          <AnnouncementForm />
        </Card>
        {announcements.map((item) => (
          <details key={item.id} className="surface rounded-xl">
            <summary className="flex cursor-pointer items-center justify-between gap-3 p-4 text-sm">
              <span className="truncate">{item.message}</span>
              <Badge>{item.isActive ? "Active" : "Inactive"}</Badge>
            </summary>
            <div className="border-t border-[var(--border)] p-4">
              <AnnouncementForm item={item} />
            </div>
          </details>
        ))}
        {announcements.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No announcements yet.</p>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">FAQs</h2>
        <Card title="New FAQ">
          <FaqForm />
        </Card>
        {faqs.map((item) => (
          <details key={item.id} className="surface rounded-xl">
            <summary className="flex cursor-pointer items-center justify-between gap-3 p-4 text-sm">
              <span className="truncate">{item.question}</span>
              <div className="flex gap-2">
                {item.category ? <Badge>{item.category}</Badge> : null}
                <Badge>{item.isActive ? "Active" : "Inactive"}</Badge>
              </div>
            </summary>
            <div className="border-t border-[var(--border)] p-4">
              <FaqForm item={item} />
            </div>
          </details>
        ))}
        {faqs.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No FAQs yet.</p>
        ) : null}
      </section>
    </div>
  );
}
