import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import twilio from "twilio";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Email sending route for quotes
  app.post("/api/send-quote-email", async (req, res) => {
    const { quoteData } = req.body;
    
    if (!quoteData) {
      return res.status(400).json({ error: "Données du devis manquantes" });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: `"MadaDesigner Quotes" <${process.env.SMTP_USER}>`,
      to: "madesign.architect3d@gmail.com",
      subject: `Nouveau Devis - ${quoteData.projectType} - ${quoteData.clientInfo.name}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <h2 style="color: #A4C639;">Nouveau Devis Généré</h2>
          <p>Un nouveau devis a été créé sur le site.</p>
          
          <h3 style="border-bottom: 2px solid #A4C639; padding-bottom: 5px;">Informations Client</h3>
          <p><strong>Nom:</strong> ${quoteData.clientInfo.name}</p>
          <p><strong>Email:</strong> ${quoteData.clientInfo.email}</p>
          <p><strong>Téléphone:</strong> ${quoteData.clientInfo.phone}</p>
          <p><strong>Message:</strong> ${quoteData.clientInfo.message || "Aucun message"}</p>
          
          <h3 style="border-bottom: 2px solid #A4C639; padding-bottom: 5px;">Détails du Projet</h3>
          <p><strong>Type de projet:</strong> ${quoteData.projectType}</p>
          <p><strong>Surface:</strong> ${quoteData.surface} m²</p>
          <p><strong>Complexité:</strong> ${quoteData.complexity}</p>
          <p><strong>Options:</strong> ${quoteData.selectedOptions.join(", ") || "Aucune"}</p>
          <p><strong>Prix Estimé:</strong> ${quoteData.totalPrice.toLocaleString()} Ar</p>
          
          <p style="margin-top: 30px; font-size: 12px; color: #888;">Ceci est un message automatique envoyé depuis votre site web.</p>
        </div>
      `,
    };

    try {
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn("SMTP credentials not configured. Skipping email send.");
        return res.status(200).json({ message: "Devis enregistré mais email non configuré" });
      }
      
      await transporter.sendMail(mailOptions);
      res.status(200).json({ message: "Email envoyé avec succès" });
    } catch (error) {
      console.error("Erreur lors de l'envoi de l'email:", error);
      res.status(500).json({ error: "Erreur lors de l'envoi de l'email" });
    }
  });

  // WhatsApp sending route for quotes
  app.post("/api/send-quote-whatsapp", async (req, res) => {
    const { quoteData } = req.body;
    
    if (!quoteData) {
      return res.status(400).json({ error: "Données du devis manquantes" });
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    let fromNumber = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886";
    if (!fromNumber.startsWith("whatsapp:")) {
      fromNumber = `whatsapp:${fromNumber}`;
    }
    let toNumber = "whatsapp:+261340499999";

    if (!accountSid || !authToken) {
      console.warn("Twilio credentials not configured. Skipping WhatsApp send.");
      return res.status(200).json({ message: "Devis enregistré mais WhatsApp non configuré" });
    }

    const client = twilio(accountSid, authToken);

    const message = `
*Nouveau Devis Généré*
----------------------
*Client:* ${quoteData.clientInfo.name}
*Email:* ${quoteData.clientInfo.email}
*Téléphone:* ${quoteData.clientInfo.phone}
*Projet:* ${quoteData.projectType}
*Surface:* ${quoteData.surface} m²
*Complexité:* ${quoteData.complexity}
*Prix Estimé:* ${quoteData.totalPrice.toLocaleString()} Ar
----------------------
_Envoyé depuis MadaDesigner_
    `.trim();

    try {
      await client.messages.create({
        body: message,
        from: fromNumber,
        to: toNumber,
      });
      res.status(200).json({ message: "WhatsApp envoyé avec succès" });
    } catch (error) {
      console.error("Erreur lors de l'envoi du message WhatsApp:", error);
      res.status(500).json({ error: "Erreur lors de l'envoi du message WhatsApp" });
    }
  });

  // WhatsApp sending route for chat messages
  app.post("/api/send-chat-whatsapp", async (req, res) => {
    const { message, history } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message manquant" });
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    let fromNumber = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886";
    if (!fromNumber.startsWith("whatsapp:")) {
      fromNumber = `whatsapp:${fromNumber}`;
    }
    let toNumber = "whatsapp:+261340499999";

    if (!accountSid || !authToken) {
      console.warn("Twilio credentials not configured. Skipping WhatsApp send.");
      return res.status(200).json({ message: "Message enregistré mais WhatsApp non configuré" });
    }

    const client = twilio(accountSid, authToken);

    const text = `
*Nouveau Message Chatbot*
----------------------
*Message:* ${message}
----------------------
_Envoyé depuis MadaDesigner_
    `.trim();

    try {
      await client.messages.create({
        body: text,
        from: fromNumber,
        to: toNumber,
      });
      res.status(200).json({ message: "WhatsApp envoyé avec succès" });
    } catch (error) {
      console.error("Erreur lors de l'envoi du message WhatsApp:", error);
      res.status(500).json({ error: "Erreur lors de l'envoi du message WhatsApp" });
    }
  });

  // Example API for leads
  app.post("/api/leads", (req, res) => {
    const lead = req.body;
    console.log("New lead received:", lead);
    res.status(201).json({ message: "Lead received successfully", id: Date.now() });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
