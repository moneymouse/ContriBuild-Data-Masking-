import {
    BeforeCreate,
    BelongsTo,
    Column,
    DataType, Default,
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
import {DetailType, ProgressPayload} from "./JSONModel/ProjectModel";

/**
 * AuditRecord表用于记录自动审核任务的参数签名，以避免用户使用相同的任务提交为不同的
 * 钱包完成任务并领取多份奖励。
 * */
@Table({
    freezeTableName:true,
    modelName: "ProgressRecord"
})
export default class ProgressRecord<
  T extends DetailType = DetailType> extends Model{

    @PrimaryKey
    @Column(DataType.BIGINT)
    id!: string;

    @BeforeCreate
    static setSnowflake(instance: ProgressRecord) {
        instance.id = snowflake.generate();
    }

    // 子任务序号
    @Column(DataType.TINYINT)
    index!: number;

    // 类型
    @Column(DataType.TINYINT)
    type!: T;

    // 进度（0~1）
    @Default(0)
    @Column({
        type: DataType.DECIMAL(8, 7),
        get(this) {
            try { return Number(this.getDataValue("progress")) || 0; }
            catch (e) { return 0 }
        }
    })
    progress: number;

    // 额外数据
    @Column({
        type: DataType.TEXT,
        set(this, val) { this.setDataValue("payload", JSON.stringify(val)) },
        get(this) {
            let res, str;
            try {
                str = this.getDataValue("payload");
                res = JSON.parse(str) || {};
            } catch (e) { return {} }
            return res;
        }
    })
    payload?: ProgressPayload<T>;

    /**
     * signature的生成因素：任务和子任务有关的配置 + DiscordToken Or TwitterToken
     * */
    @Column({
        type:DataType.STRING(64)
    })
    signature!: string;

    // 用户ID
    @ForeignKey(() => UserCard)
    @Column(DataType.BIGINT)
    userId!: string;

    @BelongsTo(()=> Task)
    task?: Task;
    @ForeignKey(() => Task)
    @Column(DataType.BIGINT)
    taskId?: string;
}
