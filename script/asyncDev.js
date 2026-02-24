const configFactory = require("../webpack/webpack.config");
const webpack = require("webpack");

const config = configFactory("asyncDBDev");

function asyncDBDev(){
	const compile = webpack(config);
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
		const stat = await asyncDBDev();
		console.log(stat.endTime);
	}catch (e){
		console.error(e);
	}
})()
