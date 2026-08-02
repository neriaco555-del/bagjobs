import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore
} from "@whiskeysockets/baileys";
import pino from "pino";
import { Boom } from "@hapi/boom";
import qrcode from "qrcode-terminal";
import config from "./config.js";
import { getGame, STATES, findGameByAssassin } from "./game.js";

const logger = pino({ level: config.logLevel });

const URL_REGEX = /https?:\/\/[^\s]+|www\.[^\s]+|[\w-]+\.(com|co\.il|org|net|info|io|dev|app|me|tv|gg|xyz|online|site|tech|fun|click|link)[^\s]*/gi;
const INVISIBLE_RE = /[\u200B\u200C\u200D\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

function getMessageText(msg) {
  const message = msg.message;
  if (!message) return null;
  let text = null;
  if (message.conversation) text = message.conversation;
  else if (message.extendedTextMessage?.text) text = message.extendedTextMessage.text;
  else if (message.imageMessage?.caption) text = message.imageMessage.caption;
  else if (message.videoMessage?.caption) text = message.videoMessage.caption;
  else if (message.documentMessage?.caption) text = message.documentMessage.caption;
  if (text) text = text.replace(INVISIBLE_RE, "");
  return text;
}

async function isTargetGroup(groupJid, sock) {
  if (!config.targetGroups || config.targetGroups.length === 0) return true;
  for (const target of config.targetGroups) {
    if (groupJid.includes(target)) return true;
  }
  try {
    const groupMeta = await sock.groupMetadata(groupJid);
    const groupName = groupMeta?.subject?.toLowerCase() || "";
    for (const target of config.targetGroups) {
      if (groupName.includes(target.toLowerCase())) return true;
    }
  } catch {}
  return false;
}

async function startBot() {
  console.log("מפעיל בוט...");

  const { state, saveCreds } = await useMultiFileAuthState("auth_info");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    logger,
    browser: ["WhatsApp Bot", "Safari", "3.0"],
    generateHighQualityLinkPreview: false
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log("\n=================================");
      console.log("סרוק את קוד ה-QR עם הוואטסאפ:");
      console.log("=================================\n");
      qrcode.generate(qr, { small: true }, (code) => {
        console.log(code);
      });
    }

    if (connection === "close") {
      const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;
      console.log(`הconnection נסגר. סיבה: ${reason}`);
      if (reason !== DisconnectReason.loggedOut) {
        console.log("מתחבר מחדש...");
        setTimeout(startBot, 3000);
      } else {
        console.log("מנותק. סרוק את הקוד מחדש.");
        process.exit(0);
      }
    }

    if (connection === "open") {
      console.log("הבוט מחובר לוואטסאפ!");
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;

    for (const msg of messages) {
      if (msg.key.fromMe) continue;

      const messageText = getMessageText(msg);
      const senderJid = msg.key.participant || msg.key.remoteJid;
      const isGroup = msg.key.remoteJid.endsWith("@g.us");

      console.log(`[MSG] from=${senderJid} group=${isGroup} text=[${messageText}]`);

      // === צ'אט פרטי — "!הрог" ===
      if (!isGroup) {
        if (messageText && messageText.trim().startsWith("!הרוג ")) {
          const killerJid = msg.key.remoteJid;
          const targetName = messageText.trim().slice(5).trim();
          console.log(`[ PRIVATE ] "!הרוג" מ-${killerJid}: ${targetName}`);

          const game = findGameByAssassin(killerJid);
          if (game) {
            const success = await game.handleAssassinKill(sock, killerJid, targetName);
            if (!success) {
              await sock.sendMessage(killerJid, {
                text: "❌ לא נמצא שחקן כזה. ודא שהשם נכון ושהוא עדיין בחיים."
              });
            }
          } else {
            await sock.sendMessage(killerJid, {
              text: "❌ אין משחק פעיל או שאתה לא הרוצח."
            });
          }
        }
        continue;
      }

      // === הודעות בקבוצה ===
      const groupJid = msg.key.remoteJid;
      const trimmed = messageText ? messageText.trim() : "";

      console.log(`[GROUP ${groupJid}] ${senderJid}: [${trimmed}]`);

      try {
        const game = getGame(groupJid);

        if (trimmed === "רוצח" && game.state === STATES.IDLE) {
          console.log(`[ GAME ] מתחיל משחק בקבוצה ${groupJid}`);
          await game.startRegistration(sock);
          continue;
        }

        if (trimmed === "!הצטרף" && game.state === STATES.REGISTRATION) {
          if (game.players.find((p) => p.jid === senderJid)) {
            await sock.sendMessage(groupJid, { text: "⚠️ אתה כבר במשחק!" });
            continue;
          }
          let playerName = senderJid.split("@")[0];
          try {
            const groupMeta = await sock.groupMetadata(groupJid);
            const participant = groupMeta.participants.find((p) => p.id === senderJid);
            if (participant?.name) playerName = participant.name;
          } catch {}
          game.players.push({ jid: senderJid, name: playerName });
          await sock.sendMessage(groupJid, {
            text: `✅ *${playerName}* הצטרף!\nמשתתפים: *${game.players.length}*`
          });
          continue;
        }

        if (trimmed.startsWith("!הצבעה ") && game.state === STATES.DAY_VOTE) {
          const targetName = trimmed.replace("!הצבעה ", "").trim();
          await game.handleVote(sock, senderJid, targetName);
          continue;
        }
      } catch (err) {
        console.error(`[ ERROR ] משחק:`, err.message);
      }

      // === מחיקת קישורים ===
      if (!messageText) continue;
      URL_REGEX.lastIndex = 0;
      if (!URL_REGEX.test(messageText)) continue;
      if (!(await isTargetGroup(groupJid, sock))) continue;

      if (!config.deleteFromEveryone) {
        const groupMeta = await sock.groupMetadata(groupJid);
        const isAdmin = groupMeta.participants.find(
          (p) => p.id === senderJid && (p.admin === "admin" || p.admin === "superadmin")
        );
        if (isAdmin) continue;
      }

      try {
        await sock.sendMessage(groupJid, { delete: msg.key });
        await sock.sendMessage(groupJid, { text: "אסור לשלוח קישורים בקבוצה זו" });
      } catch (err) {
        console.error(`[ ERROR ] מחיקה:`, err.message);
      }
    }
  });
}

startBot().catch((err) => {
  console.error("שגיאה בהפעלת הבוט:", err);
  process.exit(1);
});
