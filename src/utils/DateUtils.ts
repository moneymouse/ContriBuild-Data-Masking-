
/*
判断给定时间戳是否为今天
 */
export function inToday(time: number){
    return new Date(time).toDateString() === new Date().toDateString();
}

/*
判断给定时间戳是否为上一天
 */
export function inYesterday(time: number){
    const yesterday = new Date(Date.now() - 1000 * 60 * 60 * 24);  //真实的昨天
    const test = new Date(time);
    return yesterday.getFullYear() === test.getFullYear() && yesterday.getMonth() === test.getMonth() && yesterday.getDate() === test.getDate();
}

export const DayTime = 24 * 60 * 60 * 1000
