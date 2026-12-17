import type { Dictionary } from "./dictionary";

/** Every Chinese (Simplified) UI string, with the same keys as `en`. */
export const zh: Dictionary = {
  site: {
    name: "commit-town",
    tagline: "把一位 GitHub 用户过去一年的贡献，长成一座像素小镇。",
  },
  language: {
    label: "语言",
  },
  form: {
    label: "GitHub 用户名",
    placeholder: "octocat",
    submit: "查看小镇",
    invalid:
      "这不是有效的 GitHub 用户名。用户名由 1–39 个字母、数字或单个连字符组成，不能以连字符开头或结尾。",
  },
  town: {
    totalContributions: (total) => `过去一年共有 ${total.toLocaleString("zh-CN")} 次贡献`,
    imageLabel: (login) => `${login} 的小镇`,
    plotDetails: (date, count) => `${date}：${count.toLocaleString("zh-CN")} 次贡献`,
    plotHint: "将鼠标移到地块上或轻点地块，查看当天的贡献。",
    demoNote: "演示数据：尚未配置 GitHub 令牌，这座小镇用的是虚构数据，并非这位 GitHub 用户真实的一年。",
  },
  share: {
    copy: "复制分享链接",
    copied: "分享链接已复制！",
    copyFailed: (link) => `复制失败，请手动复制分享链接：${link}`,
  },
  readmeSnippet: {
    copy: "复制 README 代码片段",
    copied: "README 代码片段已复制！粘贴到你的 GitHub README 里即可。",
    copyFailed: "复制失败，请手动复制 README 代码片段：",
  },
  townImage: {
    invalidUsername: "commit-town：不是有效的 GitHub 用户名",
    notFound: "commit-town：找不到这位 GitHub 用户",
    rateLimited: "commit-town：GitHub 暂时限制了请求频率，请稍后再试",
    upstream: "commit-town：无法连接 GitHub，请稍后再试",
  },
  errors: {
    invalidUsername: {
      title: "不是有效的 GitHub 用户名",
      body: (username) =>
        `“${username}”不是有效的 GitHub 用户名。用户名由 1–39 个字母、数字或单个连字符组成，不能以连字符开头或结尾。`,
    },
    notFound: {
      title: "这位 GitHub 用户不存在",
      body: "没有使用这个用户名的 GitHub 用户。请检查拼写后再试。",
    },
    pageNotFound: {
      title: "页面不存在",
      body: "这个地址没有任何内容。",
    },
    rateLimited: {
      title: "GitHub 暂时限制了请求频率",
      body: "短时间内查询的小镇太多了，请稍后再试。",
    },
    upstream: {
      title: "无法连接 GitHub",
      body: "GitHub 没有按预期响应，这种情况通常很快就会恢复。",
      retry: "重试",
    },
    backHome: "查询其他用户名",
  },
};
