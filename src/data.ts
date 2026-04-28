import type { Pipeline, FileNode } from './types';

const iosRelease: Pipeline = {
  name: 'iOS Release · TestFlight',
  description: '客户端 iOS 应用从源码到 TestFlight 的完整 CI/CD 流水线。',
  stages: [
    {
      id: 'stage-source',
      name: 'Source',
      tasks: [
        { id: 'checkout', name: 'Git Checkout', type: 'source', status: 'success', dependencies: [], duration: '8s', detail: '拉取 main 分支最新 commit。' },
        { id: 'cache', name: 'Restore Cache', type: 'source', status: 'success', dependencies: ['checkout'], duration: '12s', detail: 'CocoaPods / SPM 缓存命中率 94%。' },
      ],
    },
    {
      id: 'stage-build',
      name: 'Build',
      tasks: [
        { id: 'pod-install', name: 'Pod Install', type: 'build', status: 'success', dependencies: ['cache'], duration: '46s' },
        { id: 'xcodebuild', name: 'xcodebuild archive', type: 'build', status: 'running', dependencies: ['pod-install'], duration: '3m 12s', detail: '正在为 Release 配置编译 arm64 架构。' },
      ],
    },
    {
      id: 'stage-quality',
      name: 'Quality',
      tasks: [
        { id: 'unit-test', name: 'XCTest · Unit', type: 'test', status: 'pending', dependencies: ['xcodebuild'], duration: '—' },
        { id: 'ui-test', name: 'XCUITest · UI', type: 'test', status: 'pending', dependencies: ['xcodebuild'], duration: '—' },
        { id: 'lint', name: 'SwiftLint', type: 'test', status: 'pending', dependencies: ['pod-install'], duration: '—' },
      ],
    },
    {
      id: 'stage-sign',
      name: 'Sign & Package',
      tasks: [
        { id: 'codesign', name: 'Code Sign', type: 'sign', status: 'pending', dependencies: ['unit-test', 'ui-test'], duration: '—', detail: 'Distribution 证书 + Provisioning Profile。' },
        { id: 'ipa', name: 'Export IPA', type: 'package', status: 'pending', dependencies: ['codesign'], duration: '—' },
      ],
    },
    {
      id: 'stage-deploy',
      name: 'Deploy',
      tasks: [
        { id: 'testflight', name: 'Upload TestFlight', type: 'deploy', status: 'pending', dependencies: ['ipa'], duration: '—' },
        { id: 'notify', name: 'Slack Notify', type: 'notify', status: 'pending', dependencies: ['testflight'], duration: '—' },
      ],
    },
  ],
};

const androidBeta: Pipeline = {
  name: 'Android Beta · Play Console',
  description: 'Android 客户端 Beta 通道发布流程，包含 R8 混淆与 AAB 生成。',
  stages: [
    {
      id: 's1',
      name: 'Source',
      tasks: [
        { id: 'ckt', name: 'Git Checkout', type: 'source', status: 'success', dependencies: [], duration: '6s' },
        { id: 'gradle-cache', name: 'Gradle Cache', type: 'source', status: 'success', dependencies: ['ckt'], duration: '10s' },
      ],
    },
    {
      id: 's2',
      name: 'Build',
      tasks: [
        { id: 'assemble', name: 'assembleRelease', type: 'build', status: 'success', dependencies: ['gradle-cache'], duration: '2m 41s' },
        { id: 'r8', name: 'R8 Minify', type: 'build', status: 'success', dependencies: ['assemble'], duration: '58s' },
      ],
    },
    {
      id: 's3',
      name: 'Test',
      tasks: [
        { id: 'junit', name: 'JUnit', type: 'test', status: 'success', dependencies: ['assemble'], duration: '1m 02s' },
        { id: 'espresso', name: 'Espresso UI', type: 'test', status: 'failed', dependencies: ['assemble'], duration: '2m 18s', detail: 'LoginFlowTest.shouldNavigateHome 失败：断言超时 5s。' },
      ],
    },
    {
      id: 's4',
      name: 'Package',
      tasks: [
        { id: 'bundle', name: 'Bundle AAB', type: 'package', status: 'pending', dependencies: ['r8', 'junit'], duration: '—' },
        { id: 'sign-aab', name: 'Sign AAB', type: 'sign', status: 'pending', dependencies: ['bundle'], duration: '—' },
      ],
    },
    {
      id: 's5',
      name: 'Deploy',
      tasks: [
        { id: 'play', name: 'Play Console', type: 'deploy', status: 'pending', dependencies: ['sign-aab'], duration: '—' },
      ],
    },
  ],
};

const electronDesktop: Pipeline = {
  name: 'Electron · Multi-platform',
  description: '跨平台 Electron 桌面客户端，产出 macOS / Windows / Linux 安装包。',
  stages: [
    {
      id: 'e1',
      name: 'Source',
      tasks: [
        { id: 'ec', name: 'Checkout', type: 'source', status: 'success', dependencies: [], duration: '4s' },
        { id: 'pnpm', name: 'pnpm install', type: 'source', status: 'success', dependencies: ['ec'], duration: '24s' },
      ],
    },
    {
      id: 'e2',
      name: 'Build',
      tasks: [
        { id: 'vite', name: 'Vite Build', type: 'build', status: 'success', dependencies: ['pnpm'], duration: '38s' },
        { id: 'tsc', name: 'tsc main', type: 'build', status: 'success', dependencies: ['pnpm'], duration: '12s' },
      ],
    },
    {
      id: 'e3',
      name: 'Package',
      tasks: [
        { id: 'mac', name: 'electron-builder · dmg', type: 'package', status: 'success', dependencies: ['vite', 'tsc'], duration: '1m 44s' },
        { id: 'win', name: 'electron-builder · nsis', type: 'package', status: 'success', dependencies: ['vite', 'tsc'], duration: '1m 12s' },
        { id: 'linux', name: 'electron-builder · AppImage', type: 'package', status: 'success', dependencies: ['vite', 'tsc'], duration: '58s' },
      ],
    },
    {
      id: 'e4',
      name: 'Sign & Notarize',
      tasks: [
        { id: 'notarize', name: 'Apple Notarize', type: 'sign', status: 'success', dependencies: ['mac'], duration: '3m 05s' },
        { id: 'wsign', name: 'Win Code Sign', type: 'sign', status: 'success', dependencies: ['win'], duration: '14s' },
      ],
    },
    {
      id: 'e5',
      name: 'Release',
      tasks: [
        { id: 'gh', name: 'GitHub Release', type: 'deploy', status: 'success', dependencies: ['notarize', 'wsign', 'linux'], duration: '22s' },
        { id: 'updater', name: 'Push auto-update', type: 'deploy', status: 'success', dependencies: ['gh'], duration: '6s' },
      ],
    },
  ],
};

const webSpa: Pipeline = {
  name: 'Web SPA · Preview',
  description: '前端单页应用的 Preview 环境部署流水线。',
  stages: [
    {
      id: 'w1',
      name: 'Source',
      tasks: [
        { id: 'wc', name: 'Checkout', type: 'source', status: 'success', dependencies: [], duration: '3s' },
      ],
    },
    {
      id: 'w2',
      name: 'Build',
      tasks: [
        { id: 'install', name: 'npm ci', type: 'build', status: 'success', dependencies: ['wc'], duration: '18s' },
        { id: 'wbuild', name: 'vite build', type: 'build', status: 'success', dependencies: ['install'], duration: '26s' },
      ],
    },
    {
      id: 'w3',
      name: 'Quality',
      tasks: [
        { id: 'eslint', name: 'ESLint', type: 'test', status: 'success', dependencies: ['install'], duration: '9s' },
        { id: 'vitest', name: 'Vitest', type: 'test', status: 'success', dependencies: ['install'], duration: '14s' },
      ],
    },
    {
      id: 'w4',
      name: 'Deploy',
      tasks: [
        { id: 'preview', name: 'Deploy Preview', type: 'deploy', status: 'running', dependencies: ['wbuild', 'eslint', 'vitest'], duration: '12s' },
      ],
    },
  ],
};

export const pipelineRegistry: Record<string, Pipeline> = {
  'ios-release.json': iosRelease,
  'android-beta.json': androidBeta,
  'electron-desktop.json': electronDesktop,
  'web-spa-preview.json': webSpa,
};

export const fileTree: FileNode[] = [
  {
    id: 'folder-mobile',
    name: 'mobile',
    type: 'folder',
    children: [
      { id: 'ios-release.json', name: 'ios-release.json', type: 'file' },
      { id: 'android-beta.json', name: 'android-beta.json', type: 'file' },
    ],
  },
  {
    id: 'folder-desktop',
    name: 'desktop',
    type: 'folder',
    children: [
      { id: 'electron-desktop.json', name: 'electron-desktop.json', type: 'file' },
    ],
  },
  {
    id: 'folder-web',
    name: 'web',
    type: 'folder',
    children: [
      { id: 'web-spa-preview.json', name: 'web-spa-preview.json', type: 'file' },
    ],
  },
  {
    id: 'readme.md',
    name: 'README.md',
    type: 'file',
    disabled: true,
  },
];
