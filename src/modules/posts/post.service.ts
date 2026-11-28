// -: lines 1-13 (imports), check the paths ----
import { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { AppError } from "../../common/utils/globalErrorHandling";
import { successResponse } from "../../common/utils/success.response";
import redisService from "../../common/service/redis.service";
import NotificationService from "../../common/service/notifictaion.service.js";
import { S3Service } from "../../common/service/s3.service";
import { PostRepository } from "../../DB/repositories/post.repository";
import { UserRepository } from "../../DB/repositories/user.repository";

class PostService {
    private readonly _postRepo = new PostRepository();
    private readonly _userRepo = new UserRepository();
    private readonly s3Service = new S3Service();

    createPost = successResponse(
        async (req: Request, res: Response, next: NextFunction) => {
            const { content, allowComment, availability, tags } = req.body

            let fcmTokens: string[] = []
            let mentions: Types.ObjectId[] = []
            if (tags?.length) {
                const users = await this._userRepo.find({
                    filter: {
                        _id: { $in: tags }
                    }
                })
                if (users.length != tags.length) {
                    throw new AppError("some of id tags not exist")
                }
                for (const user of users) {
                    if (user._id.toString() == req.user._id.toString()) throw new AppError("you can not tag to your self")
                    const tokens = await redisService.getFCMs(user._id)
                    fcmTokens.push(...tokens)
                    mentions.push(user._id)
                }
            }


            const folderId = randomUUID()
            let keys: string[] = []
            console.log(req.files);

            if (req.files?.length) {
                keys = await this.s3Service.uploadFiles({
                    files: req.files as Express.Multer.File[],
                    path: `users/${req.user._id}/posts/${folderId}`
                })  as string[]
            }
            const post = await this._postRepo.create({
                content,
                allowComment,
                availability,
                tags: mentions,
                createdBy: req.user._id,
                folderId,
                attachments: keys
            })

            if (!post) {
                await this.s3Service.deleteFiles(keys)
                throw new AppError("fila to create post")
            }

            if (fcmTokens?.length) {
                await NotificationService.sendNotifications({
                    tokens: fcmTokens,
                    title: "You were tagged in a post",
                    body: `${req.user.firstName} mentioned you in a post`
                })
            }

            return post 
        }
    )
}

export default new PostService() 