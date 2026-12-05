import { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/utils/globalErrorHandling";
import { successResponse } from "../../common/utils/success.response";
import PostRepository from "../../DB/repositories/post.repository";
import CommentRepository from "../../DB/repositories/comment.repository";
import { AllowEnum } from "../../common/enum/post.enum.js";
import { PostAvailability } from "../../common/utils/post.availability.js";

class CommentService {
  private readonly _postRepo = PostRepository;
  private readonly _commentRepo = CommentRepository;
  constructor() {}

  // POST /posts/:postId/comments
  createComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { content } = req.body;
      const { postId } = req.params;

      const post = await this._postRepo.findOne({
        filter: { _id: postId, $or: [...PostAvailability(req)] },
      });
      if (!post) throw new AppError("post not found", 404);
      if (post.allowComment !== AllowEnum.allow)
        throw new AppError("comments are not allowed on this post", 403);

      const comment = await this._commentRepo.create({
        content,
        postId: post._id,
        createdBy: req.user._id,
      });

      return { data: comment, statusCode: 201 };
    },
  );

  // GET /posts/:postId/comments
  getPostComments = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId } = req.params;
      let { page = 1, limit = 10 } = req.query as {
        page: string;
        limit: string;
      };

      const post = await this._postRepo.findOne({
        filter: { _id: postId, $or: [...PostAvailability(req)] },
      });
      if (!post) throw new AppError("post not found", 404);

      const { data, meta } = await this._commentRepo.paginate({
        limit,
        page,
        search: { postId: post._id },
      });

      return { data, meta, statusCode: 200 };
    },
  );

  // GET /posts/:postId/comments/:commentId
  getComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId, commentId } = req.params as {
        postId: string;
        commentId: string;
      };

      const comment = await this._commentRepo.findOne({
        filter: { _id: commentId, postId },
      });
      if (!comment) throw new AppError("comment not found", 404);

      return { data: comment, statusCode: 200 };
    },
  );

  // PATCH /posts/:postId/comments/:commentId  (comment owner only)
  updateComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId, commentId } = req.params as {
        postId: string;
        commentId: string;
      };

      const { content } = req.body;

      const comment = await this._commentRepo.findOne({
        filter: { _id: commentId, postId },
      });
      if (!comment) throw new AppError("comment not found", 404);

      if (comment.createdBy.toString() !== req.user._id.toString())
        throw new AppError("only the comment owner can update it", 403);

      comment.content = content;
      await comment.save();

      return { data: comment, statusCode: 200 };
    },
  );

  // DELETE /posts/:postId/comments/:commentId  (comment owner OR post owner)
  deleteComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId, commentId } = req.params as {
        postId: string;
        commentId: string;
      };

      const comment = await this._commentRepo.findOne({
        filter: { _id: commentId, postId },
      });
      if (!comment) throw new AppError("comment not found", 404);

      const post = await this._postRepo.findOne({ filter: { _id: postId } });

      const isCommentOwner =
        comment.createdBy.toString() === req.user._id.toString();
      const isPostOwner =
        post?.createdBy.toString() === req.user._id.toString();

      if (!isCommentOwner && !isPostOwner)
        throw new AppError(
          "only the comment owner or the post owner can delete it",
          403,
        );

      await comment.deleteOne();

      return { data: { message: "comment deleted" }, statusCode: 200 };
    },
  );
}

export default new CommentService();