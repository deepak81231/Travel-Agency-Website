
// Import required packages
require("dotenv").config();

const express = require("express");
const Database = require("better-sqlite3");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const path = require("path");
const fs = require("fs");

// Create Express application
const app = express();

const PORT = process.env.PORT || 3000;

// Security and request settings
app.use(helmet());

app.use(express.json({ limit: "10kb" }));

// Create database folder if it does not exist
const databaseFolder = path.join(__dirname, "database");

fs.mkdirSync(databaseFolder, { recursive: true });

// Connect SQLite database
const db = new Database(
    path.join(databaseFolder, "travel.db")
);

db.pragma("foreign_keys = ON");

// Create destinations table
db.exec(`
    CREATE TABLE IF NOT EXISTS destinations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        region TEXT NOT NULL,
        description TEXT NOT NULL,
        image TEXT NOT NULL,
        active INTEGER DEFAULT 1
    )
`);

// Create packages table
db.exec(`
    CREATE TABLE IF NOT EXISTS packages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        destination_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        duration TEXT NOT NULL,
        price REAL NOT NULL,
        image TEXT NOT NULL,
        FOREIGN KEY(destination_id)
        REFERENCES destinations(id)
    )
`);

// Create enquiries table
db.exec(`
    CREATE TABLE IF NOT EXISTS enquiries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        destination TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

// Insert sample destinations
const destinationCount = db.prepare(
    "SELECT COUNT(*) AS count FROM destinations"
).get().count;

if (destinationCount === 0) {
    const insertDestination = db.prepare(`
        INSERT INTO destinations
        (name, region, description, image)
        VALUES (?, ?, ?, ?)
    `);

    insertDestination.run(
        "Kerala",
        "South India",
        "Explore beautiful backwaters and green landscapes.",
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600"
    );

    insertDestination.run(
        "Goa",
        "West India",
        "Enjoy beautiful beaches and coastal scenery.",
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600"
    );

    insertDestination.run(
        "Manali",
        "North India",
        "Experience mountains and beautiful valleys.",
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600"
    );

    insertDestination.run(
        "Ooty",
        "South India",
        "Discover peaceful hills and tea gardens.",
        "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?w=600"
    );
}

// Insert sample packages
const packageCount = db.prepare(
    "SELECT COUNT(*) AS count FROM packages"
).get().count;

if (packageCount === 0) {
    const insertPackage = db.prepare(`
        INSERT INTO packages
        (destination_id, name, duration, price, image)
        VALUES (?, ?, ?, ?, ?)
    `);

    insertPackage.run(
        1,
        "Kerala Holiday",
        "5 Days / 4 Nights",
        12000,
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600"
    );

    insertPackage.run(
        2,
        "Goa Beach Tour",
        "3 Days / 2 Nights",
        8000,
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600"
    );

    insertPackage.run(
        3,
        "Manali Adventure",
        "6 Days / 5 Nights",
        15000,
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600"
    );
}

// API: Get destinations
app.get("/api/destinations", (req, res) => {
    const destinations = db.prepare(`
        SELECT id, name, region, description, image
        FROM destinations
        WHERE active = 1
        ORDER BY id
    `).all();

    res.json(destinations);
});

// API: Get packages
app.get("/api/packages", (req, res) => {
    const packages = db.prepare(`
        SELECT
            packages.id,
            packages.name,
            packages.duration,
            packages.price,
            packages.image,
            destinations.name AS destination
        FROM packages
        JOIN destinations
        ON packages.destination_id = destinations.id
        ORDER BY packages.id
    `).all();

    res.json(packages);
});

// Limit enquiry requests
const enquiryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

// API: Submit enquiry
app.post("/api/enquiries", enquiryLimiter, (req, res) => {
    const { name, email, destination, message } = req.body;

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof destination !== "string" ||
        typeof message !== "string"
    ) {
        return res.status(400).json({
            error: "Please provide all required fields."
        });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanDestination = destination.trim();
    const cleanMessage = message.trim();

    if (
        !cleanName ||
        !cleanEmail ||
        !cleanDestination ||
        !cleanMessage ||
        cleanName.length > 100 ||
        cleanEmail.length > 254 ||
        cleanDestination.length > 100 ||
        cleanMessage.length > 1000 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
        return res.status(400).json({
            error: "Please enter valid enquiry details."
        });
    }

    const insertEnquiry = db.prepare(`
        INSERT INTO enquiries
        (name, email, destination, message)
        VALUES (?, ?, ?, ?)
    `);

    insertEnquiry.run(
        cleanName,
        cleanEmail,
        cleanDestination,
        cleanMessage
    );

    res.status(201).json({
        message: "Enquiry submitted successfully."
    });
});

// API: Admin enquiries
app.get("/api/admin/enquiries", (req, res) => {
    const token = process.env.ADMIN_TOKEN;

    if (
        !token ||
        req.get("Authorization") !== `Bearer ${token}`
    ) {
        return res.status(401).json({
            error: "Unauthorized access."
        });
    }

    const enquiries = db.prepare(`
        SELECT * FROM enquiries
        ORDER BY id DESC
    `).all();

    res.json(enquiries);
});

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// Start server
app.listen(PORT, () => {
    console.log(`Travel Agency Website running at http://localhost:${PORT}`);
});
