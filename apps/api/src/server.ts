import { createApp } from "./app";
import { config } from "./config";
try {
  process.loadEnvFile(".env");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT")
    throw new Error("Unable to load environment configuration");
}
try {
  const settings = config(process.env);
  const server = createApp(settings).listen(settings.port, "0.0.0.0", () =>
    console.info(
      JSON.stringify({ event: "server_ready", port: settings.port }),
    ),
  );
  for (const signal of ["SIGINT", "SIGTERM"] as const)
    process.once(signal, () => {
      const deadline = setTimeout(() => process.exit(1), 10000).unref();
      server.close((error) => {
        clearTimeout(deadline);
        process.exitCode = error ? 1 : 0;
      });
    });
} catch {
  console.error(JSON.stringify({ event: "invalid_configuration" }));
  process.exitCode = 1;
}
