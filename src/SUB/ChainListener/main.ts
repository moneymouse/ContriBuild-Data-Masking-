import env from "../../env";
env();
import {ChainListener} from "./listener";

/**
 * start listening to chain.
 * record only minting.
 * */
(async function (){
    const listener = new ChainListener();
    await listener.start();
})()