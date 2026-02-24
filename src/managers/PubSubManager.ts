
import Redis, {RedisOptions} from "ioredis";
import {BaseManager, getManager, manager} from "./ManagerContext";
import {Config} from "../bot/configs/Config";



export function pubSubMgr() {
    return getManager(PubSubManager)
}

export enum Channels {
    BuilderBotChannel = "Builder-Bot-Channel"
}

@manager
export class PubSubManager extends BaseManager {
    private subscribeClient: Redis;
    private publishClient: Redis;
    private subscribeChannels: string[] = [];

    private resolveMap: Map<string, Function> = new Map<string, Function>();

    constructor() {
        super();
        this.connect().then();
    }

    public async connect() {
        const host = process.env.REDIS_HOST
        const port = process.env.REDIS_PORT
        const password = process.env.REDIS_PASSWORD

        const redisConfig: RedisOptions =  {
            host: host, // Redis host
            port: parseInt(port), // Redis port
            password: password,
            db: 1, // Defaults to 0
            // username: ""

        }

        if (!host) return;
        this.subscribeClient = new Redis(redisConfig);
        this.publishClient = new Redis(redisConfig)
    }

    public async publish<T>(channel: Channels, data: T){
        const value = JSON.stringify(data);
        await this.publishClient.publish(channel, value);
        console.log("[Redis Publish]", value)
    }

    public async duplexPublish<T extends BaseMessage, R extends BaseMessage>(channel: Channels, data: T): Promise<R>{
        const index = data.index;

        //首先发送方确保订阅该通道
        if(!this.subscribeChannels.includes(channel)) await this.subscribe(channel);


        return new Promise(async resolve => {
            //function resultHandler
            //发布数据
            await this.publish<T>(channel, data)
            this.resolveMap.set(index, resolve)
            //接收数据，返回结果
        })
    }


    public async subscribe(channel: Channels) {
        await this.subscribeClient.subscribe(channel, (err, count) => {
            if (err) {
                // Just like other commands, subscribe() can fail for some reasons,
                // ex network issues.
                console.error("[Redis Subscribe]", "Failed to subscribe: %s", err.message);
            } else {
                this.subscribeChannels.push(channel)
                // `count` represents the number of channels this client are currently subscribed to.
                console.log(
                    `[Redis Subscribe] Subscribed successfully! This client is currently subscribed to ${count} channels.`
                );
            }
        });
    }

    public async onMessage(channel: Channels, handler: Function) {
        if(!this.subscribeChannels.includes(channel)) await this.subscribe(channel);
        await this.subscribeClient.on("message", (channel, message) => {
            console.log("[Redis Receive Message] ", channel, message);
            handler(message)
        });
    }

    public async onMessageSendBack(channel: Channels, handler: Function) {
        if(!this.subscribeChannels.includes(channel)) await this.subscribe(channel);
        await this.subscribeClient.on("message", async (channel, message) => {
            console.log("[Redis Receive Message] ", channel, message);
            const res = await handler(message)
            await this.publish(channel, res)
        });
    }

}


/**
 * 订阅处理函数
 * @param channel 在redis的哪一个channel进行订阅
 * @param isDuplex 是否需要将处理结果写回
 */
export function subscribeHandler(channel: Channels, isDuplex: boolean = false){
    return  (obj, key, desc) => {
        if (isDuplex) {
            pubSubMgr().onMessageSendBack(channel, desc.value)
        }else {
            pubSubMgr().onMessage(channel, desc.value)
        }
    }
}

class BaseMessage {
    index: string
}
