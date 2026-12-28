// Serves the static site and counts votes for the five design previews.
// What is stored: a random id made by the visitor's browser, the design and the time. No names, no addresses, no IPs.
import { DurableObject } from 'cloudflare:workers';

interface Env { ASSETS: Fetcher; VOTES: DurableObjectNamespace<Votes>; }
export interface Tally { counts: Record<string, number>; mine: string[]; }

const DESIGNS = ['v1', 'v2', 'v3', 'v4', 'v5'];
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_ROWS = 5000; // a ceiling, so that a script cannot fill the storage

export class Votes extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS votes (voter TEXT NOT NULL, design TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (voter, design)) WITHOUT ROWID');
  }
  tally(voter: string): Tally {
    const sql = this.ctx.storage.sql, counts: Record<string, number> = Object.fromEntries(DESIGNS.map((d) => [d, 0]));
    for (const r of sql.exec<{ design: string; n: number }>('SELECT design, COUNT(*) AS n FROM votes GROUP BY design')) counts[r.design] = r.n;
    return { counts, mine: [...sql.exec<{ design: string }>('SELECT design FROM votes WHERE voter = ? ORDER BY design', voter)].map((r) => r.design) };
  }
  vote(voter: string, design: string, on: boolean): Tally | null {
    const sql = this.ctx.storage.sql;
    if (!on) sql.exec('DELETE FROM votes WHERE voter = ? AND design = ?', voter, design);
    else if (sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM votes').one().n >= MAX_ROWS) return null;
    else sql.exec('INSERT OR IGNORE INTO votes (voter, design, at) VALUES (?, ?, ?)', voter, design, Date.now());
    return this.tally(voter);
  }
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== '/api/votes') return env.ASSETS.fetch(request);
    const box = env.VOTES.get(env.VOTES.idFromName('designs'));
    if (request.method === 'GET') {
      const voter = url.searchParams.get('voter') ?? '';
      return ID.test(voter) ? json(await box.tally(voter)) : json({ error: 'bad voter' }, 400);
    }
    if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    if (request.headers.get('Origin') !== url.origin) return json({ error: 'wrong origin' }, 403);
    const b = await request.json<{ voter?: unknown; design?: unknown; on?: unknown }>().catch(() => null);
    if (!b || typeof b.voter !== 'string' || !ID.test(b.voter) || typeof b.design !== 'string' || !DESIGNS.includes(b.design) || typeof b.on !== 'boolean') return json({ error: 'bad request' }, 400);
    const result = await box.vote(b.voter, b.design, b.on);
    return result ? json(result) : json({ error: 'voting is full' }, 507);
  },
} satisfies ExportedHandler<Env>;
