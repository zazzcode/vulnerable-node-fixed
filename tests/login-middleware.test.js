"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const http = require("node:http");
const { PassThrough } = require("node:stream");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const express = require("express");
const morgan = require("morgan");

const root = path.join(__dirname, "..");

// Exercise the application's middleware order without opening a socket,
// initializing a database, or loading unrelated routes.
function loginApp(db, events, access) {
  const logger = {};
  for (const level of ["log", "info", "warn", "error", "debug"]) {
    logger[level] = (...args) => events.push({ level, args });
  }
  function load(file, imports, onExit) {
    const module = { exports: {} };
    const filename = path.join(root, file);
    vm.runInNewContext(fs.readFileSync(filename, "utf8"), {
      module, __dirname: path.dirname(filename), console: logger,
      process: { exit: onExit },
      require(name) {
        if (Object.hasOwn(imports, name)) return imports[name];
        throw new Error("Unexpected import " + name);
      },
    }, { filename });
    return module.exports;
  }
  const auth = load("routes/auth.js", { express, "../model/db": db });
  const app = express();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Login test startup timed out")), 3000);
    app.listen = () => {
      clearTimeout(timer);
      resolve(app);
    };
    load("server.js", {
      express: Object.assign(() => app, express),
      "express-session": require("express-session"),
      "cookie-parser": require("cookie-parser"),
      morgan: (format, options) => morgan(format, {
        ...options, stream: { write: line => access.push(line) },
      }),
      path, crypto: require("node:crypto"), ejs: require("ejs"),
      "./config": { sessionName: "test", sessionSecret: randomUUID(), cookieMaxAgeMs: 60000 },
      "./db/init": { initDb: async () => {} },
      "./routes/auth": auth,
      ...Object.fromEntries(["pages", "extras", "shop", "orders", "account", "tools",
        "progress", "api/v1"].map(name => ["./routes/" + name, express.Router()])),
    }, () => {
      clearTimeout(timer);
      reject(new Error("Login test startup failed"));
    });
  });
}

async function submit(app, fields) {
  const body = Buffer.from(new URLSearchParams(fields).toString());
  const socket = new PassThrough();
  socket.resume();
  const req = new http.IncomingMessage(socket);
  req.httpVersionMajor = 1;
  req.httpVersionMinor = 1;
  req.method = "POST";
  req.url = "/login/auth";
  req.headers = {
    "content-type": "application/x-www-form-urlencoded",
    "content-length": String(body.length),
  };
  const res = new http.ServerResponse(req);
  res.assignSocket(socket);
  const finished = once(res, "finish", { signal: AbortSignal.timeout(3000) });
  app(req, res);
  req.push(body);
  req.complete = true;
  req.push(null);
  try {
    await finished;
  } finally {
    socket.destroy();
  }
  return { res, session: req.session };
}

for (const valid of [true, false]) {
  test("login middleware protects the attempt on " + (valid ? "success" : "rejection"), async () => {
    const fields = { username: "sample user", password: "sample value" };
    const calls = [], events = [], access = [];
    const app = await loginApp({
      async login(...args) {
        calls.push(args);
        return { rows: valid ? [{ id: 2, username: fields.username, role: "user" }] : [] };
      },
    }, events, access);
    const { res, session } = await submit(app, fields);
    assert.deepEqual(calls, [[fields.username, fields.password]]);
    assert.equal(res.statusCode, 302);
    assert.equal(res.getHeader("location"), valid ? "/" : "/login?returnurl=&error=User%20not%20found");
    assert.deepEqual([session.logged, session.userId, session.username, session.role],
      valid ? [true, 2, fields.username, "user"] : Array(4).fill(undefined));
    assert.equal(access.length, 1);
    assert.ok(access[0].includes("POST /login/auth HTTP/1.1\" 302 "), "Missing access event");
    for (const value of Object.values(fields)) {
      const encoded = encodeURIComponent(value);
      for (const form of [value, encoded, encoded.replaceAll("%20", "+")]) {
        assert.ok(!access[0].includes(form), "Access log contains a submitted field");
      }
    }
    assert.ok(events.length === 1 && events[0].level === "log" &&
      events[0].args.length === 1 && events[0].args[0] === "[auth] login attempt",
      "Expected only the fixed login event");
  });
}
