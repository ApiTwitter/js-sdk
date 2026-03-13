# ApiTwitter JavaScript/TypeScript SDK

Official SDK for the [ApiTwitter](https://apitwitter.com) REST API — access Twitter/X data without the official developer portal.

## Installation

```bash
npm install @apitwitter/sdk
```

## Quick Start

```typescript
import { ApiTwitter } from "@apitwitter/sdk";

const client = new ApiTwitter("your-api-key");

// Get user profile (uses server pool — no cookies needed)
const user = await client.getUser("elonmusk");
console.log(user.name, user.followers);

// Search tweets
const results = await client.search("javascript", "Top", 10);
results.tweets.forEach((tweet) => console.log(tweet.text));

// Get user tweets
const tweets = await client.getUserTweets("elonmusk");
```

## Read Operations (Server Pool)

No cookies or proxy needed:

```typescript
const client = new ApiTwitter("your-api-key");

// Users
const user = await client.getUser("username");
const userById = await client.getUserById("12345");
const users = await client.getUsersBatch(["id1", "id2"]);
const followers = await client.getFollowers("username", 100);
const following = await client.getFollowing("username", 100);

// Tweets
const tweets = await client.getUserTweets("username");
const tweetsById = await client.getTweets(["id1", "id2"]);

// Search (product: "Top" | "Latest" | "People" | "Photos" | "Videos")
const results = await client.search("query", "Top", 20);
```

## Write Operations (Own Credentials)

Requires your own Twitter cookies and proxy:

```typescript
const creds = {
  cookie: "ct0=...;auth_token=...",
  proxy: "http://user:pass@host:port",
};

// Tweet
await client.createTweet("Hello from ApiTwitter!", creds);

// Like / unlike
await client.like("tweet_id", creds);
await client.unlike("tweet_id", creds);

// Retweet
await client.retweet("tweet_id", creds);

// Follow / unfollow
await client.follow("user_id", creds);
await client.unfollow("user_id", creds);

// DM
await client.sendDm("user_id", "Hello!", creds);

// Bookmarks
await client.addBookmark("tweet_id", creds);
const bookmarks = await client.getBookmarks(creds);

// Timeline
const foryou = await client.getTimelineForYou(creds, 20);
const latest = await client.getTimelineLatest(creds, 20);
```

## Pagination

```typescript
let result = await client.getFollowers("username", 100);
let allFollowers = [...result.followers];

while (result.next_cursor) {
  result = await client.getFollowers("username", 100, result.next_cursor);
  allFollowers.push(...result.followers);
}
```

## Error Handling

```typescript
import {
  ApiTwitter,
  AuthenticationError,
  InsufficientCreditsError,
  RateLimitError,
  NotFoundError,
} from "@apitwitter/sdk";

const client = new ApiTwitter("your-api-key");

try {
  const user = await client.getUser("username");
} catch (err) {
  if (err instanceof AuthenticationError) {
    console.log("Invalid API key");
  } else if (err instanceof InsufficientCreditsError) {
    console.log("Top up your balance");
  } else if (err instanceof RateLimitError) {
    console.log(`Rate limited, retry after ${err.retryAfter}s`);
  } else if (err instanceof NotFoundError) {
    console.log("User not found");
  }
}
```

## Configuration

```typescript
// Simple
const client = new ApiTwitter("your-api-key");

// With options
const client = new ApiTwitter({
  apiKey: "your-api-key",
  baseUrl: "https://api.apitwitter.com", // default
  timeout: 30, // seconds
});
```

## Links

- [Documentation](https://docs.apitwitter.com)
- [API Reference](https://docs.apitwitter.com/api-reference)
- [Website](https://apitwitter.com)
- [Get API Key](https://apitwitter.com/dashboard)
- [Telegram Support](https://t.me/ApiTwitter)
