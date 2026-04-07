import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export const protect = (req: any, res: Response, next: NextFunction) => {
    let token = req.header("Authorization");

    // 1. Check if token exists
    if (!token) {
        return res.status(401).json({ message: "Access Denied. No token provided." });
    }

    try {
        // 2. Clean the token (Remove "Bearer " and spaces)
        if (token.startsWith("Bearer ")) {
            token = token.slice(7).trim(); // .trim() is more standard than .trimLeft()
        }

        // 3. Verify the token
        const verified = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");

        // 4. Attach user data to request
        req.user = verified;

        next(); // Move to the actual route handler
    } catch (err) {
        console.error("JWT Verification Error:", err);
        res.status(400).json({ message: "Invalid or Expired Token" });
    }
};