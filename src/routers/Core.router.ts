import {Request, Response, Router} from "express";
import {
    BaseError,
    BaseResponse,
    DatabaseError,
    NotFoundError,
    RequireError,
    TwitterExpired
} from "./utils/ResponseFactory";
import {twitterMgr} from "../managers/TwitterManager";
import TwitterCard from "../models/Twitter.model";

export type Method = "get" | "post" | "put" | "delete";
export type ParamMode = "body" | "query" | "params";

export type MiddleFunc<P extends {} = any> = (req: Request, res?: Response, next?) => Promise<P>;
export type DoFunc<P extends {} = any, R = any> =
  (params: P, req?: Request, res?: Response, next?: Function) => Promise<R | BaseResponse>;
export type Require<P extends {} = any> = (params:P) => Promise<boolean>;

export type Constructor<T = any> =
  T extends Object ? Object : (new (...args: any[]) => T);

interface ParamSetting<T = any> {
    mode: ParamMode
    name: string
    type?: Constructor<T>
    optional?: boolean
    default_?: T
}

class InterfaceBuilder<P extends {} = {}, R = any> {

    public method: Method;
    public path: string;
    public router: Router;

    private _params: ParamSetting[] = [];
    private _middles: MiddleFunc[] = [];
    private _requires: Require[] = [];

    constructor(router: Router, method: Method, path: string) {
        this.router = router;
        this.method = method;
        this.path = path;
    }

    /**
     * 添加参数
     */
    public addParam<P1 = any, K1 extends string = any>(
      mode: ParamMode, name: K1, type?: Constructor<P1>, optional = false, default_?: P1)
      : InterfaceBuilder<P & { [K in K1]: P1 }, R> {
        this._params.push({mode, name, type, optional, default_})
        // @ts-ignore
        return this;
    }

    public body<P1 = any, K1 extends string = any>(
      name: K1, type?: Constructor<P1>, optional = false, default_?: P1)
      : InterfaceBuilder<P & { [K in K1]: P1 }, R> { // @ts-ignore
        return this.addParam("body", name, type, optional, default_);
    }

    public query<P1 = any, K1 extends string = any>(
      name: K1, type?: Constructor<P1>, optional = false, default_?: P1)
      : InterfaceBuilder<P & { [K in K1]: P1 }, R> { // @ts-ignore
        return this.addParam("query", name, type, optional, default_);
    }

    public params<P1 = any, K1 extends string = any>(
      name: K1, type?: Constructor<P1>, optional = false, default_?: P1)
      : InterfaceBuilder<P & { [K in K1]: P1 }, R> { // @ts-ignore
        return this.addParam("params", name, type, optional, default_);
    }

    /**
     * 定义返回值（目前无作用）
     */
    public return<R1 = any, K1 extends string = any>(name: K1, type?: Constructor<R1>)
      : InterfaceBuilder<P, R & { [K in K1]: R1 }> { // @ts-ignore
        return this;
    }

    /**
     * 定义中间件
     */
    public middle<Ps extends {} = {}>(func: MiddleFunc<Ps>)
      : InterfaceBuilder<P & Ps, R> {
        this._middles.push(func);
        // @ts-ignore
        return this;
    }

    /**
     * 定义检查件
     * 检查件只会返回布尔值（表示通过与否），若不通过则抛出异常。
     * 检查件不会改变param参数。
     * 检查件只会通过抛出异常来影响do。
     * */
    public require(func: Require<P>):this{
        this._requires.push(func);
        return this;
    }

    /**
     * 异常捕捉
     */
    public catch(code: number, message: string): this {
        // TODO: 待完善
        return this;
    }

    /**
     * 接口执行
     */
    public do(func: DoFunc<P, R>) {
        const handlers = this._middles.map(m => this.middleHandler(m));
        this.router[this.method](this.path, ...handlers, this.doHandler(func));
    }

    private middleHandler<Ps extends {} = {}>(
      middle: MiddleFunc<Ps>, name?: string) {
        return async (req: Request, res: Response, next: Function) => {
            try {
                console.log("Handle", req.url, name || middle.name);
                if (middle.length === 3) // 为第三方中间件
                    await middle(req, res, next);
                else {
                    const result = await middle(req, res);
                    // @ts-ignore 中间件传输的自定义参数
                    req.custom = {...req.custom, ...result};
                    next();
                }
            } catch (e) {
                await this.processError(e, req, res);
            }
        }
    }

    private doHandler(func: DoFunc<P, R>) {
        return async (req: Request, res: Response, next: Function) => {
            try {
                // @ts-ignore 中间件传输的自定义参数
                const params = {...req.custom};
                // 接口参数转化
                this._params.forEach(p => this.processParam(
                  // 预防body可选时，无body的情况
                  params, p, req[p.mode]?.[p.name], p.name));


                console.log("Request", req.url, params);

                await Promise.all(this._requires.map(async _require => _require(params)));

                let resData = await func(params, req, res, next) || new BaseResponse();
                if (!(resData instanceof BaseResponse))
                    resData = new BaseResponse(resData);

                res.status(resData.code).json(resData);
                console.log("Success", req.url, resData);
            } catch (e: any) {
                await this.processError(e, req, res);
            }
        }
    }

    // region 参数处理

    private processParam(outParams: any, param: ParamSetting,
                         reqData: any, key: string) {
        if (reqData !== undefined) // 如果有参数
            outParams[param.name] = this.convertType(reqData, param.type);
        else if (param.optional)
            outParams[param.name] = param.default_;
        else throw "Missing Param：" + key; // TODO: 封装成自定义异常
    }

    private convertType(val: any, type: any) {
        let res = val;

        try {
            switch (type) {
                case Number: res = Number(val); break;
                case String: break; // 默认就是字符串
                case Boolean: res = eval(val); break;
                case Array: res = eval(val); break;
                case Object: res = val; break;
                default:
                    if (type instanceof Function) // 类
                        res = Object.assign(new type, eval("(" + val + ")"));
                    else res = eval(val); // 其他情况
            }
        } catch (e) {
            throw "Type Error：" + e; // TODO: 封装成自定义异常
        }
        if (!type) return res;
        if (res?.constructor != type) throw "Type Error"; // TODO: 封装成自定义异常
        return res;
    }

    // endregion

    private async processError(e: any, req: Request, res: Response) {
        const rawE = e;

        // TODO: 完善异常处理
        if (!(e instanceof BaseError))
            e = new BaseError({r: e});

        else if (e instanceof DatabaseError)
            e = new DatabaseError("SQL Error");

        // // 推特过期
        // else if(e instanceof TwitterExpired){
        // }

        console.error("Error:", req.url, rawE, e);

        // 所有异常都将转化为自定义异常并抛出
        res.status(e.code).json(e);
    }
}

export function findParam(req: Request, key: string) {
    return req.params?.[key] || req.query?.[key] || req.body?.[key];
}

// region Builder封装

export function get(router: Router, path: string) {
    return new InterfaceBuilder(router, "get", path)
}

export function post(router: Router, path: string) {
    return new InterfaceBuilder(router, "post", path)
}

export function put(router: Router, path: string) {
    return new InterfaceBuilder(router, "put", path)
}

export function del(router: Router, path: string) {
    return new InterfaceBuilder(router, "delete", path)
}

// endregion

// // region 自定义中间件
//
// export async function auth(
//   req: Request, res: Response): Promise<{payload: Payload}> {
//
//   // TODO: 鉴权
//
//   return {payload: {
//       userId: 1,
//       github: "string",
//       address: "string",
//       google: "string"
//     }} // 返回附加的参数
// }
//
// // endregion
//
// // region 使用示例
//
// class A {
//   public a: string = "";
//   public b: number = 1;
// }
//
// const router = Router();
//
// interface B {
//   aa: string
//   bb: number
// }
//
// get(router, "/test/:param1")
//   .middle(auth()) // 自定义添加中间件
//   .params("param1", Number)
//   .body("param2", A, true, {a:"",b:3})
//   .query("param3", Number, true, 100)
//   .do(async ({payload, param1, param2, param3}) => {
//
//     console.log({payload});
//
//     // throw new NotFoundError("Test"); // 抛出自定义异常
//     //
//     // throw Error(); // 抛出系统异常，底层接收并封装返回
//     //
//     // return {a: 1, b: "2"} // 返回数据，底层自动封装
//     //
//     // return new BaseResponse({a: 1, b: "2"}) // 返回数据，底层自动封装
//     return new BaseResponse({userId:payload.userId,param1,param2,param3});
//   });
//
// export {router};
// // endregion
