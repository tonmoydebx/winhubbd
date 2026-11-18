"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, Field, selectClass } from "@/components/admin/admin-ui";
import {
  deleteBlogPost,
  reorderBlogPosts,
  upsertBlogPost,
} from "@/lib/admin/actions";
import { cn } from "@/lib/utils";

export type BlogPostRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  status: string;
  seoTitle: string | null;
  seoDescription: string | null;
  sortOrder: number;
};

function BlogFields({
  post,
  formKey,
}: {
  post?: BlogPostRow;
  formKey: string;
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" htmlFor={`title-${formKey}`}>
          <Input
            id={`title-${formKey}`}
            name="title"
            required
            minLength={2}
            maxLength={160}
            placeholder="How to buy eFootball Coins in BD"
            defaultValue={post?.title}
          />
        </Field>
        <Field
          label="Slug"
          htmlFor={`slug-${formKey}`}
          hint="Blank = from title"
        >
          <Input
            id={`slug-${formKey}`}
            name="slug"
            maxLength={160}
            placeholder="buy-efootball-coins-bd"
            defaultValue={post?.slug}
          />
        </Field>
        <Field label="Status" htmlFor={`status-${formKey}`}>
          <select
            id={`status-${formKey}`}
            name="status"
            className={selectClass}
            defaultValue={post?.status ?? "DRAFT"}
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </select>
        </Field>
        <Field label="Cover image URL" htmlFor={`cover-${formKey}`}>
          <Input
            id={`cover-${formKey}`}
            name="coverImageUrl"
            maxLength={500}
            placeholder="https://…"
            defaultValue={post?.coverImageUrl ?? ""}
          />
        </Field>
      </div>
      <Field label="Excerpt" htmlFor={`excerpt-${formKey}`}>
        <Textarea
          id={`excerpt-${formKey}`}
          name="excerpt"
          maxLength={400}
          className="min-h-[70px]"
          placeholder="Short summary for the blog list"
          defaultValue={post?.excerpt ?? ""}
        />
      </Field>
      <Field label="Content" htmlFor={`content-${formKey}`}>
        <Textarea
          id={`content-${formKey}`}
          name="content"
          required
          className="min-h-[180px]"
          placeholder="Write the full post…"
          defaultValue={post?.content}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="SEO title" htmlFor={`seot-${formKey}`}>
          <Input
            id={`seot-${formKey}`}
            name="seoTitle"
            maxLength={160}
            defaultValue={post?.seoTitle ?? ""}
          />
        </Field>
        <Field label="SEO description" htmlFor={`seod-${formKey}`}>
          <Input
            id={`seod-${formKey}`}
            name="seoDescription"
            maxLength={320}
            defaultValue={post?.seoDescription ?? ""}
          />
        </Field>
      </div>
    </>
  );
}

export function BlogPostsManager({
  initialPosts,
}: {
  initialPosts: BlogPostRow[];
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialPosts[0]?.id ?? null,
  );
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [reorderError, setReorderError] = useState<string | null>(null);
  const postsRef = useRef(posts);

  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);

  useEffect(() => {
    setPosts(initialPosts);
    if (
      selectedId &&
      !initialPosts.some((post) => post.id === selectedId)
    ) {
      setSelectedId(initialPosts[0]?.id ?? null);
    }
  }, [initialPosts, selectedId]);

  const selected = useMemo(
    () => posts.find((post) => post.id === selectedId) ?? null,
    [posts, selectedId],
  );

  function movePost(fromId: string, toId: string) {
    if (fromId === toId) return;
    setPosts((current) => {
      const next = [...current];
      const fromIndex = next.findIndex((post) => post.id === fromId);
      const toIndex = next.findIndex((post) => post.id === toId);
      if (fromIndex < 0 || toIndex < 0) return current;
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      postsRef.current = next;
      return next;
    });
  }

  function persistOrder(nextPosts: BlogPostRow[]) {
    setReorderError(null);
    startTransition(async () => {
      const result = await reorderBlogPosts(nextPosts.map((post) => post.id));
      if (!result.ok) {
        setReorderError(result.error ?? "Could not save order");
        setPosts(initialPosts);
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card title="Create new post" className="p-4 sm:p-5">
        <form action={upsertBlogPost} className="space-y-3">
          <input type="hidden" name="returnTo" value="/mainadmin_panel/blog" />
          <BlogFields formKey="new" />
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              Create post
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,1.05fr)]">
        <Card
          title="Post list"
          className="p-4 sm:p-5"
          action={
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Drag to set blog order
            </span>
          }
        >
          {reorderError ? (
            <p className="mb-3 text-[12px] text-[var(--danger)]">{reorderError}</p>
          ) : null}

          {posts.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No posts yet. Create one above.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-[10px] border border-[var(--border)]">
              {posts.map((post, index) => {
                const active = post.id === selectedId;
                return (
                  <li
                    key={post.id}
                    draggable
                    onDragStart={() => {
                      setDragId(post.id);
                      setOverId(post.id);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!dragId || dragId === post.id) return;
                      setOverId(post.id);
                      movePost(dragId, post.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                      persistOrder(postsRef.current);
                    }}
                    onClick={() => setSelectedId(post.id)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 bg-white px-2.5 py-2.5 transition-colors",
                      active && "bg-[var(--accent-soft)]",
                      overId === post.id && dragId && dragId !== post.id
                        ? "bg-[var(--bg-elevated)]"
                        : null,
                      pending ? "opacity-80" : null,
                    )}
                  >
                    <span
                      className="inline-flex h-8 w-7 shrink-0 cursor-grab items-center justify-center rounded-[6px] text-[var(--text-muted)] active:cursor-grabbing"
                      aria-hidden
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <span className="w-5 shrink-0 text-[11px] font-bold text-[var(--text-muted)]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[var(--navy)]">
                        {post.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        /blog/{post.slug}
                      </p>
                    </div>
                    <Badge
                      className={cn(
                        "shrink-0 text-[10px]",
                        post.status === "PUBLISHED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : undefined,
                      )}
                    >
                      {post.status === "PUBLISHED" ? "Published" : "Draft"}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title={selected ? `Edit · ${selected.title}` : "Edit post"}
          className="p-4 sm:p-5"
        >
          {!selected ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Select a post from the list to edit it.
            </p>
          ) : (
            <div className="space-y-4" key={selected.id}>
              <form action={upsertBlogPost} className="space-y-3">
                <input type="hidden" name="id" value={selected.id} />
                <input
                  type="hidden"
                  name="returnTo"
                  value="/mainadmin_panel/blog"
                />
                <BlogFields post={selected} formKey={selected.id} />
                <Button type="submit" size="sm" className="w-full">
                  Save changes
                </Button>
              </form>

              <form
                action={deleteBlogPost}
                className="border-t border-[var(--border)] pt-3"
              >
                <input type="hidden" name="id" value={selected.id} />
                <input
                  type="hidden"
                  name="returnTo"
                  value="/mainadmin_panel/blog"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="danger"
                  className="w-full"
                >
                  Delete post
                </Button>
              </form>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
