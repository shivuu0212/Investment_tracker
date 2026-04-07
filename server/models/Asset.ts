import mongoose from "mongoose";

const AssetSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    name: { type: String, required: true },     // e.g., "Bitcoin" or "Reliance Industries"
    symbol: { type: String, required: true },   // e.g., "BTC" or "RELIANCE.NS"
    type: {
        type: String,
        enum: ["Stock", "Crypto", "Gold", "Cash"],
        required: true
    },
    quantity: { type: Number, required: true },
    buyPrice: { type: Number, required: true }, // The price at which the user bought it
    purchasedAt: { type: Date, default: Date.now }
});

export default mongoose.model("Asset", AssetSchema);