import { Router } from "express";
import AS from "./post.service";
import { Validation } from "../../common/middleware/validation";
import { createPostSchema, updatePostschema } from "./post.validation";
import { multer_cloud } from "../../common/middleware/multer.cloud.js";
import { storeEnum } from "../../common/enum/multer.enum.js";
import { authentication } from "../../common/middleware/authentication";
import * as PV from"./post.validation"
import postService from "./post.service";
import commentRouter from "../comments/comment.controller.js";
const postRouter = Router();

postRouter.post(
  "/",
  authentication,
  multer_cloud({}).array("attachments", 5),
  Validation(createPostSchema),
  AS.createPost
);

postRouter.patch(
  "/update/:postId",
  authentication,
  multer_cloud({}).array("attachments", 5),
  Validation(PV.updatePostschema),
  AS.updatePost
);


postRouter.patch(
  "/:postId",
  authentication,
  // Validation(PV.updatePostSchema),
  AS.likePost
);

postRouter.get("/", authentication, AS.getPosts);

// posts created by the logged-in user (must be before "/:postId")
postRouter.get("/me", authentication, AS.getMyPosts);

postRouter.get(
  "/:postId",
  authentication,
  Validation(PV.postIdSchema),
  AS.getPost
);

postRouter.delete(
  "/:postId",
  authentication,
  Validation(PV.postIdSchema),
  AS.deletePost
);

// comments: /posts/:postId/comments
postRouter.use("/:postId/comments", commentRouter);

export default postRouter;