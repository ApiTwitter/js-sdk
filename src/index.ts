import {
  ApiTwitterError,
  AuthenticationError,
  InsufficientCreditsError,
  RateLimitError,
  NotFoundError,
  ValidationError,
} from "./errors";

export {
  ApiTwitterError,
  AuthenticationError,
  InsufficientCreditsError,
  RateLimitError,
  NotFoundError,
  ValidationError,
};

interface ClientOptions {
  apiKey: string;
  baseUrl?: string;
  timeout?: number;
}

interface Credentials {
  cookie: string;
  proxy: string;
  userAgent?: string;
}

type AnyRecord = Record<string, unknown>;

export class ApiTwitter {
  private apiKey: string;
  private baseUrl: string;
  private timeout: number;

  constructor(options: ClientOptions | string) {
    if (typeof options === "string") {
      this.apiKey = options;
      this.baseUrl = "https://api.apitwitter.com";
      this.timeout = 30000;
    } else {
      this.apiKey = options.apiKey;
      this.baseUrl = (options.baseUrl || "https://api.apitwitter.com").replace(/\/$/, "");
      this.timeout = (options.timeout || 30) * 1000;
    }
  }

  // -- internal helpers --

  private async request(method: string, path: string, body?: AnyRecord, params?: AnyRecord): Promise<unknown> {
    const url = new URL(path, this.baseUrl);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const resp = await fetch(url.toString(), {
        method,
        headers: {
          "X-API-Key": this.apiKey,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      let data: AnyRecord;
      try {
        data = (await resp.json()) as AnyRecord;
      } catch {
        data = { msg: await resp.text() };
      }

      if (resp.ok) return (data as AnyRecord).data ?? data;

      const msg = String(data.msg || data.message || JSON.stringify(data));
      const status = resp.status;

      if (status === 401) throw new AuthenticationError(msg, data);
      if (status === 402) throw new InsufficientCreditsError(msg, data);
      if (status === 404) throw new NotFoundError(msg, data);
      if (status === 429) throw new RateLimitError(msg, Number(data.retry_after) || 0, data);
      if (status === 400) throw new ValidationError(msg, data);
      throw new ApiTwitterError(msg, status, data);
    } finally {
      clearTimeout(timer);
    }
  }

  private get(path: string, params?: AnyRecord) {
    return this.request("GET", path, undefined, params);
  }

  private post(path: string, body?: AnyRecord) {
    return this.request("POST", path, body);
  }

  private del(path: string, body?: AnyRecord) {
    return this.request("DELETE", path, body);
  }

  private patch(path: string, body?: AnyRecord) {
    return this.request("PATCH", path, body);
  }

  private creds(c: Credentials): AnyRecord {
    const o: AnyRecord = { cookie: c.cookie, proxy: c.proxy };
    if (c.userAgent) o.user_agent = c.userAgent;
    return o;
  }

  // ── Session ────────────────────────────────────────────

  verifySession(creds: Credentials) {
    return this.post("/twitter/session/verify", this.creds(creds));
  }

  // ── Users (GET — pool) ─────────────────────────────────

  getUser(username: string) {
    return this.get(`/twitter/user/${username}`);
  }

  getUserById(userId: string) {
    return this.get(`/twitter/user/id/${userId}`);
  }

  getUsersBatch(userIds: string[]) {
    return this.get("/twitter/users/batch", { userIds: userIds.join(",") });
  }

  getFollowers(username: string, count = 200, cursor?: string) {
    return this.get(`/twitter/user/${username}/followers`, { count, cursor });
  }

  getFollowing(username: string, count = 200, cursor?: string) {
    return this.get(`/twitter/user/${username}/following`, { count, cursor });
  }

  getFollowersYouKnow(username: string, count = 20, cursor?: string) {
    return this.get(`/twitter/user/${username}/followers-you-know`, { count, cursor });
  }

  // ── Users (POST — own credentials) ─────────────────────

  getUserPost(username: string, creds: Credentials) {
    return this.post(`/twitter/user/${username}`, this.creds(creds));
  }

  getUserLikes(username: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/user/${username}/likes`, { ...this.creds(creds), count, cursor });
  }

  getUserMedia(username: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/user/${username}/media`, { ...this.creds(creds), count, cursor });
  }

  getUserReplies(username: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/user/${username}/replies`, { ...this.creds(creds), count, cursor });
  }

  getBlocked(creds: Credentials, count = 200, cursor?: string) {
    return this.post("/twitter/blocked", { ...this.creds(creds), count, cursor });
  }

  getMuted(creds: Credentials, count = 200, cursor?: string) {
    return this.post("/twitter/muted", { ...this.creds(creds), count, cursor });
  }

  removeFollower(userId: string, creds: Credentials) {
    return this.post(`/twitter/user/${userId}/remove-follower`, this.creds(creds));
  }

  // ── Tweets (GET — pool) ────────────────────────────────

  getUserTweets(username: string, cursor?: string) {
    return this.get(`/twitter/user/${username}/tweets`, { cursor });
  }

  getTweets(tweetIds: string[]) {
    return this.get("/twitter/tweets/lookup", { tweet_ids: tweetIds.join(",") });
  }

  search(query: string, product = "Top", count = 20, cursor?: string) {
    return this.get("/twitter/search", { query, product, count, cursor });
  }

  // ── Tweets (POST — own credentials) ────────────────────

  createTweet(text: string, creds: Credentials, replyTo?: string) {
    const body: AnyRecord = { tweet_text: text, ...this.creds(creds) };
    if (replyTo) body.reply_to_tweet_id = replyTo;
    return this.post("/twitter/tweets", body);
  }

  deleteTweet(tweetId: string, creds: Credentials) {
    return this.del(`/twitter/tweets/${tweetId}`, this.creds(creds));
  }

  retweet(tweetId: string, creds: Credentials) {
    return this.post(`/twitter/tweets/${tweetId}/retweet`, this.creds(creds));
  }

  unretweet(tweetId: string, creds: Credentials) {
    return this.del(`/twitter/tweets/${tweetId}/retweet`, this.creds(creds));
  }

  pinTweet(tweetId: string, creds: Credentials) {
    return this.post(`/twitter/tweets/${tweetId}/pin`, this.creds(creds));
  }

  unpinTweet(tweetId: string, creds: Credentials) {
    return this.del(`/twitter/tweets/${tweetId}/pin`, this.creds(creds));
  }

  // ── Engagement ─────────────────────────────────────────

  like(tweetId: string, creds: Credentials) {
    return this.post(`/twitter/tweets/${tweetId}/like`, this.creds(creds));
  }

  unlike(tweetId: string, creds: Credentials) {
    return this.post(`/twitter/tweets/${tweetId}/unlike`, this.creds(creds));
  }

  follow(userId: string, creds: Credentials) {
    return this.post(`/twitter/user/${userId}/follow`, this.creds(creds));
  }

  unfollow(userId: string, creds: Credentials) {
    return this.post(`/twitter/user/${userId}/unfollow`, this.creds(creds));
  }

  // ── DM ─────────────────────────────────────────────────

  sendDm(userId: string, text: string, creds: Credentials) {
    return this.post(`/twitter/dm/${userId}`, { text, ...this.creds(creds) });
  }

  dmBlock(userId: string, creds: Credentials) {
    return this.post(`/twitter/dm/block/${userId}`, this.creds(creds));
  }

  dmUnblock(userId: string, creds: Credentials) {
    return this.del(`/twitter/dm/block/${userId}`, this.creds(creds));
  }

  // ── Bookmarks ──────────────────────────────────────────

  addBookmark(tweetId: string, creds: Credentials) {
    return this.post(`/twitter/tweets/${tweetId}/bookmark`, this.creds(creds));
  }

  removeBookmark(tweetId: string, creds: Credentials) {
    return this.del(`/twitter/tweets/${tweetId}/bookmark`, this.creds(creds));
  }

  getBookmarks(creds: Credentials, count = 20, cursor?: string) {
    return this.post("/twitter/bookmarks", { ...this.creds(creds), count, cursor });
  }

  // ── Timeline ───────────────────────────────────────────

  getTimelineForYou(creds: Credentials, count = 20, cursor?: string) {
    return this.post("/twitter/timeline/for-you", { ...this.creds(creds), count, cursor });
  }

  getTimelineLatest(creds: Credentials, count = 20, cursor?: string) {
    return this.post("/twitter/timeline/latest", { ...this.creds(creds), count, cursor });
  }

  // ── Search (POST) ──────────────────────────────────────

  searchPost(query: string, creds: Credentials, product = "Top", count = 20, cursor?: string) {
    return this.post("/twitter/search", { query, ...this.creds(creds), product, count, cursor });
  }

  // ── Lists ──────────────────────────────────────────────

  createList(name: string, creds: Credentials, options?: { description?: string; isPrivate?: boolean }) {
    return this.post("/twitter/lists", {
      name, ...this.creds(creds),
      description: options?.description,
      is_private: options?.isPrivate ?? false,
    });
  }

  deleteList(listId: string, creds: Credentials) {
    return this.del(`/twitter/lists/${listId}`, this.creds(creds));
  }

  updateList(listId: string, creds: Credentials, updates: { name?: string; description?: string; isPrivate?: boolean }) {
    return this.patch(`/twitter/lists/${listId}`, {
      ...this.creds(creds),
      name: updates.name,
      description: updates.description,
      is_private: updates.isPrivate,
    });
  }

  getListInfo(listId: string, creds: Credentials) {
    return this.post(`/twitter/lists/${listId}/info`, this.creds(creds));
  }

  getListTweets(listId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/lists/${listId}/tweets`, { ...this.creds(creds), count, cursor });
  }

  getListMembers(listId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/lists/${listId}/members`, { ...this.creds(creds), count, cursor });
  }

  addListMember(listId: string, userId: string, creds: Credentials) {
    return this.post(`/twitter/lists/${listId}/members/${userId}/add`, this.creds(creds));
  }

  removeListMember(listId: string, userId: string, creds: Credentials) {
    return this.post(`/twitter/lists/${listId}/members/${userId}/remove`, this.creds(creds));
  }

  getOwnedLists(userId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post("/twitter/lists/owned", { ...this.creds(creds), user_id: userId, count, cursor });
  }

  getListMemberships(userId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post("/twitter/lists/memberships", { ...this.creds(creds), user_id: userId, count, cursor });
  }

  getListSubscribers(listId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/lists/${listId}/subscribers`, { ...this.creds(creds), count, cursor });
  }

  subscribeToList(listId: string, creds: Credentials) {
    return this.post(`/twitter/lists/${listId}/subscribe`, this.creds(creds));
  }

  unsubscribeFromList(listId: string, creds: Credentials) {
    return this.del(`/twitter/lists/${listId}/subscribe`, this.creds(creds));
  }

  // ── Communities ────────────────────────────────────────

  exploreCommunities(creds: Credentials, count = 20, cursor?: string) {
    return this.post("/twitter/communities/explore", { ...this.creds(creds), count, cursor });
  }

  getCommunity(communityId: string, creds: Credentials) {
    return this.post(`/twitter/communities/${communityId}`, this.creds(creds));
  }

  joinCommunity(communityId: string, creds: Credentials) {
    return this.post(`/twitter/communities/${communityId}/join`, this.creds(creds));
  }

  leaveCommunity(communityId: string, creds: Credentials) {
    return this.del(`/twitter/communities/${communityId}/join`, this.creds(creds));
  }

  getCommunityTweets(communityId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/communities/${communityId}/tweets`, { ...this.creds(creds), count, cursor });
  }

  getCommunityMedia(communityId: string, creds: Credentials, count = 20, cursor?: string) {
    return this.post(`/twitter/communities/${communityId}/media`, { ...this.creds(creds), count, cursor });
  }

  // ── Topics ─────────────────────────────────────────────

  getTopic(topicId: string, creds: Credentials) {
    return this.post(`/twitter/topics/${topicId}`, this.creds(creds));
  }

  followTopic(topicId: string, creds: Credentials) {
    return this.post(`/twitter/topics/${topicId}/follow`, this.creds(creds));
  }

  unfollowTopic(topicId: string, creds: Credentials) {
    return this.del(`/twitter/topics/${topicId}/follow`, this.creds(creds));
  }
}

export default ApiTwitter;
