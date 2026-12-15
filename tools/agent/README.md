# AI player for Billing Sky

A local vision model plays the game in a real Chrome window, and every run is recorded.

```
vision model (Ollama, qwen2.5vl:7b)   ← looks at a screenshot + game state every few seconds, picks the next action
        │
bridge.js (Playwright, real Chrome + WebGPU)   ← real key presses and clicks, reads game.agentState()
        │
source/pilot.js (inside the game, 60 Hz)   ← flies the goal: thermal, wingover, glide, heading, land; terrain guard
```

## Setup (once)
```bash
cd tools/agent && npm install
```
```bash
ollama pull qwen2.5vl:7b
```

## Run a mission
```bash
node tools/agent/agent.js "Launch from Billing, climb in a thermal, do wingovers, then land at Bir" --name run1
```
Options: `--model qwen2.5vl:7b`, `--minutes 45`, `--no-record`.
Output in `marketing/videos/agent/`: `run1.rec` (video), `run1.log.jsonl` (every decision), and a screenshot for each console error.

## Use it from Claude or any MCP client
```json
{ "mcpServers": { "billing-sky": { "command": "node", "args": ["<repo>/tools/agent/mcp-server.js"] } } }
```
Tools: `observe`, `state`, `key`, `ui_list`, `click`, `click_at`, `pilot`, `camera`, `launch_billing`, `wait`, `record_start`, `record_stop`, `errors`.

## Tests
```bash
node tools/test-pilot.js
```
```bash
node tools/agent/selftest.js
```
The first runs the pilot headless, in the real flight model. The second runs the real UI: every title-menu item, every flight key, and a full launch-to-landing.

## Notes
- `qwen3-vl:8b` from Ollama is the "thinking" build: it ignores `think:false` and returns empty answers. Use `qwen2.5vl:7b` (about 2.5 s per decision).
- Recording sets `game.fixedStep`, so each drawn frame is exactly 1/60 s of game time. The video plays back smooth at 60 fps, but at ~16 fps rendering a 7-minute flight takes about 30 minutes to record.
- To turn a `.rec` into an mp4: `ffmpeg -i run1.rec -vf setpts=N/60/TB -r 60 -c:v libx264 -crf 18 -pix_fmt yuv420p run1.mp4`
