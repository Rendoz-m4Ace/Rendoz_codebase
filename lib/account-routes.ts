import type { AccountRole } from '@/context/AuthContext';

/** The first page each signed-in account type should see. */
export function getDashboardPath(role: AccountRole): string {
  return role === 'owner' ? '/dashboard' : '/renter/dashboard';
}
