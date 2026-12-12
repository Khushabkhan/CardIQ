/** Today's date in India (YYYY-MM-DD), from the real clock. */
export const todayIST = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
