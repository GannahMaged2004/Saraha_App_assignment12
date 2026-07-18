import multer from "multer";
import { mkdirSync } from "node:fs";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    mkdirSync("uploads", { recursive: true });
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, 
});
