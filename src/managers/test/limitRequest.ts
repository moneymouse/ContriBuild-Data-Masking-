import {limitRequestMgr, LimitType} from "../RedisManager";
import {cacheMgr} from "../CacheManager";
import {Mutex} from "async-mutex";

(async ()=>{
    for (let i = 0; i < 5; i++) {
        await limitRequestMgr().limitRequest<number>(LimitType.TwitterFollowRequest,"xixi",5, async () => {
            return getData()
        })
    }
    await console.log(cacheMgr().cache)
    await sleep( () => {
        console.log(cacheMgr().cache)
        limitRequestMgr().limitRequest<number>(LimitType.TwitterFollowRequest,"xixi",5, async () => {
            return getData()
        })
    })

    const data = await limitRequestMgr().limitRequest<number>(LimitType.TwitterFollowRequest,"xixi",5, async () => {
        return getData()
    })
    console.log(data)
})();

function timeout(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
async function sleep(fn, ...args) {
    await timeout(5000);
    return fn(...args);
}

function getData() {
    console.log("=============================request")
    return 1
}


(async ()=>{
    for (let i = 0; i < 5; i++) {
        await limitRequestMgr().limitRequest<number>(LimitType.TwitterFollowRequest,"xixi",5, async () => {
            return getData()
        })
    }
    await console.log(cacheMgr().cache)
    await sleep( () => {
        console.log(cacheMgr().cache)
        limitRequestMgr().limitRequest<number>(LimitType.TwitterFollowRequest,"xixi",5, async () => {
            return getData()
        })
    })

    const data = await limitRequestMgr().limitRequest<number>(LimitType.TwitterFollowRequest,"xixi",5, async () => {
        return getData()
    })
    console.log(data)
})();


