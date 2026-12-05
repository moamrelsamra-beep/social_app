  import { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { AppError } from "../../common/utils/globalErrorHandling";
import { successResponse } from "../../common/utils/success.response";
import redisService from "../../common/service/redis.service";
import NotificationService from "../../common/service/notifictaion.service.js";
import { S3Service } from "../../common/service/s3.service";
import PostRepository from "../../DB/repositories/post.repository";
import UserRepository from "../../DB/repositories/user.repository";
import { AvailabilityEnum } from "../../common/enum/post.enum.js";
import { PostAvailability } from "../../common/utils/post.availability.js";
import commentRepository from "../../DB/repositories/comment.repository.js";
      

class PostService {
  private readonly _postRepo = PostRepository;
  private readonly _userRepo = UserRepository;
  private readonly _commentRepo = commentRepository;
  private readonly s3Service = new S3Service();
  constructor() {}

  createPost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { content, allowComment, availability, tags } = req.body;

      let fcmTokens: string[] = [];
      let mentions: Types.ObjectId[] = [];
      if (tags?.length) {
        const posts = await this._postRepo.find({
          filter: {
            _id: { $in: tags },
          },
        });
        if (posts.length != tags.length) {
          throw new AppError("some of id tags not exist");
        }
        for (const post of posts) {
          if (post._id.toString() == req.user._id.toString())
            throw new AppError("you can not tag to your self");
          const tokens = await redisService.getFCMs(post._id);
          fcmTokens.push(...tokens);
          mentions.push(post._id);
        }
      }

      const folderId = randomUUID();
      let keys: string[] = [];
      console.log(req.files);

      if (req.files?.length) {
        keys = (await this.s3Service.uploadFiles({
          files: req.files as Express.Multer.File[],
          path: `users/${req.user._id}/posts/${folderId}`,
        })) as string[];
      }
      const post = await this._postRepo.create({
        content,
        allowComment,
        availability,
        tags: mentions,
        createdBy: req.user._id,
        folderId,
        attachments: keys,
      });

      if (!post) {
        await this.s3Service.deleteFiles(keys);
        throw new AppError("failed to create post");
      }

      if (fcmTokens?.length) {
        await NotificationService.sendNotifications({
          tokens: fcmTokens,
          title: "You were tagged in a post",
          body: `${req.user.firstName} mentioned you in a post`,
        });
      }

      return post;
    },
  );

  updatePost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      let {
        content,
        allowComment,
        availability,
        tags,
        removeTags,
        removeFiles,
      } = req.body;
      const { postId } = req.params;

      const post = await this._postRepo.findOne({
        filter: {
          _id: postId,
          createdBy: req.user._id,
        },
      });
      if (!post) {
        throw new AppError("post not found", 404);
      }

      if (!removeFiles?.length) {
        const validFiles = removeFiles.filter((file: string) => {
          return !post.attachments.includes(file);
        });
        if (validFiles?.length)
          throw new AppError("some of files not found in post");
        await this.s3Service.deleteFiles(removeFiles);
        post.attachments = post.attachments.filter((file: string) => {
          return !removeFiles.includes(file);
        });
      }

      const updatedTags = new Set(
        post.tags?.map((tag: Types.ObjectId) => tag.toString()),
      );
      removeTags?.forEach((tag: string) => {
        updatedTags.delete(tag);
      });

      let fcmTokens = [];
      if (tags?.length) {
        const posts = await this._postRepo.find({
          filter: {
            _id: { $in: tags },
          },
        });
        if (posts.length != tags.length) {
          throw new AppError("some of id tags not exist");
        }
        for (const post of posts) {
          if (post._id.toString() == req.user._id.toString())
            throw new AppError("you can not tag to your self");
          updatedTags.add(post._id.toString());
          const tokens = await redisService.getFCMs(post._id);
          fcmTokens.push(...tokens);
        }
      }

      post.tags = [...updatedTags].map((id) =>
        Types.ObjectId.createFromHexString(id),
      );

      console.log(req.files);

      if (req.files?.length) {
        let urls = (await this.s3Service.uploadFiles({
          files: req.files as Express.Multer.File[],
          path: `users/${req.user._id}/posts/${post.folderId}`,
        })) as string[];
        post.attachments.push(...urls);
      }

      if (availability != undefined) post.availability = availability;
      if (allowComment != undefined) post.allowComment = allowComment;
      if (content != undefined) post.content = content;

      if (fcmTokens?.length) {
        await NotificationService.sendNotifications({
          tokens: fcmTokens,
          title: "You were tagged in a post",
          body: `${req.user.firstName} mentioned you in a post`,
        });
      }
      await post.save();
      return {
        data: post,
        statusCode: 200,
      };
    },
  );

  getPosts = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      // const posts = await this._postRepo.find({
      //   filter: {
      //     $or: [...PostAvailability(req)],
      //   }
      // })

      let { page = 1, limit = 2 } = req.query as {
        page: string;
        limit: string;
      };

      const { data, meta } = await this._postRepo.paginate({
        limit,
        page,
        search: {
          $or: [...PostAvailability(req)],
        },
      });

      return {
        data,
        meta,
        statusCode: 200,
      };
    },
  );


  likePost = successResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    let { postId } = req.params;

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
      },
    });
    if (!post) throw new AppError("post not found");

    const isLiked = post.likes?.some((id) => id.toString() === req.user._id.toString());

    let updateQuery = isLiked
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } };

    const data = await this._postRepo.findOneAndUpdate({
      filter: { _id: postId,
        $or: [...PostAvailability(req)]
       },
      update: updateQuery,
    });
    return {
      status: 200,
      data,
    };
  }
);
  
 getMyPosts = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      let { page = 1, limit = 10 } = req.query as {
        page: string;
        limit: string;
      };

      const { data, meta } = await this._postRepo.paginate({
        limit,
        page,
        search: { createdBy: req.user._id },
      });

      return { data, meta, statusCode: 200 };
    },
  );

  // Get Single Post
  getPost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId } = req.params;

      const post = await this._postRepo.findOne({
        filter: { _id: postId, $or: [...PostAvailability(req)] },
      });
      if (!post) throw new AppError("post not found", 404);

      return { data: post, statusCode: 200 };
    },
  );

  // Delete Post (owner only)
  deletePost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId } = req.params as {
        postId: string;
      };

      const post = await this._postRepo.findOne({ filter: { _id: postId } });
      if (!post) throw new AppError("post not found", 404);

      if (post.createdBy.toString() !== req.user._id.toString())
        throw new AppError("only the post owner can delete this post", 403);

      if (post.attachments?.length)
        await this.s3Service.deleteFiles(post.attachments);

      await this._commentRepo.deleteMany({ postId: post._id });
      await post.deleteOne();

      return { data: { message: "post deleted" }, statusCode: 200 };
    },
  );


}

export default new PostService();
