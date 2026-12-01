// Tests always use their own database so local data is never touched.
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST ?? "mongodb://127.0.0.1:27017/trader_test";
