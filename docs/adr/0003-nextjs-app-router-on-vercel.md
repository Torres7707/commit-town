# Next.js App Router on Vercel, TypeScript strict

The app is one Next.js project using the App Router, written in TypeScript with `strict` on, and deployed to Vercel. One project holds both the page and the server route that fetches the Contribution Calendar (ADR-0001), and Vercel runs that route with no server of our own to look after. A static site with a separate serverless function, or a standalone API server, would split one small tool across two deployments for no gain.
