import { defineConfig } from 'vite'
const [owner, repo] = (process.env.GITHUB_REPOSITORY || '').split('/')
export default defineConfig({
  base:
    process.env.APP_BASE ||
    (repo && repo.toLowerCase() !== owner.toLowerCase() + '.github.io'
      ? '/' + repo + '/'
      : '/'),
})
