import { Router } from "express";
import { User } from "../models";

// GET /api/me: the signed-in person's own profile. The web app calls it right
// after sign-in to know who you are and which home screen to show.
export const meRouter = Router();

meRouter.get("/", async (req, res) => {
  const user = req.user!;
  await User.updateOne({ _id: user.id }, { $set: { lastSignInAt: new Date() } });
  res.json({ id: user.id, fullName: user.fullName, email: user.email, role: user.role });
});
