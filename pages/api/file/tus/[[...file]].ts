import type { NextApiRequest, NextApiResponse } from "next";

import { MultiRegionS3Store } from "@/ee/features/storage/s3-store";
import { CopyObjectCommand } from "@aws-sdk/client-s3";
import slugify from "@sindresorhus/slugify";
import { Server } from "@tus/server";
import { getServerSession } from "next-auth/next";
import path from "node:path";

import { getTeamS3ClientAndConfig } from "@/lib/files/aws-client";
import { RedisLocker } from "@/lib/files/tus-redis-locker";
import { newId } from "@/lib/id-helper";
import prisma from "@/lib/prisma";
import { hasLockerRedis, lockerRedisClient } from "@/lib/redis";
import { CustomUser } from "@/lib/types";
import { log } from "@/lib/utils";

import { authOptions } from "../../auth/[...nextauth]";

// The handler authenticates the session and stashes the user id here so the
// tus hooks can enforce team membership per upload.
type TusAuthenticatedRequest = NextApiRequest & {
  papermarkUserId?: string;
};

export const config = {
  maxDuration: 60,
  api: {
    bodyParser: false,
  },
};

// Use the Redis-backed locker only when Upstash is configured; otherwise let
// tus fall back to its in-memory locker (correct for a single app instance).
const locker = hasLockerRedis
  ? new RedisLocker({ redisClient: lockerRedisClient })
  : undefined;

const tusServer = new Server({
  // `path` needs to match the route declared by the next file router
  path: "/api/file/tus",
  maxSize: 1024 * 1024 * 1024 * 2, // 2 GiB
  respectForwardedHeaders: true,
  ...(locker ? { locker } : {}),
  datastore: new MultiRegionS3Store(),
  namingFunction(req, metadata) {
    const { teamId, fileName } = metadata as {
      teamId: string;
      fileName: string;
    };
    const docId = newId("doc");
    const { name, ext } = path.parse(fileName);
    const newName = `${teamId}/${docId}/${slugify(name)}${ext}`;
    return newName;
  },
  generateUrl(req, { proto, host, path, id }) {
    // Encode the ID to be URL safe
    id = Buffer.from(id, "utf-8").toString("base64url");
    return `${proto}://${host}${path}/${id}`;
  },
  getFileIdFromRequest(req) {
    // Extract the ID from the URL
    const id = (req.url as string).split("/api/file/tus/")[1];
    return Buffer.from(id, "base64url").toString("utf-8");
  },
  onResponseError(req, res, err) {
    log({
      message: "Error uploading a file. Error: \n\n" + err,
      type: "error",
    });
    return { status_code: 500, body: "Internal Server Error" };
  },
  // SECURITY: enforce that the authenticated user belongs to the team the upload
  // is created for (the object key / metadata is teamId/docId/filename).
  // Adapted from upstream papermark/papermark commit e708539e.
  async onUploadCreate(req, res, upload) {
    const userId = (req as TusAuthenticatedRequest).papermarkUserId;
    if (!userId) {
      throw { status_code: 401, body: "Unauthorized" };
    }

    const metadata = upload.metadata || {};
    const teamId = metadata.teamId;
    const fileName = metadata.fileName;

    if (!teamId || !fileName) {
      throw { status_code: 400, body: "Missing required upload metadata" };
    }

    const hasTeamAccess = await prisma.userTeam.findUnique({
      where: { userId_teamId: { userId, teamId } },
      select: { userId: true },
    });

    if (!hasTeamAccess) {
      throw { status_code: 403, body: "Unauthorized to access this team" };
    }

    return res;
  },
  // Protect follow-up requests (HEAD/PATCH/DELETE) so only a member of the
  // upload's team can touch an existing upload URL.
  async onIncomingRequest(req, res, uploadId) {
    const userId = (req as TusAuthenticatedRequest).papermarkUserId;
    if (!userId) {
      throw { status_code: 401, body: "Unauthorized" };
    }

    if (!uploadId || req.method === "POST") {
      return;
    }

    const decodedUploadId = uploadId.includes("/")
      ? uploadId
      : Buffer.from(uploadId, "base64url").toString("utf-8");
    const uploadTeamId = decodedUploadId.split("/")[0];

    if (!uploadTeamId) {
      throw { status_code: 400, body: "Invalid upload id" };
    }

    const hasTeamAccess = await prisma.userTeam.findUnique({
      where: { userId_teamId: { userId, teamId: uploadTeamId } },
      select: { userId: true },
    });

    if (!hasTeamAccess) {
      throw { status_code: 403, body: "Unauthorized to access this team" };
    }
  },
  async onUploadFinish(req, res, upload) {
    try {
      const metadata = upload.metadata || {};
      const contentType = metadata.contentType || "application/octet-stream";
      const { name, ext } = path.parse(metadata.fileName!);
      const contentDisposition = `attachment; filename="${slugify(name)}${ext}"`;

      // The Key (object path) where the file was uploaded
      const objectKey = upload.id;

      // Extract teamId from the object key (format: teamId/docId/filename)
      const teamId = objectKey.split("/")[0];
      if (!teamId) {
        throw { status_code: 500, body: "Invalid object key format" };
      }

      // Get team-specific S3 client and config
      const { client, config } = await getTeamS3ClientAndConfig(teamId);

      // Copy the object onto itself, replacing the metadata
      const params = {
        Bucket: config.bucket,
        CopySource: `${config.bucket}/${objectKey}`,
        Key: objectKey,
        ContentType: contentType,
        ContentDisposition: contentDisposition,
        MetadataDirective: "REPLACE" as const,
      };

      const copyCommand = new CopyObjectCommand(params);
      await client.send(copyCommand);

      return res;
    } catch (error) {
      throw { status_code: 500, body: "Error updating metadata" };
    }
  },
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  // SECURITY: getServerSession returns a Promise — the previous code did not
  // await it, so `if (!session)` was always false and the endpoint accepted
  // unauthenticated uploads. Await it and reject when there is no session.
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Stash the user id so the tus hooks can enforce team membership.
  (req as TusAuthenticatedRequest).papermarkUserId = (
    session.user as CustomUser
  ).id;

  return tusServer.handle(req, res);
}
