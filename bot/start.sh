#!/bin/bash
# עוצר את כל הבוטים הקיימים
pkill -f "node index" 2>/dev/null
sleep 2

# מפעיל בוט חדש
cd /home/cohen/dev/bagjobs/bot
node index.js
