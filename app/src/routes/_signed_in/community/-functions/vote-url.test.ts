import assert from "node:assert/strict";
import { test } from "node:test";
import { parseVoteUrl } from "./vote-url.ts";

test("parseVoteUrl accepts only real http(s) links", () => {
    const url = "https://example.com/vote";
    assert.equal(parseVoteUrl(`[Text="Vote",url="${url}"]`), url);
    assert.equal(parseVoteUrl(url), url);
    assert.equal(parseVoteUrl('[Text="VoteURL",url="http://VoteURL"]'), null);
    assert.equal(parseVoteUrl('[Text="x",url="javascript:a.b"]'), null);
    assert.equal(parseVoteUrl(""), null);
});
