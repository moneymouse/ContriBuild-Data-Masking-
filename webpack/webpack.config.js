// const path = require("path");
const path = require("./path");

module.exports = function (mode="development"){
	const isDev = mode === "development";
	if(mode === "asyncDB" || mode === "asyncDBDev"){
		return {
			entry: path.asyncPath,
			mode: mode === "asyncDBDev"?"development":"production",
			module: {
				rules: [
					{
						test: /\.tsx?$/,
						use: 'ts-loader',
						exclude: /node_modules/,
					},
				],
			},
			resolve: {
				extensions: ['.tsx', '.ts', '.js'],
				fallback: {
					"os":require.resolve("os-browserify")
				}
			},
			output: {
				filename: mode === "asyncDBDev"?'asyncDBDev.js':'asyncDB.js',
				path: path.scriptDir,
			},
			target: "node",
			externals: {
				'sequelize':"require('sequelize')",
				'web3':"require('web3')"
			}
		};
	}
	else{
		return {
			entry: path.entryPath,
			mode: isDev?"development":"production",
			module: {
				rules: [
					{
						test: /\.tsx?$/,
						use: 'ts-loader',
						exclude: /node_modules/,
					},
				],
			},
			resolve: {
				extensions: ['.tsx', '.ts', '.js'],
				fallback: {
					"os":require.resolve("os-browserify")
				}
			},
			output: {
				filename: 'main.js',
				path: path.outDir,
			},
			target: "node",
			externals: {
				'sequelize':"require('sequelize')",
				'web3':"require('web3')"
			}
		};
	}
}