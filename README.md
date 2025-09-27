# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:


## Join the community

Join our community of developers creating universal apps.



### Twilio Verify (OTP) configuration

This app uses Twilio Verify for OTP. For development, the sample screen makes direct requests to Twilio. Do not ship credentials in a production app—move them to a backend service.

Requirements:

- Twilio Account SID and Auth Token
- Verify Service SID (SERVICE_SID)
- Trial accounts can only send SMS to verified recipient numbers. Verify numbers in the Twilio console or upgrade the account.

Development only (in-app):

- The `app/register.jsx` file currently holds temporary config values under `TWILIO_CONFIG`. The code sends a form-encoded body to:
   - POST https://verify.twilio.com/v2/Services/{SERVICE_SID}/Verifications with `To` and `Channel`
   - POST https://verify.twilio.com/v2/Services/{SERVICE_SID}/VerificationCheck with `To` and `Code`

Production (recommended):

1. Create a tiny backend that exposes:
    - POST `/otp/send` { to, channel }
    - POST `/otp/verify` { to, code }
2. The backend calls Twilio using server-side secrets (ACCOUNT_SID, AUTH_TOKEN, SERVICE_SID).
3. Update the app to call your backend instead of Twilio directly.

Notes:

- Twilio requires the `To` parameter to be in E.164 format (e.g., +919876543210). The app normalizes 10‑digit Indian numbers to +91.
- If you see an error about missing `To` or `Channel`, ensure the body is sent as `application/x-www-form-urlencoded` and includes both fields.
