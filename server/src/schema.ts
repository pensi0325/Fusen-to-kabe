import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Legacy single-document storage (the whole board as one JSON). Kept so the
// first load after the multi-user rework can split it into per-box rows;
// cleared once migrated.
export const appState = sqliteTable("app_state", {
  id: integer("id").primaryKey(),
  doc: text("doc").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// One row per box. Each box belongs to a person (the space owner or a
// connection); a box marked shared can be seen and edited by everyone the
// space is shared with. The box itself (notes, walls, yarn, backdrop) is
// one JSON document, merged three-way on save so simultaneous edits by
// different people don't overwrite each other. `rev` counts saves.
export const boxes = sqliteTable("boxes", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  ownerName: text("owner_name"),
  shared: integer("shared").notNull().default(0),
  doc: text("doc").notNull(),
  rev: integer("rev").notNull().default(1),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Where each person currently is: which box/wall they are looking at, their
// cursor on that wall, and what they are holding. Rows go stale quickly and
// are filtered by updated_at on read.
export const presence = sqliteTable("presence", {
  key: text("key").primaryKey(),
  name: text("name"),
  boxId: text("box_id"),
  wallId: text("wall_id"),
  x: real("x"),
  y: real("y"),
  holding: text("holding"),
  color: text("color").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// Who a stored picture belongs to. A blob key written in a box document is
// only a reference; the picture is served when this table says it was put in
// that box. `holder` is "user:<key>" for whoever uploaded it, or "box:<id>".
export const imageGrants = sqliteTable(
  "image_grants",
  { key: text("key").notNull(), holder: text("holder").notNull() },
  (t) => [primaryKey({ columns: [t.key, t.holder] })],
);
