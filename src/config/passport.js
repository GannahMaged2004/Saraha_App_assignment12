import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../modules/user/user.model.js";

const callbackURL =
  process.env.GOOGLE_CALLBACK_URL ||
  `http://localhost:${process.env.PORT || 3000}/auth/google/callback`;

const hasGoogleOAuthConfig =
  Boolean(process.env.GOOGLE_CLIENT_ID) &&
  Boolean(process.env.GOOGLE_CLIENT_SECRET);

if (hasGoogleOAuthConfig) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL,
      },
      async (accessToken, refreshToken, profile, done) => {
        const email = profile.emails?.[0]?.value;

        if (!email) {
          return done(new Error("Google account email is required"));
        }

        let user = await User.findOne({ email });

        if (!user) {
          user = await User.create({
            email,
            firstName: profile.name.givenName,
            lastName: profile.name.familyName,
            isVerified: true,
            googleId: profile.id,
          });
        }

        return done(null, user);
      }
    )
  );
}

export default passport;
