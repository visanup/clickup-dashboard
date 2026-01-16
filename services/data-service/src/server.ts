import app from "./app";
import { env } from "./config/env";

app.listen(env.port, () => {
  console.log(`Data service listening on ${env.port}`);
});
