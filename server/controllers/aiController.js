import dotenv from 'dotenv';
dotenv.config();

import OpenAI from "openai";
import sql from "../configs/db.js";
import { clerkClient } from "@clerk/express";
import axios from "axios";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import FormData from "form-data";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

// -------------- AI CONFIG ----------------
const AI = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
});

const getPlan = (plan) => String(plan || "").toLowerCase();

// ------------------- INCREMENT USAGE -------------------
const incrementUsage = async (userId, currentUsage, plan) => {
  if (getPlan(plan) !== "premium") {
    await clerkClient.users.updateUserMetadata(userId, {
      privateMetadata: { free_usage: currentUsage + 1 }
    });
  }
};

// ------------------- USER INFO -------------------
const getUserInfo = async (req) => {
  const { userId } = req.auth();
  const user = await clerkClient.users.getUser(userId);
  const plan = getPlan(user.privateMetadata?.plan);
  const free_usage = user.privateMetadata?.free_usage || 0;
  return { userId, plan, free_usage };
};

// ------------------- ARTICLE GENERATOR -------------------
export const generateArticle = async (req, res) => {
  try {
    const { userId, plan, free_usage } = await getUserInfo(req);
    const { prompt, length = 800 } = req.body;

    if (!prompt)
      return res.status(400).json({ success: false, message: "Prompt required" });

    if (plan !== "premium" && free_usage >= 10)
      return res.json({ success: false, message: "Limit reached. Upgrade to continue." });

    const response = await AI.chat.completions.create({
      model: "gemini-2.0-flash",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: parseInt(length)
    });

    const content = response.choices?.[0]?.message?.content || "";

    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, ${prompt}, ${content}, 'article')
    `;

    await incrementUsage(userId, free_usage, plan);

    res.json({ success: true, content });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ------------------- BLOG TITLE GENERATOR -------------------
export const generateBlogTitle = async (req, res) => {
  try {
    const { userId, plan, free_usage } = await getUserInfo(req);
    const { prompt } = req.body;

    if (!prompt)
      return res.status(400).json({ success: false, message: "Prompt required" });

    if (plan !== "premium" && free_usage >= 10)
      return res.json({ success: false, message: "Limit reached. Upgrade to continue." });

    const response = await AI.chat.completions.create({
      model: "gemini-2.0-flash",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 100
    });

    const content = response.choices?.[0]?.message?.content || "";

    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, ${prompt}, ${content}, 'blog-title')
    `;

    await incrementUsage(userId, free_usage, plan);

    res.json({ success: true, content });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ------------------- TEXT → IMAGE -------------------
export const generateImage = async (req, res) => {
  try {
    const { userId, plan } = await getUserInfo(req);
    const { prompt, publish } = req.body;

    if (plan !== "premium")
      return res.json({ success: false, message: "Premium feature only." });

    if (!prompt)
      return res.status(400).json({ success: false, message: "Prompt required" });

    const formData = new FormData();
    formData.append("prompt", prompt);

    const headers = {
      "x-api-key": process.env.CLIPDROP_API_KEY,
      ...formData.getHeaders()
    };

    const response = await axios.post(
      "https://clipdrop-api.co/text-to-image/v1",
      formData,
      { headers, responseType: "arraybuffer" }
    );

    const base64Image = `data:image/png;base64,${Buffer.from(response.data).toString("base64")}`;
    const cloudUpload = await cloudinary.uploader.upload(base64Image);

    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish)
      VALUES (${userId}, ${prompt}, ${cloudUpload.secure_url}, 'image', ${publish})
    `;

    res.json({ success: true, content: cloudUpload.secure_url });

  } catch (error) {
    console.error("IMAGE ERROR:", error.response?.data || error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ------------------- REMOVE BACKGROUND -------------------
export const removeImageBackground = async (req, res) => {
  try {
    const { userId, plan } = await getUserInfo(req); // get user info
    const imageFile = req.file;

    if (!imageFile)
      return res.status(400).json({ error: "No image uploaded" });

    if (plan !== "premium")
      return res.status(403).json({ success: false, message: "Premium only." });

    const formData = new FormData();
    formData.append("image_file", fs.createReadStream(imageFile.path));

    const response = await axios.post(
      "https://clipdrop-api.co/remove-background/v1",
      formData,
      {
        headers: {
          "x-api-key": process.env.CLIPDROP_API_KEY,
          ...formData.getHeaders()
        },
        responseType: "arraybuffer"
      }
    );

    const base64 = Buffer.from(response.data).toString("base64");

    // Save in database
    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, 'Removed background from uploaded image', ${base64}, 'image')
    `;

    res.json({ success: true, image: base64 });

  } catch (error) {
    console.error("REMOVE BG ERROR:", error.response?.data || error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};


// ------------------- REMOVE OBJECT -------------------
export const removeImageObject = async (req, res) => {
  try {
    const { userId, plan } = await getUserInfo(req);
    const { object } = req.body;
    const image = req.file;

    if (plan !== "premium")
      return res.json({ success: false, message: "This feature is only available for premium users." });

    if (!image)
      return res.status(400).json({ success: false, message: "Image not uploaded" });

    if (!object)
      return res.status(400).json({ success: false, message: "Object name required" });

    const uploaded = await cloudinary.uploader.upload(image.path);

    const transformedUrl = cloudinary.url(uploaded.public_id, {
      transformation: [{ effect: `gen_remove:${object}` }],
      resource_type: "image"
    });

    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, ${`Removed ${object} from image`}, ${transformedUrl}, 'image')
    `;

    res.json({ success: true, content: transformedUrl });

  } catch (error) {
    console.error("REMOVE OBJECT ERROR:", error.response?.data || error.message);
    res.json({ success: false, message: error.message });
  }
};

// ------------------- RESUME REVIEW -------------------
export const resumeReview = async (req, res) => {
  try {
    const userId = req.userId;
    const resume = req.file;
    const plan = req.plan;

    if (!resume) {
      return res.status(400).json({ success: false, message: "No resume uploaded" });
    }

    if (plan !== "premium") {
      return res.status(403).json({ success: false, message: "Premium only." });
    }

    if (resume.size > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: "Resume file size exceeds allowed size (5MB)." });
    }

    // Read PDF and parse text
    const dataBuffer = fs.readFileSync(resume.path);
    const pdfData = await pdfParse(dataBuffer);

    const prompt = `Review the following resume and provide constructive feedback on its strengths, weaknesses, and areas for improvement.
Resume Content:\n\n${pdfData.text}`;

    const response = await AI.chat.completions.create({
      model: "gemini-2.0-flash",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1200
    });

    const content = response.choices?.[0]?.message?.content || "";

    await sql`
      INSERT INTO creations (user_id, prompt, content, type)
      VALUES (${userId}, 'Review the uploaded resume', ${content}, 'resume-review')
    `;

    fs.unlinkSync(resume.path);

    res.json({ success: true, content });
  } catch (error) {
    console.error("RESUME REVIEW ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};