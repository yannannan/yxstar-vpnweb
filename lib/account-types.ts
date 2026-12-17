export type AccountUser = {
  id: number;
  nickname: string;
  phone: string;
  maskedPhone: string;
  email: string;
  avatarUrl: string;
  role: 'user' | 'admin';
  permissionName: string;
  createdAt: string;
};
export type Account = {
  authenticated: boolean;
  user: AccountUser | null;
  pointsBalance: number | null;
  pointsMessage?: string;
  profileReady?: boolean;
};
export const defaultAvatar = '/images/default-avatar.svg';
export const maskPhone = (phone: string) =>
  phone.length >= 7 ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : phone;
