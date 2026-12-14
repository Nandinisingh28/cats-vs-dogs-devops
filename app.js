
const express = require("express");
const client = require("prom-client");
const path = require("path");

const app = express();

// Application configuration
const PORT = process.env.PORT || 3000;
const VERSION = process.env.APP_VERSION || "1.0.0";
const APP_MODE = process.env.APP_MODE || "development";
const APP_TITLE = process.env.APP_TITLE || "Cats vs Dogs";

app.use(express.json());

// Voting counters
const votes = {
    cats: 0,
    dogs: 0
};

// ==========================================
// Prometheus Metrics Configuration
// ==========================================

const register = new client.Registry();

// Collect default CPU, memory and process metrics
client.collectDefaultMetrics({ register });

// HTTP request counter
const httpRequests = new client.Counter({
    name: "http_requests_total",
    help: "Total HTTP requests received",
    labelNames: ["method", "route", "status"],
    registers: [register]
});

// Application voting counter
const voteCounter = new client.Counter({
    name: "application_votes_total",
    help: "Total votes received",
    labelNames: ["animal"],
    registers: [register]
});

// HTTP request monitoring middleware
app.use((req, res, next) => {
    res.on("finish", () => {
        httpRequests.inc({
            method: req.method,
            route: req.route?.path || "other",
            status: String(res.statusCode)
        });
    });

    next();
});

// ==========================================
// Serve Frontend Static Files
// ==========================================

// Static middleware must be placed AFTER
// the Prometheus monitoring middleware.

app.use(express.static(path.join(__dirname, "public")));

// ==========================================
// Application Health Endpoint
// ==========================================

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        version: VERSION
    });
});

// ==========================================
// Application Information Endpoint
// ==========================================

app.get("/api/info", (req, res) => {
    res.json({
        title: APP_TITLE,
        version: VERSION,
        mode: APP_MODE,
        pod: process.env.HOSTNAME || "localhost"
    });
});

// ==========================================
// Retrieve Voting Statistics
// ==========================================

app.get("/api/votes", (req, res) => {
    res.json(votes);
});

// ==========================================
// Submit a Vote
// ==========================================

app.post("/api/vote/:animal", (req, res) => {
    const animal = req.params.animal;

    // Validate the voting option
    if (!["cats", "dogs"].includes(animal)) {
        return res.status(400).json({
            error: "Invalid voting option"
        });
    }

    // Increment application voting counter
    votes[animal]++;

    // Increment Prometheus voting metric
    voteCounter.inc({ animal });

    res.json(votes);
});

// ==========================================
// Prometheus Metrics Endpoint
// ==========================================

app.get("/metrics", async (req, res) => {
    res.set("Content-Type", register.contentType);
    res.end(await register.metrics());
});

// ==========================================
// Start Application Server
// ==========================================

if (require.main === module) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log("====================================");
        console.log("       THE PAW POLL - RUNNING       ");
        console.log("====================================");
        console.log(`Application port: ${PORT}`);
        console.log(`Application version: ${VERSION}`);
        console.log(`Application mode: ${APP_MODE}`);
        console.log(`Application title: ${APP_TITLE}`);
        console.log("====================================");
    });
}

// Export application for automated testing
module.exports = app;
