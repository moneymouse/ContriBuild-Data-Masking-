import {
    HasMany,
    Model,
    Table,
    Column,
    PrimaryKey,
    BelongsToMany,
    AutoIncrement,
    Unique,
    AllowNull, DataType, Default, BeforeCreate, HasOne
} from "sequelize-typescript";
import UserCard from "./User.model";
import Task from "./Task.model";
import Participant from "./Participant.model";
import Badge from "./Badge.model";
import snowflake from "../snowflake";
import PassCard from "./PassCard.model";

@Table({
    freezeTableName: true,
    timestamps: false,
    modelName: "Project"
})
/*
* Project many to many UserCard through Participant
* Project has many Task
* */
export default class Project extends Model {

    @PrimaryKey
    @Column(DataType.BIGINT)
    id!: string;

    @BeforeCreate
    static setSnowflake(instance:Project){
        instance.id = snowflake.generate();
    }

    @Unique
    @AllowNull(false)
    @Column
    domain!: string;

    @HasMany(() => Task)
    tasks?: Task[];

    @BelongsToMany(() => UserCard, () => Participant)
    users?: (UserCard & {Participant: Participant})[];

    @HasMany(()=>Badge)
    badges?: Badge[];

    @HasOne(()=>PassCard)
    passCard?: PassCard;
}
