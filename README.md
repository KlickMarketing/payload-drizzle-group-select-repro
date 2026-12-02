# Repro: `select` that leaves out a group still joins the arrays inside it

With `select` in include mode, the drizzle adapters (`@payloadcms/db-sqlite`, `@payloadcms/db-postgres`, `@payloadcms/db-d1-sqlite`) still walk a group field that is not selected.
Every `array` nested in that group is added to the query as a subselect, even though `afterRead` then strips the group from the result.
The documents come back correct, so the only symptom is extra SQL on every narrow read.

Payload `3.92.1`, `@payloadcms/db-sqlite` `3.92.1`.

## Run

```sh
pnpm i && pnpm repro
```

No `.env` is needed: the script uses `file:./repro.db` and deletes it on each run.

## Setup

`src/collections/Posts.ts`:

```ts
fields: [
  { name: 'slug', type: 'text' },
  {
    name: 'meta',
    type: 'group',
    fields: [{ name: 'tags', type: 'array', fields: [{ name: 'name', type: 'text' }] }],
  },
]
```

`src/repro.ts` seeds one post with two tags, turns on drizzle query logging (the adapter's `logger` option, `src/sql-log.ts`) and prints the SQL of:

```ts
await payload.find({ collection: 'posts', select: { slug: true } })
await payload.find({ collection: 'posts', select: { slug: true, meta: true } })
```

## Expected vs actual

`select: { slug: true }`

Expected:

```sql
select "id", "slug" from "posts" "posts" order by "posts"."created_at" desc
```

Actual (3.92.1):

```sql
select "id", "slug", (select coalesce(json_group_array(json_array("_order", "id", "name")), json_array()) as "data" from (select * from "posts_meta_tags" "posts_meta_tags" where "posts_meta_tags"."_parent_id" = "posts"."id" order by "posts_meta_tags"."_order" asc) "posts_meta_tags") as "meta_tags" from "posts" "posts" order by "posts"."created_at" desc
```

`select: { slug: true, meta: true }` (contrast) produces the same statement, which is correct there because the group is selected.
The returned document is `{"id":1,"slug":"hello"}` in the first case and includes `meta.tags` in the second, so only the SQL is wrong.

## Where the fix goes

`packages/drizzle/src/find/traverseFields.ts`, the `case 'group':` / `case 'tab':` branch.
It only breaks when `select[field.name] === false` (exclude mode), then recurses with `select: undefined` and `selectAllOnCurrentLevel: false`, and the nested `array` case only skips when `select` is set.
Adding this after the existing `fieldSelect === false` check gives the expected SQL above, and leaves `select: { meta: true }`, `select: { meta: { tags: true } }` and reads with no `select` unchanged:

```ts
if (field.type === 'group' && select && selectMode === 'include' && typeof fieldSelect === 'undefined' && !selectAllOnCurrentLevel) {
  break
}
```

The rest of this repo is the unchanged `create-payload-app -t blank` template (SQLite).
