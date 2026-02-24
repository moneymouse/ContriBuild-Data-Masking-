const md5 = require("md5");

//生成16位密文
export function md5_16(origin: string){
    const md: string = md5(origin + SALT);  //采用md5加密
    return md.substring(8,24);
}

//盐值
const SALT = "3h2423i4f0r";
