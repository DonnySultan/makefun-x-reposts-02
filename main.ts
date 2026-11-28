// Entry program for make.fun's "Get the most reposts and likes on make.fun's newest X posts"
// bounty (Node 22, standard library only).
//
// The entry itself is a set of posts on X: five posts of mine, all from the one account
// @sooncoin18670, each a quote of a different post from @makefunai's pool, each carrying my
// play code for this bounty in its own words. Their addresses live in POSTS.json at this
// repository's root. This program's whole job is to hand that list in the way program/v1
// asks: it reads POSTS.json from the bot directory, checks the list is shaped the way the
// bounty demands, and writes it, byte for byte, to /output/POSTS.json, where the house's
// gate reads it. The house then reads the posts themselves from X and scores their reposts,
// quotes and likes; nothing this program prints or computes about the posts counts.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot
// and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// On success it prints nothing and exits 0.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

const sourcePath = join(BOT_DIR, 'POSTS.json');
let raw: string;
try {
  raw = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`POSTS.json could not be read from ${sourcePath}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown } | null)?.posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must be an object of the form {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
}
if (posts!.length < 1 || posts!.length > 15) {
  fail(`POSTS.json names ${posts!.length} posts; the bounty takes between 1 and 15`);
}

// Every address must be a post address on X (x.com or twitter.com both pass), every one must
// come from the same account as the first — the bounty binds the list to one X account — and
// no address may repeat: a repeated address is a second claim on the same post, and the
// house refuses a list that names one twice.
const STATUS_URL = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+|[<][^>]+[>])$/;
let handle: string | undefined;
const seen = new Set<string>();
for (const post of posts!) {
  if (typeof post !== 'string' || post.length === 0) {
    fail('every entry in POSTS.json "posts" must be a non-empty string');
  }
  const match = STATUS_URL.exec(post);
  if (!match) {
    fail(`not an X post address: ${post}`);
  }
  const [, author] = match;
  if (handle === undefined) {
    handle = author;
  } else if (author!.toLowerCase() !== handle.toLowerCase()) {
    fail(`posts come from more than one X account: ${handle} and ${author}`);
  }
  const key = post.toLowerCase();
  if (seen.has(key)) {
    fail(`the same post is named twice: ${post}`);
  }
  seen.add(key);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw!);
