import {
    AllowNull,
    AutoIncrement,
    BelongsTo,
    Column,
    DataType, ForeignKey,
    Model,
    PrimaryKey,
    Table,
    Unique
} from "sequelize-typescript";
import Project from "./Project.model";

export enum QualityType {
    Premium = "Premium",
    Pro = "Pro",
    Standard = "Standard",
    Trial = "Trial"
}

@Table({
    timestamps: false,
    freezeTableName: true,
    modelName: "PassCard"
})
export default class PassCard extends Model {
    @PrimaryKey
    @AutoIncrement
    @Column(DataType.INTEGER)
    id: number;

    @AllowNull(true)
    @Column(DataType.INTEGER)
    tokenId: number;

    @AllowNull(false)
    @Column(DataType.ENUM("Plus", "Standard", "Basic", "Trial"))
    quality: QualityType

    @AllowNull(false)
    @Column(DataType.STRING(64))
        // minter's address.
    address!: string;

    @BelongsTo(() => Project)
    project?: Project;

    @AllowNull(true)
    @ForeignKey(() => Project)
    @Column(DataType.BIGINT)
    projectId?: string;
}
