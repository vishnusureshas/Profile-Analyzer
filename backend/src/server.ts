import { networkInterfaces } from "node:os";
import app from "./app";
import { env } from "./config/env";

function getLanAddresses(): string[] {
  const addresses: string[] = [];

  for (const interfaces of Object.values(networkInterfaces())) {
    for (const network of interfaces ?? []) {
      if (network.family === "IPv4" && !network.internal) {
        addresses.push(network.address);
      }
    }
  }

  return addresses;
}

const server = app.listen(env.port, env.host, () => {
  console.log(`DatePe photo analyzer backend listening on ${env.host}:${env.port}`);
  console.log(`Vision provider: ${env.vision.provider}`);

  if (env.vision.provider === "mock") {
    console.log(
      "Mock provider is active. Set VISION_PROVIDER=openai and VISION_API_KEY for real vision analysis."
    );
  }

  if (env.host === "0.0.0.0") {
    const lanAddresses = getLanAddresses();
    if (lanAddresses.length > 0) {
      console.log("Reachable on your LAN at:");
      for (const address of lanAddresses) {
        console.log(`  http://${address}:${env.port}`);
      }
      console.log(
        "Use one of these URLs as the API base URL in the Expo app when testing on a physical device."
      );
    }
  }
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${env.port} is already in use. Stop the other process or set PORT to a different value.`
    );
  } else {
    console.error("Server failed to start:", error);
  }
  process.exit(1);
});

function shutdown(signal: string): void {
  console.log(`${signal} received, shutting down.`);
  server.close(() => {
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
