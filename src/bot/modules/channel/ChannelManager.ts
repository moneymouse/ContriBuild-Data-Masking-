import {BaseManager, getManager, manager} from "../../app/ManagerContext";
import {
    AllowedThreadTypeForNewsChannel,
    AllowedThreadTypeForTextChannel,
    AnyChannel,
    Client,
    ThreadCreateOptions, VoiceState
} from "discord.js";

export type ChannelObject = {
    channel: AnyChannel
}
export type ClientObject = {
    client: Client
}

export function channelMgr() {
    return getManager(ChannelManager);
}

@manager
export class ChannelManager extends BaseManager {

    // region 频道控制

    public channels(obj: ClientObject) {
        return obj.client.channels
    }

    public getChannel<T extends AnyChannel>(
        obj: ClientObject, channelId): T {
        return this.channels(obj).cache.get(channelId) as T;
    }

    public fetchChannel<T extends AnyChannel>(
        obj: ClientObject, channelId): Promise<T> {
        return this.channels(obj).fetch(channelId) as Promise<T>;
    }

    // endregion

    // region 线程控制

    public threads(obj: ChannelObject) {
        if (!("threads" in obj.channel)) return;
        return obj.channel.threads;
    }

    public getThread(obj: ChannelObject, threadId) {
        return this.threads(obj)?.cache.get(threadId);
    }

    public findThread(obj: ChannelObject, name) {
        return this.threads(obj)?.cache.find(t => t.name == name);
    }

    public fetchThread(obj: ChannelObject, threadId) {
        return this.threads(obj)?.fetch(threadId);
    }

    public createThread(obj: ChannelObject, name,
                        args: Partial<ThreadCreateOptions<AllowedThreadTypeForNewsChannel |
                            AllowedThreadTypeForTextChannel>>) {
        // @ts-ignore
        return this.threads(obj)?.create({name, ...args})
    }

    // endregion

    //region 语音记录




    //endregion

}
