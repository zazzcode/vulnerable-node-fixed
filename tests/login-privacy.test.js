"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

for (const valid of [true, false]) {
  test(`login records only a fixed event on ${valid ? "success" : "rejection"}`, async () => {
    const logs = [];
    const calls = [];
    let login;
    const router = {
      get() {},
      post(route, handler) {
        if (route === "/login/auth") login = handler;
      },
    };
    const db = {
      async login(user, password) {
        calls.push([user, password]);
        return { rows: valid ? [{id: 2, username: user, role: "user"}] : [] };
      },
    };
    const source = fs.readFileSync(path.join(__dirname, "../routes/auth.js"), "utf8");
    vm.runInNewContext(source, {
      require(name) {
        if (name === "express") return { Router: () => router };
        if (name === "../model/db") return db;
        throw Error("Unexpected import " + name);
      },
      module: {},
      console: { log: (...args) => logs.push(args) },
    });
    const req = {body: {username: "sample user", password: "sample value"}, session: {}};
    let dest;
    await login(req, { redirect(value) { dest = value; } });
    assert.deepEqual(calls, [["sample user", "sample value"]]);
    assert.equal(Boolean(req.session.logged), valid);
    assert.equal(valid ? dest === "/" : dest.startsWith("/login?"), true);
    assert.equal(logs.length, 1);
    assert.ok(logs[0].length === 1 && logs[0][0] === "[auth] login attempt",
      "Only the fixed event should reach the log");
  });
}
