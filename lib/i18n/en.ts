import type { Dictionary } from "./dictionary";

/** Every English UI string. #6 adds a Chinese dictionary with the same keys. */
export const en: Dictionary = {
  site: {
    name: "commit-town",
    tagline: "A GitHub User's past year of contributions, grown into a pixel Town.",
  },
  form: {
    label: "GitHub username",
    placeholder: "octocat",
    submit: "Show the Town",
    invalid:
      "That isn't a valid GitHub username. Use 1–39 letters, digits or single hyphens, not starting or ending with a hyphen.",
  },
  town: {
    totalContributions: (total) =>
      `${total.toLocaleString("en")} ${total === 1 ? "contribution" : "contributions"} in the past year`,
    imageLabel: (login) => `${login}'s Town`,
    plotDetails: (date, count) =>
      `${date}: ${count.toLocaleString("en")} ${count === 1 ? "contribution" : "contributions"}`,
    plotHint: "Hover over or tap a Plot to see its day.",
  },
  share: {
    copy: "Copy Share Link",
    copied: "Share Link copied!",
    copyFailed: (link) => `Couldn't copy. Here is the Share Link: ${link}`,
  },
  errors: {
    invalidUsername: {
      title: "Not a valid GitHub username",
      body: (username) =>
        `"${username}" can't be a GitHub username. Usernames have 1–39 letters, digits or single hyphens, and don't start or end with a hyphen.`,
    },
    backHome: "Look up another username",
  },
};
