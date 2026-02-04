const { spawn } = require("child_process");

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { stdio: "inherit", shell: true });
    proc.on("error", reject);
    proc.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with code ${code}`));
    });
  });
}

async function main() {
  console.log("Installing mock-api dependencies...");
  await run("npm", ["--prefix", "mock-api", "install"]);

  console.log("Installing energygrid-client dependencies...");
  await run("npm", ["--prefix", "energygrid-client", "install"]);

  console.log("All dependencies installed.");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
