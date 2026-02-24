import dotenv from "dotenv"
import * as path from "path";

const DefaultEnv = ".nativeEnv";
const Envs = {
    development: ".devEnv",
    product: ".productEnv"
}

export default function () {
    dotenv.config();

    const env = process.env["NODE_ENV"];
    // const env = "product";
    const name = Envs[env] || DefaultEnv;
    console.log("load env:", env, name);

    dotenv.config({
        path: path.relative(process.cwd(), name)
    });

    console.log("process.env:", process.env);
}

