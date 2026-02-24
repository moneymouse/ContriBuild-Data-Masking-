import {
    DataType,
    Model,
    Table,
    Column,
    PrimaryKey,
    Default,
    ForeignKey,
    AutoIncrement,
    BeforeCreate, BeforeUpsert, BeforeBulkUpdate, BeforeSave, BeforeBulkCreate
} from "sequelize-typescript";
import UserCard from "./User.model";
import Task from "./Task.model";
import snowflake from "../snowflake";
import {BaseError} from "../routers/utils/ResponseFactory";

export type ContributionStatus = "processing" | "submitted" | "succeed" | "failed";

@Table({
    freezeTableName: true,
    modelName: "Contribution"
})
export default class Contribution extends Model {

    @PrimaryKey
    @Column(DataType.BIGINT)
    id!: string;

    @BeforeCreate
    static setSnowflake(instance: Contribution) {
        instance.id = snowflake.generate();
    }

    @Default("processing")
    @Column({
        type: DataType.ENUM("processing", "submitted", "succeed", "failed"),
        set(this, val) {
            // 若状态为审核成功，禁止任何修改
            const status = this.getDataValue("status");
            if (status === "succeed") throw new BaseError(500, "Reward Given");

            this.setDataValue("status", val);
            if (val === "submitted") this.setDataValue("submitTime", Date.now());
            if (val === "succeed") this.setDataValue("auditTime", Date.now());
        }
    })
    status?: ContributionStatus;

    @Column({
        type: DataType.TEXT,
        set(this, val) {
            this.setDataValue("content", JSON.stringify(val))
        },
        get(this) {
            try {
                return JSON.parse(this.getDataValue("content")) || {};
            } catch (e) {
                return {};
            }
        }
    })
    content?: object;

    @Column(DataType.TEXT)
    feedBack?: string;

    @ForeignKey(() => UserCard)
    @Column(DataType.BIGINT)
    userId?: string;

    @ForeignKey(() => Task)
    @Column(DataType.BIGINT)
    taskId?: string;

    @Column({
        type: DataType.DATE,
        get(this) {
            return (new Date(this.getDataValue("submitTime"))).getTime();
        }
    })
    auditTime?: number;

    @Column({
        type: DataType.DATE,
        get(this) {
            return (new Date(this.getDataValue("submitTime"))).getTime();
        }
    })
    submitTime?: number;

    public getReturnData(submission = false) {
        const res = {...this.toJSON()};
        res.takeTime = (new Date(res.createdAt)).getTime();
        if (submission) res.submission = res.content;
        delete res.content;
        return res;
    }

}
