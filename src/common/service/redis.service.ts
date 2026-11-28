import { Types } from "mongoose"; 
import { RedisClientType } from "redis"; 
import { redis_client } from "../../DB/redis.connection"; 

class RedisService {
    private readonly redis_client: RedisClientType = redis_client; 

    incr = async (key: string) => {
        try {
            return await this.redis_client.incr(key)
        } catch (error) {
            console.log(error, "\nredis incr failed");
        }
    }

    key(userId: Types.ObjectId) {
        return `user:FCM:${userId}`;
    }

    async addFCM({ userId, FCMToken }: { userId: Types.ObjectId, FCMToken: string }) {
        return await this.redis_client.sAdd(this.key(userId), FCMToken);
    }

    async removeFCM({ userId, FCMToken }: { userId: Types.ObjectId, FCMToken: string }) {
        return await this.redis_client.sRem(this.key(userId), FCMToken);
    }

    async getFCMs(userId: Types.ObjectId) {
        return await this.redis_client.sMembers(this.key(userId));
    }

    async hasFCMs(userId: Types.ObjectId) {
        return await this.redis_client.sCard(this.key(userId));
    }

    async removeFCMUser(userId: Types.ObjectId) {
        return await this.redis_client.del(this.key(userId));
    }
}

export default new RedisService() 