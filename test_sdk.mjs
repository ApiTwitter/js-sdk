/**
 * Quick test for the ApiTwitter JavaScript SDK.
 * Run: node test_sdk.mjs
 */

import { ApiTwitter, ApiTwitterError } from "./dist/index.js";
import { createInterface } from "readline";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((r) => rl.question(q, r));

const API_KEY = (await ask("Enter your API key: ")).trim();
const client = new ApiTwitter(API_KEY);

console.log("\n--- Test 1: Get user profile ---");
try {
  const user = await client.getUser("elonmusk");
  console.log(`  Name: ${user.name}`);
  console.log(`  Username: ${user.userName}`);
  console.log(`  Followers: ${user.followers}`);
  console.log("  ✓ PASSED");
} catch (e) {
  console.log(`  ✗ FAILED: [${e.status}] ${e.message}`);
}

console.log("\n--- Test 2: Search tweets ---");
try {
  const results = await client.search("javascript", "Top", 3);
  const tweets = results.tweets || [];
  console.log(`  Found ${tweets.length} tweets`);
  tweets.slice(0, 2).forEach((t) => console.log(`  - ${(t.text || "").slice(0, 80)}...`));
  console.log("  ✓ PASSED");
} catch (e) {
  console.log(`  ✗ FAILED: [${e.status}] ${e.message}`);
}

console.log("\n--- Test 3: Get user tweets ---");
try {
  const result = await client.getUserTweets("elonmusk");
  const tweets = result.tweets || [];
  console.log(`  Got ${tweets.length} tweets`);
  if (tweets[0]) console.log(`  Latest: ${(tweets[0].text || "").slice(0, 80)}...`);
  console.log("  ✓ PASSED");
} catch (e) {
  console.log(`  ✗ FAILED: [${e.status}] ${e.message}`);
}

console.log("\n--- Test 4: Get followers ---");
try {
  const result = await client.getFollowers("elonmusk", 5);
  const followers = result.followers || [];
  console.log(`  Got ${followers.length} followers`);
  console.log("  ✓ PASSED");
} catch (e) {
  console.log(`  ✗ FAILED: [${e.status}] ${e.message}`);
}

console.log("\n--- Test 5: Get user by ID ---");
try {
  const user = await client.getUserById("44196397");
  console.log(`  Name: ${user.name}`);
  console.log("  ✓ PASSED");
} catch (e) {
  console.log(`  ✗ FAILED: [${e.status}] ${e.message}`);
}

console.log("\n--- Test 6: Error handling (invalid user) ---");
try {
  await client.getUser("thisisnotarealuser999999");
  console.log("  ✗ FAILED: should have raised an error");
} catch (e) {
  console.log(`  Caught: ${e.constructor.name}: ${e.message}`);
  console.log("  ✓ PASSED");
}

console.log("\n=== All tests complete ===");
rl.close();
