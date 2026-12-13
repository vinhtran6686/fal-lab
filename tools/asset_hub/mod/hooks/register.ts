// Asset Hub bridge, loaded into the Claude sessions the Hub starts (`claude -p ... --plugin-dir tools/asset_hub/mod`).
// HUB_URL and HUB_SESSION_ID come from the Hub; without HUB_URL only the secrets guard runs.
//   Bash          -> POST /api/agent/gate: the Hub prices the command (scripts/hub/cost_gate.py) and answers allow, deny,
//                    or ask (a card in the Hub; this hook long-polls /api/agent/wait until the person answers)
//   AskUserQuestion is not offered in -p sessions: hub_ask (same arguments) -> POST /api/agent/ask, a card in the Hub, the answers
//                    come back as the tool's result (an AskUserQuestion call, where one exists, goes the same way)
//   any other tool -> POST /api/agent/permit: the Hub allows it (Edit / Write inside the repo) or shows a Yes/No card
//   hub_show, hub_sessions, hub_delegate -> tools the model can call (results shown in the Hub, other sessions)
// A hook that fails refuses (its .catch): a broken bridge never lets a paid command through.
import type { Register } from 'claude-code'

const SECRET_CMD = /(^|[\s/\\"'=])\.env(\b|[\s"'/\\]|$)|FAL_KEY/i
const SECRET_PATH = /(^|[/\\])\.env(\.[^/\\]*)?$/i
// tools that run without a question (Bash has its own cost gate; the hub_* tools are the bridge itself)
const SAFE = new Set(['Bash', 'Read', 'Glob', 'Grep', 'Skill', 'ToolSearch', 'TodoWrite', 'Agent', 'AskUserQuestion',
  'mcp__asset-hub__hub_ask', 'mcp__asset-hub__hub_show', 'mcp__asset-hub__hub_sessions', 'mcp__asset-hub__hub_delegate'])

let hub = ''
let sid = ''

async function config($: any): Promise<string> {
  if (!hub) {
    hub = (await $.env.get('HUB_URL')) ?? ''
    sid = (await $.env.get('HUB_SESSION_ID')) ?? ''
  }
  return hub
}

async function post($: any, path: string, body: Record<string, unknown>): Promise<any> {
  const r = await $.http.fetch(hub + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Asset-Hub': '1' },
    body: JSON.stringify({ session: sid, ...body }),
  })
  if (!r.ok) throw new Error(`hub ${path}: ${r.status} ${r.text.slice(0, 200)}`)
  return JSON.parse(r.text)
}

// the Hub holds each /api/agent/wait up to ~25 s; the time spent in $.http.fetch is not the hook's budget
async function wait($: any, id: string): Promise<any> {
  for (;;) {
    const r = await post($, '/api/agent/wait', { id })
    if (r.done) return r
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    if (await config($)) {
      await $.tool.register({
        name: 'hub_show',
        description: 'Show files you made or want the user to look at (stills, clips, frame folders) as a result card in the Asset Hub, with a short title and note; for a candidate also your score and the manifest slot. The user answers with a [Hub] Chốt / Làm lại / Bỏ message. Paths are relative to the repo root.',
        inputSchema: { type: 'object', properties: { title: { type: 'string' }, paths: { type: 'array', items: { type: 'string' } }, note: { type: 'string' },
          score: { type: 'number', description: 'your 1-10 score of a candidate (format.md §6)' }, slot: { type: 'string', description: 'the manifest row it is for, e.g. icon, pose_skill_x' } }, required: ['title', 'paths'] },
        isDeferred: false,
      })
      await $.tool.register({
        name: 'hub_ask',
        description: 'Ask the user in the Asset Hub (AskUserQuestion is not available in Hub sessions: call this instead, with the same arguments). 1-4 questions, each with 2-4 options; the user may also type their own answer. Returns the answers keyed by question text.',
        inputSchema: { type: 'object', properties: { questions: { type: 'array', minItems: 1, maxItems: 4, items: { type: 'object', properties: {
          question: { type: 'string' }, header: { type: 'string' }, multiSelect: { type: 'boolean' },
          options: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, description: { type: 'string' } }, required: ['label'] } },
        }, required: ['question', 'options'] } } }, required: ['questions'] },
        isDeferred: false,
      })
      await $.tool.register({
        name: 'hub_sessions',
        description: 'List the Asset Hub sessions (studio, characters, jobs): id, name, scope, status, cost.',
        inputSchema: { type: 'object', properties: {} },
        isDeferred: false,
      })
      await $.tool.register({
        name: 'hub_delegate',
        description: "Hand a task to a character's session in the Asset Hub (created if missing). The task runs there; you get its final answer as a new message when it finishes. Use it from the studio session instead of editing a character's files yourself.",
        inputSchema: { type: 'object', properties: { character: { type: 'string', description: 'class/id, e.g. heroes/holy_commander' }, task: { type: 'string' } }, required: ['character', 'task'] },
        isDeferred: false,
      })
    }
    return result
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (SECRET_CMD.test(e.command)) return { deny: 'asset-hub: .env and FAL_KEY stay unread (CLAUDE.md, Secrets).' }
    if (!(await config($))) return next(e)
    const gate = await post($, '/api/agent/gate', { command: e.command, description: e.description ?? '' })
    if (gate.action === 'deny') return { deny: gate.reason }
    if (gate.action === 'ask') {
      const answer = await wait($, gate.id)
      if (!answer.allow) return { deny: answer.reason || 'The user declined this command in the Asset Hub.' }
    }
    return next(e)
  }).catch(($, e, next) => ({ deny: `asset-hub: the cost gate failed (${String((next as any).error?.message ?? 'error')}); the command did not run.` }))

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    if (!(await config($))) return next(e)
    const ask = await post($, '/api/agent/ask', { questions: (e as any).questions })
    const answer = await wait($, ask.id)
    return { result: { questions: (e as any).questions, answers: answer.answers ?? {} } as any }
  })

  on('tool.call', { tool: ['Read', 'Edit', 'Write', 'NotebookEdit'] }, ($, e, next) => {
    const path = String((e as any).file_path ?? (e as any).notebook_path ?? '')
    return SECRET_PATH.test(path) ? { deny: 'asset-hub: .env stays unread (CLAUDE.md, Secrets).' } : next(e)
  })

  on('tool.call', { tool: 'mcp__asset-hub__hub_ask' }, async ($, e) => {
    const ask = await post($, '/api/agent/ask', { questions: (e as any).questions })
    const answer = await wait($, ask.id)
    return { result: JSON.stringify({ answers: answer.answers ?? {}, note: answer.note ?? '' }) } as any
  })
  // every other tool goes past the Hub, which allows the safe ones and asks the user (a card) for the rest
  on('tool.call', async ($, e, next) => {
    if (SAFE.has(e.tool) || !(await config($))) return next(e)
    const check = await post($, '/api/agent/permit', { tool: e.tool, input: e })
    if (check.action === 'deny') return { deny: check.reason }
    if (check.action === 'ask') {
      const answer = await wait($, check.id)
      if (!answer.allow) return { deny: answer.reason || 'The user said no in the Asset Hub.' }
    }
    return next(e)
  }).catch(() => ({ deny: 'asset-hub: the permission check failed; the tool did not run.' }))

  on('tool.call', { tool: 'mcp__asset-hub__hub_show' }, async ($, e) => {
    const r = await post($, '/api/agent/show', { args: e })
    return { result: r.text ?? 'shown in the Asset Hub' } as any
  })
  on('tool.call', { tool: 'mcp__asset-hub__hub_sessions' }, async ($, e) => {
    const r = await post($, '/api/agent/sessions', {})
    return { result: JSON.stringify(r.sessions) } as any
  })
  on('tool.call', { tool: 'mcp__asset-hub__hub_delegate' }, async ($, e) => {
    const r = await post($, '/api/agent/delegate', { args: e })
    return { result: r.text } as any
  })
}
