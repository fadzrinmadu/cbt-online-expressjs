import app from "./app";
import { env } from "./config/env";

app.listen(env.port, () => {
  console.log(`CBT Online server running at http://localhost:${env.port}`);
});
