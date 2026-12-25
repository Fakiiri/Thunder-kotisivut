import { QUIZ_BOOKING_URL } from "../../shared/publication-quiz";
import { registerGuideRoutes } from "../guides";
import { registerQuoteRoutes } from "../quote";
import { registerMagnetRoutes } from "../magnet";
import { registerSampleRoutes } from "../sample";
import { registerTallenneRoutes } from "../tallenne";
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
// OAuth and storage proxy removed — not needed outside Manus
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { configureOrderAutomation } from "../payments";
import { configureQuiz } from "../quiz";
import { configureCover } from "../cover";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  configureOrderAutomation(app);
  await configureQuiz(app);
  await configureCover(app);
  registerGuideRoutes(app);
  registerQuoteRoutes(app);
  registerMagnetRoutes(app);
  registerSampleRoutes(app);
  registerTallenneRoutes(app);
  app.get("/varaa-puhelu", (_req, res) => {
    res.redirect(302, QUIZ_BOOKING_URL);
  });
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // Serve the same complete application to visitors and crawlers. A bot-only
  // summary previously hid the actual content, assets and sitemap from crawlers.
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    const rendererURL = pathToFileURL(
      path.resolve(process.cwd(), "dist/ssr/entry-ssr.js")
    ).href;
    const { renderPage } = await import(rendererURL);
    serveStatic(app, undefined, renderPage);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
