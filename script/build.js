const configFactory = require("../webpack/webpack.config");
const webpack = require("webpack");
const fs = require("fs");
const crypto = require("crypto");

const config = configFactory("production");

function build(){
	const compile = webpack(config);
	return new Promise((resolve) => {
		const hmacKey = crypto.generateKeySync("hmac",{length:2048});
		const dirExists = fs.existsSync(".ssh");
		console.log("Check ..ssh exists state.");
		if(!dirExists){
			console.log("Making ..ssh directory");
			fs.mkdirSync("..ssh");
		}
		console.log("Writing .ssh/certKey");
		fs.writeFileSync(".ssh/certKey",hmacKey.export().toString("hex"));
		console.log("Running building...");
		process.env.NODE_ENV = "product";
		compile.run((err,stat)=>{
			if(!err){
				console.log("Build success!")
				resolve(stat);
			}
			else {
				throw err;
			}
		});
	});
}

(async function(){
	try{
		const stat = await build();
		console.log(`Build end at:\n${(new Date(stat.endTime)).toString()}`);
		console.log(`\n\nEnjoy It's work!`)
	}
	catch (e){
		console.log(e);
	}
})();
