const configFactory = require("../webpack/webpack.config");
const webpack = require("webpack");
const fs = require("fs");

const config = configFactory("development");
const compiler = webpack(config);

function dev(){
	return new Promise((resolve) => {
		const dirExists = fs.existsSync(".ssh");
		if(!dirExists){
			fs.mkdirSync(".ssh");
		}
		fs.writeFileSync(".ssh/certKey","secret");
		process.env["NODE_ENV"] = "development";
		console.log(`15:${process.env["NODE_ENV"]}`);
		compiler.run((err,stat)=>{
			if(err){
				throw err;
			}
			else{
				resolve(stat);
			}
		});
	})
}

(async function(){
	try {
		const stat = await dev();
		console.log(`Build end at:\n${(new Date(stat.endTime)).toString()}`);
	}
	catch (e) {
		console.error(e);
	}
})()
