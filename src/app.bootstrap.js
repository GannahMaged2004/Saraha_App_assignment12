import express from "express";
import passport from "passport";
import { NODE_ENV, port } from "./config/config.service.js";
import { connectDB } from "./config/connection.db.js";
import authRoutes from "./modules/auth/index.js";
import userRoutes from "./modules/user/index.js";
import "./config/passport.js";

export default async function bootstrap() {
  const app = express();

  await connectDB();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(passport.initialize());
  app.use("/uploads", express.static("uploads"));

  app.get("/", (req, res) => {
    res.send("Hello World");
  });

  app.use("/auth", authRoutes);
  app.use("/user", userRoutes);

  app.use((req, res) => {
    res.status(404).json({ message: "Invalid application routing" });
  });

  app.use((error, req, res, next) => {
    const status = error.status || error.cause?.status || 500;

    res.status(status).json({
      error_message:
        status >= 500
          ? "something went wrong"
          : error.message || "something went wrong",
      stack: NODE_ENV === "development" ? error.stack : undefined,
    });
  });

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

