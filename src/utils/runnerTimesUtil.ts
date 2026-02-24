export async function getAsyncRuntime(func:Function){
    const startTime = new Date().getTime();
    const result = await func()
    const endTime = new Date().getTime();
    return [endTime-startTime,result];
}

export function getRuntime(func:Function) {
    const startTime = new Date().getTime();
    const result = func()
    const endTime = new Date().getTime();
    return [endTime - startTime, result];
}