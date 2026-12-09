// 3 hand-tuned blob paths in a 200x200 viewBox, reused everywhere. Morph between them with Motion animate={{ d }}.
export const BLOBS = {
  bubble: "M28 92C22 52 62 22 108 24c42 2 72 18 76 52 3 28-14 50-34 60l8 34-38-24c-34 8-84 2-92-54Z",
  soft: "M30 100c-6-40 28-72 72-72 46 0 76 26 72 66-4 40-40 76-80 72-40-3-58-30-64-66Z",
  lumpy: "M24 84C30 46 70 26 112 30c40 4 66 30 62 66-4 36-30 66-72 68-44 2-84-36-78-80Z",
} as const;
export type BlobName = keyof typeof BLOBS;
export const BLOB_ORDER: BlobName[] = ["bubble", "soft", "lumpy"];
