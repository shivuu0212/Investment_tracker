import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import assetRoutes from "./routes/assets";

dotenv.config();

const app = express();

// 1. Middleware (Sabse upar hona chahiye)
app.use(cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"], // Methods specify karna better hai
    credentials: true
}));

app.use(express.json());

// 2. Routes (Ye app.listen se PEHLE aane chahiye)
app.use("/api/auth", authRoutes);
app.use("/api/assets", assetRoutes);

// Test Route
app.get("/", (req, res) => {
    res.json({ message: "AssetAlchemist API is running smoothly! 🚀" });
});

// 3. MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || "";

mongoose.connect(MONGO_URI)
    .then(() => console.log("✨ personal_finance_tracker Database Connected!"))
    .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// 4. Server Start (Ye sabse niche hona chahiye)
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`📡 Server is live at http://localhost:${PORT}`);
});