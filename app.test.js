
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const app = require("./app");

let server;
let baseURL;

before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
});

test("Health endpoint returns healthy status", async () => {
    const response = await fetch(`${baseURL}/health`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.status, "healthy");
});

test("Application information is available", async () => {
    const response = await fetch(`${baseURL}/api/info`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.ok(data.version);
});

test("Voting endpoint accepts a valid vote", async () => {
    const response = await fetch(`${baseURL}/api/vote/cats`, {
        method: "POST"
    });

    const data = await response.json();

    assert.equal(response.status, 200);
    assert.ok(data.cats > 0);
});

test("Invalid voting option is rejected", async () => {
    const response = await fetch(`${baseURL}/api/vote/bird`, {
        method: "POST"
    });

    assert.equal(response.status, 400);
});

test("Prometheus metrics endpoint is available", async () => {
    const response = await fetch(`${baseURL}/metrics`);
    const data = await response.text();

    assert.equal(response.status, 200);
    assert.ok(data.includes("http_requests_total"));
});

test("Frontend is accessible", async () => {
    const response = await fetch(baseURL);

    assert.equal(response.status, 200);
});
