/** The shape every locale's dictionary must fill, checked by the type system. */
export type Dictionary = {
  readonly site: { readonly name: string; readonly tagline: string };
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
  };
  readonly share: {
    readonly copy: string;
    readonly copied: string;
    readonly copyFailed: (link: string) => string;
  };
  readonly errors: {
    readonly invalidUsername: { readonly title: string; readonly body: (username: string) => string };
    readonly backHome: string;
  };
};
