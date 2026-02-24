import {get, post} from "./Core.router";
import {Router} from "express";
import {auth} from "../managers/AuthManager";
import {file, upload, uploadFile} from "../managers/FileUploadManager";
import app from "../app";


export const uploadRouter = Router();

/**
 *  提交文件，使用multer中间件，表单属性：enctype="multipart/form-data"
 *  统一提交存储桶
 */
post(uploadRouter,"/upload")
    .middle(auth())
    .middle(upload.any())
    .middle(file)
    .do(async ({ filesData }) => {
        const resourceURLs: string[] = [];
        for(const file of filesData){
             const fileURL = await uploadFile(file.fileContent, file.fileName);
             resourceURLs.push(fileURL);
        }
        return { resourceURLs }
    });

//TODO: 测试用，上线前删除
post(uploadRouter,"/uploadWithoutAuth")
    .middle(upload.any())
    .middle(file)
    .do(async ({ filesData }) => {
        const resourceURLs: string[] = [];
        for(const file of filesData){
            const fileURL = await uploadFile(file.fileContent, file.fileName);
            resourceURLs.push(fileURL);
        }

        return { resourceURLs }
    });
