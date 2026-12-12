export type Identity = {
  id: string;
  displayName: string;
  isGuest: boolean;
};

export type Session = { identity: Identity; token: string };
export type Credentials = { email: string; password: string };
export type Registration = Credentials & { displayName: string };
