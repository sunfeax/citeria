import { UserType } from '../../features/auth/models/user-type';

export interface SidebarItem {
  label: string;
  path: string;
  icon: string;
  disabled: boolean;
  desktopOnly: boolean;
  userType?: UserType;
}

export const SIDEBAR_CONFIG: readonly SidebarItem[] = [
  {
    label: 'Find specialists',
    path: 'offerings',
    icon: 'search',
    disabled: false,
    desktopOnly: false,
    userType: UserType.CLIENT,
  },
  {
    label: 'My bookings',
    path: 'bookings',
    icon: 'calendar_month',
    disabled: false,
    desktopOnly: false,
  },
  {
    label: 'My services',
    path: 'my-services',
    icon: 'design_services',
    disabled: false,
    desktopOnly: false,
    userType: UserType.SPECIALIST,
  },
  {
    label: 'Messages',
    path: 'messages',
    icon: 'forum',
    disabled: true,
    desktopOnly: false,
  },
  { label: 'Help', path: 'help', icon: 'help', disabled: false, desktopOnly: true },
];
