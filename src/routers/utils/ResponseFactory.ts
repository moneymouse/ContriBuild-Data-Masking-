/**
 * 基础响应
 */
export class BaseResponse {
    public code: number = 200
    public reason: string = "success"
    public payload?: any

    constructor();

    constructor(payload: any);
    constructor(code: number, reason: string, payload?: any);
    constructor(a: number | any = 200, b = "success", c?: any) {
        if (typeof a !== "number" && !c) {
        // if (!c && !(a instanceof Number)) {
            this.payload = a;
        } else {
            this.code = a;
            this.reason = b;
            this.payload = c;
        }
    }
}

export class SuccessResponse extends BaseResponse{
    constructor();
    constructor(payload: any);
    constructor(payload?: any) {
        super(payload);
    }
}

/**
 * 基础异常
 */
export class BaseError extends BaseResponse {

    constructor(payload: any);
    constructor(code: number, reason: string, payload?: any)
    constructor(a: number | any = 500, b = "Bad Error", c?: any) {
        if (typeof a !== "number") super(500, "Bad Error", a);
        else super(a, b, c);
    }
}

export class DatabaseError extends BaseError {
    constructor(error: any) {
        super(500, "database error", {error});
    }
}

export class NotFoundError extends BaseError {
    constructor(resourceName: string) {
        super(404, `${resourceName} NOT FOUND`);
    }
}

export class ExistError extends BaseError {
    constructor(resourceName: string, payload?: any) {
        super(500, `${resourceName} EXIST`, payload);
    }
}

export class OAError extends BaseError {
    constructor() {
        super(501, "OAth Server Error");
    }
}

export class AuthError extends BaseError{
    constructor(payload) {
        super(403, "Bad Signature", payload);
    }
}

/**
 * 检查件报错，若不符合检查件条件则抛出该错误
 * */
export class RequireError extends BaseError{
    constructor(payload) {
        super(507, "Require Error", payload);
    }
}

export class TwitterExpired extends BaseError{
    payload:{
        userId:string
    }
    constructor(payload:{userId:string}) {
        super(700,"Twitter Token Expired",payload);
    }
}