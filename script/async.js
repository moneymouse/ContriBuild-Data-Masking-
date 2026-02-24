const configFactory = require("../webpack/webpack.config");
const webpack = require("webpack");

const config = configFactory("asyncDB");

function asyncDB(){
	const compile = webpack(config);
	process.env["NODE_ENV"] = "production";
	return new Promise((resolve) => {
		compile.run((err,stat)=>{
			if(!err){
				resolve(stat);
			}
			else {
				throw err;
			}
		});
	});
}

(async ()=>{
	try{
		const stat = await asyncDB();
		console.log(stat.endTime);
	}catch (e){
		console.error(e);
	}
})()