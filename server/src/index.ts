import 'dotenv/config';
import { createApp } from './app';

// Starts the server on the port in .env (4000 by default).
const port = Number(process.env.PORT ?? 4000);
createApp().listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
