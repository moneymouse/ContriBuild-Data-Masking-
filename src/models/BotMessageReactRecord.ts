import {
    AllowNull,
    BeforeCreate,
    Column,
    DataType, ForeignKey,
    Model,
    PrimaryKey,
    Table, Unique
} from "sequelize-typescript";
import snowflake from "../snowflake";
import UserCard from "./User.model";
import Project from "./Project.model";
@Table({
    freezeTableName: true,
    timestamps: true,
    modelName:"BotMessageReactRecord"
})
export default class BotMessageReactRecord extends Model {

    @AllowNull(false)
    @Column(DataType.STRING(40))
    channelId!: string;

    @AllowNull(false)
    @Column(DataType.STRING(40))
    messageId!: string;

    @AllowNull(false)
    @Column(DataType.BIGINT)
    discordId!: string;

    @Column(DataType.STRING(40))
    emojiId: string;
}
