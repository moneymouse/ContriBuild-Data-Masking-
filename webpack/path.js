const fs = require("fs");
const path = require("path");

const appDirectory = fs.realpathSync(process.cwd());
const resolvePath = relativePath => path.resolve(appDirectory,relativePath);

module.exports = {
	entryPath: resolvePath("src/index.ts"),
	outDir: resolvePath("build"),
	scriptDir: resolvePath("script"),
	asyncPath:resolvePath("src/script/database/async.ts"),
	listenerEntry: resolvePath("src/SUB/ChainListener/main.ts"),
	botEntry: resolvePath("src/bot/app/index.ts")
}