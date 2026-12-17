/** The shape every locale's dictionary must fill, checked by the type system. */
export type Dictionary = {
  readonly site: { readonly name: string; readonly tagline: string };
  readonly language: { readonly label: string };
  readonly form: {
    readonly label: string;
    readonly placeholder: string;
    readonly submit: string;
    readonly invalid: string;
  };
  readonly town: {
    readonly totalContributions: (total: number) => string;
    readonly imageLabel: (login: string) => string;
    readonly plotDetails: (date: string, count: number) => string;
    readonly plotHint: string;
    readonly demoNote: string;
  };
  readonly share: {
    readonly copy: string;
    readonly copied: string;
    readonly copyFailed: (link: string) => string;
  };
  readonly readmeSnippet: {
    readonly copy: string;
    readonly copied: string;
    /** Shown before the README Snippet itself when it couldn't be copied. */
    readonly copyFailed: string;
  };
  /** One line each for the Town Image's error picture (ADR-0006). */
  readonly townImage: {
    readonly invalidUsername: string;
    readonly notFound: string;
    readonly rateLimited: string;
    readonly upstream: string;
  };
  readonly errors: {
    readonly invalidUsername: { readonly title: string; readonly body: (username: string) => string };
    readonly notFound: { readonly title: string; readonly body: string };
    readonly pageNotFound: { readonly title: string; readonly body: string };
    readonly rateLimited: { readonly title: string; readonly body: string };
    readonly upstream: { readonly title: string; readonly body: string; readonly retry: string };
    readonly backHome: string;
  };
};
