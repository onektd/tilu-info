import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchRuokavuorotPdfBytes,
  isAllowedRuokavuorotUrl,
  isPdfMagicBytes,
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
    isAllowedRuokavuorotUrl("https://drive.usercontent.google.com/download?id=abc123&export=download"),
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
    isAllowedRuokavuorotUrl("https://drive.google.com:443/uc?export=download&id=abc123"),
    true
  );
  assert.equal(
    isAllowedRuokavuorotUrl("https://drive.google.com:8443/file.pdf"),
    false
  );
});

test("readResponseBytesWithLimit rejects responses exceeding 5 MB via Content-Length or streaming", async () => {
  assert.equal(MAX_RUOKAVUOROT_BYTES, 5 * 1024 * 1024);

  const oversizedHeaderRes = new Response(new Uint8Array([1, 2, 3]), {
    headers: {
      "Content-Length": String(MAX_RUOKAVUOROT_BYTES + 1),
    },
  });
  assert.equal(
    await readResponseBytesWithLimit(oversizedHeaderRes, MAX_RUOKAVUOROT_BYTES),
    null
  );

  let chunksProduced = 0;
  const chunkSize = 1024 * 1024;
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

  const validBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
  const validRes = new Response(validBytes, {
    headers: { "Content-Length": String(validBytes.byteLength) },
  });
  const readBytes = await readResponseBytesWithLimit(validRes, MAX_RUOKAVUOROT_BYTES);
  assert.deepEqual(readBytes, validBytes);
  assert.equal(isPdfMagicBytes(validBytes), true);
  assert.equal(isPdfMagicBytes(new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c])), false);
});

test("fetchRuokavuorotPdfBytes follows Google Drive multi-hop redirects and validates %PDF- bytes", async () => {
  const driveUrls = [
    "https://drive.google.com/file/d/FILE_ID_123/view?usp=sharing",
    "https://drive.google.com/open?id=FILE_ID_123",
    "https://drive.google.com/uc?export=download&id=FILE_ID_123",
  ];

  const pdfPayload = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);

  for (const url of driveUrls) {
    const visitedUrls: string[] = [];
    const fetchMock: typeof fetch = async (input) => {
      const target = String(input);
      visitedUrls.push(target);

      if (visitedUrls.length === 1) {
        return new Response(null, {
          status: 303,
          headers: {
            Location:
              "https://drive.usercontent.google.com/download?id=FILE_ID_123&export=download&authuser=0",
          },
        });
      }
      if (visitedUrls.length === 2) {
        return new Response(null, {
          status: 302,
          headers: {
            Location:
              "https://doc-0k-4s-docs.googleusercontent.com/docs/securesc/abc/ruokavuorot.pdf",
          },
        });
      }
      return new Response(pdfPayload, {
        status: 200,
        headers: { "Content-Type": "application/pdf" },
      });
    };

    const result = await fetchRuokavuorotPdfBytes(
      {
        filename: "Ruokavuorot_P3.pdf",
        url,
        mimeType: "application/pdf",
      },
      { fetchImpl: fetchMock }
    );

    assert.equal(visitedUrls.length, 3);
    assert.equal(
      visitedUrls[0],
      "https://drive.google.com/uc?export=download&id=FILE_ID_123"
    );
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.bytes, pdfPayload);
    }
  }

  // Redirecting to an untrusted host must be blocked
  const evilRedirectFetch: typeof fetch = async () =>
    new Response(null, {
      status: 302,
      headers: { Location: "https://evil.example.com/payload.pdf" },
    });

  const blockedResult = await fetchRuokavuorotPdfBytes(
    {
      filename: "Ruokavuorot.pdf",
      url: "https://drive.google.com/file/d/EVIL_REDIRECT_ID/view",
      mimeType: "application/pdf",
    },
    { fetchImpl: evilRedirectFetch }
  );
  assert.equal(blockedResult.ok, false);
  if (!blockedResult.ok) {
    assert.equal(blockedResult.status, 502);
  }
});

test("fetchRuokavuorotPdfBytes follows Google Drive HTML confirmation form and rejects non-PDF payloads", async () => {
  const visitedUrls: string[] = [];
  const pdfPayload = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);

  const fetchMock: typeof fetch = async (input) => {
    const target = String(input);
    visitedUrls.push(target);

    if (visitedUrls.length === 1) {
      return new Response(
        `<form id="download-form" action="https://drive.usercontent.google.com/download" method="get">
          <input type="hidden" name="id" value="CONFIRM_ID">
          <input type="hidden" name="export" value="download">
          <input type="hidden" name="confirm" value="t">
          <input type="hidden" name="uuid" value="xyz-123">
        </form>`,
        {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    return new Response(pdfPayload, {
      status: 200,
      headers: { "Content-Type": "application/pdf" },
    });
  };

  const result = await fetchRuokavuorotPdfBytes(
    {
      filename: "Ruokavuorot.pdf",
      url: "https://drive.google.com/open?id=CONFIRM_ID",
      mimeType: "application/pdf",
    },
    { fetchImpl: fetchMock }
  );

  assert.equal(visitedUrls.length, 2);
  assert.match(visitedUrls[1], /^https:\/\/drive\.usercontent\.google\.com\/download\?/);
  assert.match(visitedUrls[1], /confirm=t/);
  assert.equal(result.ok, true);

  // Non-PDF bytes without %PDF- magic header must fail with 502
  const nonPdfResult = await fetchRuokavuorotPdfBytes(
    {
      filename: "Ruokavuorot.pdf",
      url: "https://drive.google.com/open?id=HTML_ONLY",
      mimeType: "application/pdf",
    },
    {
      fetchImpl: async () =>
        new Response("<html><body>Not a PDF</body></html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
    }
  );
  assert.equal(nonPdfResult.ok, false);
  if (!nonPdfResult.ok) {
    assert.equal(nonPdfResult.status, 502);
  }
});
