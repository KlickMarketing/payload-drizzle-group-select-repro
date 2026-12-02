/** Drizzle logger that records SQL only while `enabled` is true. */
export const sqlLog = {
  enabled: false,
  queries: [] as string[],
  logQuery(query: string) {
    if (this.enabled) this.queries.push(query)
  },
}
