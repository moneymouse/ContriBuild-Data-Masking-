import SnowflakeId from "snowflake-id";

const uid = new SnowflakeId({custom_epoch: 1658291243929, instance_id: 1});

export default uid;