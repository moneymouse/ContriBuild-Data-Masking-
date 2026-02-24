import multer from "multer";
import multerS3 from "multer-s3";
import aws from 'aws-sdk';
import uid from "../snowflake";
import {Request} from "express";
import {BaseError} from "../routers/utils/ResponseFactory";
import fs from "fs";

//配置AWS密钥
aws.config.update({
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    accessKeyId:  process.env.AWS_ACCESS_KEY_ID,
    // region: "us-east-1"

});

class UploadError extends BaseError {
    constructor(payload: any) {
        super(500, "File Upload Error", payload);
    }
}

class FileTooLargeError extends BaseError {
    constructor(payload: any) {
        super(403, "File Size Too Large", payload);
    }
}

export const s3 = new aws.S3();


const uploadParams = {Bucket: process.env.AWS_BUCKET_NAME, Key: '', Body: ''};


export async function uploadFile(fileData: any, fileName: string) {
    uploadParams.Key = fileName;
    uploadParams.Body = fileData;
    if(process.env["ENABLE_S3"] === "false"){
        //存储到本地
        await saveFile(fileData, fileName);
        return fileName;
    }else {
        //存储到s3
        let url = "";
        const data = await s3.upload(uploadParams).promise();
        if(data) {
            console.log("[Upload Success]", data.Location);
            url = data.Location;
        }else {
            throw new UploadError("");
        }
        const index = url.lastIndexOf('/');
        url = url.substring(index + 1, url.length -1)
        return url;
    }
}

//将文件存储在本地文件
async function saveFile(fileData: any, fileName: string){
    const folderName = process.env["STATIC_PATH"]
    try {
        if (!fs.existsSync(folderName)) {
            fs.mkdirSync(folderName)
        }
    } catch (err){
        console.log("[File Upload Native] No rights to access",err)
    }
    try {
        fs.writeFileSync(folderName+"/"+fileName, fileData)
    }catch (err){
        console.log("[File Upload Native] File Upload Error", err)
    }
}

//multer中间件，先将文件存储在内存中，然后存储到AWS
const storage = multer.memoryStorage()
export const upload = multer({ storage: storage })

//自定义文件上传中间件
export async function file(req: Request) {
    // @ts-ignore
    const count = req.files.length;
    if (count <= 0) return { filesData: [] }
    if (count > process.env.FILE_COUNT_LIMITS)
        throw new UploadError("Too Many Files: "+ count );

    const filesData: fileData[] = [];
    // @ts-ignore
    for(const file of req.files){
        const arr: string[] = file.originalname.split(".");
        const suffix = arr[arr.length - 1 ];  //文件后缀
        if(file.buffer.size > Number(process.env.FILE_SIZE_LIMITS) * 1024 * 1024) {
            //抛出文件过大异常
            throw new FileTooLargeError(file.originalname);
        }
        const name = uid.generate() + "." + suffix;
        filesData.push({
            fileName: name,
            fileContent: file.buffer  //可能需要对文件内容编码进行处理
        })
    }
    return { filesData } ;
}


type fileData = {
    fileName: string,
    fileContent: any
}
