import {
    Model,
    DataType,
    Table,
    Column,
    PrimaryKey,
    AllowNull,
    ForeignKey,
    BelongsToMany, BelongsTo, Default, BeforeCreate
} from "sequelize-typescript";
import UserCard from "./User.model";
import Project from "./Project.model";
import Honor from "./Honor.model";
import snowflake from "../snowflake";

@Table({
    freezeTableName: true,
    timestamps: false,
    modelName:"Badge"
})
export default class Badge extends Model {

    @PrimaryKey
    @Column(DataType.BIGINT)
    id!: string;

    @BeforeCreate
    static setSnowflake(instance:Badge){
        instance.id = snowflake.generate();
    }

    @AllowNull(false)
    @Column(DataType.STRING(20))
    name!: string;

    @Column(DataType.TEXT)
    description?: string;

    // Badge image url in s3 where store img in base64.
    @Column(DataType.STRING(80))
    url?: string;

    @ForeignKey(() => Project)
    @Column(DataType.BIGINT)
    projectId?: string;

    @BelongsTo(() => Project)
    project?: Project;

    @BelongsToMany(() => UserCard, () => Honor)
    users?: (UserCard & { Honor: Honor })[];
}
