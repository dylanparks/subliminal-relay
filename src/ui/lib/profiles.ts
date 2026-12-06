import { Profile } from '../../types';

export const newProfileId = () => `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** The card title: just the repository name, as in the design. */
export const profileName = (p: Profile) => p.repo;

/** `/main` under the title. */
export const profileBranch = (p: Profile) => `/${p.branch}`;

export const sameTarget = (a: Profile, b: Omit<Profile, 'id' | 'remember'>) =>
  a.owner.toLowerCase() === b.owner.toLowerCase() &&
  a.repo.toLowerCase() === b.repo.toLowerCase() &&
  a.branch === b.branch &&
  a.filePath === b.filePath;
