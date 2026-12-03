export interface AnatomicalAsset {
    url: `/avatars/${string}.glb`;
    author: string;
    license: string;
    source: string;
    version: string;
    clip: string;
    comparisonClip?: string;
    primaryMeshes?: readonly string[];
    secondaryMeshes?: readonly string[];
}

/** Add an entry only after the asset and its exercise clip have been reviewed. */
export const anatomicalAssets: Readonly<Record<string, AnatomicalAsset | undefined>> = {};
