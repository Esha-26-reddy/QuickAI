import { clerkClient } from "@clerk/express";

export const auth = async (req, res, next) => {
  try {
    const session = req.auth();

    if (!session || !session.userId) {
      console.error("Auth failed: no session or userId on req.auth");
      return res.status(401).json({ message: "Unauthorized: no valid token" });
    }

    const user = await clerkClient.users.getUser(session.userId);
    req.userId = user.id;

    const privateMeta = user.privateMetadata || {};
    const publicMeta = user.publicMetadata || {};

    const plan = privateMeta.plan || publicMeta.plan;
    const isPremiumMeta = privateMeta.isPremium === true;

    req.plan = plan === "premium" || isPremiumMeta ? "premium" : "free";
    req.free_usage = privateMeta.free_usage || 0;

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({ message: "Auth middleware error" });
  }
};
