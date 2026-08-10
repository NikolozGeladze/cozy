require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cookieParser =
    require("cookie-parser");
const cors = require("cors");

const itemRoutes = require("./routes/itemRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const adminRoutes = require("./routes/adminRoutes");
const sharedMenuRoutes = require("./routes/sharedMenuRoutes");

const path = require("path");

const app = express();

const PORT = process.env.PORT || 5000;

const allowedOrigins = [process.env.CLIENT_URL,process.env.WWW_CLIENT_URL,];

//! -------- MIDDLEWARE --------
app.use(cors({origin: allowedOrigins,credentials: true,}));
app.use(express.json({ limit: "10mb", }));
app.use(express.urlencoded({ extended: true, limit: "10mb", }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "public")));

//! -------- ROUTES --------

app.use("/api/items", itemRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/shared-menus", sharedMenuRoutes);

//! -------- UNKNOWN ROUTE --------

app.use((req, res) => { return res.status(404).json({ message: "API Route Not Found", }); });

//! -------- START SERVER --------

const startServer = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server is running on http://localhost:${PORT}`)
        });
    } catch (err) {
        console.error("Server Startup Error:", err.message);

        process.exit(1);
    }
};

startServer();