import type { Dictionary } from "./dictionary";

/** Every English UI string, with the same keys as `zh`. */
export const en: Dictionary = {
  site: {
    name: "commit-town",
    tagline: "A GitHub User's past year of contributions, grown into a pixel Town.",
  },
  language: {
    label: "Language",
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
    demoNote: "Demo data: no GitHub token is set up, so this Town is made up, not this GitHub User's real year.",
  },
  share: {
    copy: "Copy Share Link",
    copied: "Share Link copied!",
    copyFailed: (link) => `Couldn't copy. Here is the Share Link: ${link}`,
  },
  readmeSnippet: {
    copy: "Copy README Snippet",
    copied: "README Snippet copied! Paste it into your GitHub README.",
    copyFailed: "Couldn't copy. Here is the README Snippet:",
  },
  townImage: {
    invalidUsername: "commit-town: not a valid GitHub username",
    notFound: "commit-town: GitHub User not found",
    rateLimited: "commit-town: GitHub is rate limiting, try again later",
    upstream: "commit-town: couldn't reach GitHub, try again later",
  },
  errors: {
    invalidUsername: {
      title: "Not a valid GitHub username",
      body: (username) =>
        `"${username}" can't be a GitHub username. Usernames have 1–39 letters, digits or single hyphens, and don't start or end with a hyphen.`,
    },
    notFound: {
      title: "This GitHub User doesn't exist",
      body: "No GitHub User has that username. Check the spelling and try again.",
    },
    pageNotFound: {
      title: "Page not found",
      body: "There is nothing at this address.",
    },
    rateLimited: {
      title: "GitHub is rate limiting us",
      body: "Too many Towns were looked up in a short time. Please try again later.",
    },
    upstream: {
      title: "Couldn't reach GitHub",
      body: "GitHub didn't answer as expected. This usually passes quickly.",
      retry: "Try again",
    },
    backHome: "Look up another username",
  },
};
