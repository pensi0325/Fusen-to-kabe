import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, eq, sql } from "drizzle-orm";
import * as schema from "./schema";
import { imageKeysOf, sniffImage } from "./images";
import { merge3 } from "./merge";

// Boxes are per-person: each belongs to the space owner or to a connection
// the space is shared with. A box marked shared is visible and editable by
// everyone the space is shared with; personal boxes are only ever returned
// to their owner. Saves merge three-way (base / incoming / stored) so two
// people editing a shared box at the same time keep both sets of changes.

interface Identity {
  key: string;
  name: string | null;
  isOwner: boolean;
  role: "view" | "use" | "edit";
}

function identity(ctx: Ctx): Identity | null {
  const v = ctx.viewer;
  // Fail closed: only a verified viewer counts as a person. The owner
  // arrives as a local viewer with isOwner set; connections arrive as
  // peer viewers (or onBehalfOf). An absent viewer gets guest access:
  // shared boxes, read-only.
  if (!v) return null;
  if (v.source === "peer")
    return { key: v.museId, name: v.name ?? null, isOwner: false, role: v.role };
  if (v.isOwner) return { key: "owner", name: null, isOwner: true, role: "edit" };
  if (v.source === "local" && v.onBehalfOf)
    return {
      key: v.onBehalfOf.museId,
      name: v.onBehalfOf.name ?? null,
      isOwner: false,
      role: v.onBehalfOf.role,
    };
  return null; // share-link guest: shared boxes, read-only
}

function requireEditor(ctx: Ctx): Identity {
  const me = identity(ctx);
  if (!me) throw new Error("このボックスを編集する権限がありません");
  if (me.role === "view") throw new Error("見るだけの権限では編集できません");
  return me;
}

// Split the legacy whole-board document into per-box rows owned by the
// space owner, once. The legacy row is cleared so deleted boxes never
// resurrect.
async function ensureLegacyMigrated(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const existing = await db.select({ id: schema.boxes.id }).from(schema.boxes).limit(1);
  if (existing.length) return;
  const rows = await db.select().from(schema.appState).where(eq(schema.appState.id, 1));
  const legacy = rows[0];
  if (!legacy) return;
  let parsed: { boxes?: unknown };
  try {
    parsed = JSON.parse(legacy.doc) as { boxes?: unknown };
  } catch {
    return;
  }
  if (Array.isArray(parsed.boxes)) {
    for (const box of parsed.boxes) {
      const b = box as { id?: unknown; notes?: unknown; walls?: unknown };
      if (typeof b.id !== "string" || !Array.isArray(b.notes) || !Array.isArray(b.walls)) continue;
      await db
        .insert(schema.boxes)
        .values({ id: b.id, ownerId: "owner", ownerName: null, shared: 0, doc: JSON.stringify(box), rev: 1 })
        .onConflictDoNothing();
    }
  }
  await db
    .update(schema.appState)
    .set({ doc: JSON.stringify({ version: 1, boxes: [] }), updatedAt: new Date() })
    .where(eq(schema.appState.id, 1));
}

async function grant(ctx: Ctx, key: string, holder: string) {
  await ctx.db<typeof schema>().insert(schema.imageGrants).values({ key, holder }).onConflictDoNothing();
}

// Pictures stored before grants were recorded belong to the boxes that refer
// to them now. This has to run once, before any later save adds a reference.
async function ensureImageGrants(ctx: Ctx) {
  await ensureLegacyMigrated(ctx);
  const db = ctx.db<typeof schema>();
  const done = await db.select().from(schema.imageGrants)
    .where(eq(schema.imageGrants.holder, "backfilled")).limit(1);
  if (done.length) return;
  const rows = await db.select().from(schema.boxes);
  for (const row of rows)
    for (const key of imageKeysOf(row.doc)) await grant(ctx, key, `box:${row.id}`);
  await grant(ctx, "", "backfilled");
}

// Put newly referenced pictures into a box, but only ones the caller has a
// claim to: they uploaded it, or it is in one of their own boxes. Knowing (or
// remembering) a key is not enough.
async function attachImages(ctx: Ctx, me: Identity, boxId: string, keys: string[]) {
  if (!keys.length) return;
  const db = ctx.db<typeof schema>();
  const grants = await db.select().from(schema.imageGrants);
  const own = await db.select({ id: schema.boxes.id }).from(schema.boxes).where(eq(schema.boxes.ownerId, me.key));
  const claims = new Set([`user:${me.key}`, ...own.map((r) => `box:${r.id}`)]);
  for (const key of keys)
    if (grants.some((g) => g.key === key && claims.has(g.holder))) await grant(ctx, key, `box:${boxId}`);
}

function parseBoxDoc(doc: string, expectId?: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(doc);
  } catch {
    throw new Error("保存データが壊れています（JSONとして読めません）");
  }
  const b = parsed as { id?: unknown; name?: unknown; notes?: unknown; walls?: unknown };
  if (typeof b.id !== "string" || !Array.isArray(b.notes) || !Array.isArray(b.walls))
    throw new Error("保存データの形式が違います");
  if (expectId !== undefined && b.id !== expectId) throw new Error("ボックスのIDが一致しません");
  return parsed as Record<string, unknown>;
}

const PRESENCE_COLORS = ["#2456a6", "#1e8449", "#7d3c98", "#ca6f1e", "#117a8b", "#b03a5b"];
function colorFor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return PRESENCE_COLORS[h % PRESENCE_COLORS.length] ?? "#2456a6";
}

const boxOut = z.object({
  id: z.string(),
  doc: z.string(),
  rev: z.number(),
  shared: z.boolean(),
  mine: z.boolean(),
  ownerName: z.string().nullable(),
});

export const Actions = {
  getState: defineAction({
    description:
      "Returns the boxes visible to the caller: their own boxes plus boxes marked shared (guests see shared boxes only).",
    request: z.object({}),
    response: z.object({
      boxes: z.array(boxOut),
      you: z
        .object({
          isOwner: z.boolean(),
          name: z.string().nullable(),
          role: z.enum(["view", "use", "edit"]),
        })
        .nullable(),
    }),
    async handler(ctx) {
      await ensureLegacyMigrated(ctx);
      const me = identity(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.boxes).orderBy(sql`rowid`);
      const visible = rows.filter((r) => r.shared === 1 || (me !== null && r.ownerId === me.key));
      return {
        boxes: visible.map((r) => ({
          id: r.id,
          doc: r.doc,
          rev: r.rev,
          shared: r.shared === 1,
          mine: me !== null && r.ownerId === me.key,
          ownerName: r.ownerName,
        })),
        you: me ? { isOwner: me.isOwner, name: me.name, role: me.role } : null,
      };
    },
  }),

  saveBox: defineAction({
    description:
      "Saves one box, merging three-way against the stored version so simultaneous edits by other people are kept. Creates the box as the caller's personal box if it does not exist yet.",
    request: z.object({
      boxId: z.string().min(1).max(200),
      doc: z.string().min(2).max(8_000_000),
      baseRev: z.number().int().min(0),
      baseDoc: z.string().max(8_000_000),
    }),
    response: z.object({ rev: z.number(), doc: z.string() }),
    async handler(ctx, args) {
      const me = requireEditor(ctx);
      await ensureImageGrants(ctx);
      const incoming = parseBoxDoc(args.doc, args.boxId);
      const db = ctx.db<typeof schema>();
      // Two people can save at the same moment. Each write only lands if the
      // row is still the one that was read; otherwise read again and merge
      // into what the other person just stored.
      for (let attempt = 0; attempt < 5; attempt++) {
        const rows = await db.select().from(schema.boxes).where(eq(schema.boxes.id, args.boxId));
        const row = rows[0];
        const now = new Date();
        if (!row) {
          // A box that had been saved before and is gone was deleted: a late
          // save must not bring it back (least of all as someone else's).
          if (args.baseRev > 0) throw new Error("このボックスは削除されています");
          // (A new box's baseDoc is the document itself, so it is not used.)
          await attachImages(ctx, me, args.boxId, [...imageKeysOf(args.doc)]);
          const created = await db
            .insert(schema.boxes)
            .values({
              id: args.boxId, ownerId: me.key, ownerName: me.name,
              shared: 0, doc: args.doc, rev: 1, updatedAt: now,
            })
            .onConflictDoNothing()
            .returning({ id: schema.boxes.id });
          if (!created.length) continue;
          ctx.invalidateQueries({ queryKey: ["state"] });
          return { rev: 1, doc: args.doc };
        }
        if (row.ownerId !== me.key && row.shared !== 1)
          throw new Error("このボックスを編集する権限がありません");
        // Only references this caller is adding are theirs to justify.
        const before = new Set([...imageKeysOf(row.doc), ...imageKeysOf(args.baseDoc)]);
        await attachImages(ctx, me, args.boxId, [...imageKeysOf(args.doc)].filter((k) => !before.has(k)));
        let stored = args.doc;
        if (row.rev !== args.baseRev) {
          let base: unknown = null;
          try {
            base = JSON.parse(args.baseDoc);
          } catch {
            base = null;
          }
          const current = JSON.parse(row.doc) as unknown;
          stored = JSON.stringify(merge3(base, incoming, current));
        }
        const rev = row.rev + 1;
        const written = await db
          .update(schema.boxes)
          .set({ doc: stored, rev, updatedAt: now })
          .where(and(
            eq(schema.boxes.id, args.boxId),
            eq(schema.boxes.rev, row.rev),
            eq(schema.boxes.shared, row.shared),
          ))
          .returning({ id: schema.boxes.id });
        if (!written.length) continue;
        ctx.invalidateQueries({ queryKey: ["state"] });
        return { rev, doc: stored };
      }
      throw new Error("ほかの保存と重なりました。もう一度保存します");
    },
  }),

  deleteBox: defineAction({
    description: "Deletes one of the caller's own boxes (shared or personal).",
    request: z.object({ boxId: z.string().min(1).max(200) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const me = requireEditor(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.boxes).where(eq(schema.boxes.id, args.boxId));
      const row = rows[0];
      if (!row) return { ok: true };
      if (row.ownerId !== me.key) throw new Error("自分のボックスだけ削除できます");
      await db.delete(schema.boxes).where(eq(schema.boxes.id, args.boxId));
      await db.delete(schema.imageGrants).where(eq(schema.imageGrants.holder, `box:${args.boxId}`));
      ctx.invalidateQueries({ queryKey: ["state"] });
      return { ok: true };
    },
  }),

  setBoxShared: defineAction({
    description:
      "Marks one of the caller's own boxes shared (everyone the space is shared with can see and edit it) or personal again.",
    request: z.object({ boxId: z.string().min(1).max(200), shared: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const me = requireEditor(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.boxes).where(eq(schema.boxes.id, args.boxId));
      const row = rows[0];
      if (!row) throw new Error("ボックスが見つかりません");
      if (row.ownerId !== me.key) throw new Error("自分のボックスだけ共有設定を変えられます");
      await db
        .update(schema.boxes)
        .set({ shared: args.shared ? 1 : 0, updatedAt: new Date() })
        .where(eq(schema.boxes.id, args.boxId));
      ctx.invalidateQueries({ queryKey: ["state"] });
      return { ok: true };
    },
  }),

  importBoxes: defineAction({
    description:
      "Restores a backup: replaces the caller's personal (non-shared) boxes with the imported ones. Shared boxes are untouched.",
    request: z.object({ docs: z.array(z.string().min(2).max(8_000_000)).max(50) }),
    response: z.object({ ok: z.boolean(), count: z.number() }),
    async handler(ctx, args) {
      const me = requireEditor(ctx);
      await ensureImageGrants(ctx);
      const parsed = args.docs.map((d) => parseBoxDoc(d));
      const ids = new Set(parsed.map((b) => b.id as string));
      if (ids.size !== parsed.length) throw new Error("同じIDのボックスが2つ入っています");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.boxes);
      const replaceable = new Set(
        rows.filter((r) => r.ownerId === me.key && r.shared === 0).map((r) => r.id),
      );
      for (const id of ids) {
        if (rows.some((r) => r.id === id) && !replaceable.has(id))
          throw new Error("読み戻し先のボックスIDが既存のボックスとぶつかっています");
      }
      // While the old boxes still exist, so pictures they hold can carry over.
      for (const b of parsed) {
        const id = b.id as string;
        const before = imageKeysOf(rows.find((r) => r.id === id)?.doc ?? "null");
        await attachImages(ctx, me, id, [...imageKeysOf(JSON.stringify(b))].filter((k) => !before.has(k)));
      }
      // Store the new boxes first and delete the old ones last, so a failure
      // part way through cannot leave the person with neither.
      const now = new Date();
      for (const b of parsed) {
        const values = {
          id: b.id as string, ownerId: me.key, ownerName: me.name,
          shared: 0, doc: JSON.stringify(b), rev: 1, updatedAt: now,
        };
        await db.insert(schema.boxes).values(values)
          .onConflictDoUpdate({ target: schema.boxes.id, set: values });
      }
      for (const id of replaceable) {
        if (ids.has(id)) continue;
        await db.delete(schema.boxes).where(and(
          eq(schema.boxes.id, id), eq(schema.boxes.ownerId, me.key), eq(schema.boxes.shared, 0),
        ));
        await db.delete(schema.imageGrants).where(eq(schema.imageGrants.holder, `box:${id}`));
      }
      ctx.invalidateQueries({ queryKey: ["state"] });
      return { ok: true, count: parsed.length };
    },
  }),

  getPresence: defineAction({
    description:
      "Returns who is currently looking at a box the caller can see, with their cursor and what they are holding.",
    request: z.object({}),
    response: z.object({
      people: z.array(
        z.object({
          key: z.string(),
          name: z.string().nullable(),
          boxId: z.string().nullable(),
          wallId: z.string().nullable(),
          x: z.number().nullable(),
          y: z.number().nullable(),
          holding: z.string().nullable(),
          color: z.string(),
          self: z.boolean(),
          updatedAt: z.number(),
        }),
      ),
    }),
    async handler(ctx) {
      const me = identity(ctx);
      const db = ctx.db<typeof schema>();
      const cutoff = Date.now() - 20_000;
      const rows = await db.select().from(schema.presence);
      const boxRows = await db
        .select({ id: schema.boxes.id, ownerId: schema.boxes.ownerId, shared: schema.boxes.shared })
        .from(schema.boxes);
      const visibleBox = (boxId: string | null) => {
        if (!boxId) return false;
        const b = boxRows.find((r) => r.id === boxId);
        return !!b && (b.shared === 1 || (me !== null && b.ownerId === me.key));
      };
      return {
        people: rows
          .filter((r) => r.updatedAt >= cutoff)
          .filter((r) => (me !== null && r.key === me.key) || visibleBox(r.boxId))
          .map((r) => ({
            key: r.key,
            name: r.name,
            boxId: r.boxId,
            wallId: r.wallId,
            x: r.x,
            y: r.y,
            holding: r.holding,
            color: r.color,
            self: me !== null && r.key === me.key,
            updatedAt: r.updatedAt,
          })),
      };
    },
  }),

  setPresence: defineAction({
    description:
      "Reports the caller's current box/wall, cursor position, and what they are holding, for other people editing at the same time.",
    request: z.object({
      boxId: z.string().max(200).nullable(),
      wallId: z.string().max(200).nullable(),
      x: z.number().nullable(),
      y: z.number().nullable(),
      holding: z.string().max(200).nullable(),
      name: z.string().max(100).nullable(),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const me = identity(ctx);
      if (!me || me.role === "view") return { ok: false };
      const db = ctx.db<typeof schema>();
      if (args.boxId) {
        const rows = await db.select().from(schema.boxes).where(eq(schema.boxes.id, args.boxId));
        const row = rows[0];
        if (!row || (row.ownerId !== me.key && row.shared !== 1)) return { ok: false };
      }
      const values = {
        key: me.key,
        name: me.name ?? args.name,
        boxId: args.boxId,
        wallId: args.wallId,
        x: args.x,
        y: args.y,
        holding: args.holding,
        color: colorFor(me.key),
        updatedAt: Date.now(),
      };
      await db
        .insert(schema.presence)
        .values(values)
        .onConflictDoUpdate({ target: schema.presence.key, set: values });
      ctx.invalidateQueries({ queryKey: ["presence"] });
      return { ok: true };
    },
  }),

  uploadImage: defineAction({
    description:
      "Stores one PNG, JPEG, WebP or GIF image (base64) for a photo note or wall backdrop and returns its blob key and URL.",
    request: z.object({
      dataBase64: z.string().min(1).max(6_000_000),
      mimeType: z.string().min(1).max(60),
    }),
    response: z.object({ key: z.string(), url: z.string() }),
    async handler(ctx, args) {
      const me = requireEditor(ctx);
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const contentType = sniffImage(bytes);
      if (!contentType) throw new Error("PNG・JPEG・WebP・GIF の画像だけ使えます");
      const key = `img/${crypto.randomUUID()}`;
      await ctx.blobs.put(key, bytes, { contentType });
      await grant(ctx, key, `user:${me.key}`);
      return { key, url: await ctx.blobs.getUrl(key) };
    },
  }),

  resolveImages: defineAction({
    description:
      "Resolves blob keys of photo notes and wall backdrops to displayable URLs, only for images in boxes visible to the caller.",
    request: z.object({ keys: z.array(z.string().max(200)).max(500) }),
    response: z.object({
      images: z.array(z.object({ key: z.string(), url: z.string().nullable() })),
    }),
    async handler(ctx, args) {
      await ensureImageGrants(ctx);
      const me = identity(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.boxes);
      const grants = await db.select().from(schema.imageGrants);
      const granted = new Set(grants.map((g) => `${g.holder} ${g.key}`));
      const allowed = new Set<string>();
      for (const row of rows) {
        if (row.shared !== 1 && !(me !== null && row.ownerId === me.key)) continue;
        for (const key of imageKeysOf(row.doc))
          if (granted.has(`box:${row.id} ${key}`)) allowed.add(key);
      }
      const images = await Promise.all(
        args.keys.map(async (key) => {
          if (!allowed.has(key)) return { key, url: null };
          try {
            const head = await ctx.blobs.head(key);
            return { key, url: head ? await ctx.blobs.getUrl(key) : null };
          } catch {
            return { key, url: null };
          }
        }),
      );
      return { images };
    },
  }),
} satisfies ActionsModule;
