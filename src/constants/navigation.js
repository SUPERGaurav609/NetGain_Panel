export const SIDEBAR_MENU = [
  { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
  { id: 'members', label: 'Members', path: '/members', icon: 'members' },
  { id: 'packages', label: 'Course Plans', path: '/packages', icon: 'packages' },
  { id: 'courses', label: 'Courses', path: '/courses', icon: 'courses' },
  { id: 'genealogy', label: 'Genealogy Tree', path: '/genealogy', icon: 'genealogy' },
  { id: 'team-business', label: 'Team Business', path: '/team-business', icon: 'team' },
  { id: 'income', label: 'Income & Commissions', path: '/income', icon: 'income' },
  { id: 'bonuses', label: 'Bonus Pools', path: '/bonuses', icon: 'bonuses' },
  { id: 'rank', label: 'Rank & Rewards', path: '/rank', icon: 'rank' },
  { id: 'wallet', label: 'Wallet & Withdrawals', path: '/wallet', icon: 'wallet' },
  { id: 'kyc', label: 'KYC Verification', path: '/kyc', icon: 'kyc' },
  { id: 'payments', label: 'Payments', path: '/payments', icon: 'payments' },
  { id: 'reports', label: 'Reports', path: '/reports', icon: 'reports' },
  { id: 'support', label: 'Support', path: '/support', icon: 'support' },
  { id: 'settings', label: 'Settings', path: '/settings', icon: 'settings' },
]

export const KPI_STATS = [
  {
    id: 'total-members',
    label: 'Total Members',
    value: '12,846',
    change: '+12.8%',
    theme: 'blue',
    icon: 'users',
  },
  {
    id: 'active-members',
    label: 'Active Members',
    value: '10,294',
    change: '+8.4%',
    theme: 'gold',
    icon: 'activeUser',
  },
  {
    id: 'total-business',
    label: 'Total Business',
    value: '₹48.62L',
    change: '+16.4%',
    theme: 'blue',
    icon: 'business',
  },
  {
    id: 'total-payouts',
    label: 'Total Payouts',
    value: '₹12.84L',
    change: '+6.2%',
    theme: 'gold',
    icon: 'payouts',
  },
]

export const BUSINESS_GROWTH_DATA = [
  { month: 'Jan', business: 19, payouts: 9.2 },
  { month: 'Feb', business: 25, payouts: 11.4 },
  { month: 'Mar', business: 31, payouts: 12.1 },
  { month: 'Apr', business: 36, payouts: 14.5 },
  { month: 'May', business: 42, payouts: 16.8 },
  { month: 'Jun', business: 48.62, payouts: 12.84 },
]

export const INCOME_DISTRIBUTION = [
  { label: 'Direct Referral', percentage: 35, color: '#38bdf8' },
  { label: 'Matching', percentage: 20, color: '#818cf8' },
  { label: 'Level Income', percentage: 30, color: '#fbbf24' },
  { label: 'Rank & Bonus', percentage: 15, color: '#f97316' },
]

export const QUICK_ACTIONS = [
  { id: 'add-member', label: 'Add Member' },
  { id: 'add-course', label: 'Add Course' },
  { id: 'view-reports', label: 'View Reports' },
]
