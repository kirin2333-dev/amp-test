const http = require("http");
const { URL } = require("url");
const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || "0.0.0.0";
const started = Date.now();
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/healthz") { res.writeHead(200, {"Content-Type":"text/plain"}); return res.end("ok"); }
  if (u.pathname === "/info") {
    res.writeHead(200, {"Content-Type":"application/json"});
    return res.end(JSON.stringify({ uptime_ms: Date.now()-started, node: process.version,
      lambda: process.env.AWS_LAMBDA_FUNCTION_NAME || null, region: process.env.AWS_REGION || null }));
  }
  if (u.pathname === "/down") {
    const total = Math.min(parseInt(u.searchParams.get("bytes")||"10485760"), 104857600);
    const rate = Math.max(parseInt(u.searchParams.get("rate")||"1048576"), 1024);
    res.writeHead(200, {"Content-Type":"application/octet-stream"});
    const chunk = Buffer.alloc(65536, 65);
    let sent = 0; const t0 = Date.now();
    const tick = () => {
      if (sent >= total) return res.end();
      const n = Math.min(chunk.length, total - sent);
      sent += n; res.write(chunk.subarray(0, n));
      const target = (sent / rate) * 1000, elapsed = Date.now() - t0;
      setTimeout(tick, Math.max(0, target - elapsed));
    };
    req.on("close", () => {});
    return tick();
  }
  if (u.pathname === "/up") {
    let n = 0; const t0 = Date.now();
    req.on("data", d => { n += d.length; });
    req.on("end", () => { res.writeHead(200, {"Content-Type":"application/json"});
      res.end(JSON.stringify({ bytes: n, ms: Date.now()-t0 })); });
    return;
  }
  if (u.pathname === "/echo") {
    res.writeHead(200, {"Content-Type":"application/octet-stream"});
    req.on("data", d => { res.write(d); });
    req.on("end", () => res.end());
    return;
  }
  res.writeHead(404); res.end("not found");
});
server.listen(PORT, HOST, () => console.log("listening", HOST, PORT));
