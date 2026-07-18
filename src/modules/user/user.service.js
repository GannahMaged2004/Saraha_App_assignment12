import fs from "node:fs/promises";
import path from "node:path";
import User from "./user.model.js";

const formatFilePath = (filePath) => filePath.replace(/\\/g, "/");

export const normalizeUploadedFile = (file) => formatFilePath(file.path);

export const getUploadedFiles = (files) => {
  if (!files) {
    return [];
  }

  return Array.isArray(files) ? files : Object.values(files).flat();
};

export const deleteImageFromDisk = async (imagePath) => {
  if (!imagePath) {
    return;
  }

  const normalizedPath = imagePath.replace(/^\/+/, "");

  try {
    await fs.unlink(path.resolve(normalizedPath));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
};

export const buildCurrentProfile = (userDocument) => {
  const user = userDocument.toObject();

  if (user.role !== "admin") {
    delete user.profileVisitCount;
  }

  return user;
};

export const saveCoverPictures = async (userDocument, files) => {
  const uploadedFiles = getUploadedFiles(files);
  const currentPictures = userDocument.coverPictures || [];
  const nextPictures = [
    ...currentPictures,
    ...uploadedFiles.map((file) => normalizeUploadedFile(file)),
  ];

  if (nextPictures.length !== 2) {
    await Promise.all(uploadedFiles.map((file) => deleteImageFromDisk(file.path)));

    const error = new Error("Cover pictures total must equal 2");
    error.status = 400;
    error.details = {
      existingImages: currentPictures.length,
      uploadedImages: uploadedFiles.length,
    };
    throw error;
  }

  userDocument.coverPictures = nextPictures;
  await userDocument.save();

  return userDocument.coverPictures;
};

export const saveProfilePicture = async (userDocument, file) => {
  if (!file) {
    const error = new Error("Profile picture is required");
    error.status = 400;
    throw error;
  }

  const previousProfilePicture = userDocument.profilePicture;
  userDocument.gallery = userDocument.gallery || [];

  if (previousProfilePicture) {
    userDocument.gallery.push(previousProfilePicture);
  }

  userDocument.profilePicture = normalizeUploadedFile(file);
  await userDocument.save();

  return {
    profilePicture: userDocument.profilePicture,
    gallery: userDocument.gallery,
  };
};

export const removeProfilePictureFromUser = async (userDocument) => {
  if (!userDocument.profilePicture) {
    const error = new Error("Profile picture not found");
    error.status = 404;
    throw error;
  }

  await deleteImageFromDisk(userDocument.profilePicture);
  userDocument.profilePicture = null;
  await userDocument.save();
};

export const visitUserProfile = async (userId) => {
  return User.findByIdAndUpdate(
    userId,
    { $inc: { profileVisitCount: 1 } },
    { new: true }
  ).select("firstName lastName email profilePicture coverPictures gallery");
};

export const getUserProfileVisitCount = async (userId) => {
  return User.findById(userId).select("profileVisitCount");
};
