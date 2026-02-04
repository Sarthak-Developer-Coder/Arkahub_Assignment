const { spawn } = require("child_process");
const net = require("net");

const ROOT = process.cwd();

function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);

    socket
      .once("connect", () => {
        socket.destroy();
        resolve(true);
      })
      .once("timeout", () => {
        socket.destroy();
        resolve(false);
      })
      .once("error", () => {
        resolve(false);
      })
      .connect(port, host);
  });
}

function run(cmd, args, opts) {
  return spawn(cmd, args, { stdio: "inherit", shell: true, ...opts });
}

async function main() {
  const portInUse = await isPortOpen(3000);

  let mockProc = null;
  if (!portInUse) {
    console.log("Starting mock server (port 3000)...");
    mockProc = run("npm", ["--prefix", "mock-api", "start"], { cwd: ROOT });

    // Give the server a moment to bind.
    await new Promise((r) => setTimeout(r, 800));
  } else {
    console.log(
      "Port 3000 is already in use; assuming mock server is running.",
    );
  }

  console.log("Running client...");
  const clientProc = run("npm", ["--prefix", "energygrid-client", "start"], {
    cwd: ROOT,
  });

  clientProc.on("exit", (code) => {
    if (mockProc) {
      mockProc.kill("SIGINT");
    }
    process.exit(code ?? 0);
  });

  const shutdown = () => {
    if (clientProc) clientProc.kill("SIGINT");
    if (mockProc) mockProc.kill("SIGINT");
    process.exit(130);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
