import sql from "../configs/db.js";

export const getUserCreations = async (req, res) => {
  try {
    const { userId } = req;
    const creations = await sql`SELECT * FROM creations WHERE user_id = ${userId} ORDER BY created_at DESC`;
    res.json({ success: true, creations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublishedCreations = async (req, res) => {
  try {
    const creations = await sql`SELECT * FROM creations WHERE publish = true ORDER BY created_at DESC`;
    res.json({ success: true, creations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleLikeCreation = async (req, res) => {
  try {
    const { userId } = req;
    const { id } = req.body;
    const [creation] = await sql`SELECT * FROM creations WHERE id = ${id}`;
    if (!creation) return res.status(404).json({ success: false, message: "Creation not found" });

    const currentLikes = creation.likes || [];
    const userIdStr = userId.toString();
    const updatedLikes = currentLikes.includes(userIdStr) ? currentLikes.filter(u => u !== userIdStr) : [...currentLikes, userIdStr];
    const message = currentLikes.includes(userIdStr) ? "Creation Unliked" : "Creation Liked";

    await sql`UPDATE creations SET likes = ${updatedLikes}::text[] WHERE id = ${id}`;

    res.json({ success: true, message });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
