import multer from "multer";

const storage = multer.memoryStorage(); // store files in memory (RAM), not in uploads folder

export const upload = multer({ storage });
