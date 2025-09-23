import 'dotenv/config';

export default {
  expo: {
    name: "YourAppName",
    slug: "your-app-slug",
    android: {
      package: "com.rakshasutra.app" // <-- your unique package name
    },
    extra: {
      API_BASE_URL: process.env.API_BASE_URL,
      AUTH_SECRET: process.env.AUTH_SECRET,
      eas: {
        projectId: "6f5c8fc5-ebfc-446c-bb1d-130c154b38d7"
      }
    }
  }
};
