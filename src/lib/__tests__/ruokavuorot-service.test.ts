import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedRuokavuorotUrl,
  MAX_RUOKAVUOROT_BYTES,
  readResponseBytesWithLimit,
} from "../ruokavuorot-service";

test("isAllowedRuokavuorotUrl accepts allowlisted HTTPS hosts and rejects unsafe URLs", () => {
  // Allowed HTTPS hosts
  assert.equal(
    isAllowedRuokavuorotUrl("https://drive.google.com/uc?export=download&id=abc123"),
    true
  );
  assert.equal(
    isAllowedRuokavuorotUrl("https://docs.google.com/document/d/abc123/export?format=pdf"),
    true
  );
  assert.equal(
    isAllowedRuokavuorotUrl("https://doc-0k-4s-docs.googleusercontent.com/docs/securesc/abc"),
    true
  );
  assert.equal(
    isAllowedRuokavuorotUrl("https://tikkurilanlukio.vantaa.fi/files/ruokavuorot.pdf"),
    true
  );
  assert.equal(
    isAllowedRuokavuorotUrl("https://vantaa.fi/documents/ruokavuorot.pdf"),
    true
  );

  // Non-HTTPS protocols
  assert.equal(
    isAllowedRuokavuorotUrl("http://drive.google.com/uc?export=download&id=abc123"),
    false
  );
  assert.equal(isAllowedRuokavuorotUrl("file:///etc/passwd"), false);
  assert.equal(isAllowedRuokavuorotUrl("data:application/pdf;base64,JVBERi0="), false);

  // Untrusted domains & lookalikes
  assert.equal(isAllowedRuokavuorotUrl("https://evil.example.com/ruokavuorot.pdf"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://drive.google.com.evil.com/a.pdf"), false);

  // Private / loopback IPs and localhost
  assert.equal(isAllowedRuokavuorotUrl("https://localhost/a.pdf"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://127.0.0.1/a.pdf"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://10.0.0.1/a.pdf"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://172.16.0.5/a.pdf"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://192.168.1.1/a.pdf"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://169.254.169.254/latest/meta-data"), false);
  assert.equal(isAllowedRuokavuorotUrl("https://[::1]/a.pdf"), false);

  // Embedded credentials or non-standard ports
  assert.equal(
    isAllowedRuokavuorotUrl("https://user:pass@drive.google.com/file.pdf"),
    false
  );
  assert.equal(
    isAllowedRuokavuorotUrl("https://drive.google.com:8443/file.pdf"),
    false
  );
});

test("readResponseBytesWithLimit rejects responses exceeding 5 MB via Content-Length or streaming", async () => {
  assert.equal(MAX_RUOKAVUOROT_BYTES, 5 * 1024 * 1024);

  // 1. Rejects immediately when Content-Length > 5 MB
  const oversizedHeaderRes = new Response(new Uint8Array([1, 2, 3]), {
    headers: {
      "Content-Length": String(MAX_RUOKAVUOROT_BYTES + 1),
    },
  });
  assert.equal(
    await readResponseBytesWithLimit(oversizedHeaderRes, MAX_RUOKAVUOROT_BYTES),
    null
  );

  // 2. Rejects during streaming when cumulative chunks exceed 5 MB (without Content-Length)
  let chunksProduced = 0;
  const chunkSize = 1024 * 1024; // 1 MB
  const oversizedStream = new ReadableStream<Uint8Array>({
    pull(controller) {
      chunksProduced++;
      if (chunksProduced <= 6) {
        controller.enqueue(new Uint8Array(chunkSize));
      } else {
        controller.close();
      }
    },
  });
  const streamedOversizedRes = new Response(oversizedStream);
  assert.equal(
    await readResponseBytesWithLimit(streamedOversizedRes, MAX_RUOKAVUOROT_BYTES),
    null
  );

  // 3. Accepts payloads within limit
  const validBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
  const validRes = new Response(validBytes, {
    headers: { "Content-Length": String(validBytes.byteLength) },
  });
  const readBytes = await readResponseBytesWithLimit(validRes, MAX_RUOKAVUOROT_BYTES);
  assert.deepEqual(readBytes, validBytes);
});
