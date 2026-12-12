import dotenv from "dotenv";
import { createApp } from "./app";

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

const app = createApp();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});