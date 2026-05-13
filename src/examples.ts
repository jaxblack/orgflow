export type ExampleCategory =
  | 'startup'
  | 'enterprise'
  | 'team'
  | 'engineering'
  | 'marketing'
  | 'hr'
  | 'operations'
  | 'non-profit'
  | 'academic'
  | 'hospitality';

export interface Example {
  id: string;
  name: string;
  mode: 'org' | 'workflow';
  category: ExampleCategory;
  text: string;
}

export const CATEGORY_LABELS: Record<ExampleCategory, string> = {
  startup: '初创 startup',
  enterprise: '企业 enterprise',
  team: '团队 team',
  engineering: '工程 engineering',
  marketing: '营销 marketing',
  hr: '人力 HR',
  operations: '运营 operations',
  'non-profit': '非营利 non-profit',
  academic: '学术 academic',
  hospitality: '餐饮零售 hospitality',
};

export const EXAMPLES: Example[] = [
  // ─── existing 6 (now with category) ──────────────────────────────────────
  {
    id: 'org/startup-10p',
    name: 'org · 10-person startup',
    mode: 'org',
    category: 'startup',
    text: [
      'CEO (role: founder) > CTO',
      'CEO > COO',
      'CEO > CMO',
      'CTO > Backend Eng (role: senior)',
      'CTO > Frontend Eng',
      'CTO > Mobile Eng',
      'COO > Office Ops',
      'COO > Recruiter',
      'CMO > Growth Marketer',
      'CMO > Content Lead',
    ].join('\n'),
  },
  {
    id: 'org/zhongxing-keji',
    name: 'org · 中型科技公司 (中文)',
    mode: 'org',
    category: 'enterprise',
    text: [
      '创始人 (role: CEO) > CTO',
      '创始人 > 销售部',
      '创始人 > 客服部',
      'CTO > 前端组',
      'CTO > 后端组',
      'CTO > 算法组',
      '前端组 > Web 工程师',
      '前端组 > 移动端工程师',
      '后端组 > 服务端工程师',
      '后端组 > 数据工程师',
      '算法组 > 推荐算法',
      '算法组 > NLP 算法',
      '销售部 > 大客户经理',
      '客服部 > 客服主管',
    ].join('\n'),
  },
  {
    id: 'org/scrum-team',
    name: 'org · Scrum team',
    mode: 'org',
    category: 'team',
    text: [
      'Product Owner > Dev Team',
      'Scrum Master > Dev Team',
      'Dev Team > Frontend Dev',
      'Dev Team > Backend Dev',
      'Dev Team > QA Engineer',
    ].join('\n'),
  },
  {
    id: 'workflow/release-pipeline',
    name: 'workflow · release pipeline',
    mode: 'workflow',
    category: 'engineering',
    text: [
      'write code (owner: dev)',
      '-> code review (owner: reviewer)',
      '-> CI build (owner: ci)',
      '-> deploy staging (owner: ci)',
      '-> smoke test (owner: qa)',
      '-> deploy prod (owner: release-manager)',
    ].join('\n'),
  },
  {
    id: 'workflow/onboarding',
    name: 'workflow · 新员工入职 (中文)',
    mode: 'workflow',
    category: 'hr',
    text: [
      'HR 发 offer (owner: HR)',
      '-> 准备工位 (owner: 行政)',
      '-> Day1 入职 (owner: HR)',
      '-> 入职培训 (owner: HR)',
      '-> 配备账号 (owner: IT)',
      '-> mentor 介绍 (owner: mentor)',
      '-> 30 天 review (owner: 直属经理)',
    ].join('\n'),
  },
  {
    id: 'workflow/incident-response',
    name: 'workflow · incident response',
    mode: 'workflow',
    category: 'operations',
    text: [
      'detect (owner: monitoring)',
      '-> triage (owner: oncall)',
      '-> mitigate (owner: oncall)',
      '-> comms (owner: incident-commander)',
      '-> postmortem (owner: team)',
    ].join('\n'),
  },

  // ─── +6 new examples ─────────────────────────────────────────────────────
  {
    id: 'org/non-profit-50p',
    name: 'org · 非营利组织 (中文 50 人)',
    mode: 'org',
    category: 'non-profit',
    text: [
      '理事会 (role: governance) > 执行长',
      '执行长 (role: ED) > 项目部',
      '执行长 > 筹款部',
      '执行长 > 志愿者部',
      '执行长 > 财务部',
      '项目部 > 项目经理 A',
      '项目部 > 项目经理 B',
      '项目部 > 社工',
      '筹款部 > 大额捐赠',
      '筹款部 > 月捐运营',
      '筹款部 > 企业合作',
      '志愿者部 > 招募专员',
      '志愿者部 > 培训专员',
      '志愿者部 > 活动协调',
      '财务部 > 会计',
      '财务部 > 出纳',
    ].join('\n'),
  },
  {
    id: 'org/restaurant-chain',
    name: 'org · Restaurant chain (HQ → store)',
    mode: 'org',
    category: 'hospitality',
    text: [
      'HQ (role: corporate) > Regional Manager - North',
      'HQ > Regional Manager - South',
      'HQ > Marketing',
      'HQ > Supply Chain',
      'Regional Manager - North > Store Manager - Beijing',
      'Regional Manager - North > Store Manager - Tianjin',
      'Regional Manager - South > Store Manager - Shanghai',
      'Regional Manager - South > Store Manager - Shenzhen',
      'Store Manager - Beijing > FOH Lead',
      'Store Manager - Beijing > BOH Lead',
      'Store Manager - Beijing > Cashier',
      'FOH Lead > Server',
      'FOH Lead > Host',
      'BOH Lead > Line Cook',
      'BOH Lead > Dishwasher',
    ].join('\n'),
  },
  {
    id: 'org/research-lab',
    name: 'org · Research lab (PI → undergrads)',
    mode: 'org',
    category: 'academic',
    text: [
      'PI (role: professor) > Postdoc Alice',
      'PI > Postdoc Bob',
      'PI > Lab Manager',
      'Postdoc Alice > PhD Student 1',
      'Postdoc Alice > PhD Student 2',
      'Postdoc Bob > PhD Student 3',
      'PhD Student 1 > Master Student A',
      'PhD Student 2 > Master Student B',
      'PhD Student 3 > Master Student C',
      'Master Student A > Undergrad RA 1',
      'Master Student B > Undergrad RA 2',
      'Master Student C > Undergrad RA 3',
    ].join('\n'),
  },
  {
    id: 'workflow/software-release',
    name: 'workflow · software release (PRD → GA)',
    mode: 'workflow',
    category: 'engineering',
    text: [
      'PRD (owner: PM)',
      '-> design review (owner: tech-lead)',
      '-> implementation (owner: dev)',
      '-> code review (owner: reviewer)',
      '-> QA test pass (owner: qa)',
      '-> release notes (owner: PM)',
      '-> beta rollout (owner: release-manager)',
      '-> GA (owner: release-manager)',
      '-> post-release monitor (owner: oncall)',
    ].join('\n'),
  },
  {
    id: 'workflow/marketing-campaign',
    name: 'workflow · 营销活动 (中文)',
    mode: 'workflow',
    category: 'marketing',
    text: [
      '市场调研 (owner: 调研)',
      '-> 创意脑暴 (owner: 创意)',
      '-> 预算审批 (owner: 财务)',
      '-> 内容制作 (owner: 设计)',
      '-> 渠道投放 (owner: 投放)',
      '-> 数据复盘 (owner: 数据)',
    ].join('\n'),
  },
  {
    id: 'workflow/recruiting-funnel',
    name: 'workflow · recruiting funnel',
    mode: 'workflow',
    category: 'hr',
    text: [
      'sourcing (owner: recruiter)',
      '-> resume screen (owner: recruiter)',
      '-> phone interview (owner: hiring-manager)',
      '-> onsite loop (owner: panel)',
      '-> offer (owner: hiring-manager)',
      '-> negotiation (owner: recruiter)',
      '-> background check (owner: HR)',
      '-> onboarding (owner: HR)',
    ].join('\n'),
  },
];
