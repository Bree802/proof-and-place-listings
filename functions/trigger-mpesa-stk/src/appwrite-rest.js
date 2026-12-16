import { Buffer } from "node:buffer";
import { request } from "node:https";

const MAX_RESPONSE_BYTES = 2_000_000;

function call(config, method, path, { body, queries } = {}) {
  return new Promise((resolve, reject) => {
    if (!config.endpoint || !config.projectId || !config.apiKey) {
      reject(new Error("Appwrite endpoint, project ID, and API key are required."));
      return;
    }
    const url = new URL(config.endpoint.replace(/\/+$/, "") + path);
    if (url.protocol !== "https:") {
      reject(new Error("The Appwrite API endpoint must use HTTPS."));
      return;
    }
    for (const query of queries || []) url.searchParams.append("queries[]", JSON.stringify(query));

    const serializedBody = body === undefined ? null : JSON.stringify(body);
    const outgoing = request(
      url,
      {
        method,
        headers: {
          "X-Appwrite-Project": config.projectId,
          "X-Appwrite-Key": config.apiKey,
          ...(serializedBody === null
            ? {}
            : {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(serializedBody),
              }),
        },
      },
      (incoming) => {
        const chunks = [];
        let size = 0;
        incoming.on("data", (chunk) => {
          size += chunk.length;
          if (size > MAX_RESPONSE_BYTES) {
            outgoing.destroy(new Error("Appwrite returned an oversized response."));
            return;
          }
          chunks.push(chunk);
        });
        incoming.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let data = null;
          try {
            data = JSON.parse(text);
          } catch {
            // The status and text below preserve non-JSON provider diagnostics.
          }
          const status = incoming.statusCode || 0;
                    if (status < 200 || status >= 300) {
            const failure = new Error(
              `Appwrite request failed (${status}) on ${method} ${url.pathname}: ${data?.message || text || "Unknown error"}`,
            );
            failure.code = status;
                      
            reject(failure);
            return;
          }
          resolve(data);
        });
      },
    );
    outgoing.setTimeout(30_000, () => {
      outgoing.destroy(new Error("Appwrite request timed out after 30 seconds."));
    });
    outgoing.on("error", reject);
    if (serializedBody !== null) outgoing.write(serializedBody);
    outgoing.end();
  });
}

function documentPath(databaseId, tableId, documentId) {
  const base = `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(tableId)}/documents`;
  return documentId ? `${base}/${encodeURIComponent(documentId)}` : base;
}

export function createAppwriteRest(config) {
  return {
    createDocument(databaseId, tableId, data) {
      return call(config, "POST", documentPath(databaseId, tableId), {
        body: { documentId: "unique()", data },
      });
    },
    updateDocument(databaseId, tableId, documentId, data) {
      return call(config, "PATCH", documentPath(databaseId, tableId, documentId), {
        body: { data },
      });
    },
    listDocuments(databaseId, tableId, queries) {
      return call(config, "GET", documentPath(databaseId, tableId), { queries });
    },
  };
}
