import type { IncomingMessage, ServerResponse } from 'node:http';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dad Bod Declared</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#14100C;color:#FFF8EC;font-family:system-ui">
<div style="text-align:center"><div style="font-size:40px;font-weight:800;color:#F5B400">Dad Bod Declared</div>
<p>Innings not over yet. This is the API for the Android app.</p></div></body>`);
}
