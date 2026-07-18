import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../user/user.model.js";
import { sendOTPEmail } from "../../services/email.service.js";
import { generateOTP } from "../../services/otp.service.js";
import { SALT_ROUND } from "../../config/config.service.js";

const OTP_EXPIRES_IN_MS = 5 * 60 * 1000;

const createHttpError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const createOtpData = async () => {
  const otp = generateOTP();
  const hashedOtp = await bcrypt.hash(otp, SALT_ROUND);

  return {
    otp,
    hashedOtp,
    otpExpiresAt: new Date(Date.now() + OTP_EXPIRES_IN_MS),
  };
};

const issueToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw createHttpError("JWT_SECRET is not defined", 500);
  }

  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

export const signup = async (payload) => {
  const { firstName, lastName, email, password } = payload;

  if (!email || !password) {
    throw createHttpError("Email and password are required", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  const { otp, hashedOtp, otpExpiresAt } = await createOtpData();
  const hashedPassword = await bcrypt.hash(password, SALT_ROUND);

  if (existingUser && existingUser.isVerified) {
    throw createHttpError("Email already exists", 409);
  }

  if (existingUser && !existingUser.isVerified) {
    existingUser.firstName = firstName ?? existingUser.firstName;
    existingUser.lastName = lastName ?? existingUser.lastName;
    existingUser.password = hashedPassword;
    existingUser.otp = hashedOtp;
    existingUser.otpExpiresAt = otpExpiresAt;
    await existingUser.save();
  } else {
    await User.create({
      firstName,
      lastName,
      email: normalizedEmail,
      password: hashedPassword,
      otp: hashedOtp,
      otpExpiresAt,
      isVerified: false,
    });
  }

  await sendOTPEmail(normalizedEmail, otp);

  return { message: "Check your email for OTP" };
};

export const verifyOtp = async (payload) => {
  const { email, otp } = payload;

  if (!email || !otp) {
    throw createHttpError("Email and OTP are required", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw createHttpError("User not found", 404);
  }

  if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw createHttpError("OTP expired", 400);
  }

  const valid = user.otp ? await bcrypt.compare(otp, user.otp) : false;

  if (!valid) {
    throw createHttpError("Invalid OTP", 400);
  }

  user.isVerified = true;
  user.otp = null;
  user.otpExpiresAt = null;

  await user.save();

  return { message: "Account verified" };
};

export const login = async (payload) => {
  const { email, password } = payload;

  if (!email || !password) {
    throw createHttpError("Email and password are required", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw createHttpError("Invalid credentials", 401);
  }

  if (!user.isVerified) {
    throw createHttpError("Please verify your account first", 401);
  }

  if (!user.password) {
    throw createHttpError("Use Google login for this account", 400);
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw createHttpError("Invalid credentials", 401);
  }

  return { token: issueToken(user) };
};
