import type { ContributionSource } from "./source";

export type SelectedContributionSource = {
  readonly kind: "github" | "fake";
  readonly source: ContributionSource;
};

export function selectContributionSource(env: {
  readonly NODE_ENV?: string;
  readonly GITHUB_TOKEN?: string;
}): SelectedContributionSource {
  void env;
  throw new Error("not implemented");
}
