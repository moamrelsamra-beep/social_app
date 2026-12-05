import { Router } from "express";
import CS from "./comment.service";
import { Validation } from "../../common/middleware/validation";
import { authentication } from "../../common/middleware/authentication";
import * as CV from "./comment.validation";

// mounted in post.controller.ts as: postRouter.use("/:postId/comments", commentRouter)
const commentRouter = Router({ mergeParams: true });

commentRouter.post(
  "/",
  authentication,
  Validation(CV.createCommentSchema),
  CS.createComment
);

commentRouter.get(
  "/",
  authentication,
  Validation(CV.postCommentsSchema),
  CS.getPostComments
);

commentRouter.get(
  "/:commentId",
  authentication,
  Validation(CV.commentIdSchema),
  CS.getComment
);

commentRouter.patch(
  "/:commentId",
  authentication,
  Validation(CV.updateCommentSchema),
  CS.updateComment
);

commentRouter.delete(
  "/:commentId",
  authentication,
  Validation(CV.commentIdSchema),
  CS.deleteComment
);

export default commentRouter;