"use strict";
require("dotenv").config();

const express = require("express");
const bodyParser = require("body-parser");
const multer = require("multer");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const OpenAI = require("openai");

// ✅ Initialize OpenAI (correct way)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ✅ Initialize Express app
const app = express();
app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// ✅ Multer setup for uploads
const upload = multer({ dest: "uploads/" });

// ✅ OTP storage
const OTP_SESSIONS = new Map();

// ✅ Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ✅ Send OTP endpoint
app.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email required" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    OTP_SESSIONS.set(email, { otp, exp: Date.now() + 5 * 60 * 1000 });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: "Your OTP Code",
      text: `Your OTP is: ${otp}\n\nIt is valid for 5 minutes.`,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Send OTP Error:", err);
    res.status(500).json({ error: "Failed to send OTP" });
  }
});

// ✅ Verify OTP endpoint
app.post("/verify-otp", (req, res) => {
  const { email, otp } = req.body;
  const session = OTP_SESSIONS.get(email);
  if (!session) return res.status(400).json({ error: "Session expired" });

  if (session.otp === otp && Date.now() < session.exp) {
    return res.json({ ok: true });
  } else {
    return res.status(400).json({ error: "Invalid or expired OTP" });
  }
});

// ✅ Upload and Generate Funny Image (using OpenAI)
app.post("/upload-image", upload.single("photo"), async (req, res) => {
  try {
    const email = req.body.email;
    const photoPath = req.file.path;

    // Random funny scene prompt
    const funnyScenes = [
      "sitting proudly on a tiger wearing sunglasses",
      "riding a lion heroically in the jungle",
      "lifting an elephant with superhuman strength",
      "posing on top of a mountain surrounded by monkeys laughing",
      "doing yoga with dinosaurs in the background"
    ];
    const randomScene = funnyScenes[Math.floor(Math.random() * funnyScenes.length)];

    const prompt = `Make a funny photo of this person ${randomScene}`;
    // Generate the funny image using OpenAI’s image model
    const result = await openai.images.generate({
      model: "gpt-image-1",
      prompt: prompt,
      size: "512x512",
    });

    const imageBase64 = result.data[0].b64_json;
    const outputPath = path.join("outputs", `funny_${uuidv4()}.png`);
    fs.mkdirSync("outputs", { recursive: true });
    fs.writeFileSync(outputPath, Buffer.from(imageBase64, "base64"));

    // Send email with funny image
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: email,
      subject: "Your Funny Image 😂",
      text: "Here is your funny AI-generated image!",
      attachments: [{ filename: "funny.png", path: outputPath }],
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Image processing error:", err);
    res.status(500).json({ error: "Failed to generate funny image" });
  }
});

// ✅ Start Server
const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));