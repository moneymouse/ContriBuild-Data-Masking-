import {
    Model,
    Table,
    Column,
    DataType, ForeignKey, BelongsTo
} from "sequelize-typescript";
import Project from "./Project.model";

@Table({
    timestamps: false,
    freezeTableName: true,
    modelName: "SBT"
})
export default class SBT extends Model {

    @Column(DataType.STRING(64))
    address!: string;

    @Column(DataType.TEXT)
    metadata?: string;

    @Column(DataType.BIGINT)
    tokenId?: string;

    @BelongsTo(()=>Project)
    project?: Project

    @ForeignKey(() => Project)
    @Column(DataType.BIGINT)
    projectId?: string;
}

