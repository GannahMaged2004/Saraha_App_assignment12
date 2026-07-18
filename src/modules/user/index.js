import { Router } from "express";
import {
  getProfile,
  getProfileVisitCount,
  removeProfilePicture,
  uploadCoverPictures,
  uploadProfilePicture,
  visitProfile,
} from "./user.controller.js";
import { authMiddleware, authorize } from "../../middlewares/auth.middleware.js";
import { upload } from "../../middlewares/upload.middleware.js";

const router = Router();

router.get("/", (req, res) => {
  res.json({ message: "User route working" });
});

router.get("/profile", authMiddleware, getProfile);
router.get("/profile/:id/visits", authMiddleware, authorize("admin"), getProfileVisitCount);
router.get("/profile/:id", visitProfile);

router.post(
  "/cover-pictures",
  authMiddleware,
  upload.fields([
    { name: "coverPictures", maxCount: 2 },
    { name: "coverImages", maxCount: 2 },
    { name: "images", maxCount: 2 },
    { name: "image", maxCount: 2 },
  ]),
  uploadCoverPictures
);

router.post(
  "/profile-picture",
  authMiddleware,
  upload.single("image"),
  uploadProfilePicture
);

router.delete("/profile-picture", authMiddleware, removeProfilePicture);

router.get(
  "/admin",
  authMiddleware,
  authorize("admin"),
  (req, res) => {
    res.json({ message: "Welcome admin" });
  }
);

router.post("/upload", authMiddleware, upload.single("image"), (req, res) => {
  res.json({ file: req.file });
});

export default router;
