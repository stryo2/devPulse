export const PLATFORM_KEYS = ["github", "leetcode", "codeforces"]

export const PLATFORM_LABEL = {
  github: "GitHub",
  leetcode: "LeetCode",
  codeforces: "Codeforces"
}

export const PLATFORM_COLOR = {
  github: "var(--platform-github)",
  leetcode: "var(--platform-leetcode)",
  codeforces: "var(--platform-codeforces)"
}

export const PLATFORM_URL = {
  github: (u) => `https://github.com/${u}`,
  leetcode: (u) => `https://leetcode.com/u/${u}/`,
  codeforces: (u) => `https://codeforces.com/profile/${u}`
}
