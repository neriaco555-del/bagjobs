export default {
  // שם הקבוצה למחיקת קישורים (Partial match - לא צריך את השם המלא)
  // אם ריק - ימחק קישורים בכל הקבוצות
  targetGroups: ["120363427294694589@g.us"],

  // אם true - ימחק הודעות מכל שולח. אם false - רק הודעות של מי שאינו מנהל
  deleteFromEveryone: true,

  // אם true - שומר את ה-QR בקובץ כדי שלא יצטרך לסרוק מחדש
  // مهم: אם אתה מפעיל את הבוט בשרת, שנה את זה ל-true
  saveAuthState: true,

  // לוג רמה (trace = הכי הרבה, silent = הכי פחות)
  logLevel: "warn"
};
