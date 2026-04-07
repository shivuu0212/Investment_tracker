import express from "express";
import axios from "axios";
import YahooFinance from 'yahoo-finance2';
import Asset from "../models/Asset";
import { protect } from "../middleware/authMiddleware";

const router = express.Router();

// 1. Initialize the Yahoo Finance instance
const yahooFinance = new YahooFinance({
    suppressNotices: ['yahooSurvey']
});

// --- 1. ADD A NEW ASSET (Protected) ---
router.post("/add", protect, async (req: any, res) => {
    try {
        let { name, symbol, type, quantity, buyPrice } = req.body;

        if (type === "Stock") {
            symbol = symbol.toUpperCase().replace(/\s+/g, "");
            if (!symbol.includes(".")) {
                const isNumeric = /^\d+$/.test(symbol);
                symbol = isNumeric ? `${symbol}.BO` : `${symbol}.NS`;
            }
        }

        const newAsset = new Asset({
            userId: req.user.id,
            name,
            symbol,
            type,
            quantity: Number(quantity),
            buyPrice: Number(buyPrice)
        });

        const savedAsset = await newAsset.save();
        res.status(201).json(savedAsset);
    } catch (err) {
        console.error("Add Asset Error:", err);
        res.status(500).json({ error: "Failed to add asset" });
    }
});

// --- 2. GET ALL ASSETS (Protected) ---
router.get("/my-portfolio", protect, async (req: any, res) => {
    try {
        const assets = await Asset.find({ userId: req.user.id });
        res.status(200).json(assets);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch portfolio" });
    }
});

// --- 3. GET PORTFOLIO STATUS (Live Prices) ---
router.get("/status", protect, async (req: any, res) => {
    try {
        const assets = await Asset.find({ userId: req.user.id });
        if (!assets.length) return res.json([]);

        const cryptos = assets.filter(a => a.type === 'Crypto');
        const stocks = assets.filter(a => a.type === 'Stock');
        const goldAssets = assets.filter(a => a.type === 'Gold');

        let livePrices: any = {};

        // --- A. Fetch Crypto Prices (CoinGecko) ---
        if (cryptos.length > 0) {
            const cryptoIds = cryptos.map(c => c.name.toLowerCase()).join(",");
            try {
                const cryptoRes = await axios.get(
                    `https://api.coingecko.com/api/v3/simple/price?ids=${cryptoIds}&vs_currencies=inr`
                );
                Object.keys(cryptoRes.data).forEach(id => {
                    livePrices[id] = cryptoRes.data[id].inr;
                });
            } catch (e) {
                console.error("CoinGecko Error:", (e as Error).message);
            }
        }

        // --- B. Fetch Stock Prices (Yahoo Finance) ---
        await Promise.all(stocks.map(async (stock) => {
            try {
                const quote = await yahooFinance.quote(stock.symbol);
                if (quote && quote.regularMarketPrice) {
                    livePrices[stock.symbol] = quote.regularMarketPrice;
                }
            } catch (e) {
                console.error(`Stock Error for ${stock.symbol}:`, (e as Error).message);
            }
        }));

        // --- C. Fetch Physical Gold Price (Global) ---
        if (goldAssets.length > 0) {
            try {
                const goldQuote = await yahooFinance.quote('GC=F');
                if (goldQuote && goldQuote.regularMarketPrice) {
                    // 1 Ounce = 28.3495 Grams | USD to INR ~83
                    const pricePerGramINR = (goldQuote.regularMarketPrice / 28.3495) * 83;
                    // Assign price to each physical gold asset
                    goldAssets.forEach(asset => {
                        livePrices[asset.symbol] = pricePerGramINR;
                    });
                }
            } catch (e) {
                console.error("Gold Global Error:", (e as Error).message);
            }
        }

        // --- D. Build Final Report ---
        const portfolioReport = assets.map(asset => {
            // Determine which price key to look up
            const priceKey = asset.type === 'Crypto' ? asset.name.toLowerCase() : asset.symbol;
            const currentPrice = livePrices[priceKey] || asset.buyPrice;

            const currentValue = asset.quantity * currentPrice;
            const totalCost = asset.quantity * asset.buyPrice;
            const profitLoss = currentValue - totalCost;

            return {
                ...asset.toObject(),
                currentPrice,
                currentValue,
                profitLoss,
                profitLossPercentage: totalCost > 0 ? ((profitLoss / totalCost) * 100).toFixed(2) : "0.00"
            };
        });

        res.json(portfolioReport);
    } catch (err) {
        console.error("Status Route Error:", err);
        res.status(500).json({ error: "Failed to fetch live status" });
    }
});

// --- 4. UPDATE AN ASSET ---
router.put("/:id", protect, async (req: any, res) => {
    try {
        const { quantity, buyPrice } = req.body;
        const updatedAsset = await Asset.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { quantity: Number(quantity), buyPrice: Number(buyPrice) },
            { new: true }
        );

        if (!updatedAsset) return res.status(404).json({ error: "Asset not found" });
        res.json(updatedAsset);
    } catch (err) {
        res.status(500).json({ error: "Failed to update asset" });
    }
});

// --- 5. DELETE AN ASSET ---
router.delete("/:id", protect, async (req: any, res) => {
    try {
        const deletedAsset = await Asset.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!deletedAsset) return res.status(404).json({ error: "Asset not found" });
        res.json({ message: "Asset deleted successfully" });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete asset" });
    }
});

export default router;