import Project from "../../models/Project.model";
import Participant from "../../models/Participant.model";
import Badge from "../../models/Badge.model";
import UserCard from "../../models/User.model";
import {sequelize} from "../../database";
import {Op, Transaction} from "sequelize";
import {BaseError} from "../../routers/utils/ResponseFactory";
import {account, getContractOf, send, web3} from "../../utils/web3";
import Task from "../../models/Task.model";
import Contribution from "../../models/Contribution.model";

type RewardType = {
    project: Project,
    xp?: number,
    badgeId?: string
}

/**
 *   Reward to contribution. Reward badge and xp.
 *   Record to database and blockchain.
 *   Increase xp is a transaction: select xp and write the increase of value base this xp.
 *   The most IMPORTANT is: reward will set Contribution.status:succeed automatically,
 *   AND ONLY @function reward can set Contribution.status:succeed.
 *   @param { {string} projectId - project id that add score, {number} xp - the score to add, {string} badgeId - the badge reward }
 *   @param {UserCard} user - the contributor.
 *   @param {Task} task - the task.
 */
export async function reward({project, xp, badgeId}: RewardType, user: UserCard, task:Task) {

    // record database
    await sequelize.transaction({isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ}, async (t) => {
        // 获取贡献记录
        const contribution = await Contribution.findOne({
            where: {
                [Op.and]: {
                    userId: user.userId,
                    taskId: task.id
                }
            },
            transaction: t
        })
        if (contribution.status === "succeed") throw new BaseError(500, "Reward Added", {error: "reward has been given."})
        contribution.status = "succeed";
        await contribution.save({transaction: t});
        if (badgeId) {
            const badge = await Badge.findByPk(badgeId, {transaction: t});
            if (badge.projectId !== project.id) throw new BaseError(403, "Badge Owner Error", {result: "badge doesn't belong to this project, projectId:" + project.id});
            await user.$add("badges", badge, {transaction: t});
        }
        if (xp) {
            // add xp
            const participant = await Participant.findOne({
                where: {
                    [Op.and]: {
                        projectId: project.id,
                        userId: user.userId
                    }
                },
                transaction: t
            });
            participant.xp += xp;
            await participant.save({transaction: t});

        }
    });

    async function t() {
        const contract = await getContractOf(project.id);
        if (contract) {
            const addRewardTx = contract.methods.addReward(user.address, xp, badgeId || 99999999);

            return send(addRewardTx, contract);
        }
    }

    // send to chain
    t().then((txHash) => {
        // format: taskId-userId: txHash
        console.log(`${task.id}-${user.userId}: ${txHash.transactionHash}`);
    }).catch(console.error);
}
