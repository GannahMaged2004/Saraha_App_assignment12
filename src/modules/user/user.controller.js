import {
  buildCurrentProfile,
  getUserProfileVisitCount,
  removeProfilePictureFromUser,
  saveCoverPictures,
  saveProfilePicture,
  visitUserProfile,
} from "./user.service.js";

const buildErrorPayload = (error) => ({
  message: error.message,
  ...(error.details || {}),
});

export const getProfile = async (req, res, next) => {
  try {
    res.json({ user: buildCurrentProfile(req.user) });
  } catch (err) {
    next(err);
  }
};

export const uploadCoverPictures = async (req, res, next) => {
  try {
    const coverPictures = await saveCoverPictures(req.user, req.files);

    return res.status(200).json({
      message: "Cover picture uploaded successfully",
      coverPictures,
    });
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json(buildErrorPayload(err));
    }
    next(err);
  }
};

export const uploadProfilePicture = async (req, res, next) => {
  try {
    const result = await saveProfilePicture(req.user, req.file);

    return res.status(200).json({
      message: "Profile picture uploaded successfully",
      ...result,
    });
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

export const removeProfilePicture = async (req, res, next) => {
  try {
    await removeProfilePictureFromUser(req.user);

    return res.status(200).json({
      message: "Profile picture deleted successfully",
    });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ message: err.message });
    }
    next(err);
  }
};

export const visitProfile = async (req, res, next) => {
  try {
    const user = await visitUserProfile(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "Profile",
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const getProfileVisitCount = async (req, res, next) => {
  try {
    const user = await getUserProfileVisitCount(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      profileVisitCount: user.profileVisitCount,
    });
  } catch (err) {
    next(err);
  }
};

