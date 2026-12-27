import { UserType } from '../../features/auth/models/user-type';

export interface SidebarItem {
  label: string;
  path: string;
  icon: string;
  desktopOnly: boolean;
  userType?: UserType;
}

export const SIDEBAR_CONFIG: readonly SidebarItem[] = [
  {
    label: 'Find specialists',
    path: 'offerings',
    icon: 'search',
    desktopOnly: false,
    userType: UserType.CLIENT,
  },
  {
    label: 'My bookings',
    path: 'bookings',
    icon: 'calendar_month',
    desktopOnly: false,
  },
  {
    label: 'My services',
    path: 'my-services',
    icon: 'work',
    desktopOnly: false,
    userType: UserType.SPECIALIST,
  },
  { label: 'Help', path: 'help', icon: 'help', desktopOnly: true },
];
