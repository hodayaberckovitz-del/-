# WhatsApp Project Manager Bot

בוט וואטסאפ לניהול עבודות ופרויקטים באמצעות Twilio.

## תכונות

- **תפריט ראשי** - ניווט קל בין כל הפונקציות
- **חיפוש עבודות** - לפי קטגוריה, תקציב או מילת מפתח
- **הגשת הצעות** - תהליך מונחה להגשת הצעת מחיר
- **עדכון סטטוס** - עדכון התקדמות פרויקטים ואבני דרך
- **דוחות ויעדים** - יעדים חודשיים, סיכום פרויקטים וסטטיסטיקות

## התקנה

```bash
npm install
cp .env.example .env
# Edit .env with your Twilio credentials
npm start
```

## הגדרת Twilio

1. צור חשבון ב-[Twilio](https://www.twilio.com/)
2. הפעל את Twilio Sandbox for WhatsApp
3. הגדר את ה-Webhook URL ל: `https://your-domain.com/webhook`
4. העתק את ה-Account SID ו-Auth Token לקובץ `.env`

## שימוש

שלח הודעה כלשהי למספר ה-WhatsApp של Twilio כדי לקבל את התפריט הראשי.
שלח `0` בכל שלב לחזרה לתפריט הראשי.
