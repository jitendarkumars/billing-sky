#!/usr/bin/env node
// MCP server (stdio) exposing the game to any MCP client: Claude, an Ollama bridge, or a script.
// Add to a client:  { "command": "node", "args": ["<repo>/tools/agent/mcp-server.js"] }
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');
const { Bridge } = require('./bridge');

const b = new Bridge();
let started = null;
const ready = () => started || (started = b.start());
const json = o => ({ content: [{ type: 'text', text: JSON.stringify(o, null, 1) }] });

const server = new McpServer({ name: 'billing-sky-game', version: '1.0.0' });

server.tool('observe', 'Screenshot of the game plus its state (altitude, height above ground, speed, climb rate, heading, lift, distance to the Bir landing field, pilot status) and every clickable UI element with its text.', {},
  async () => { await ready(); const o = await b.observe(); return { content: [{ type: 'image', data: o.image, mimeType: 'image/jpeg' }, { type: 'text', text: JSON.stringify({ state: o.state, ui: o.ui.map(e => e.text) }) }] }; });

server.tool('state', 'Game state only (cheap, no image).', {}, async () => { await ready(); return json(await b.state()); });

server.tool('key', 'Press a key, or hold it for holdMs. Flight: W speed bar, S brakes (hold both to flare), A/D weight-shift, Space big ears, C camera, R back to launch. Menus/world: Y India map, J journal, G wings, P pilots, E interact, F vehicle, L launch, Tab, Escape, digits, arrows.',
  { key: z.string(), holdMs: z.number().int().min(0).max(20000).optional() }, async ({ key, holdMs }) => { await ready(); return json(await b.key(key, holdMs || 0)); });

server.tool('ui_list', 'Every visible clickable element (menu cards, buttons, tabs, map places) with its text and position.', {}, async () => { await ready(); return json(await b.uiList()); });

server.tool('click', 'Click a visible UI element by its text (exact or partial) or index from ui_list.', { target: z.union([z.string(), z.number()]) },
  async ({ target }) => { await ready(); return json(await b.click(target)); });

server.tool('click_at', 'Click at pixel x,y of the 1280x720 window (for things with no text, e.g. a point on the map).', { x: z.number(), y: z.number() },
  async ({ x, y }) => { await ready(); return json(await b.clickAt(x, y)); });

server.tool('pilot', 'Hand the flying to the fast in-game pilot (60 Hz, with a terrain guard). goal: glide (to x,z), heading (hdgDeg), thermal (find and climb), wingover (8 swings), land (at x,z; default the Bir field, or open ground ahead with here=true), off (give the controls back).',
  { goal: z.enum(['glide', 'heading', 'thermal', 'wingover', 'land', 'off']), x: z.number().optional(), z: z.number().optional(), hdgDeg: z.number().optional(), seconds: z.number().optional(), here: z.boolean().optional() },
  async ({ goal, ...a }) => { await ready(); return json(await b.pilot(goal, a)); });

server.tool('camera', 'Camera: 0 chase, 1 pilot eyes (risers), 2 TV camera by the landing field.', { n: z.number().int().min(0).max(2) },
  async ({ n }) => { await ready(); return json(await b.camera(n)); });

server.tool('launch_billing', 'Start a flight on the launch meadow at Billing (2,400 m).', {}, async () => { await ready(); return json(await b.launchBilling()); });

server.tool('wait', 'Let the game run for ms milliseconds, then return the state.', { ms: z.number().int().min(0).max(120000) },
  async ({ ms }) => { await ready(); await b.wait(ms); return json(await b.state()); });

server.tool('record_start', 'Start a smooth recording (fixed 1/60 s per frame) to marketing/videos/agent/<name>.', { name: z.string() },
  async ({ name }) => { await ready(); return json({ file: await b.recordStart(name) }); });

server.tool('record_stop', 'Stop the recording and save it.', {}, async () => { await ready(); return json({ file: await b.recordStop() }); });

server.tool('errors', 'Console errors and page errors seen so far.', {}, async () => json(b.errors));

(async () => { await server.connect(new StdioServerTransport()); })();
process.on('SIGINT', async () => { try { await b.stop(); } catch { } process.exit(0); });
