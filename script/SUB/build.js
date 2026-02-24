const configFactory = require("../../webpack/SUB/webpack.config");
const webpack = require("webpack");

function build(){
	const argv = process.argv.slice(2);

	// 从命令行参数中确定打包的APP名称，默认listener
	const config = configFactory(argv[0]||"listener");

	const compile = webpack(config);
	return new Promise((resolve) => {
		console.log(`Start building ${argv[0]}`)
		console.log("Running building...");
		process.env.NODE_ENV = "development";
		console.log(process.env.NODE_ENV);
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
