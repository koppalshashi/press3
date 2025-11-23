const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Order = require("../models/Order");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// ===============================================
// 1️⃣ CREATE RAZORPAY ORDER (Before payment popup)
// ===============================================
router.post("/create-order", authenticateToken, async (req, res) => {
  try {
    const { amount, items } = req.body;
    if (!amount) return res.status(400).json({ error: "Amount missing" });

    const options = {
      amount: amount * 100, // convert to paise
      currency: "INR",
      receipt: "order_" + Date.now()
    };

    const order = await razorpay.orders.create(options);

    // Create pending order in DB
    const dbOrder = await Order.create({
      user_id: req.user.id,
      items: items || [],
      totalAmount: amount,
      status: "pending",
      razorpay_order_id: order.id
    });

    res.json({ order, dbOrder });

  } catch (err) {
    console.error("Create-order error:", err);
    res.status(500).json({ error: "Error creating order" });
  }
});

// ===============================================
// 2️⃣ VERIFY PAYMENT (Called by frontend after success)
// ===============================================
router.post("/verify", authenticateToken, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
      totalAmount
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature)
      return res.status(400).json({ error: "Missing payment fields" });

    // Razorpay signature verification
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (expected !== razorpay_signature) {
      console.log("❌ INVALID SIGNATURE");
      return res.status(400).json({ error: "Invalid signature" });
    }

    // Update order if exists
    const updatedOrder = await Order.findOneAndUpdate(
      { razorpay_order_id },
      {
        status: "completed",
        razorpay_payment_id,
        items,
        totalAmount
      },
      { new: true }
    );

    res.json({
      message: "Payment verified & order updated",
      order: updatedOrder
    });

  } catch (err) {
    console.error("Verify error:", err);
    res.status(500).json({ error: "Server error verifying payment" });
  }
});

// ===============================================
// 3️⃣ WEBHOOK (Optional)
// ===============================================
router.post("/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    const expected = crypto
      .createHmac("sha256", secret)
      .update(req.body)
      .digest("hex");

    const signature = req.headers["x-razorpay-signature"];

    if (expected !== signature) {
      console.log("❌ Webhook signature mismatch");
      return res.status(400).send("Invalid signature");
    }

    const payload = JSON.parse(req.body);
    const event = payload.event;

    console.log("Webhook event:", event);

    const payment = payload.payload.payment?.entity;

    if (!payment) return res.send("OK");

    if (event === "payment.captured") {
      await Order.findOneAndUpdate(
        { razorpay_order_id: payment.order_id },
        {
          status: "completed",
          razorpay_payment_id: payment.id
        }
      );
    }

    if (event === "payment.failed") {
      await Order.findOneAndUpdate(
        { razorpay_order_id: payment.order_id },
        { status: "failed" }
      );
    }

    res.send("OK");

  } catch (err) {
    console.error("Webhook error:", err);
    res.status(500).send("Webhook error");
  }
});

module.exports = router;
