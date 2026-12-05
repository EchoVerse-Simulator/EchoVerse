/** The small part of Cloudflare D1's API this service uses, so tests can run the same SQL on a real SQLite engine. */
export interface D1Prepared {
  bind(...values: unknown[]): D1Prepared;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
}
export interface D1Like { prepare(sql: string): D1Prepared }
