import {
    BeforeCreate,
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Model,
    PrimaryKey,
    Table,
    Unique
} from "sequelize-typescript";
import snowflake from "../snowflake";
import * as crypto from "crypto";
import Task from "./Task.model";
import Project from "./Project.model";
import UserCard from "./User.model";


/**
 * AuditRecord表用于记录自动审核任务的参数签名，以避免用户使用相同的任务提交为不同的
 * 钱包完成任务并领取多份奖励。
 * 功能已与Progress整合
 * @deprecated
 * */
// @Table({
//     freezeTableName:true,
//     modelName: "AuditRecord"
// })
// export default class AuditRecord extends Model{
//     /**
//      * signature的设置器会将signature设置为SHA-256的签名
//      * */
//     @PrimaryKey
//     @Column({
//         type:DataType.STRING(64)
//     })
//     signature!: string;
//
//     /**
//      * 用于识别是否属于换绑钱包，帮助多个自己的账户完成任务
//      * */
//     @Column(DataType.BIGINT)
//     userId!: string;
//
//     // @ForeignKey(() => Task)
//     // @Column(DataType.BIGINT)
//     // taskId?: string;
//
// }
