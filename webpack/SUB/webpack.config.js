const path = require("../path");

module.exports = function (app="listener"){
	return {
		entry: path[`${app}Entry`],
		mode: "development",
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
			},
			mainFields: ['main', 'module']
		},
		output: {
			filename: `${app}.main.js`,
			path: path.outDir,
		},
		target: "node",
		externals: {
			'sequelize':"require('sequelize')",
			'web3':"require('web3')",
			'fetch':"require('node-fetch')"
		}
	};
}
