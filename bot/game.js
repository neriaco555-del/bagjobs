const STATES = {
  IDLE: "idle",
  REGISTRATION: "registration",
  NIGHT: "night",
  DAY_VOTE: "day_vote",
  ENDED: "ended"
};

const REGISTRATION_TIME = 90;
const NIGHT_TIME = 120;
const DAY_VOTE_TIME = 60;
const MIN_PLAYERS = 3;
const MESSAGE_DELAY = 5000;

class Game {
  constructor(groupJid) {
    this.groupJid = groupJid;
    this.state = STATES.IDLE;
    this.players = [];
    this.assassin = null;
    this.votes = {};
    this.dead = [];
    this.registrationTimer = null;
    this.countdownInterval = null;
    this.nightTimer = null;
    this.dayTimer = null;
    this.nightChoice = null;
  }

  reset() {
    this.state = STATES.IDLE;
    this.players = [];
    this.assassin = null;
    this.votes = {};
    this.dead = [];
    this.nightChoice = null;
    if (this.registrationTimer) clearTimeout(this.registrationTimer);
    if (this.countdownInterval) clearInterval(this.countdownInterval);
    if (this.nightTimer) clearTimeout(this.nightTimer);
    if (this.dayTimer) clearTimeout(this.dayTimer);
  }

  async startRegistration(sock) {
    this.reset();
    this.state = STATES.REGISTRATION;
    this.players = [];

    await sock.sendMessage(this.groupJid, {
      text:
        "🪦 *משחר הרוצח* 🪦\n\n" +
        "🎭 *מה זה המשחק הזה?*\n\n" +
        "משחק של רוצח מול אזרחים.\n" +
        "אחד מהמשתתפים הוא *רוצח* שמחפש להרוג את כולם בלילה.\n" +
        "האזרחים צריכים לתפוס את הרוצח לפני שיחסל את כולם.\n\n" +
        "📋 *שלבי המשחק:*\n\n" +
        "1️⃣ *הרשמה* — 90 שניות להצטרף\n" +
        "2️⃣ *חלוקת תפקידים* — כל אחד מקבל תפקיד בפרטי\n" +
        "3️⃣ *לילה* — הרוצח בוחר קורבן בפרטי\n" +
        "4️⃣ *יום* — מתגלה מי נהרג, מצביעים מי להוציא להורג\n" +
        "5️⃣ חוזר ללילה... עד שנגמר המשחק\n\n" +
        "🎯 *תפקידים:*\n" +
        "• *רוצח* — שולח בפרטי: `!הרוג [שם]`\n" +
        "• *אזרחים* — מנסים לתפוס את הרוצח\n\n" +
        "🏆 *ניצחון:*\n" +
        "• *אזרחים* מנצחים אם תופסים את הרוצח\n" +
        "• *רוצח* מנצח אם נשאר מול אזרח אחד בלבד\n\n" +
        "⏳ *כדי להצטרף שלחו:* `!הצטרף`\n\n" +
        "משתתפים: 0/" + MIN_PLAYERS
    });

    let remaining = REGISTRATION_TIME;
    this.countdownInterval = setInterval(async () => {
      remaining -= 10;
      if (remaining <= 0) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
        return;
      }
      if (remaining % 30 === 0 || remaining <= 10) {
        await sock.sendMessage(this.groupJid, {
          text: `⏳ נותרו *${remaining}* שניות להרשמה\nמשתתפים: *${this.players.length}*`
        });
      }
    }, 10000);

    this.registrationTimer = setTimeout(async () => {
      if (this.countdownInterval) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
      }
      await this.endRegistration(sock);
    }, REGISTRATION_TIME * 1000);
  }

  async endRegistration(sock) {
    this.state = STATES.IDLE;
    if (this.registrationTimer) {
      clearTimeout(this.registrationTimer);
      this.registrationTimer = null;
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }

    if (this.players.length < MIN_PLAYERS) {
      await sock.sendMessage(this.groupJid, {
        text:
          "❌ ההרשמה הסתיימה!\n\n" +
          `רק *${this.players.length}* שחקנים נרשמו. ` +
          `צריך מינימום ${MIN_PLAYERS} כדי להתחיל.\n` +
          "הבוט מוחק את המשחק."
      });
      this.reset();
      return;
    }

    await this.distributeRoles(sock);
  }

  async distributeRoles(sock) {
    this.state = STATES.NIGHT;

    const shuffled = [...this.players].sort(() => Math.random() - 0.5);
    this.assassin = shuffled[0].jid;

    await new Promise((r) => setTimeout(r, MESSAGE_DELAY));
    await sock.sendMessage(this.groupJid, {
      text:
        "🎮 *ההרשמה הסתיימה!*\n\n" +
        `משתתפים (${this.players.length}):\n` +
        this.players.map((p) => "• " + p.name).join("\n") +
        "\n\n⏳ מחלק תפקידים..."
    });

    await new Promise((r) => setTimeout(r, MESSAGE_DELAY));

    for (const player of this.players) {
      const isAssassin = player.jid === this.assassin;
      const roleText = isAssassin
        ? "🎯 *אתה הרוצח!*\n\nתפקידך להרוג אזרחים בלילה.\nכדי להרוג, שלח לי בפרטי:\n*!הרוג [שם השחקן]*\n\nהזהר — אם האזרחים יתפסו אותך, אתה מפסיד!"
        : "🛡️ *אתה אזרח!*\n\nתפקידך לזהות את הרוצח.\nבלילה חכה לתוצאה.\nביום תוכל להצביע נגד חשוד.";

      try {
        await sock.sendMessage(player.jid, {
          text: "🪦 *התפקיד שלך*\n\n" + roleText
        });
      } catch (e) {
        console.log(`שגיאה בשליחת הודעה פרטית ל-${player.name}: ${e.message}`);
      }
    }

    await sock.sendMessage(this.groupJid, {
      text: "🌙 *הלילה יורד...*\n\nה рוצח בוחר את הקורבן שלו.\nהאזרחים — חכו לבוקר."
    });

    await this.startNight(sock);
  }

  async startNight(sock) {
    this.state = STATES.NIGHT;
    this.nightChoice = null;

    this.nightTimer = setTimeout(async () => {
      if (this.state !== STATES.NIGHT) return;

      if (!this.nightChoice) {
        await sock.sendMessage(this.groupJid, {
          text: "🌅 *היום עולה!*\n\nהרוצח לא בחר אף אחד הלילה — כולם שרדו!"
        });
      } else {
        const victim = this.players.find((p) => p.jid === this.nightChoice);
        if (victim) {
          this.dead.push(victim.jid);
          this.players = this.players.filter((p) => p.jid !== victim.jid);

          await new Promise((r) => setTimeout(r, MESSAGE_DELAY));
          await sock.sendMessage(this.groupJid, {
            text:
              "🌅 *היום עולה!*\n\n" +
              `💀 *${victim.name}* נמצא מת!\n\n` +
              `שחקנים חיים: ${this.players.length}`
          });
        }
      }

      const win = this.checkWin();
      if (win) {
        await this.endGame(sock, win);
        return;
      }

      await new Promise((r) => setTimeout(r, MESSAGE_DELAY));
      await this.startDayVote(sock);
    }, NIGHT_TIME * 1000);
  }

  async handleAssassinKill(sock, killerJid, targetName) {
    if (this.state !== STATES.NIGHT) return false;
    if (killerJid !== this.assassin) return false;

    const target = this.players.find(
      (p) => p.name === targetName && p.jid !== this.assassin
    );
    if (!target) return false;

    this.nightChoice = target.jid;
    await sock.sendMessage(killerJid, {
      text: `✅ בחרת להרוג את *${target.name}*\n\n⏳ ממתין לבוקר...`
    });
    return true;
  }

  async startDayVote(sock) {
    this.state = STATES.DAY_VOTE;
    this.votes = {};

    const aliveNames = this.players.map((p) => "• " + p.name).join("\n");

    await sock.sendMessage(this.groupJid, {
      text:
        "☀️ *יום חדש!*\n\n" +
        "שחקנים בחיים:\n" + aliveNames + "\n\n" +
        "הצביעו: *!הצבעה [שם השחקן]*\n" +
        `⏰ ${DAY_VOTE_TIME} שניות להצבעה!`
    });

    this.dayTimer = setTimeout(async () => {
      if (this.state !== STATES.DAY_VOTE) return;
      await this.finishDayVote(sock);
    }, DAY_VOTE_TIME * 1000);
  }

  async handleVote(sock, voterJid, targetName) {
    if (this.state !== STATES.DAY_VOTE) return false;

    const voter = this.players.find((p) => p.jid === voterJid);
    if (!voter) return false;

    const target = this.players.find((p) => p.name === targetName);
    if (!target) return false;

    this.votes[voterJid] = target.jid;

    await sock.sendMessage(this.groupJid, {
      text: `🗳️ *${voter.name}* הצביע!`
    });
    return true;
  }

  async finishDayVote(sock) {
    if (this.state !== STATES.DAY_VOTE) return;
    this.state = STATES.IDLE;

    if (this.dayTimer) {
      clearTimeout(this.dayTimer);
      this.dayTimer = null;
    }

    const voteCounts = {};
    for (const [, target] of Object.entries(this.votes)) {
      voteCounts[target] = (voteCounts[target] || 0) + 1;
    }

    const sorted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1]);

    if (sorted.length === 0) {
      await sock.sendMessage(this.groupJid, {
        text: "☀️ *סיום ההצבעה*\n\nאף אחד לא הצביע! אף אחד לא הוצא להורג."
      });
    } else {
      const [topTarget, topCount] = sorted[0];
      const targetPlayer = this.players.find((p) => p.jid === topTarget);

      await new Promise((r) => setTimeout(r, MESSAGE_DELAY));

      const isTie = sorted.length > 1 && sorted[1][1] === topCount;

      if (isTie) {
        await sock.sendMessage(this.groupJid, {
          text: "☀️ *סיום ההצבעה*\n\nתיקו! אף אחד לא הוצא להורג."
        });
      } else {
        await sock.sendMessage(this.groupJid, {
          text:
            "☀️ *סיום ההצבעה*\n\n" +
            `${targetPlayer.name} קיבל *${topCount}* קולות — מוצא להורג!`
        });

        this.dead.push(targetPlayer.jid);
        this.players = this.players.filter((p) => p.jid !== targetPlayer.jid);
      }
    }

    await new Promise((r) => setTimeout(r, MESSAGE_DELAY));

    const win = this.checkWin();
    if (win) {
      await this.endGame(sock, win);
      return;
    }

    await sock.sendMessage(this.groupJid, {
      text: "🌙 *הלילה שוב יורד...*\n\nהרוצח בוחר את הקורבן הבא."
    });

    await this.startNight(sock);
  }

  checkWin() {
    const alive = this.players;
    const aliveCitizens = alive.filter((p) => p.jid !== this.assassin);
    const assassinAlive = alive.some((p) => p.jid === this.assassin);

    if (!assassinAlive) return "citizens";
    if (aliveCitizens.length === 0) return "assassin";
    if (aliveCitizens.length === 1 && assassinAlive) return "assassin";
    return null;
  }

  async endGame(sock, result) {
    this.state = STATES.ENDED;

    if (this.dayTimer) clearTimeout(this.dayTimer);
    if (this.nightTimer) clearTimeout(this.nightTimer);

    const assassinPlayer = this.players.find((p) => p.jid === this.assassin);
    const assassinName = assassinPlayer ? assassinPlayer.name : "?";

    if (result === "assassin") {
      await sock.sendMessage(this.groupJid, {
        text:
          "🏆 *הסתיים!*\n\n" +
          "🎭 *ה рוצח מנצח!*\n\n" +
          `${assassinName} היה הרוצח.\n` +
          "האזרחים לא הצליחו לתפוס אותו.\n\n" +
          "המשחק נגמר!"
      });
    } else if (result === "citizens") {
      await sock.sendMessage(this.groupJid, {
        text:
          "🏆 *הסתיים!*\n\n" +
          "🛡️ *האזרחים מנצחים!*\n\n" +
          `${assassinName} היה הרוצח — נתפס!\n\n` +
          "המשחק נגמר!"
      });
    }

    this.reset();
  }
}

const games = {};

function getGame(groupJid) {
  if (!games[groupJid]) {
    games[groupJid] = new Game(groupJid);
  }
  return games[groupJid];
}

function removeGame(groupJid) {
  if (games[groupJid]) {
    games[groupJid].reset();
    delete games[groupJid];
  }
}

function findGameByAssassin(killerJid) {
  for (const [jid, game] of Object.entries(games)) {
    if (game.state === STATES.NIGHT && game.assassin === killerJid) {
      return game;
    }
  }
  return null;
}

export { Game, STATES, getGame, removeGame, findGameByAssassin, MESSAGE_DELAY };
